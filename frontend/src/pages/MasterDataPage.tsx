//frontend/src/pages/MasterDataPage.tsx
//หน้าที่: จัดการข้อมูลหลัก (รถขนส่งเน้นพิกัดน้ำหนัก, ร้านค้าพร้อมพิกัด GPS, สินค้าแยกสายธุรกิจ, และโกดังจุดปล่อยรถหลัก)
import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import type { BusinessLine, Product, Store, Vehicle, Warehouse } from '../types/database';

interface Props {
  businessLines: BusinessLine[];
  warehouses: Warehouse[];
  vehicles: Vehicle[];
  products: Product[];
  stores: Store[];
  onRefresh: () => Promise<void>;
}

export const MasterDataPage: React.FC<Props> = ({
  businessLines,
  warehouses,
  vehicles,
  products,
  stores,
  onRefresh,
}) => {
  const [subTab, setSubTab] = useState<'vehicles' | 'stores' | 'products' | 'warehouse'>('vehicles');

  // --- Form States ---
  const [plate, setPlate] = useState('');
  const [vType, setVType] = useState('');
  const [maxWeight, setMaxWeight] = useState('');
  const [vNote, setVNote] = useState('');

  const [sCode, setSCode] = useState('');
  const [sName, setSName] = useState('');
  const [sDistrict, setSDistrict] = useState('');
  const [sLat, setSLat] = useState('17.1546');
  const [sLng, setSLng] = useState('104.1462');

  const [pSku, setPSku] = useState('');
  const [pName, setPName] = useState('');
  const [pLine, setPLine] = useState(businessLines[0]?.id || 'WS');
  const [pWeight, setPWeight] = useState('');

  const mainWh = warehouses[0] || {
    id: 'WH-MAIN',
    name: 'โกดังหลัก (รวมทุกสาย)',
    address: '',
    lat: 17.1546,
    lng: 104.1462,
    active: true,
  };
  const [whName, setWhName] = useState(mainWh.name);
  const [whLat, setWhLat] = useState(String(mainWh.lat));
  const [whLng, setWhLng] = useState(String(mainWh.lng));

  // --- Handlers ---
  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('vehicles').insert({
      id: 'VEH-' + Date.now(),
      plate: plate.trim(),
      vehicle_type: vType.trim() || null,
      max_weight_kg: Number(maxWeight),
      note: vNote.trim() || null,
      active: true,
    });
    if (error) return alert(error.message);
    setPlate('');
    setVType('');
    setMaxWeight('');
    setVNote('');
    await onRefresh();
  };

  const toggleVehicle = async (id: string, active: boolean) => {
    await supabase.from('vehicles').update({ active }).eq('id', id);
    await onRefresh();
  };

  const handleAddStore = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = sCode.trim() || 'ST-' + Date.now();
    const { error } = await supabase.from('stores').upsert({
      id: code,
      code,
      name: sName.trim(),
      district: sDistrict.trim() || null,
      lat: Number(sLat),
      lng: Number(sLng),
      active: true,
    });
    if (error) return alert(error.message);
    setSCode('');
    setSName('');
    setSDistrict('');
    await onRefresh();
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const sku = pSku.trim();
    const { error } = await supabase.from('products').upsert({
      id: sku,
      sku,
      name: pName.trim(),
      business_line_id: pLine,
      weight_kg: Number(pWeight) || 0,
      active: true,
    });
    if (error) return alert(error.message);
    setPSku('');
    setPName('');
    setPWeight('');
    await onRefresh();
  };

  const handleSaveWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('warehouses').upsert({
      id: mainWh.id || 'WH-MAIN',
      name: whName.trim(),
      lat: Number(whLat),
      lng: Number(whLng),
      active: true,
    });
    if (error) return alert(error.message);
    alert('บันทึกพิกัดโกดังเรียบร้อย');
    await onRefresh();
  };

  const handleDelete = async (table: string, id: string) => {
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) return alert('ลบไม่สำเร็จ: ' + error.message);
    await onRefresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'vehicles', label: `รถขนส่ง (${vehicles.length})` },
          { id: 'stores', label: `ร้านค้าปลายทาง (${stores.length})` },
          { id: 'products', label: `สินค้าแยกสาย (${products.length})` },
          { id: 'warehouse', label: 'โกดังจุดปล่อยรถ' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              subTab === t.id ? 'bg-slate-800 text-white' : 'bg-slate-200 text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        {subTab === 'vehicles' && (
          <div>
            <h3 className="font-bold mb-1">ข้อมูลรถขนส่ง</h3>
            <p className="text-xs text-slate-500 mb-3">
              ใช้ร่วมกันทุกสาย คำนวณจาก <b>พิกัดน้ำหนักสูงสุด (กก.)</b> เป็นหลัก (ขนาดรถ/ปริมาตรเว้นว่างไว้เติมทีหลังได้)
            </p>
            <form onSubmit={handleAddVehicle} className="grid grid-cols-1 sm:grid-cols-5 gap-2 mb-4 bg-slate-50 p-3 rounded-xl border">
              <input value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="ทะเบียนรถ *" required className="border rounded-lg px-2.5 py-1.5 text-sm bg-white" />
              <input value={vType} onChange={(e) => setVType(e.target.value)} placeholder="ประเภทรถ (เช่น 4 ล้อใหญ่)" className="border rounded-lg px-2.5 py-1.5 text-sm bg-white" />
              <input value={maxWeight} onChange={(e) => setMaxWeight(e.target.value)} type="number" step="1" placeholder="พิกัดน้ำหนัก (กก.) *" required className="border rounded-lg px-2.5 py-1.5 text-sm bg-white" />
              <input value={vNote} onChange={(e) => setVNote(e.target.value)} placeholder="หมายเหตุ" className="border rounded-lg px-2.5 py-1.5 text-sm bg-white" />
              <button type="submit" className="bg-blue-600 text-white rounded-lg py-1.5 text-xs font-semibold">+ เพิ่มรถ</button>
            </form>
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-xs text-slate-500">
                  <th className="py-2">ทะเบียน</th>
                  <th>ประเภท</th>
                  <th className="text-right">พิกัดน้ำหนัก</th>
                  <th className="pl-4">สถานะ</th>
                  <th></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {vehicles.map((v) => (
                  <tr key={v.id}>
                    <td className="py-2 font-bold">{v.plate}</td>
                    <td>{v.vehicle_type || '-'}</td>
                    <td className="text-right font-semibold text-blue-700">{Number(v.max_weight_kg).toLocaleString()} กก.</td>
                    <td className="pl-4">
                      <label className="text-xs inline-flex items-center gap-1.5">
                        <input type="checkbox" checked={v.active} onChange={(e) => toggleVehicle(v.id, e.target.checked)} />
                        พร้อมวิ่งงาน
                      </label>
                    </td>
                    <td className="text-right">
                      <button onClick={() => handleDelete('vehicles', v.id)} className="text-rose-600 text-xs">ลบ</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'stores' && (
          <div>
            <h3 className="font-bold mb-3">ร้านค้าปลายทาง</h3>
            <form onSubmit={handleAddStore} className="grid grid-cols-1 sm:grid-cols-6 gap-2 mb-4 bg-slate-50 p-3 rounded-xl border">
              <input value={sCode} onChange={(e) => setSCode(e.target.value)} placeholder="รหัสร้าน" className="border rounded-lg px-2.5 py-1.5 text-sm bg-white" />
              <input value={sName} onChange={(e) => setSName(e.target.value)} placeholder="ชื่อร้านค้า *" required className="border rounded-lg px-2.5 py-1.5 text-sm bg-white sm:col-span-2" />
              <input value={sDistrict} onChange={(e) => setSDistrict(e.target.value)} placeholder="อำเภอ/โซน" className="border rounded-lg px-2.5 py-1.5 text-sm bg-white" />
              <input value={sLat} onChange={(e) => setSLat(e.target.value)} type="number" step="any" placeholder="Lat" required className="border rounded-lg px-2.5 py-1.5 text-sm bg-white" />
              <div className="flex gap-1">
                <input value={sLng} onChange={(e) => setSLng(e.target.value)} type="number" step="any" placeholder="Lng" required className="border rounded-lg px-2.5 py-1.5 text-sm bg-white w-full" />
                <button type="submit" className="bg-blue-600 text-white rounded-lg px-3 text-xs font-semibold">บันทึก</button>
              </div>
            </form>
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b text-xs text-slate-500">
                    <th className="py-2">รหัส</th>
                    <th>ชื่อร้าน</th>
                    <th>อำเภอ</th>
                    <th>พิกัด GPS</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {stores.map((s) => (
                    <tr key={s.id}>
                      <td className="py-1.5 font-mono text-xs">{s.code || s.id}</td>
                      <td>{s.name}</td>
                      <td>{s.district || '-'}</td>
                      <td className="text-xs">{s.lat && s.lng ? `${Number(s.lat).toFixed(4)}, ${Number(s.lng).toFixed(4)}` : '-'}</td>
                      <td className="text-right">
                        <button onClick={() => handleDelete('stores', s.id)} className="text-rose-600 text-xs">ลบ</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {subTab === 'products' && (
          <div>
            <h3 className="font-bold mb-3">สินค้าแยกสาย (สำหรับแยกใบเบิก)</h3>
            <form onSubmit={handleAddProduct} className="grid grid-cols-1 sm:grid-cols-6 gap-2 mb-4 bg-slate-50 p-3 rounded-xl border">
              <input value={pSku} onChange={(e) => setPSku(e.target.value)} placeholder="รหัส SKU *" required className="border rounded-lg px-2.5 py-1.5 text-sm bg-white" />
              <input value={pName} onChange={(e) => setPName(e.target.value)} placeholder="ชื่อสินค้า *" required className="border rounded-lg px-2.5 py-1.5 text-sm bg-white sm:col-span-2" />
              <select value={pLine} onChange={(e) => setPLine(e.target.value)} className="border rounded-lg px-2.5 py-1.5 text-sm bg-white">
                {businessLines.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
              <input value={pWeight} onChange={(e) => setPWeight(e.target.value)} type="number" step="0.001" placeholder="น้ำหนัก (กก.) *" required className="border rounded-lg px-2.5 py-1.5 text-sm bg-white" />
              <button type="submit" className="bg-blue-600 text-white rounded-lg py-1.5 text-xs font-semibold">+ บันทึก</button>
            </form>
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b text-xs text-slate-500">
                    <th className="py-2">SKU</th>
                    <th>ชื่อสินค้า</th>
                    <th>สายใบเบิก</th>
                    <th className="text-right">น้ำหนัก (กก.)</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {products.map((p) => {
                    const bl = businessLines.find((b) => b.id === p.business_line_id);
                    return (
                      <tr key={p.id}>
                        <td className="py-1.5 font-mono text-xs">{p.sku || p.id}</td>
                        <td>{p.name}</td>
                        <td><span className="px-2 py-0.5 rounded bg-slate-100 text-xs">{bl?.name || p.business_line_id || '-'}</span></td>
                        <td className="text-right">{p.weight_kg}</td>
                        <td className="text-right">
                          <button onClick={() => handleDelete('products', p.id)} className="text-rose-600 text-xs">ลบ</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {subTab === 'warehouse' && (
          <div>
            <h3 className="font-bold mb-1">โกดังจุดปล่อยรถหลัก (รวมทุกสายอยู่ที่เดียวกัน)</h3>
            <p className="text-xs text-slate-500 mb-4">รถทุกคันเริ่มวิ่งออกจากพิกัดจุดเดียวนี้</p>
            <form onSubmit={handleSaveWarehouse} className="grid grid-cols-1 sm:grid-cols-4 gap-3 max-w-3xl">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">ชื่อโกดัง</label>
                <input value={whName} onChange={(e) => setWhName(e.target.value)} required className="w-full border rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Latitude</label>
                <input value={whLat} onChange={(e) => setWhLat(e.target.value)} type="number" step="any" required className="w-full border rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Longitude</label>
                <input value={whLng} onChange={(e) => setWhLng(e.target.value)} type="number" step="any" required className="w-full border rounded-lg px-3 py-2 text-sm" />
              </div>
              <div className="sm:col-span-4">
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-semibold">บันทึกพิกัดโกดัง</button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};