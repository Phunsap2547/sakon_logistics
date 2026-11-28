// frontend/src/pages/DispatchPage.tsx
// หน้าที่: จัดรถรวมทุกสายตามพิกัดน้ำหนัก → เรียงจุดส่งจากโกดังจุดเดียว → สลับลำดับจุดส่ง → บันทึกแผนลง DB (trips / trip_stops / trip_stop_lines) → พิมพ์ใบจัดส่งรวม + ใบเบิกแยกตามสาย (URC / SWC / น้ำ / คลังสินค้า)
import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { supabase } from '../lib/supabase';
import type {
  BusinessLine,
  PoLine,
  Product,
  PurchaseOrder,
  Store,
  Vehicle,
  Warehouse,
} from '../types/database';
import {
  buildTripsFromOrders,
  calcTotalRouteKm,
  groupTripItemsByBusinessLine,
  haversineKm,
  type PlannedTrip,
} from '../utils/routeOptimizer';

interface Props {
  deliveryDate: string;
  onChangeDate: (date: string) => void;
  businessLines: BusinessLine[];
  warehouse: Warehouse;
  vehicles: Vehicle[];
  stores: Store[];
  products: Product[];
  openPOs: PurchaseOrder[];
  poLines: PoLine[];
}

export const DispatchPage: React.FC<Props> = ({
  deliveryDate,
  onChangeDate,
  businessLines,
  warehouse,
  vehicles,
  stores,
  products,
  openPOs,
  poLines,
}) => {
  const [weightCapPct, setWeightCapPct] = useState(95);
  const [trips, setTrips] = useState<PlannedTrip[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [saving, setSaving] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // คำนวณจัดรถใหม่เมื่อข้อมูลหรือวันที่เปลี่ยน
  useEffect(() => {
    const dayPOs = openPOs.filter((po) => !po.delivery_date || po.delivery_date === deliveryDate);
    const built = buildTripsFromOrders({
      orders: dayPOs,
      poLines,
      stores,
      products,
      vehicles,
      warehouse,
      weightCapPct,
    });
    setTrips(built);
    setSelectedIdx(0);
  }, [deliveryDate, weightCapPct, openPOs, poLines, stores, products, vehicles, warehouse]);

  const currentTrip = trips[selectedIdx] || null;

  // สลับลำดับจุดส่งขึ้น-ลง
  const shiftStop = (stopIdx: number, dir: -1 | 1) => {
    setTrips((prev) =>
      prev.map((t, idx) => {
        if (idx !== selectedIdx) return t;
        const to = stopIdx + dir;
        if (to < 0 || to >= t.stops.length) return t;
        const nextStops = [...t.stops];
        [nextStops[stopIdx], nextStops[to]] = [nextStops[to], nextStops[stopIdx]];
        return {
          ...t,
          stops: nextStops,
          totalKm: calcTotalRouteKm(t.warehouse, nextStops),
        };
      })
    );
  };

  // วาดแผนที่ Leaflet
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapContainerRef.current).setView([warehouse.lat, warehouse.lng], 10);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
      }).addTo(mapInstanceRef.current);
      layerGroupRef.current = L.layerGroup().addTo(mapInstanceRef.current);
    }

    const map = mapInstanceRef.current;
    const group = layerGroupRef.current!;
    map.invalidateSize();
    group.clearLayers();

    if (!currentTrip) return;

    const poly: [number, number][] = [[currentTrip.warehouse.lat, currentTrip.warehouse.lng]];
    L.marker([currentTrip.warehouse.lat, currentTrip.warehouse.lng])
      .addTo(group)
      .bindPopup('จุดปล่อยรถ: ' + currentTrip.warehouse.name);

    currentTrip.stops.forEach((st, i) => {
      if (st.store.lat && st.store.lng) {
        poly.push([st.store.lat, st.store.lng]);
        L.marker([st.store.lat, st.store.lng])
          .addTo(group)
          .bindPopup(`จุดที่ ${i + 1}: ${st.store.name}`);
      }
    });

    if (poly.length > 1) {
      L.polyline(poly, { color: '#2563eb', weight: 4 }).addTo(group);
      map.fitBounds(poly, { padding: [25, 25] });
    }
  }, [currentTrip, warehouse]);

  // แยกใบเบิกตามสายของรถคันที่เลือก
  const pickGroups = useMemo(() => {
    if (!currentTrip) return [];
    return groupTripItemsByBusinessLine(currentTrip, businessLines);
  }, [currentTrip, businessLines]);

  const handleSaveTrips = async () => {
    if (!trips.length) return;
    setSaving(true);
    try {
      for (const t of trips) {
        if (!t.vehicle.id) continue;
        const { data: tripRow, error: tErr } = await supabase
          .from('trips')
          .insert({
            delivery_date: deliveryDate,
            vehicle_id: t.vehicle.id,
            warehouse_id: t.warehouse.id,
            status: 'planned',
            total_weight_kg: Number(t.totalWeightKg.toFixed(2)),
            total_km: t.totalKm,
          })
          .select()
          .single();
        if (tErr) throw tErr;

        for (let i = 0; i < t.stops.length; i++) {
          const st = t.stops[i];
          const { data: stopRow, error: sErr } = await supabase
            .from('trip_stops')
            .insert({
              trip_id: tripRow.id,
              stop_order: i + 1,
              store_id: st.store.id,
              weight_kg: Number(st.weightKg.toFixed(2)),
            })
            .select()
            .single();
          if (sErr) throw sErr;

          const stopLines = st.lines.map((ln) => ({
            trip_stop_id: stopRow.id,
            po_line_id: ln.id,
            product_id: ln.product.id,
            qty: ln.qty,
          }));
          const { error: slErr } = await supabase.from('trip_stop_lines').insert(stopLines);
          if (slErr) throw slErr;
        }
      }
      alert('บันทึกแผนการจัดรถลงฐานข้อมูลเรียบร้อย!');
    } catch (err: unknown) {
      alert('บันทึกไม่สำเร็จ: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSaving(false);
    }
  };

  const blMap = new Map(businessLines.map((b) => [b.id, b.name]));

  return (
    <div className="space-y-5">
      {/* แถบควบคุม */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-end justify-between gap-3 no-print">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1">วันที่จัดส่ง</label>
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => onChangeDate(e.target.value)}
              className="border rounded-lg px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">เผื่อน้ำหนักรถ (%)</label>
            <input
              type="number"
              min={50}
              max={100}
              value={weightCapPct}
              onChange={(e) => setWeightCapPct(Number(e.target.value) || 95)}
              className="border rounded-lg px-2.5 py-1.5 text-sm w-24"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">เลือกรอบรถ</label>
            <select
              value={selectedIdx}
              onChange={(e) => setSelectedIdx(Number(e.target.value))}
              className="border rounded-lg px-3 py-1.5 text-sm font-semibold"
            >
              {trips.map((t, i) => (
                <option key={i} value={i}>
                  คันที่ {t.tripNo}: {t.vehicle.plate} ({t.totalWeightKg.toFixed(1)} / {t.vehicle.max_weight_kg} กก.)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            disabled={saving || !trips.length}
            onClick={handleSaveTrips}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-semibold disabled:opacity-50"
          >
            {saving ? 'กำลังบันทึก...' : 'บันทึกแผนจัดรถ'}
          </button>
          <button
            onClick={() => window.print()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-semibold"
          >
            พิมพ์ใบเบิกแยกสาย & ใบจัดส่ง
          </button>
        </div>
      </div>

      {/* การ์ดรถแต่ละคัน */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 no-print">
        {trips.map((t, i) => {
          const pct = t.vehicle.max_weight_kg ? Math.min(100, (t.totalWeightKg / t.vehicle.max_weight_kg) * 100) : 0;
          return (
            <div
              key={i}
              onClick={() => setSelectedIdx(i)}
              className={`cursor-pointer bg-white rounded-2xl border p-4 shadow-sm ${
                i === selectedIdx ? 'border-blue-600 ring-2 ring-blue-100' : 'border-slate-200'
              }`}
            >
              <div className="flex justify-between items-center">
                <span className="font-bold text-sm">
                  คันที่ {t.tripNo} • {t.vehicle.plate}
                </span>
                <span className="text-xs font-bold text-blue-700">{pct.toFixed(0)}%</span>
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {t.stops.length} ร้าน • น้ำหนัก {t.totalWeightKg.toFixed(2)} / {t.vehicle.max_weight_kg} กก.
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
                <div className="bg-blue-600 h-full" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* แผนที่ + ลำดับจุดส่ง */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-5 no-print">
        <div className="lg:col-span-7">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-bold">เส้นทางออกจากโกดังจุดเดียว ({warehouse.name})</h3>
            <span className="text-xs font-semibold text-emerald-700">
              {currentTrip ? `${currentTrip.stops.length} ร้าน • ~${currentTrip.totalKm} กม.` : '0 ร้าน'}
            </span>
          </div>
          <div ref={mapContainerRef} className="h-[350px] w-full rounded-xl border z-10" />
        </div>

        <div className="lg:col-span-5">
          <h3 className="text-sm font-bold mb-2">ลำดับจุดส่ง (สลับขึ้น-ลงได้)</h3>
          <div className="space-y-2 max-h-[350px] overflow-y-auto">
            {!currentTrip ? (
              <div className="text-xs text-slate-400">ไม่มีรายการจัดรถในวันที่เลือก</div>
            ) : (
              currentTrip.stops.map((st, i) => {
                const prevLat = i === 0 ? currentTrip.warehouse.lat : currentTrip.stops[i - 1].store.lat ?? currentTrip.warehouse.lat;
                const prevLng = i === 0 ? currentTrip.warehouse.lng : currentTrip.stops[i - 1].store.lng ?? currentTrip.warehouse.lng;
                const legKm = haversineKm(prevLat, prevLng, st.store.lat ?? prevLat, st.store.lng ?? prevLng);
                return (
                  <div key={st.store.id} className="flex items-center justify-between border rounded-xl p-2.5 text-xs bg-slate-50">
                    <div>
                      <div className="font-bold text-blue-700">
                        จุดที่ {i + 1}: {st.store.name}
                      </div>
                      <div className="text-slate-500">
                        ห่างจุดก่อนหน้า ~{legKm.toFixed(1)} กม. • {st.weightKg.toFixed(2)} กก.
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => shiftStop(i, -1)} className="px-2 py-1 bg-white border rounded">▲</button>
                      <button onClick={() => shiftStop(i, 1)} className="px-2 py-1 bg-white border rounded">▼</button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* เอกสารสำหรับพิมพ์: 1) ใบเบิกแยกตามสาย (1 คัน ออกได้หลายใบ ใบละสาย) 2) ใบจัดส่งรวมของรถ */}
      {currentTrip && (
        <div className="space-y-6">
          {pickGroups.map((group) => (
            <div key={group.lineId} className="bg-white rounded-2xl border border-slate-300 p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-start border-b pb-3">
                <div>
                  <span className="inline-block bg-slate-900 text-white text-xs font-bold px-2.5 py-1 rounded mb-1">
                    ใบเบิกสินค้าสาย: {group.lineName}
                  </span>
                  <h2 className="text-base font-bold">ใบเบิกของขึ้นรถ (เช็กมือก่อนรถออก)</h2>
                  <p className="text-xs text-slate-600">
                    วันที่ส่ง: {deliveryDate} • รถทะเบียน: <b>{currentTrip.vehicle.plate}</b> (คันที่ {currentTrip.tripNo})
                  </p>
                </div>
                <div className="text-right text-xs">
                  <div className="font-bold text-sm">น้ำหนักสายนี้: {group.totalWeightKg.toFixed(2)} กก.</div>
                  <div>(น้ำหนักรวมทั้งคัน {currentTrip.totalWeightKg.toFixed(2)} กก.)</div>
                </div>
              </div>

              <table className="w-full text-xs border-collapse border">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border p-2 text-center w-12">เช็ก</th>
                    <th className="border p-2 text-left">รหัส SKU</th>
                    <th className="border p-2 text-left">ชื่อสินค้า</th>
                    <th className="border p-2 text-center">ประเภท</th>
                    <th className="border p-2 text-right">จำนวนเบิก</th>
                    <th className="border p-2 text-right">น้ำหนัก (กก.)</th>
                  </tr>
                </thead>
                <tbody>
                  {group.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="border p-2 text-center">☐</td>
                      <td className="border p-2 font-mono">{it.sku}</td>
                      <td className="border p-2">{it.name}</td>
                      <td className="border p-2 text-center">{it.is_free ? 'ของแถม' : 'ขาย'}</td>
                      <td className="border p-2 text-right font-bold text-sm">{it.qty}</td>
                      <td className="border p-2 text-right">{it.weightKg.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="grid grid-cols-3 gap-4 pt-6 text-xs text-center">
                <div>_______________________<br />ผู้จัดสินค้า ({group.lineName})</div>
                <div>_______________________<br />ผู้ตรวจเช็กขึ้นรถ</div>
                <div>_______________________<br />พนักงานขับรถ ({currentTrip.vehicle.plate})</div>
              </div>
            </div>
          ))}

          {/* ใบจัดส่งรวมของรถคันนี้ */}
          <div className="bg-white rounded-2xl border border-slate-300 p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <h2 className="text-lg font-bold">ใบจัดส่งสินค้าตามเส้นทาง (รวมทุกสาย)</h2>
                <p className="text-xs text-slate-600">
                  วันที่ส่ง: {deliveryDate} • รถทะเบียน: <b>{currentTrip.vehicle.plate}</b> (คันที่ {currentTrip.tripNo})
                </p>
                <p className="text-xs text-slate-600">จุดปล่อยรถ: {currentTrip.warehouse.name}</p>
              </div>
              <div className="text-right text-xs">
                <div className="font-bold text-sm">น้ำหนักรวมทั้งคัน: {currentTrip.totalWeightKg.toFixed(2)} กก.</div>
                <div>
                  จำนวนจุดส่ง: {currentTrip.stops.length} ร้าน • ระยะทาง ~{currentTrip.totalKm} กม.
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {currentTrip.stops.map((st, i) => (
                <div key={st.store.id} className="border rounded-xl p-3 text-xs">
                  <div className="flex justify-between font-bold border-b pb-1.5 mb-1.5">
                    <span>
                      จุดที่ {i + 1}: {st.store.name} {st.store.district ? `(${st.store.district})` : ''}
                    </span>
                    <span>น้ำหนักจุดนี้: {st.weightKg.toFixed(2)} กก.</span>
                  </div>
                  <table className="w-full text-left">
                    <tbody>
                      {st.lines.map((ln) => (
                        <tr key={ln.id}>
                          <td className="py-0.5 w-28 text-slate-500">[{blMap.get(ln.product.business_line_id || '') || '-'}]</td>
                          <td className="py-0.5">
                            {ln.product.name} {ln.is_free && <span className="text-emerald-700 font-semibold">(แถม)</span>}
                          </td>
                          <td className="py-0.5 text-right font-semibold w-20">{ln.qty}</td>
                          <td className="py-0.5 text-right text-slate-500 w-24">{ln.weightKg.toFixed(2)} กก.</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};