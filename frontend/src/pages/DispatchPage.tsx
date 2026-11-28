// frontend/src/pages/DispatchPage.tsx
// หน้าที่: จัดรถรวมทุกสายตามพิกัดน้ำหนัก → เรียงจุดส่งจากโกดังจุดเดียว → สลับลำดับจุดส่ง → บันทึกแผนลง DB (trips / trip_stops / trip_stop_lines) → พิมพ์ใบจัดส่งรวม + ใบเบิกแยกตามสาย (URC / SWC / น้ำ / คลังสินค้า)
import React, { useState } from 'react';
import {
  PRODUCT_GROUPS,
  type AllocatedTrip,
  type Product,
  type ProductGroup,
  type Warehouse,
} from '../types/database';
import { formatBoxAndPiece } from '../utils/excelParser';

interface Props {
  deliveryDate: string;
  warehouse?: Warehouse;
  trips: AllocatedTrip[];
  initialTripIndex?: number;
}

export const DispatchPage: React.FC<Props> = ({
  deliveryDate,
  warehouse,
  trips,
  initialTripIndex = 0,
}) => {
  const [selectedTripIdx, setSelectedTripIdx] = useState<string>(String(initialTripIndex));
  const [docMode, setDocMode] = useState<'both' | 'picking' | 'dispatch'>('both');
  const [driverName, setDriverName] = useState('สมชาย ใจดี');
  const [checkerName, setCheckerName] = useState('');
  const [pageBreakPerGroup, setPageBreakPerGroup] = useState(true);

  if (!trips.length) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">
        ยังไม่มีข้อมูลรอบรถสำหรับพิมพ์ใบเบิกและใบจัดส่ง
      </div>
    );
  }

  const targetTrips =
    selectedTripIdx === 'ALL' ? trips : [trips[Number(selectedTripIdx) || 0]].filter(Boolean);

  return (
    <div className="space-y-6">
      {/* แถบควบคุมการพิมพ์ */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">เลือกรอบรถ</label>
              <select
                value={selectedTripIdx}
                onChange={(e) => setSelectedTripIdx(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold"
              >
                {trips.length > 1 && <option value="ALL">รวมทุกรอบรถ ({trips.length} คัน)</option>}
                {trips.map((t, i) => (
                  <option key={t.roundNo} value={i}>
                    รอบที่ {t.roundNo}: {t.vehicle.plate} ({t.stops.length} ร้าน)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">ประเภทเอกสาร</label>
              <select
                value={docMode}
                onChange={(e) => setDocMode(e.target.value as 'both' | 'picking' | 'dispatch')}
                className="rounded-xl border border-slate-300 bg-blue-50 text-blue-900 px-3 py-2 text-sm font-bold"
              >
                <option value="both">พิมพ์ทั้งคู่: ใบเบิกแยกกลุ่ม + ใบจัดส่ง</option>
                <option value="picking">เฉพาะใบเบิกสินค้า (แยก URC / SWC / น้ำ / คลังสินค้า)</option>
                <option value="dispatch">เฉพาะใบจัดส่งสินค้า (ตามลำดับร้านค้า)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">พนักงานขับรถ</label>
              <input
                type="text"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">ผู้เช็กมือก่อนรถออก</label>
              <input
                type="text"
                placeholder="ระบุชื่อผู้ตรวจเช็ก..."
                value={checkerName}
                onChange={(e) => setCheckerName(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            onClick={() => window.print()}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm"
          >
            พิมพ์เอกสาร (Print)
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={pageBreakPerGroup}
            onChange={(e) => setPageBreakPerGroup(e.target.checked)}
          />
          <span>ขึ้นหน้าใหม่แยกแต่ละกลุ่มสินค้า (URC / SWC / น้ำ / คลังสินค้า)</span>
        </label>
      </div>

      {/* พื้นที่เอกสารสำหรับพิมพ์ */}
      <div className="space-y-6">
        {targetTrips.map((trip) => {
          // รวมรายการสินค้าแยกตามกลุ่ม
          const byGroup: Record<
            ProductGroup,
            Map<string, { product: Product; totalPieces: number; totalWeight: number }>
          > = {
            URC: new Map(),
            SWC: new Map(),
            น้ำ: new Map(),
            คลังสินค้า: new Map(),
          };

          trip.stops.forEach((st) => {
            st.items.forEach((it) => {
              const map = byGroup[it.group];
              if (!map.has(it.product.id)) {
                map.set(it.product.id, { product: it.product, totalPieces: 0, totalWeight: 0 });
              }
              const agg = map.get(it.product.id)!;
              agg.totalPieces += it.total_pieces;
              agg.totalWeight += it.weightKg;
            });
          });

          const activeGroups = PRODUCT_GROUPS.filter((g) => byGroup[g].size > 0);

          return (
            <div key={trip.roundNo} className="space-y-6">
              {/* ส่วนที่ 1: ใบเบิกสินค้าแยกตามกลุ่ม */}
              {(docMode === 'both' || docMode === 'picking') &&
                activeGroups.map((grpName, gIdx) => {
                  const rows = Array.from(byGroup[grpName].values());
                  let sumBoxes = 0;
                  let sumLoose = 0;
                  let sumWeight = 0;

                  return (
                    <div
                      key={grpName}
                      className={`${
                        gIdx > 0 && pageBreakPerGroup ? 'break-before-page' : ''
                      } bg-white rounded-2xl border-2 border-slate-800 p-6 space-y-4`}
                    >
                      <div className="flex justify-between items-start border-b-2 border-slate-800 pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-3 py-1 rounded-lg bg-slate-900 text-white text-sm font-bold">
                              ใบเบิกสินค้าแยกกลุ่ม
                            </span>
                            <span className="px-3 py-1 rounded-lg bg-amber-300 text-slate-950 text-sm font-extrabold border border-amber-500">
                              กลุ่ม: {grpName}
                            </span>
                          </div>
                          <h2 className="text-lg font-bold mt-1">
                            {warehouse?.name || 'โกดังสกลนคร'}
                          </h2>
                          <p className="text-xs text-slate-600">
                            รอบรถที่ {trip.roundNo} • ทะเบียนรถ: <b>{trip.vehicle.plate}</b> (
                            {trip.vehicle.name})
                          </p>
                        </div>
                        <div className="text-right text-xs space-y-1">
                          <div>
                            <b>วันที่ส่ง:</b> {deliveryDate}
                          </div>
                          <div>
                            <b>พนักงานขับรถ:</b> {driverName}
                          </div>
                          <div>
                            <b>ผู้เช็กขึ้นรถ:</b> {checkerName || '..............................'}
                          </div>
                        </div>
                      </div>

                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr className="bg-slate-800 text-white text-xs">
                            <th className="py-2 px-2 text-center w-10">#</th>
                            <th className="py-2 px-2 w-24">รหัสสินค้า</th>
                            <th className="py-2 px-2">รายการสินค้า (กลุ่ม {grpName})</th>
                            <th className="py-2 px-2 text-center w-20 bg-slate-700">จำนวน (ลัง)</th>
                            <th className="py-2 px-2 text-center w-24 bg-slate-700">เศษ (ชิ้น)</th>
                            <th className="py-2 px-2 text-right w-36">สรุปยอดเบิก</th>
                            <th className="py-2 px-2 text-right w-20">น้ำหนัก</th>
                            <th className="py-2 px-2 text-center w-20">เช็กมือ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((agg, idx) => {
                            const bp = formatBoxAndPiece(agg.totalPieces, agg.product);
                            sumBoxes += bp.boxes;
                            sumLoose += bp.loosePieces;
                            sumWeight += agg.totalWeight;

                            return (
                              <tr key={agg.product.id} className="border-b border-slate-300">
                                <td className="py-2 px-2 text-center font-semibold">{idx + 1}</td>
                                <td className="py-2 px-2 font-mono text-xs">{agg.product.sku}</td>
                                <td className="py-2 px-2">
                                  <div className="font-semibold">{agg.product.name}</div>
                                  <div className="text-[11px] text-slate-500">
                                    {agg.product.pack}
                                  </div>
                                </td>
                                <td className="py-2 px-2 text-center font-bold text-base bg-slate-50">
                                  {bp.boxes > 0 ? bp.boxes.toLocaleString() : '-'}
                                </td>
                                <td className="py-2 px-2 text-center font-bold text-base bg-slate-50">
                                  {bp.loosePieces > 0
                                    ? `${bp.loosePieces.toLocaleString()} ${bp.unitLabel}`
                                    : '-'}
                                </td>
                                <td className="py-2 px-2 text-right font-bold text-blue-800">
                                  {bp.formatted}
                                </td>
                                <td className="py-2 px-2 text-right text-xs">
                                  {agg.totalWeight.toFixed(1)} กก.
                                </td>
                                <td className="py-2 px-2 text-center">
                                  <span className="inline-block w-5 h-5 border-2 border-slate-700" />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot>
                          <tr className="bg-slate-100 font-bold border-t-2 border-slate-800">
                            <td colSpan={3} className="py-2 px-3 text-right">
                              รวมยอดเบิกกลุ่ม [{grpName}]:
                            </td>
                            <td className="py-2 px-2 text-center text-base">{sumBoxes} ลัง</td>
                            <td className="py-2 px-2 text-center text-base">{sumLoose} ชิ้น</td>
                            <td className="py-2 px-2 text-right text-blue-800">
                              {sumBoxes} ลัง {sumLoose} ชิ้น
                            </td>
                            <td className="py-2 px-2 text-right">{sumWeight.toFixed(1)} กก.</td>
                            <td />
                          </tr>
                        </tfoot>
                      </table>

                      <div className="grid grid-cols-3 gap-4 pt-3 text-xs text-center">
                        <div className="border border-slate-300 rounded-xl p-3">
                          <div className="font-bold mb-6">ผู้เบิกประจำกลุ่ม ({grpName})</div>
                          <div>ลงชื่อ ..........................................</div>
                        </div>
                        <div className="border border-slate-300 rounded-xl p-3 bg-amber-50/40">
                          <div className="font-bold mb-6">ผู้ตรวจเช็กมือก่อนขึ้นรถ</div>
                          <div>ลงชื่อ ..........................................</div>
                        </div>
                        <div className="border border-slate-300 rounded-xl p-3">
                          <div className="font-bold mb-6">พนักงานขับรถรับของ</div>
                          <div>ลงชื่อ ..........................................</div>
                        </div>
                      </div>
                    </div>
                  );
                })}

              {/* ส่วนที่ 2: ใบจัดส่งสินค้าตามลำดับร้านค้า */}
              {(docMode === 'both' || docMode === 'dispatch') && (
                <div
                  className={`${
                    docMode === 'both' ? 'break-before-page' : ''
                  } bg-white rounded-2xl border-2 border-slate-800 p-6 space-y-4`}
                >
                  <div className="flex justify-between items-start border-b-2 border-slate-800 pb-3">
                    <div>
                      <span className="px-3 py-1 rounded-lg bg-blue-700 text-white text-sm font-bold">
                        ใบจัดส่งสินค้า (Dispatch Sheet — รวมทุกกลุ่ม)
                      </span>
                      <h2 className="text-lg font-bold mt-1">
                        รอบรถที่ {trip.roundNo} • ทะเบียนรถ {trip.vehicle.plate} ({trip.vehicle.name})
                      </h2>
                    </div>
                    <div className="text-right text-xs space-y-1">
                      <div>
                        <b>วันที่ส่ง:</b> {deliveryDate}
                      </div>
                      <div>
                        <b>พนักงานขับรถ:</b> {driverName}
                      </div>
                    </div>
                  </div>

                  {trip.stops.map((st, sIdx) => (
                    <div
                      key={st.store.id}
                      className="border border-slate-400 rounded-xl overflow-hidden break-inside-avoid"
                    >
                      <div className="bg-slate-100 px-3 py-2 border-b border-slate-400 flex justify-between text-xs font-bold">
                        <span>
                          จุดส่งที่ {sIdx + 1}: {st.store.name} ({st.store.district})
                        </span>
                        <span>
                          {st.items.length} รายการ • {st.totalWeightKg.toFixed(1)} กก.
                        </span>
                      </div>
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-300 bg-slate-50">
                            <th className="py-1.5 px-2 w-20">กลุ่ม</th>
                            <th className="py-1.5 px-2 w-24">รหัส</th>
                            <th className="py-1.5 px-2">รายการสินค้า</th>
                            <th className="py-1.5 px-2 text-right w-32">จำนวน (ลัง/ชิ้น)</th>
                            <th className="py-1.5 px-2 text-center w-20">เช็กขึ้นรถ</th>
                            <th className="py-1.5 px-2 text-center w-20">ร้านรับของ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {st.items.map((it) => (
                            <tr key={it.id}>
                              <td className="py-1.5 px-2 font-bold">[{it.group}]</td>
                              <td className="py-1.5 px-2 font-mono">{it.product.sku}</td>
                              <td className="py-1.5 px-2">{it.product.name}</td>
                              <td className="py-1.5 px-2 text-right font-bold">
                                {it.qtyDetail.formatted}
                              </td>
                              <td className="py-1.5 px-2 text-center">
                                <span className="inline-block w-4 h-4 border border-slate-700" />
                              </td>
                              <td className="py-1.5 px-2 text-center">
                                <span className="inline-block w-4 h-4 border border-slate-700" />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};