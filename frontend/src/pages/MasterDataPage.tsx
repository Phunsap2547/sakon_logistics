//frontend/src/pages/MasterDataPage.tsx
//หน้าที่: จัดการข้อมูลหลัก (รถขนส่งเน้นพิกัดน้ำหนัก, ร้านค้าพร้อมพิกัด GPS, สินค้าแยกสายธุรกิจ, และโกดังจุดปล่อยรถหลัก)
// frontend/src/pages/MasterDataPage.tsx
import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  PRODUCT_GROUPS,
  type Product,
  type ProductGroup,
  type Store,
  type Vehicle,
  type Warehouse,
} from '../types/database';
import {
  getPiecesPerBox,
  normalizeProductGroup,
  parseProductsMasterExcel,
  parseStoresMasterExcel,
} from '../utils/excelParser';

interface Props {
  products: Product[];
  stores: Store[];
  vehicles: Vehicle[];
  warehouses: Warehouse[];
  onUpdateProducts: (next: Product[]) => void;
  onUpdateStores: (next: Store[]) => void;
  onUpdateVehicles: (next: Vehicle[]) => void;
}

export const MasterDataPage: React.FC<Props> = ({
  products,
  stores,
  vehicles,
  warehouses,
  onUpdateProducts,
  onUpdateStores,
  onUpdateVehicles,
}) => {
  const [subTab, setSubTab] = useState<'products' | 'stores' | 'vehicles' | 'warehouses'>('products');
  const [searchText, setSearchText] = useState('');
  const [importing, setImporting] = useState(false);

  // สถานะการแบ่งหน้า (Pagination)
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(100);

  useEffect(() => {
    setCurrentPage(1);
  }, [subTab, searchText, pageSize]);

  // สถานะสำหรับเพิ่ม / แก้ไขสินค้า
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [group, setGroup] = useState<ProductGroup>('URC');
  const [weightKg, setWeightKg] = useState<number>(5);
  const [widthCm, setWidthCm] = useState<number>(25);
  const [lengthCm, setLengthCm] = useState<number>(35);
  const [heightCm, setHeightCm] = useState<number>(20);
  const [pack, setPack] = useState('1 ลัง / 12 แพ็ค (รวม 144 ชิ้น)');
  const [piecesPerBox, setPiecesPerBox] = useState<number>(144);

  // สถานะสำหรับเพิ่ม / แก้ไขรถขนส่ง (ขนาดรถ กว้าง × ยาว × สูง ซม.)
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);
  const [vPlate, setVPlate] = useState('');
  const [vName, setVName] = useState('');
  const [vMaxW, setVMaxW] = useState<number>(6000);
  const [vWidthCm, setVWidthCm] = useState<number>(0);
  const [vLengthCm, setVLengthCm] = useState<number>(0);
  const [vHeightCm, setVHeightCm] = useState<number>(0);

  // --- จัดการสินค้า ---
  const resetProductForm = () => {
    setEditingProductId(null);
    setSku('');
    setName('');
    setGroup('URC');
    setWeightKg(5);
    setWidthCm(25);
    setLengthCm(35);
    setHeightCm(20);
    setPack('1 ลัง / 12 แพ็ค (รวม 144 ชิ้น)');
    setPiecesPerBox(144);
  };

  const handleStartEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setSku(p.sku);
    setName(p.name);
    setGroup(normalizeProductGroup(p.product_group));
    setWeightKg(p.weight_kg || 0);
    setWidthCm(p.width_cm || 25);
    setLengthCm(p.length_cm || 35);
    setHeightCm(p.height_cm || 20);
    setPack(p.pack || '');
    setPiecesPerBox(getPiecesPerBox(p));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku.trim() || !name.trim()) return;

    const productPayload: Product = {
      id: editingProductId || sku.trim(),
      sku: sku.trim(),
      name: name.trim(),
      product_group: group,
      weight_kg: Number(weightKg) || 0,
      width_cm: Number(widthCm) || 0,
      length_cm: Number(lengthCm) || 0,
      height_cm: Number(heightCm) || 0,
      pack: pack.trim(),
      pieces_per_box: Number(piecesPerBox) > 0 ? Number(piecesPerBox) : 1,
    };

    if (editingProductId) {
      onUpdateProducts(
        products.map((item) => (item.id === editingProductId ? productPayload : item))
      );
    } else {
      onUpdateProducts([productPayload, ...products]);
    }

    if (supabase) {
      await supabase.from('products').upsert(productPayload, { onConflict: 'sku' });
    }
    resetProductForm();
  };

  // --- จัดการรถขนส่ง ---
  const resetVehicleForm = () => {
    setEditingVehicleId(null);
    setVPlate('');
    setVName('');
    setVMaxW(6000);
    setVWidthCm(0);
    setVLengthCm(0);
    setVHeightCm(0);
  };

  const handleStartEditVehicle = (v: Vehicle) => {
    setEditingVehicleId(v.id);
    setVPlate(v.plate);
    setVName(v.name);
    setVMaxW(v.max_weight_kg || 0);
    setVWidthCm(v.width_cm || 0);
    setVLengthCm(v.length_cm || 0);
    setVHeightCm(v.height_cm || 0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vPlate.trim()) return;

    const w = Number(vWidthCm) || 0;
    const l = Number(vLengthCm) || 0;
    const h = Number(vHeightCm) || 0;
    const calcM3 = w > 0 && l > 0 && h > 0 ? (w * l * h) / 1_000_000 : 0;

    const existing = vehicles.find((v) => v.id === editingVehicleId);
    const vehiclePayload: Vehicle = {
      id: editingVehicleId || `V-${Date.now()}`,
      plate: vPlate.trim(),
      name: vName.trim() || 'รถขนส่ง',
      max_weight_kg: Number(vMaxW) || 0,
      width_cm: w,
      length_cm: l,
      height_cm: h,
      max_volume_m3: calcM3,
      active: existing ? existing.active : true,
    };

    if (editingVehicleId) {
      onUpdateVehicles(
        vehicles.map((item) => (item.id === editingVehicleId ? vehiclePayload : item))
      );
    } else {
      onUpdateVehicles([...vehicles, vehiclePayload]);
    }

    if (supabase) {
      await supabase.from('vehicles').upsert(vehiclePayload, { onConflict: 'id' });
    }
    resetVehicleForm();
  };

  const handleToggleVehicleStatus = async (v: Vehicle) => {
    const updated = { ...v, active: !v.active };
    onUpdateVehicles(vehicles.map((item) => (item.id === v.id ? updated : item)));
    if (supabase) {
      await supabase.from('vehicles').upsert(updated, { onConflict: 'id' });
    }
  };

  // --- นำเข้า Excel ---
  const handleUploadProductsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const imported = await parseProductsMasterExcel(file);
      if (!imported.length) {
        alert('ไม่พบข้อมูลสินค้าในไฟล์ กรุณาตรวจสอบชีต "ฐานสินค้า"');
        return;
      }
      onUpdateProducts(imported);

      if (supabase) {
        for (let i = 0; i < imported.length; i += 500) {
          await supabase
            .from('products')
            .upsert(imported.slice(i, i + 500), { onConflict: 'sku' });
        }
      }
      alert(`นำเข้าฐานสินค้าสำเร็จ ${imported.length.toLocaleString()} รายการ`);
    } catch (err) {
      console.error(err);
      alert('เกิดข้อผิดพลาดในการอ่านไฟล์ฐานสินค้า');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleUploadStoresFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const imported = await parseStoresMasterExcel(file);
      if (!imported.length) {
        alert('ไม่พบข้อมูลร้านค้าในไฟล์ กรุณาตรวจสอบชีต "รหัสลูกค้า URC อัพ 26-11-2026"');
        return;
      }
      onUpdateStores(imported);

      if (supabase) {
        for (let i = 0; i < imported.length; i += 500) {
          await supabase
            .from('stores')
            .upsert(imported.slice(i, i + 500), { onConflict: 'code' });
        }
      }
      alert(`นำเข้าฐานร้านค้าสำเร็จ ${imported.length.toLocaleString()} ร้าน`);
    } catch (err) {
      console.error(err);
      alert('เกิดข้อผิดพลาดในการอ่านไฟล์ฐานร้านค้า');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  // กรองข้อมูลสินค้าและร้านค้า
  const filteredProducts = products.filter(
    (p) =>
      p.sku.toLowerCase().includes(searchText.toLowerCase()) ||
      p.name.toLowerCase().includes(searchText.toLowerCase()) ||
      normalizeProductGroup(p.product_group).includes(searchText)
  );

  const filteredStores = stores.filter(
    (s) =>
      (s.code || '').toLowerCase().includes(searchText.toLowerCase()) ||
      s.name.toLowerCase().includes(searchText.toLowerCase()) ||
      (s.district || '').toLowerCase().includes(searchText.toLowerCase())
  );

  // คำนวณหน้าปัจจุบัน
  const totalRecords = subTab === 'products' ? filteredProducts.length : filteredStores.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * pageSize;

  const pagedProducts = filteredProducts.slice(startIndex, startIndex + pageSize);
  const pagedStores = filteredStores.slice(startIndex, startIndex + pageSize);

  // แถบควบคุม Pagination ด้านล่างตาราง (สไตล์ Supabase)
  const renderPaginationBar = () => (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-700 rounded-b-xl">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed font-bold"
          title="หน้าก่อนหน้า"
        >
          ←
        </button>

        <div className="flex items-center gap-1.5">
          <span>Page</span>
          <input
            type="number"
            min={1}
            max={totalPages}
            value={safePage}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              if (!isNaN(val)) {
                setCurrentPage(Math.min(Math.max(1, val), totalPages));
              }
            }}
            className="w-14 text-center rounded-lg border border-slate-300 bg-white py-1 font-semibold"
          />
          <span>of {totalPages.toLocaleString()}</span>
        </div>

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed font-bold"
          title="หน้าถัดไป"
        >
          →
        </button>

        <select
          value={pageSize}
          onChange={(e) => setPageSize(Number(e.target.value))}
          className="ml-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold cursor-pointer"
        >
          <option value={100}>100 rows</option>
          <option value={500}>500 rows</option>
          <option value={1000}>1000 rows</option>
        </select>

        <span className="ml-2 text-slate-500 font-medium">
          {totalRecords.toLocaleString()} records (แสดงแถวที่{' '}
          {totalRecords === 0 ? 0 : (startIndex + 1).toLocaleString()} –{' '}
          {Math.min(startIndex + pageSize, totalRecords).toLocaleString()})
        </span>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* แถบนำเข้าไฟล์ Excel หลัก */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">นำเข้าฐานข้อมูลหลักจาก Excel</h2>
          <p className="text-xs text-slate-500">
            อัปโหลดไฟล์ <b>ระบบคำนวณน้ำหนักรถ.xlsx</b> (ฐานสินค้า) และ{' '}
            <b>รหัสร้านค้า URC อัพ 26-11-2026.xlsx</b> (ฐานร้านค้าพร้อม GPS)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm">
            {importing ? 'กำลังนำเข้า...' : '1. นำเข้า Excel ฐานสินค้า'}
            <input
              type="file"
              accept=".xlsx,.xls"
              disabled={importing}
              className="hidden"
              onChange={handleUploadProductsFile}
            />
          </label>

          <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm">
            {importing ? 'กำลังนำเข้า...' : '2. นำเข้า Excel รหัสร้านค้า'}
            <input
              type="file"
              accept=".xlsx,.xls"
              disabled={importing}
              className="hidden"
              onChange={handleUploadStoresFile}
            />
          </label>
        </div>
      </div>

      {/* ปุ่มสลับแท็บย่อย */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => {
            setSubTab('products');
            setSearchText('');
          }}
          className={`px-4 py-2 rounded-xl text-xs font-semibold ${
            subTab === 'products' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          สินค้า & กลุ่มสินค้า ({products.length.toLocaleString()})
        </button>
        <button
          onClick={() => {
            setSubTab('stores');
            setSearchText('');
          }}
          className={`px-4 py-2 rounded-xl text-xs font-semibold ${
            subTab === 'stores' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          ร้านค้า ({stores.length.toLocaleString()})
        </button>
        <button
          onClick={() => setSubTab('vehicles')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold ${
            subTab === 'vehicles' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          รถขนส่ง ({vehicles.length})
        </button>
        <button
          onClick={() => setSubTab('warehouses')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold ${
            subTab === 'warehouses' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          โกดัง ({warehouses.length})
        </button>
      </div>

      {/* เนื้อหาแต่ละแท็บ */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        {/* แท็บที่ 1: สินค้า & กลุ่มสินค้า */}
        {subTab === 'products' && (
          <div className="space-y-4">
            <form
              onSubmit={handleSaveProduct}
              className={`p-4 rounded-2xl border transition-colors space-y-3 ${
                editingProductId
                  ? 'bg-blue-50/40 border-blue-300'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingProductId ? `แก้ไขสินค้า: ${name}` : '+ เพิ่มรายการสินค้าใหม่'}
                </h3>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-xs font-semibold text-slate-500 hover:text-rose-600"
                  >
                    ยกเลิกแก้ไข
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    รหัส SKU
                  </label>
                  <input
                    required
                    placeholder="เช่น AD107"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white font-mono"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    ชื่อสินค้า
                  </label>
                  <input
                    required
                    placeholder="ระบุชื่อสินค้า..."
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    กลุ่มสินค้า
                  </label>
                  <select
                    value={group}
                    onChange={(e) => setGroup(e.target.value as ProductGroup)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white font-semibold"
                  >
                    {PRODUCT_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    น้ำหนัก (กก./ลัง)
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    จำนวนชิ้น/ลัง
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={piecesPerBox}
                    onChange={(e) => setPiecesPerBox(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    ขนาดกล่อง กว้าง * ยาว * สูง (ซม.)
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="number"
                      step="0.1"
                      placeholder="กว้าง"
                      value={widthCm}
                      onChange={(e) => setWidthCm(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white"
                    />
                    <input
                      type="number"
                      step="0.1"
                      placeholder="ยาว"
                      value={lengthCm}
                      onChange={(e) => setLengthCm(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white"
                    />
                    <input
                      type="number"
                      step="0.1"
                      placeholder="สูง"
                      value={heightCm}
                      onChange={(e) => setHeightCm(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white"
                    />
                  </div>
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    รายละเอียดการบรรจุ (Pack)
                  </label>
                  <input
                    placeholder="เช่น 1 ลัง / 12 แพ็ค (รวม 144 ชิ้น)"
                    value={pack}
                    onChange={(e) => setPack(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  />
                </div>

                <div className="sm:col-span-3 flex items-end">
                  <button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl py-2 px-4 shadow-sm"
                  >
                    {editingProductId ? 'บันทึกการแก้ไขสินค้า' : '+ เพิ่มสินค้า'}
                  </button>
                </div>
              </div>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                placeholder="ค้นหารหัส SKU / ชื่อสินค้า / กลุ่ม..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs w-72"
              />
              <span className="text-xs text-slate-500">
                พบทั้งหมด {filteredProducts.length.toLocaleString()} รายการ
              </span>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto max-h-[550px]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-600 font-semibold sticky top-0 z-10">
                    <tr>
                      <th className="py-2.5 px-3 w-12 text-center">#</th>
                      <th className="py-2.5 px-3">SKU</th>
                      <th className="py-2.5 px-3">ชื่อสินค้า</th>
                      <th className="py-2.5 px-3">กลุ่มสินค้า</th>
                      <th className="py-2.5 px-3 text-right">น้ำหนัก</th>
                      <th className="py-2.5 px-3 text-center">ขนาดกล่อง (ซม.)</th>
                      <th className="py-2.5 px-3">บรรจุ (ชิ้น/ลัง)</th>
                      <th className="py-2.5 px-3 text-center w-28">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedProducts.map((p, idx) => {
                      const isEditing = editingProductId === p.id;
                      return (
                        <tr
                          key={p.id}
                          className={isEditing ? 'bg-blue-50/70' : 'hover:bg-slate-50'}
                        >
                          <td className="py-2.5 px-3 text-center text-slate-400 font-mono">
                            {startIndex + idx + 1}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-700">{p.sku}</td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{p.name}</td>
                          <td className="py-2.5 px-3">
                            <select
                              value={normalizeProductGroup(p.product_group)}
                              onChange={(e) => {
                                const nextGroup = e.target.value as ProductGroup;
                                onUpdateProducts(
                                  products.map((item) =>
                                    item.id === p.id ? { ...item, product_group: nextGroup } : item
                                  )
                                );
                              }}
                              className="rounded-lg border border-slate-300 px-2 py-0.5 font-semibold bg-white"
                            >
                              {PRODUCT_GROUPS.map((g) => (
                                <option key={g} value={g}>
                                  {g}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-blue-700">
                            {Number(p.weight_kg || 0).toFixed(2)} กก.
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-slate-600">
                            {p.width_cm || 0} × {p.length_cm || 0} × {p.height_cm || 0}
                          </td>
                          <td className="py-2.5 px-3 text-slate-500">
                            {p.pack} ({getPiecesPerBox(p)} หน่วย/ลัง)
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleStartEditProduct(p)}
                                className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold"
                              >
                                แก้ไข
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingProductId === p.id) resetProductForm();
                                  onUpdateProducts(products.filter((x) => x.id !== p.id));
                                }}
                                className="text-rose-600 hover:text-rose-800 font-semibold"
                              >
                                ลบ
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {renderPaginationBar()}
            </div>
          </div>
        )}

        {/* แท็บที่ 2: ร้านค้า */}
        {subTab === 'stores' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                placeholder="ค้นหารหัสร้าน / ชื่อร้าน / อำเภอ..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs w-72"
              />
              <span className="text-xs text-slate-500">
                พบทั้งหมด {filteredStores.length.toLocaleString()} ร้าน
              </span>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto max-h-[550px]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-600 font-semibold sticky top-0 z-10">
                    <tr>
                      <th className="py-2 px-3 w-12 text-center">#</th>
                      <th className="py-2 px-3">รหัสร้าน</th>
                      <th className="py-2 px-3">ชื่อร้านค้า</th>
                      <th className="py-2 px-3">พื้นที่ / อำเภอ</th>
                      <th className="py-2 px-3 text-right">พิกัด GPS (Lat, Lng)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedStores.map((s, idx) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-2 px-3 text-center text-slate-400 font-mono">
                          {startIndex + idx + 1}
                        </td>
                        <td className="py-2 px-3 font-mono text-blue-700">{s.code || s.id}</td>
                        <td className="py-2 px-3 font-medium">{s.name}</td>
                        <td className="py-2 px-3 text-slate-500">{s.district}</td>
                        <td className="py-2 px-3 text-right font-mono text-slate-600">
                          {s.lat.toFixed(5)}, {s.lng.toFixed(5)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {renderPaginationBar()}
            </div>
          </div>
        )}

        {/* แท็บที่ 3: รถขนส่ง (ขนาดรถ กว้าง × ยาว × สูง ซม.) */}
        {subTab === 'vehicles' && (
          <div className="space-y-5">
            <form
              onSubmit={handleSaveVehicle}
              className={`p-5 rounded-2xl border transition-colors space-y-4 ${
                editingVehicleId
                  ? 'bg-blue-50/40 border-blue-300'
                  : 'bg-slate-50/60 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingVehicleId ? `แก้ไขข้อมูลรถ: ${vPlate}` : 'เพิ่มรถขนส่งใหม่'}
                </h3>
                {editingVehicleId && (
                  <button
                    type="button"
                    onClick={resetVehicleForm}
                    className="text-xs font-semibold text-slate-500 hover:text-rose-600"
                  >
                    ยกเลิกแก้ไข
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                    ทะเบียนรถ
                  </label>
                  <input
                    required
                    placeholder="ผก-1234 สกลนคร"
                    value={vPlate}
                    onChange={(e) => setVPlate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                    ประเภทรถ / ชื่อเรียก
                  </label>
                  <input
                    placeholder="รถกระบะตู้ทึบ / 6 ล้อใหญ่"
                    value={vName}
                    onChange={(e) => setVName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                    รับน้ำหนักสูงสุด (กก.)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="6000"
                    value={vMaxW || ''}
                    onChange={(e) => setVMaxW(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  />
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                    ขนาดของรถ กว้าง × ยาว × สูง (ซม.) — 0 = ไม่จำกัด
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      min={0}
                      placeholder="กว้าง (ซม.)"
                      value={vWidthCm || ''}
                      onChange={(e) => setVWidthCm(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="ยาว (ซม.)"
                      value={vLengthCm || ''}
                      onChange={(e) => setVLengthCm(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="สูง (ซม.)"
                      value={vHeightCm || ''}
                      onChange={(e) => setVHeightCm(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-5 py-2.5 text-xs shadow-sm"
                >
                  {editingVehicleId ? 'บันทึกการแก้ไขรถขนส่ง' : '+ เพิ่มรถขนส่ง'}
                </button>
              </div>
            </form>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3 px-4">ทะเบียนรถ</th>
                    <th className="py-3 px-4">ประเภทรถ</th>
                    <th className="py-3 px-4 text-right">พิกัดน้ำหนัก</th>
                    <th className="py-3 px-4 text-center">ขนาดของรถ (ซม.)</th>
                    <th className="py-3 px-4 text-center">สถานะ</th>
                    <th className="py-3 px-4 text-center w-28">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {vehicles.map((v) => {
                    const hasDim =
                      (v.width_cm || 0) > 0 &&
                      (v.length_cm || 0) > 0 &&
                      (v.height_cm || 0) > 0;
                    const isEditing = editingVehicleId === v.id;
                    return (
                      <tr
                        key={v.id}
                        className={isEditing ? 'bg-blue-50/70' : 'hover:bg-slate-50'}
                      >
                        <td className="py-3 px-4 font-bold text-slate-900">{v.plate}</td>
                        <td className="py-3 px-4 text-slate-700">{v.name}</td>
                        <td className="py-3 px-4 text-right font-bold text-blue-700">
                          {Number(v.max_weight_kg || 0).toLocaleString()} กก.
                        </td>
                        <td className="py-3 px-4 text-center font-semibold text-emerald-700 font-mono">
                          {hasDim
                            ? `${v.width_cm} × ${v.length_cm} × ${v.height_cm} ซม.`
                            : 'ไม่ระบุขนาด'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleVehicleStatus(v)}
                            className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
                              v.active
                                ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                            }`}
                          >
                            {v.active ? 'พร้อมใช้งาน' : 'ปิดใช้งาน'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleStartEditVehicle(v)}
                              className="text-blue-600 hover:text-blue-800 font-semibold"
                            >
                              แก้ไข
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingVehicleId === v.id) resetVehicleForm();
                                onUpdateVehicles(vehicles.filter((x) => x.id !== v.id));
                              }}
                              className="text-rose-600 hover:text-rose-800 font-semibold"
                            >
                              ลบ
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* แท็บที่ 4: โกดัง */}
        {subTab === 'warehouses' && (
          <div className="text-xs text-slate-600 space-y-1">
            {warehouses.map((w) => (
              <div key={w.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="font-bold text-slate-900">{w.name}</div>
                <div>
                  ที่อยู่: {w.address} • พิกัด: {w.lat}, {w.lng}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};