// //frontend/src/pages/MasterDataPage.tsx
// //หน้าที่: จัดการข้อมูลหลัก (รถขนส่งเน้นพิกัดน้ำหนัก, ร้านค้าพร้อมพิกัด GPS, สินค้าแยกสายธุรกิจ, และโกดังจุดปล่อยรถหลัก)
// // frontend/src/pages/MasterDataPage.tsx
// import React, { useEffect, useState } from 'react';
// import { supabase } from '../lib/supabase';
// import {
//   PRODUCT_GROUPS,
//   type Product,
//   type ProductGroup,
//   type Store,
//   type Vehicle,
//   type Warehouse,
// } from '../types/database';
// import {
//   getPiecesPerBox,
//   normalizeProductGroup,
//   parseProductsMasterExcel,
//   parseStoresMasterExcel,
// } from '../utils/excelParser';

// interface Props {
//   products: Product[];
//   stores: Store[];
//   vehicles: Vehicle[];
//   warehouses: Warehouse[];
//   onUpdateProducts: (next: Product[]) => void;
//   onUpdateStores: (next: Store[]) => void;
//   onUpdateVehicles: (next: Vehicle[]) => void;
// }

// export const MasterDataPage: React.FC<Props> = ({
//   products,
//   stores,
//   vehicles,
//   warehouses,
//   onUpdateProducts,
//   onUpdateStores,
//   onUpdateVehicles,
// }) => {
//   const [subTab, setSubTab] = useState<'products' | 'stores' | 'vehicles' | 'warehouses'>('products');
//   const [searchText, setSearchText] = useState('');
//   const [importing, setImporting] = useState(false);

//   // สถานะการแบ่งหน้า (Pagination)
//   const [currentPage, setCurrentPage] = useState<number>(1);
//   const [pageSize, setPageSize] = useState<number>(100);

//   useEffect(() => {
//     setCurrentPage(1);
//   }, [subTab, searchText, pageSize]);

//   // สถานะสำหรับเพิ่ม / แก้ไขสินค้า
//   const [editingProductId, setEditingProductId] = useState<string | null>(null);
//   const [sku, setSku] = useState('');
//   const [name, setName] = useState('');
//   const [group, setGroup] = useState<ProductGroup>('URC');
//   const [weightKg, setWeightKg] = useState<number>(5);
//   const [widthCm, setWidthCm] = useState<number>(25);
//   const [lengthCm, setLengthCm] = useState<number>(35);
//   const [heightCm, setHeightCm] = useState<number>(20);
//   const [pack, setPack] = useState('1 ลัง / 12 แพ็ค (รวม 144 ชิ้น)');
//   const [piecesPerBox, setPiecesPerBox] = useState<number>(144);

//   // สถานะสำหรับเพิ่ม / แก้ไขรถขนส่ง (ขนาดรถ กว้าง × ยาว × สูง ซม.)
//   const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);
//   const [vPlate, setVPlate] = useState('');
//   const [vName, setVName] = useState('');
//   const [vMaxW, setVMaxW] = useState<number>(6000);
//   const [vWidthCm, setVWidthCm] = useState<number>(0);
//   const [vLengthCm, setVLengthCm] = useState<number>(0);
//   const [vHeightCm, setVHeightCm] = useState<number>(0);

//   // --- จัดการสินค้า ---
//   const resetProductForm = () => {
//     setEditingProductId(null);
//     setSku('');
//     setName('');
//     setGroup('URC');
//     setWeightKg(5);
//     setWidthCm(25);
//     setLengthCm(35);
//     setHeightCm(20);
//     setPack('1 ลัง / 12 แพ็ค (รวม 144 ชิ้น)');
//     setPiecesPerBox(144);
//   };

//   const handleStartEditProduct = (p: Product) => {
//     setEditingProductId(p.id);
//     setSku(p.sku);
//     setName(p.name);
//     setGroup(normalizeProductGroup(p.product_group));
//     setWeightKg(p.weight_kg || 0);
//     setWidthCm(p.width_cm || 25);
//     setLengthCm(p.length_cm || 35);
//     setHeightCm(p.height_cm || 20);
//     setPack(p.pack || '');
//     setPiecesPerBox(getPiecesPerBox(p));
//     window.scrollTo({ top: 0, behavior: 'smooth' });
//   };

//   const handleSaveProduct = async (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!sku.trim() || !name.trim()) return;

//     const productPayload: Product = {
//       id: editingProductId || sku.trim(),
//       sku: sku.trim(),
//       name: name.trim(),
//       product_group: group,
//       weight_kg: Number(weightKg) || 0,
//       width_cm: Number(widthCm) || 0,
//       length_cm: Number(lengthCm) || 0,
//       height_cm: Number(heightCm) || 0,
//       pack: pack.trim(),
//       pieces_per_box: Number(piecesPerBox) > 0 ? Number(piecesPerBox) : 1,
//     };

//     if (editingProductId) {
//       onUpdateProducts(
//         products.map((item) => (item.id === editingProductId ? productPayload : item))
//       );
//     } else {
//       onUpdateProducts([productPayload, ...products]);
//     }

//     if (supabase) {
//       await supabase.from('products').upsert(productPayload, { onConflict: 'sku' });
//     }
//     resetProductForm();
//   };

//   // --- จัดการรถขนส่ง ---
//   const resetVehicleForm = () => {
//     setEditingVehicleId(null);
//     setVPlate('');
//     setVName('');
//     setVMaxW(6000);
//     setVWidthCm(0);
//     setVLengthCm(0);
//     setVHeightCm(0);
//   };

//   const handleStartEditVehicle = (v: Vehicle) => {
//     setEditingVehicleId(v.id);
//     setVPlate(v.plate);
//     setVName(v.name);
//     setVMaxW(v.max_weight_kg || 0);
//     setVWidthCm(v.width_cm || 0);
//     setVLengthCm(v.length_cm || 0);
//     setVHeightCm(v.height_cm || 0);
//     window.scrollTo({ top: 0, behavior: 'smooth' });
//   };

//   const handleSaveVehicle = async (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!vPlate.trim()) return;

//     const w = Number(vWidthCm) || 0;
//     const l = Number(vLengthCm) || 0;
//     const h = Number(vHeightCm) || 0;
//     const calcM3 = w > 0 && l > 0 && h > 0 ? (w * l * h) / 1_000_000 : 0;

//     const existing = vehicles.find((v) => v.id === editingVehicleId);
//     const vehiclePayload: Vehicle = {
//       id: editingVehicleId || `V-${Date.now()}`,
//       plate: vPlate.trim(),
//       name: vName.trim() || 'รถขนส่ง',
//       max_weight_kg: Number(vMaxW) || 0,
//       width_cm: w,
//       length_cm: l,
//       height_cm: h,
//       max_volume_m3: calcM3,
//       active: existing ? existing.active : true,
//     };

//     if (editingVehicleId) {
//       onUpdateVehicles(
//         vehicles.map((item) => (item.id === editingVehicleId ? vehiclePayload : item))
//       );
//     } else {
//       onUpdateVehicles([...vehicles, vehiclePayload]);
//     }

//     if (supabase) {
//       await supabase.from('vehicles').upsert(vehiclePayload, { onConflict: 'id' });
//     }
//     resetVehicleForm();
//   };

//   const handleToggleVehicleStatus = async (v: Vehicle) => {
//     const updated = { ...v, active: !v.active };
//     onUpdateVehicles(vehicles.map((item) => (item.id === v.id ? updated : item)));
//     if (supabase) {
//       await supabase.from('vehicles').upsert(updated, { onConflict: 'id' });
//     }
//   };

//   // --- นำเข้า Excel ---
//   const handleUploadProductsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
//     const file = e.target.files?.[0];
//     if (!file) return;
//     setImporting(true);
//     try {
//       const imported = await parseProductsMasterExcel(file);
//       if (!imported.length) {
//         alert('ไม่พบข้อมูลสินค้าในไฟล์ กรุณาตรวจสอบชีต "ฐานสินค้า"');
//         return;
//       }
//       onUpdateProducts(imported);

//       if (supabase) {
//         for (let i = 0; i < imported.length; i += 500) {
//           await supabase
//             .from('products')
//             .upsert(imported.slice(i, i + 500), { onConflict: 'sku' });
//         }
//       }
//       alert(`นำเข้าฐานสินค้าสำเร็จ ${imported.length.toLocaleString()} รายการ`);
//     } catch (err) {
//       console.error(err);
//       alert('เกิดข้อผิดพลาดในการอ่านไฟล์ฐานสินค้า');
//     } finally {
//       setImporting(false);
//       e.target.value = '';
//     }
//   };

//   const handleUploadStoresFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
//     const file = e.target.files?.[0];
//     if (!file) return;
//     setImporting(true);
//     try {
//       const imported = await parseStoresMasterExcel(file);
//       if (!imported.length) {
//         alert('ไม่พบข้อมูลร้านค้าในไฟล์ กรุณาตรวจสอบชีต "รหัสลูกค้า URC อัพ 26-11-2026"');
//         return;
//       }
//       onUpdateStores(imported);

//       if (supabase) {
//         for (let i = 0; i < imported.length; i += 500) {
//           await supabase
//             .from('stores')
//             .upsert(imported.slice(i, i + 500), { onConflict: 'code' });
//         }
//       }
//       alert(`นำเข้าฐานร้านค้าสำเร็จ ${imported.length.toLocaleString()} ร้าน`);
//     } catch (err) {
//       console.error(err);
//       alert('เกิดข้อผิดพลาดในการอ่านไฟล์ฐานร้านค้า');
//     } finally {
//       setImporting(false);
//       e.target.value = '';
//     }
//   };

//   // กรองข้อมูลสินค้าและร้านค้า
//   const filteredProducts = products.filter(
//     (p) =>
//       p.sku.toLowerCase().includes(searchText.toLowerCase()) ||
//       p.name.toLowerCase().includes(searchText.toLowerCase()) ||
//       normalizeProductGroup(p.product_group).includes(searchText)
//   );

//   const filteredStores = stores.filter(
//     (s) =>
//       (s.code || '').toLowerCase().includes(searchText.toLowerCase()) ||
//       s.name.toLowerCase().includes(searchText.toLowerCase()) ||
//       (s.district || '').toLowerCase().includes(searchText.toLowerCase())
//   );

//   // คำนวณหน้าปัจจุบัน
//   const totalRecords = subTab === 'products' ? filteredProducts.length : filteredStores.length;
//   const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
//   const safePage = Math.min(Math.max(1, currentPage), totalPages);
//   const startIndex = (safePage - 1) * pageSize;

//   const pagedProducts = filteredProducts.slice(startIndex, startIndex + pageSize);
//   const pagedStores = filteredStores.slice(startIndex, startIndex + pageSize);

//   // แถบควบคุม Pagination ด้านล่างตาราง (สไตล์ Supabase)
//   const renderPaginationBar = () => (
//     <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-700 rounded-b-xl">
//       <div className="flex flex-wrap items-center gap-2">
//         <button
//           type="button"
//           disabled={safePage <= 1}
//           onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
//           className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed font-bold"
//           title="หน้าก่อนหน้า"
//         >
//           ←
//         </button>

//         <div className="flex items-center gap-1.5">
//           <span>Page</span>
//           <input
//             type="number"
//             min={1}
//             max={totalPages}
//             value={safePage}
//             onChange={(e) => {
//               const val = parseInt(e.target.value, 10);
//               if (!isNaN(val)) {
//                 setCurrentPage(Math.min(Math.max(1, val), totalPages));
//               }
//             }}
//             className="w-14 text-center rounded-lg border border-slate-300 bg-white py-1 font-semibold"
//           />
//           <span>of {totalPages.toLocaleString()}</span>
//         </div>

//         <button
//           type="button"
//           disabled={safePage >= totalPages}
//           onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
//           className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed font-bold"
//           title="หน้าถัดไป"
//         >
//           →
//         </button>

//         <select
//           value={pageSize}
//           onChange={(e) => setPageSize(Number(e.target.value))}
//           className="ml-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold cursor-pointer"
//         >
//           <option value={100}>100 rows</option>
//           <option value={500}>500 rows</option>
//           <option value={1000}>1000 rows</option>
//         </select>

//         <span className="ml-2 text-slate-500 font-medium">
//           {totalRecords.toLocaleString()} records (แสดงแถวที่{' '}
//           {totalRecords === 0 ? 0 : (startIndex + 1).toLocaleString()} –{' '}
//           {Math.min(startIndex + pageSize, totalRecords).toLocaleString()})
//         </span>
//       </div>
//     </div>
//   );

//   return (
//     <div className="space-y-4">
//       {/* แถบนำเข้าไฟล์ Excel หลัก */}
//       <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
//         <div>
//           <h2 className="text-sm font-bold text-slate-900">นำเข้าฐานข้อมูลหลักจาก Excel</h2>
//           <p className="text-xs text-slate-500">
//             อัปโหลดไฟล์ <b>ระบบคำนวณน้ำหนักรถ.xlsx</b> (ฐานสินค้า) และ{' '}
//             <b>รหัสร้านค้า URC อัพ 26-11-2026.xlsx</b> (ฐานร้านค้าพร้อม GPS)
//           </p>
//         </div>

//         <div className="flex flex-wrap items-center gap-2">
//           <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm">
//             {importing ? 'กำลังนำเข้า...' : '1. นำเข้า Excel ฐานสินค้า'}
//             <input
//               type="file"
//               accept=".xlsx,.xls"
//               disabled={importing}
//               className="hidden"
//               onChange={handleUploadProductsFile}
//             />
//           </label>

//           <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm">
//             {importing ? 'กำลังนำเข้า...' : '2. นำเข้า Excel รหัสร้านค้า'}
//             <input
//               type="file"
//               accept=".xlsx,.xls"
//               disabled={importing}
//               className="hidden"
//               onChange={handleUploadStoresFile}
//             />
//           </label>
//         </div>
//       </div>

//       {/* ปุ่มสลับแท็บย่อย */}
//       <div className="flex flex-wrap gap-2">
//         <button
//           onClick={() => {
//             setSubTab('products');
//             setSearchText('');
//           }}
//           className={`px-4 py-2 rounded-xl text-xs font-semibold ${
//             subTab === 'products' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
//           }`}
//         >
//           สินค้า & กลุ่มสินค้า ({products.length.toLocaleString()})
//         </button>
//         <button
//           onClick={() => {
//             setSubTab('stores');
//             setSearchText('');
//           }}
//           className={`px-4 py-2 rounded-xl text-xs font-semibold ${
//             subTab === 'stores' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
//           }`}
//         >
//           ร้านค้า ({stores.length.toLocaleString()})
//         </button>
//         <button
//           onClick={() => setSubTab('vehicles')}
//           className={`px-4 py-2 rounded-xl text-xs font-semibold ${
//             subTab === 'vehicles' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
//           }`}
//         >
//           รถขนส่ง ({vehicles.length})
//         </button>
//         <button
//           onClick={() => setSubTab('warehouses')}
//           className={`px-4 py-2 rounded-xl text-xs font-semibold ${
//             subTab === 'warehouses' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
//           }`}
//         >
//           โกดัง ({warehouses.length})
//         </button>
//       </div>

//       {/* เนื้อหาแต่ละแท็บ */}
//       <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
//         {/* แท็บที่ 1: สินค้า & กลุ่มสินค้า */}
//         {subTab === 'products' && (
//           <div className="space-y-4">
//             <form
//               onSubmit={handleSaveProduct}
//               className={`p-4 rounded-2xl border transition-colors space-y-3 ${
//                 editingProductId
//                   ? 'bg-blue-50/40 border-blue-300'
//                   : 'bg-slate-50 border-slate-200'
//               }`}
//             >
//               <div className="flex items-center justify-between">
//                 <h3 className="text-sm font-bold text-slate-900">
//                   {editingProductId ? `แก้ไขสินค้า: ${name}` : '+ เพิ่มรายการสินค้าใหม่'}
//                 </h3>
//                 {editingProductId && (
//                   <button
//                     type="button"
//                     onClick={resetProductForm}
//                     className="text-xs font-semibold text-slate-500 hover:text-rose-600"
//                   >
//                     ยกเลิกแก้ไข
//                   </button>
//                 )}
//               </div>

//               <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
//                 <div className="sm:col-span-2">
//                   <label className="block text-[11px] font-semibold text-slate-600 mb-1">
//                     รหัส SKU
//                   </label>
//                   <input
//                     required
//                     placeholder="เช่น AD107"
//                     value={sku}
//                     onChange={(e) => setSku(e.target.value)}
//                     className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white font-mono"
//                   />
//                 </div>

//                 <div className="sm:col-span-4">
//                   <label className="block text-[11px] font-semibold text-slate-600 mb-1">
//                     ชื่อสินค้า
//                   </label>
//                   <input
//                     required
//                     placeholder="ระบุชื่อสินค้า..."
//                     value={name}
//                     onChange={(e) => setName(e.target.value)}
//                     className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
//                   />
//                 </div>

//                 <div className="sm:col-span-2">
//                   <label className="block text-[11px] font-semibold text-slate-600 mb-1">
//                     กลุ่มสินค้า
//                   </label>
//                   <select
//                     value={group}
//                     onChange={(e) => setGroup(e.target.value as ProductGroup)}
//                     className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white font-semibold"
//                   >
//                     {PRODUCT_GROUPS.map((g) => (
//                       <option key={g} value={g}>
//                         {g}
//                       </option>
//                     ))}
//                   </select>
//                 </div>

//                 <div className="sm:col-span-2">
//                   <label className="block text-[11px] font-semibold text-slate-600 mb-1">
//                     น้ำหนัก (กก./ลัง)
//                   </label>
//                   <input
//                     type="number"
//                     step="0.001"
//                     value={weightKg}
//                     onChange={(e) => setWeightKg(Number(e.target.value))}
//                     className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
//                   />
//                 </div>

//                 <div className="sm:col-span-2">
//                   <label className="block text-[11px] font-semibold text-slate-600 mb-1">
//                     จำนวนชิ้น/ลัง
//                   </label>
//                   <input
//                     type="number"
//                     min={1}
//                     value={piecesPerBox}
//                     onChange={(e) => setPiecesPerBox(Number(e.target.value))}
//                     className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
//                   />
//                 </div>

//                 <div className="sm:col-span-4">
//                   <label className="block text-[11px] font-semibold text-slate-600 mb-1">
//                     ขนาดกล่อง กว้าง * ยาว * สูง (ซม.)
//                   </label>
//                   <div className="grid grid-cols-3 gap-1.5">
//                     <input
//                       type="number"
//                       step="0.1"
//                       placeholder="กว้าง"
//                       value={widthCm}
//                       onChange={(e) => setWidthCm(Number(e.target.value))}
//                       className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white"
//                     />
//                     <input
//                       type="number"
//                       step="0.1"
//                       placeholder="ยาว"
//                       value={lengthCm}
//                       onChange={(e) => setLengthCm(Number(e.target.value))}
//                       className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white"
//                     />
//                     <input
//                       type="number"
//                       step="0.1"
//                       placeholder="สูง"
//                       value={heightCm}
//                       onChange={(e) => setHeightCm(Number(e.target.value))}
//                       className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white"
//                     />
//                   </div>
//                 </div>

//                 <div className="sm:col-span-5">
//                   <label className="block text-[11px] font-semibold text-slate-600 mb-1">
//                     รายละเอียดการบรรจุ (Pack)
//                   </label>
//                   <input
//                     placeholder="เช่น 1 ลัง / 12 แพ็ค (รวม 144 ชิ้น)"
//                     value={pack}
//                     onChange={(e) => setPack(e.target.value)}
//                     className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
//                   />
//                 </div>

//                 <div className="sm:col-span-3 flex items-end">
//                   <button
//                     type="submit"
//                     className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl py-2 px-4 shadow-sm"
//                   >
//                     {editingProductId ? 'บันทึกการแก้ไขสินค้า' : '+ เพิ่มสินค้า'}
//                   </button>
//                 </div>
//               </div>
//             </form>

//             <div className="flex flex-wrap items-center justify-between gap-3">
//               <input
//                 type="search"
//                 placeholder="ค้นหารหัส SKU / ชื่อสินค้า / กลุ่ม..."
//                 value={searchText}
//                 onChange={(e) => setSearchText(e.target.value)}
//                 className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs w-72"
//               />
//               <span className="text-xs text-slate-500">
//                 พบทั้งหมด {filteredProducts.length.toLocaleString()} รายการ
//               </span>
//             </div>

//             <div className="border border-slate-200 rounded-xl overflow-hidden">
//               <div className="overflow-x-auto max-h-[550px]">
//                 <table className="w-full text-left text-xs">
//                   <thead className="bg-slate-100 text-slate-600 font-semibold sticky top-0 z-10">
//                     <tr>
//                       <th className="py-2.5 px-3 w-12 text-center">#</th>
//                       <th className="py-2.5 px-3">SKU</th>
//                       <th className="py-2.5 px-3">ชื่อสินค้า</th>
//                       <th className="py-2.5 px-3">กลุ่มสินค้า</th>
//                       <th className="py-2.5 px-3 text-right">น้ำหนัก</th>
//                       <th className="py-2.5 px-3 text-center">ขนาดกล่อง (ซม.)</th>
//                       <th className="py-2.5 px-3">บรรจุ (ชิ้น/ลัง)</th>
//                       <th className="py-2.5 px-3 text-center w-28">จัดการ</th>
//                     </tr>
//                   </thead>
//                   <tbody className="divide-y divide-slate-100">
//                     {pagedProducts.map((p, idx) => {
//                       const isEditing = editingProductId === p.id;
//                       return (
//                         <tr
//                           key={p.id}
//                           className={isEditing ? 'bg-blue-50/70' : 'hover:bg-slate-50'}
//                         >
//                           <td className="py-2.5 px-3 text-center text-slate-400 font-mono">
//                             {startIndex + idx + 1}
//                           </td>
//                           <td className="py-2.5 px-3 font-mono text-slate-700">{p.sku}</td>
//                           <td className="py-2.5 px-3 font-semibold text-slate-900">{p.name}</td>
//                           <td className="py-2.5 px-3">
//                             <select
//                               value={normalizeProductGroup(p.product_group)}
//                               onChange={(e) => {
//                                 const nextGroup = e.target.value as ProductGroup;
//                                 onUpdateProducts(
//                                   products.map((item) =>
//                                     item.id === p.id ? { ...item, product_group: nextGroup } : item
//                                   )
//                                 );
//                               }}
//                               className="rounded-lg border border-slate-300 px-2 py-0.5 font-semibold bg-white"
//                             >
//                               {PRODUCT_GROUPS.map((g) => (
//                                 <option key={g} value={g}>
//                                   {g}
//                                 </option>
//                               ))}
//                             </select>
//                           </td>
//                           <td className="py-2.5 px-3 text-right font-bold text-blue-700">
//                             {Number(p.weight_kg || 0).toFixed(2)} กก.
//                           </td>
//                           <td className="py-2.5 px-3 text-center font-mono text-slate-600">
//                             {p.width_cm || 0} × {p.length_cm || 0} × {p.height_cm || 0}
//                           </td>
//                           <td className="py-2.5 px-3 text-slate-500">
//                             {p.pack} ({getPiecesPerBox(p)} หน่วย/ลัง)
//                           </td>
//                           <td className="py-2.5 px-3 text-center">
//                             <div className="inline-flex items-center gap-2">
//                               <button
//                                 type="button"
//                                 onClick={() => handleStartEditProduct(p)}
//                                 className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold"
//                               >
//                                 แก้ไข
//                               </button>
//                               <button
//                                 type="button"
//                                 onClick={() => {
//                                   if (editingProductId === p.id) resetProductForm();
//                                   onUpdateProducts(products.filter((x) => x.id !== p.id));
//                                 }}
//                                 className="text-rose-600 hover:text-rose-800 font-semibold"
//                               >
//                                 ลบ
//                               </button>
//                             </div>
//                           </td>
//                         </tr>
//                       );
//                     })}
//                   </tbody>
//                 </table>
//               </div>
//               {renderPaginationBar()}
//             </div>
//           </div>
//         )}

//         {/* แท็บที่ 2: ร้านค้า */}
//         {subTab === 'stores' && (
//           <div className="space-y-3">
//             <div className="flex flex-wrap items-center justify-between gap-3">
//               <input
//                 type="search"
//                 placeholder="ค้นหารหัสร้าน / ชื่อร้าน / อำเภอ..."
//                 value={searchText}
//                 onChange={(e) => setSearchText(e.target.value)}
//                 className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs w-72"
//               />
//               <span className="text-xs text-slate-500">
//                 พบทั้งหมด {filteredStores.length.toLocaleString()} ร้าน
//               </span>
//             </div>

//             <div className="border border-slate-200 rounded-xl overflow-hidden">
//               <div className="overflow-x-auto max-h-[550px]">
//                 <table className="w-full text-left text-xs">
//                   <thead className="bg-slate-100 text-slate-600 font-semibold sticky top-0 z-10">
//                     <tr>
//                       <th className="py-2 px-3 w-12 text-center">#</th>
//                       <th className="py-2 px-3">รหัสร้าน</th>
//                       <th className="py-2 px-3">ชื่อร้านค้า</th>
//                       <th className="py-2 px-3">พื้นที่ / อำเภอ</th>
//                       <th className="py-2 px-3 text-right">พิกัด GPS (Lat, Lng)</th>
//                     </tr>
//                   </thead>
//                   <tbody className="divide-y divide-slate-100">
//                     {pagedStores.map((s, idx) => (
//                       <tr key={s.id} className="hover:bg-slate-50">
//                         <td className="py-2 px-3 text-center text-slate-400 font-mono">
//                           {startIndex + idx + 1}
//                         </td>
//                         <td className="py-2 px-3 font-mono text-blue-700">{s.code || s.id}</td>
//                         <td className="py-2 px-3 font-medium">{s.name}</td>
//                         <td className="py-2 px-3 text-slate-500">{s.district}</td>
//                         <td className="py-2 px-3 text-right font-mono text-slate-600">
//                           {s.lat.toFixed(5)}, {s.lng.toFixed(5)}
//                         </td>
//                       </tr>
//                     ))}
//                   </tbody>
//                 </table>
//               </div>
//               {renderPaginationBar()}
//             </div>
//           </div>
//         )}

//         {/* แท็บที่ 3: รถขนส่ง (ขนาดรถ กว้าง × ยาว × สูง ซม.) */}
//         {subTab === 'vehicles' && (
//           <div className="space-y-5">
//             <form
//               onSubmit={handleSaveVehicle}
//               className={`p-5 rounded-2xl border transition-colors space-y-4 ${
//                 editingVehicleId
//                   ? 'bg-blue-50/40 border-blue-300'
//                   : 'bg-slate-50/60 border-slate-200'
//               }`}
//             >
//               <div className="flex items-center justify-between">
//                 <h3 className="text-sm font-bold text-slate-900">
//                   {editingVehicleId ? `แก้ไขข้อมูลรถ: ${vPlate}` : 'เพิ่มรถขนส่งใหม่'}
//                 </h3>
//                 {editingVehicleId && (
//                   <button
//                     type="button"
//                     onClick={resetVehicleForm}
//                     className="text-xs font-semibold text-slate-500 hover:text-rose-600"
//                   >
//                     ยกเลิกแก้ไข
//                   </button>
//                 )}
//               </div>

//               <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
//                 <div className="sm:col-span-2">
//                   <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
//                     ทะเบียนรถ
//                   </label>
//                   <input
//                     required
//                     placeholder="ผก-1234 สกลนคร"
//                     value={vPlate}
//                     onChange={(e) => setVPlate(e.target.value)}
//                     className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
//                   />
//                 </div>

//                 <div className="sm:col-span-3">
//                   <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
//                     ประเภทรถ / ชื่อเรียก
//                   </label>
//                   <input
//                     placeholder="รถกระบะตู้ทึบ / 6 ล้อใหญ่"
//                     value={vName}
//                     onChange={(e) => setVName(e.target.value)}
//                     className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
//                   />
//                 </div>

//                 <div className="sm:col-span-2">
//                   <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
//                     รับน้ำหนักสูงสุด (กก.)
//                   </label>
//                   <input
//                     type="number"
//                     min={0}
//                     placeholder="6000"
//                     value={vMaxW || ''}
//                     onChange={(e) => setVMaxW(Number(e.target.value))}
//                     className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
//                   />
//                 </div>

//                 <div className="sm:col-span-5">
//                   <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
//                     ขนาดของรถ กว้าง × ยาว × สูง (ซม.) — 0 = ไม่จำกัด
//                   </label>
//                   <div className="grid grid-cols-3 gap-2">
//                     <input
//                       type="number"
//                       min={0}
//                       placeholder="กว้าง (ซม.)"
//                       value={vWidthCm || ''}
//                       onChange={(e) => setVWidthCm(Number(e.target.value))}
//                       className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
//                     />
//                     <input
//                       type="number"
//                       min={0}
//                       placeholder="ยาว (ซม.)"
//                       value={vLengthCm || ''}
//                       onChange={(e) => setVLengthCm(Number(e.target.value))}
//                       className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
//                     />
//                     <input
//                       type="number"
//                       min={0}
//                       placeholder="สูง (ซม.)"
//                       value={vHeightCm || ''}
//                       onChange={(e) => setVHeightCm(Number(e.target.value))}
//                       className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
//                     />
//                   </div>
//                 </div>
//               </div>

//               <div className="flex justify-end">
//                 <button
//                   type="submit"
//                   className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-5 py-2.5 text-xs shadow-sm"
//                 >
//                   {editingVehicleId ? 'บันทึกการแก้ไขรถขนส่ง' : '+ เพิ่มรถขนส่ง'}
//                 </button>
//               </div>
//             </form>

//             <div className="overflow-x-auto border border-slate-200 rounded-xl">
//               <table className="w-full text-left text-xs">
//                 <thead className="bg-slate-100 text-slate-600 font-semibold">
//                   <tr>
//                     <th className="py-3 px-4">ทะเบียนรถ</th>
//                     <th className="py-3 px-4">ประเภทรถ</th>
//                     <th className="py-3 px-4 text-right">พิกัดน้ำหนัก</th>
//                     <th className="py-3 px-4 text-center">ขนาดของรถ (ซม.)</th>
//                     <th className="py-3 px-4 text-center">สถานะ</th>
//                     <th className="py-3 px-4 text-center w-28">จัดการ</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-slate-100">
//                   {vehicles.map((v) => {
//                     const hasDim =
//                       (v.width_cm || 0) > 0 &&
//                       (v.length_cm || 0) > 0 &&
//                       (v.height_cm || 0) > 0;
//                     const isEditing = editingVehicleId === v.id;
//                     return (
//                       <tr
//                         key={v.id}
//                         className={isEditing ? 'bg-blue-50/70' : 'hover:bg-slate-50'}
//                       >
//                         <td className="py-3 px-4 font-bold text-slate-900">{v.plate}</td>
//                         <td className="py-3 px-4 text-slate-700">{v.name}</td>
//                         <td className="py-3 px-4 text-right font-bold text-blue-700">
//                           {Number(v.max_weight_kg || 0).toLocaleString()} กก.
//                         </td>
//                         <td className="py-3 px-4 text-center font-semibold text-emerald-700 font-mono">
//                           {hasDim
//                             ? `${v.width_cm} × ${v.length_cm} × ${v.height_cm} ซม.`
//                             : 'ไม่ระบุขนาด'}
//                         </td>
//                         <td className="py-3 px-4 text-center">
//                           <button
//                             type="button"
//                             onClick={() => handleToggleVehicleStatus(v)}
//                             className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
//                               v.active
//                                 ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
//                                 : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
//                             }`}
//                           >
//                             {v.active ? 'พร้อมใช้งาน' : 'ปิดใช้งาน'}
//                           </button>
//                         </td>
//                         <td className="py-3 px-4 text-center">
//                           <div className="inline-flex items-center gap-3">
//                             <button
//                               type="button"
//                               onClick={() => handleStartEditVehicle(v)}
//                               className="text-blue-600 hover:text-blue-800 font-semibold"
//                             >
//                               แก้ไข
//                             </button>
//                             <button
//                               type="button"
//                               onClick={() => {
//                                 if (editingVehicleId === v.id) resetVehicleForm();
//                                 onUpdateVehicles(vehicles.filter((x) => x.id !== v.id));
//                               }}
//                               className="text-rose-600 hover:text-rose-800 font-semibold"
//                             >
//                               ลบ
//                             </button>
//                           </div>
//                         </td>
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           </div>
//         )}

//         {/* แท็บที่ 4: โกดัง */}
//         {subTab === 'warehouses' && (
//           <div className="text-xs text-slate-600 space-y-1">
//             {warehouses.map((w) => (
//               <div key={w.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200">
//                 <div className="font-bold text-slate-900">{w.name}</div>
//                 <div>
//                   ที่อยู่: {w.address} • พิกัด: {w.lat}, {w.lng}
//                 </div>
//               </div>
//             ))}
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// frontend/src/pages/MasterDataPage.tsx
import React, { useEffect, useState } from 'react';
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
  mergeStoresDeduplicated,
  getStoreGroups,
  getStoreCodes,
} from '../utils/excelParser';

interface Props {
  products: Product[];
  stores: Store[];
  boughtGroups: Record<string, ProductGroup[]>; // กลุ่มสินค้าที่แต่ละร้านเคยซื้อ
  vehicles: Vehicle[];
  warehouses: Warehouse[];
  onUpdateProducts: (next: Product[]) => void;
  onUpdateStores: (next: Store[]) => void;
  onSaveStore: (store: Store) => Promise<boolean>;
  onDeleteStore: (storeId: string) => Promise<void>;
  onUpdateVehicles: (next: Vehicle[]) => void;
}

interface NoticeModalState {
  open: boolean;
  type: 'success' | 'warning' | 'error';
  title: string;
  subtitle?: string;
  stats?: {
    total: number;
    added: number;
    updated: number;
    duplicatesRemoved: number;
    unit: string;
  };
  onConfirm?: () => void;
  confirmLabel?: string;
}

const GROUP_BADGE_STYLES: Record<ProductGroup, string> = {
  URC: 'bg-blue-50 text-blue-700 border-blue-200',
  SWC: 'bg-purple-50 text-purple-700 border-purple-200',
  น้ำ: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  คลังสินค้า: 'bg-amber-50 text-amber-800 border-amber-200',
};

// ป้ายกลุ่มสินค้าของร้าน
function GroupBadges({ groups }: { groups: ProductGroup[] }) {
  if (!groups.length) return <span className="text-slate-300">-</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {groups.map((g) => (
        <span
          key={g}
          className={`px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${GROUP_BADGE_STYLES[g]}`}
        >
          {g}
        </span>
      ))}
    </div>
  );
}

// พิกัดค่าเริ่มต้นที่ระบบใส่ให้เมื่อไฟล์ Excel ไม่มีพิกัด
const DEFAULT_LAT = 17.1546;
const DEFAULT_LNG = 104.1462;

// อยู่ในขอบเขตประเทศไทยโดยประมาณ
function isValidLatLng(lat: number, lng: number) {
  return lat >= 5 && lat <= 21 && lng >= 97 && lng <= 106;
}

function hasGps(s: Store) {
  const isDefault =
    Math.abs(s.lat - DEFAULT_LAT) < 0.0001 && Math.abs(s.lng - DEFAULT_LNG) < 0.0001;
  return !isDefault && isValidLatLng(s.lat, s.lng);
}

const MISSING_TYPES = ['พิกัด', 'พื้นที่', 'ชื่อร้าน', 'รหัสร้าน'] as const;
type MissingType = (typeof MISSING_TYPES)[number];

function getMissingFields(s: Store): MissingType[] {
  const code = String(s.code || s.id);
  const missing: MissingType[] = [];
  if (!hasGps(s)) missing.push('พิกัด');
  if (!s.district?.trim()) missing.push('พื้นที่');
  if (!s.name.trim() || s.name === s.id || s.name === 'ไม่ระบุชื่อร้าน') missing.push('ชื่อร้าน');
  if (code.startsWith('STORE-')) missing.push('รหัสร้าน');
  return missing;
}

const MissingTag = ({ label }: { label: string }) => (
  <span className="inline-block px-2 py-0.5 rounded-full border border-rose-200 bg-rose-50 text-rose-700 text-[10px] font-bold whitespace-nowrap">
    {label}
  </span>
);

const EMPTY_STORE_FORM = {
  code: '',
  name: '',
  district: '',
  lat: '',
  lng: '',
  groups: [] as ProductGroup[],
};

// รวมข้อมูลสินค้าและตัดรายการซ้ำ (ยึด SKU เป็นหลัก)
function mergeProductsDeduplicated(existing: Product[], incoming: Product[]) {
  const mapBySku = new Map<string, Product>();
  existing.forEach((p) => {
    const key = p.sku.trim().toLowerCase();
    if (key) mapBySku.set(key, p);
  });

  let addedCount = 0;
  let updatedCount = 0;
  let duplicateInFileCount = 0;
  const seenInBatch = new Set<string>();

  incoming.forEach((item) => {
    const key = item.sku.trim().toLowerCase();
    if (!key) return;

    if (seenInBatch.has(key)) {
      duplicateInFileCount++;
    } else {
      seenInBatch.add(key);
    }

    const prev = mapBySku.get(key);
    if (prev) {
      if (!seenInBatch.has(`counted:${key}`)) {
        updatedCount++;
        seenInBatch.add(`counted:${key}`);
      }
      mapBySku.set(key, {
        ...prev,
        ...item,
        id: prev.id,
        sku: item.sku.trim(),
        name: item.name.trim(),
      });
    } else {
      addedCount++;
      seenInBatch.add(`counted:${key}`);
      mapBySku.set(key, {
        ...item,
        id: item.id || item.sku.trim(),
        sku: item.sku.trim(),
        name: item.name.trim(),
      });
    }
  });

  return {
    merged: Array.from(mapBySku.values()),
    addedCount,
    updatedCount,
    duplicateInFileCount,
  };
}

export const MasterDataPage: React.FC<Props> = ({
  products,
  stores,
  boughtGroups,
  vehicles,
  warehouses,
  onUpdateProducts,
  onUpdateStores,
  onSaveStore,
  onDeleteStore,
  onUpdateVehicles,
}) => {
  const [subTab, setSubTab] = useState<'products' | 'stores' | 'vehicles' | 'warehouses'>('products');
  const [searchText, setSearchText] = useState('');
  const [storeGroupFilter, setStoreGroupFilter] = useState('ALL');
  const [missingFilter, setMissingFilter] = useState<'ALL' | 'ANY' | MissingType>('ALL');

  // สถานะสำหรับเพิ่ม / แก้ไขร้านค้า
  const [editingStoreId, setEditingStoreId] = useState<string | null>(null);
  const [storeForm, setStoreForm] = useState(EMPTY_STORE_FORM);
  const [savingStore, setSavingStore] = useState(false);
  const [importing, setImporting] = useState(false);

  // Modal แจ้งเตือนแบบ Custom UI สวยๆ
  const [notice, setNotice] = useState<NoticeModalState>({
    open: false,
    type: 'success',
    title: '',
  });

  const closeNotice = () => setNotice((prev) => ({ ...prev, open: false }));

  // สถานะการแบ่งหน้า (Pagination)
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(100);

  useEffect(() => {
    setCurrentPage(1);
  }, [subTab, searchText, pageSize, storeGroupFilter, missingFilter]);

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

  const commitSaveProduct = (targetId: string, trimmedSku: string) => {
    const productPayload: Product = {
      id: targetId,
      sku: trimmedSku,
      name: name.trim(),
      product_group: group,
      weight_kg: Number(weightKg) || 0,
      width_cm: Number(widthCm) || 0,
      length_cm: Number(lengthCm) || 0,
      height_cm: Number(heightCm) || 0,
      pack: pack.trim(),
      pieces_per_box: Number(piecesPerBox) > 0 ? Number(piecesPerBox) : 1,
    };

    const existsInList = products.some((item) => item.id === targetId);
    if (existsInList) {
      onUpdateProducts(
        products.map((item) => (item.id === targetId ? productPayload : item))
      );
    } else {
      onUpdateProducts([productPayload, ...products]);
    }
    resetProductForm();
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku.trim() || !name.trim()) return;

    const trimmedSku = sku.trim();
    const duplicateSkuItem = products.find(
      (item) =>
        item.sku.trim().toLowerCase() === trimmedSku.toLowerCase() &&
        item.id !== editingProductId
    );

    if (duplicateSkuItem) {
      setNotice({
        open: true,
        type: 'warning',
        title: `พบพบรหัสสินค้า "${trimmedSku}" ซ้ำในระบบ`,
        subtitle: `สินค้าเดิมชื่อ "${duplicateSkuItem.name}" ต้องการอัปเดตข้อมูลทับรายการเดิมใช่หรือไม่?`,
        confirmLabel: 'อัปเดตทับรายการเดิม',
        onConfirm: () => {
          commitSaveProduct(duplicateSkuItem.id, trimmedSku);
          closeNotice();
        },
      });
      return;
    }

    const targetId = editingProductId || trimmedSku;
    commitSaveProduct(targetId, trimmedSku);
  };

  // --- จัดการร้านค้า ---
  const resetStoreForm = () => {
    setEditingStoreId(null);
    setStoreForm(EMPTY_STORE_FORM);
  };

  const handleStartEditStore = (s: Store) => {
    setEditingStoreId(s.id);
    setStoreForm({
      code: s.code || s.id,
      name: s.name,
      district: s.district || '',
      lat: hasGps(s) ? String(s.lat) : '',
      lng: hasGps(s) ? String(s.lng) : '',
      groups: [...(s.groups || [])],
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // วางพิกัดจาก Google Maps ทีเดียว เช่น "17.19241, 104.09472"
  const handlePasteLatLng = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const m = e.clipboardData
      .getData('text')
      .match(/^\s*\(?\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)?\s*$/);
    if (!m) return;
    e.preventDefault();
    setStoreForm((prev) => ({ ...prev, lat: m[1], lng: m[2] }));
  };

  const handleSaveStoreForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = storeForm.code.trim();
    const storeName = storeForm.name.trim();
    if (!code || !storeName || savingStore) return;

    const duplicate = stores.find(
      (s) =>
        s.id !== editingStoreId &&
        [s.id, s.code || ''].some((c) => c.toLowerCase() === code.toLowerCase())
    );
    if (duplicate) {
      setNotice({
        open: true,
        type: 'warning',
        title: `รหัสร้าน "${code}" ซ้ำในระบบ`,
        subtitle: `รหัสนี้เป็นของร้าน "${duplicate.name}" ให้กดแก้ไขที่ร้านนั้นแทน`,
      });
      return;
    }

    const noGps = !storeForm.lat.trim() && !storeForm.lng.trim();
    const lat = noGps ? DEFAULT_LAT : Number(storeForm.lat);
    const lng = noGps ? DEFAULT_LNG : Number(storeForm.lng);
    if (!isValidLatLng(lat, lng)) {
      setNotice({
        open: true,
        type: 'warning',
        title: 'พิกัดไม่ถูกต้อง',
        subtitle:
          'ละติจูดต้องอยู่ระหว่าง 5 ถึง 21 และลองจิจูดระหว่าง 97 ถึง 106 (หรือเว้นว่างทั้งสองช่อง)',
      });
      return;
    }

    const prev = stores.find((s) => s.id === editingStoreId);
    const accounts: Partial<Record<ProductGroup, string>> = {};
    storeForm.groups.forEach((g) => {
      const old = prev?.account_codes?.[g];
      // รหัสเฉพาะกลุ่มที่ต่างจากรหัสหลักจะเก็บไว้ตามเดิม
      accounts[g] = old && old !== prev?.code ? old : code;
    });

    setSavingStore(true);
    const ok = await onSaveStore({
      id: prev?.id || code,
      code,
      name: storeName,
      district: storeForm.district.trim(),
      lat,
      lng,
      groups: storeForm.groups,
      account_codes: accounts,
    });
    setSavingStore(false);
    if (ok) resetStoreForm();
  };

  const handleAskDeleteStore = (s: Store) => {
    setNotice({
      open: true,
      type: 'warning',
      title: `ลบร้าน "${s.name}" ?`,
      subtitle:
        s.id in boughtGroups
          ? 'ร้านนี้มีใบสั่งซื้อในระบบ หากลบแล้ว ใบสั่งซื้อของร้านนี้จะไม่ถูกนำไปจัดรถ'
          : `รหัส ${s.code || s.id} จะถูกนำออกจากรายการร้านค้า`,
      confirmLabel: 'ยืนยันลบร้าน',
      onConfirm: () => {
        closeNotice();
        if (editingStoreId === s.id) resetStoreForm();
        onDeleteStore(s.id);
      },
    });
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

  const handleSaveVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vPlate.trim()) return;

    const trimmedPlate = vPlate.trim();
    const duplicatePlate = vehicles.find(
      (v) =>
        v.plate.trim().toLowerCase() === trimmedPlate.toLowerCase() &&
        v.id !== editingVehicleId
    );
    if (duplicatePlate) {
      setNotice({
        open: true,
        type: 'warning',
        title: 'ทะเบียนรถซ้ำในระบบ',
        subtitle: `ทะเบียนรถ "${trimmedPlate}" มีอยู่ในฐานข้อมูลแล้ว กรุณาตรวจสอบอีกครั้ง`,
      });
      return;
    }

    const w = Number(vWidthCm) || 0;
    const l = Number(vLengthCm) || 0;
    const h = Number(vHeightCm) || 0;
    const calcM3 = w > 0 && l > 0 && h > 0 ? (w * l * h) / 1_000_000 : 0;

    const existing = vehicles.find((v) => v.id === editingVehicleId);
    const vehiclePayload: Vehicle = {
      id: editingVehicleId || `V-${Date.now()}`,
      plate: trimmedPlate,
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

    resetVehicleForm();
  };

  const handleToggleVehicleStatus = (v: Vehicle) => {
    const updated = { ...v, active: !v.active };
    onUpdateVehicles(vehicles.map((item) => (item.id === v.id ? updated : item)));
  };

  // --- นำเข้า Excel (พร้อมเช็กซ้ำและแสดงผลผ่าน Modal ดีไซน์สวยๆ) ---
  const handleUploadProductsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const imported = await parseProductsMasterExcel(file);
      if (!imported.length) {
        setNotice({
          open: true,
          type: 'error',
          title: 'ไม่พบข้อมูลสินค้าในไฟล์',
          subtitle: 'กรุณาตรวจสอบว่าไฟล์ Excel มีชีตชื่อ "ฐานสินค้า" และมีข้อมูลครบถ้วน',
        });
        return;
      }

      const { merged, addedCount, updatedCount, duplicateInFileCount } =
        mergeProductsDeduplicated(products, imported);

      onUpdateProducts(merged);
      setSubTab('products');

      setNotice({
        open: true,
        type: 'success',
        title: 'นำเข้าฐานข้อมูลสินค้าสำเร็จ',
        subtitle: `ไฟล์: ${file.name} • บันทึกลงฐานข้อมูลเรียบร้อยแล้ว`,
        stats: {
          total: merged.length,
          added: addedCount,
          updated: updatedCount,
          duplicatesRemoved: duplicateInFileCount,
          unit: 'รายการ',
        },
      });
    } catch (err) {
      console.error(err);
      setNotice({
        open: true,
        type: 'error',
        title: 'เกิดข้อผิดพลาดในการอ่านไฟล์ฐานสินค้า',
        subtitle: 'กรุณาตรวจสอบรูปแบบไฟล์ .xlsx หรือปิดไฟล์ใน Excel ก่อนอัปโหลดอีกครั้ง',
      });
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
        setNotice({
          open: true,
          type: 'error',
          title: 'ไม่พบข้อมูลร้านค้าในไฟล์',
          subtitle: 'กรุณาตรวจสอบชีต "รหัสลูกค้า URC อัพ 26-11-2026" ในไฟล์ Excel',
        });
        return;
      }

      const { merged, addedCount, updatedCount, duplicateInFileCount } =
        mergeStoresDeduplicated(stores, imported);

      onUpdateStores(merged);
      setSubTab('stores');
      const noGpsCount = merged.filter((s) => !hasGps(s)).length;

      setNotice({
        open: true,
        type: 'success',
        title: 'นำเข้าฐานข้อมูลร้านค้าสำเร็จ',
        subtitle: noGpsCount
          ? `ไฟล์: ${file.name} • มี ${noGpsCount.toLocaleString()} ร้านยังไม่มีพิกัด`
          : `ไฟล์: ${file.name} • ซิงก์พิกัดและรหัสร้านค้าเรียบร้อยแล้ว`,
        ...(noGpsCount
          ? {
              confirmLabel: 'ดูร้านที่ไม่มีพิกัด',
              onConfirm: () => {
                setSearchText('');
                setStoreGroupFilter('ALL');
                setMissingFilter('พิกัด');
                closeNotice();
              },
            }
          : {}),
        stats: {
          total: merged.length,
          added: addedCount,
          updated: updatedCount,
          duplicatesRemoved: duplicateInFileCount,
          unit: 'ร้าน',
        },
      });
    } catch (err) {
      console.error(err);
      setNotice({
        open: true,
        type: 'error',
        title: 'เกิดข้อผิดพลาดในการอ่านไฟล์ฐานร้านค้า',
        subtitle: 'กรุณาตรวจสอบรูปแบบไฟล์ .xlsx หรือลองอัปโหลดใหม่อีกครั้ง',
      });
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

  // กลุ่มของร้าน = กลุ่มจากไฟล์ Excel ร้านค้า รวมกับกลุ่มสินค้าที่เคยสั่งซื้อ (ไม่ซ้ำกัน)
  const groupsOfStore = (s: Store): ProductGroup[] => {
    const all = new Set([...getStoreGroups(s), ...(boughtGroups[s.id] || [])]);
    return (Object.keys(GROUP_BADGE_STYLES) as ProductGroup[]).filter((g) => all.has(g));
  };

  const filteredStores = stores.filter((s) => {
    const matchGroup =
      storeGroupFilter === 'ALL' || groupsOfStore(s).some((g) => g === storeGroupFilter);
    const missing = getMissingFields(s);
    const matchMissing =
      missingFilter === 'ALL' ||
      (missingFilter === 'ANY' ? missing.length > 0 : missing.includes(missingFilter));
    const q = searchText.toLowerCase();
    return (
      matchGroup &&
      matchMissing &&
      (getStoreCodes(s).some((c) => c.includes(q)) ||
        (s.code || '').toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        (s.district || '').toLowerCase().includes(q))
    );
  });

  // นับร้านที่ขาดข้อมูลแต่ละประเภท
  const missingCounts: Record<'ALL' | 'ANY' | MissingType, number> = {
    ALL: stores.length,
    ANY: 0,
    พิกัด: 0,
    พื้นที่: 0,
    ชื่อร้าน: 0,
    รหัสร้าน: 0,
  };
  stores.forEach((s) => {
    const missing = getMissingFields(s);
    if (missing.length) missingCounts.ANY++;
    missing.forEach((m) => missingCounts[m]++);
  });

  // คำนวณหน้าปัจจุบัน
  const totalRecords = subTab === 'products' ? filteredProducts.length : filteredStores.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * pageSize;

  const pagedProducts = filteredProducts.slice(startIndex, startIndex + pageSize);
  const pagedStores = filteredStores.slice(startIndex, startIndex + pageSize);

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
            <b>รหัสร้านค้า URC อัพ 26-11-2026.xlsx</b> (ระบบเช็กซ้ำและอัปเดตทับอัตโนมัติ)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-colors">
            {importing ? 'กำลังนำเข้า...' : '1. นำเข้า Excel ฐานสินค้า'}
            <input
              type="file"
              accept=".xlsx,.xls"
              disabled={importing}
              className="hidden"
              onChange={handleUploadProductsFile}
            />
          </label>

          <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-colors">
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
            <form
              onSubmit={handleSaveStoreForm}
              className={`p-4 rounded-2xl border transition-colors space-y-3 ${
                editingStoreId ? 'bg-blue-50/40 border-blue-300' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingStoreId ? `แก้ไขร้านค้า: ${storeForm.name}` : '+ เพิ่มร้านค้าใหม่'}
                </h3>
                {editingStoreId && (
                  <button
                    type="button"
                    onClick={resetStoreForm}
                    className="text-xs font-semibold text-slate-500 hover:text-rose-600"
                  >
                    ยกเลิกแก้ไข
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                {(
                  [
                    { key: 'code', label: 'รหัสร้าน', hint: 'เช่น WSM0000001', span: 'sm:col-span-3' },
                    { key: 'name', label: 'ชื่อร้านค้า', hint: 'ระบุชื่อร้านค้า...', span: 'sm:col-span-5' },
                    { key: 'district', label: 'พื้นที่ / อำเภอ', hint: 'ตำบล • อำเภอ • จังหวัด', span: 'sm:col-span-4' },
                    { key: 'lat', label: 'ละติจูด (Lat)', hint: 'เช่น 17.19241', span: 'sm:col-span-2' },
                    { key: 'lng', label: 'ลองจิจูด (Lng)', hint: 'เช่น 104.09472', span: 'sm:col-span-2' },
                  ] as const
                ).map((f) => (
                  <label key={f.key} className={`block ${f.span}`}>
                    <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {f.label}
                    </span>
                    <input
                      name={f.key}
                      required={f.key === 'code' || f.key === 'name'}
                      placeholder={f.hint}
                      value={storeForm[f.key]}
                      onChange={(e) => setStoreForm({ ...storeForm, [f.key]: e.target.value })}
                      onPaste={f.key === 'lat' || f.key === 'lng' ? handlePasteLatLng : undefined}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                    />
                  </label>
                ))}

                <div className="sm:col-span-5">
                  <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                    กลุ่มสินค้าที่เป็นลูกค้า (เลือกได้หลายกลุ่ม)
                  </span>
                  <div className="flex flex-wrap gap-3 py-2">
                    {PRODUCT_GROUPS.map((g) => (
                      <label key={g} className="inline-flex items-center gap-1.5 font-semibold">
                        <input
                          type="checkbox"
                          checked={storeForm.groups.includes(g)}
                          onChange={(e) =>
                            setStoreForm({
                              ...storeForm,
                              groups: PRODUCT_GROUPS.filter((x) =>
                                x === g ? e.target.checked : storeForm.groups.includes(x)
                              ),
                            })
                          }
                        />
                        {g}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-3 flex items-end">
                  <button
                    type="submit"
                    disabled={savingStore}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold rounded-xl py-2 px-4 shadow-sm"
                  >
                    {savingStore
                      ? 'กำลังบันทึก...'
                      : editingStoreId
                      ? 'บันทึกการแก้ไขร้านค้า'
                      : '+ เพิ่มร้านค้า'}
                  </button>
                </div>
              </div>
            </form>

            {missingCounts.พิกัด > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                <span>
                  <b>มี {missingCounts.พิกัด.toLocaleString()} ร้านยังไม่มีพิกัด</b> — ตอนจัดรถและดูแผนที่
                  ร้านเหล่านี้จะใช้พิกัดค่าเริ่มต้น ({DEFAULT_LAT}, {DEFAULT_LNG})
                </span>
                <button
                  type="button"
                  onClick={() => setMissingFilter('พิกัด')}
                  className="rounded-lg bg-amber-600 hover:bg-amber-700 px-3 py-1.5 font-bold text-white"
                >
                  ดูรายการ
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {(['ALL', ...MISSING_TYPES] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMissingFilter(key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    missingFilter === key
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {key === 'ALL' ? 'ร้านทั้งหมด' : `ไม่มี${key}`} (
                  {missingCounts[key].toLocaleString()})
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                placeholder="ค้นหารหัสร้าน / ชื่อร้าน / อำเภอ..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs w-72"
              />
              <select
                value={storeGroupFilter}
                onChange={(e) => setStoreGroupFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <option value="ALL">ลูกค้าทุกกลุ่มสินค้า</option>
                {(Object.keys(GROUP_BADGE_STYLES) as ProductGroup[]).map((g) => (
                  <option key={g} value={g}>
                    ลูกค้ากลุ่ม {g}
                  </option>
                ))}
              </select>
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
                      <th className="py-2 px-3">กลุ่มสินค้าที่เคยซื้อ</th>
                      <th className="py-2 px-3">พื้นที่ / อำเภอ</th>
                      <th className="py-2 px-3 text-right">พิกัด GPS (Lat, Lng)</th>
                      <th className="py-2 px-3 text-center w-28">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedStores.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-6 text-center text-slate-400">
                          ไม่พบร้านค้าตามเงื่อนไขที่เลือก
                        </td>
                      </tr>
                    )}
                    {pagedStores.map((s, idx) => (
                      <tr
                        key={s.id}
                        className={editingStoreId === s.id ? 'bg-blue-50/70' : 'hover:bg-slate-50'}
                      >
                        <td className="py-2 px-3 text-center text-slate-400 font-mono">
                          {startIndex + idx + 1}
                        </td>
                        <td className="py-2 px-3 font-mono text-blue-700">
                          {getMissingFields(s).includes('รหัสร้าน') ? (
                            <MissingTag label="ไม่มีรหัสร้าน" />
                          ) : (
                            s.code || s.id
                          )}
                        </td>
                        <td className="py-2 px-3 font-medium">
                          {getMissingFields(s).includes('ชื่อร้าน') ? (
                            <MissingTag label="ไม่มีชื่อร้าน" />
                          ) : (
                            s.name
                          )}
                        </td>
                        <td className="py-2 px-3">
                          <GroupBadges groups={groupsOfStore(s)} />
                        </td>
                        <td className="py-2 px-3 text-slate-500">
                          {s.district?.trim() || <MissingTag label="ไม่มีพื้นที่" />}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-600">
                          {hasGps(s) ? (
                            `${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}`
                          ) : (
                            <MissingTag label="ยังไม่มีพิกัด" />
                          )}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleStartEditStore(s)}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold"
                            >
                              แก้ไข
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAskDeleteStore(s)}
                              className="text-rose-600 hover:text-rose-800 font-semibold"
                            >
                              ลบ
                            </button>
                          </div>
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
                  {vehicles.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        ยังไม่มีข้อมูลรถขนส่ง — กรุณาเพิ่มรถด้านบน
                      </td>
                    </tr>
                  )}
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

      {/* Modal แจ้งเตือนแบบการ์ดดีไซน์สวยงาม (แทน window.alert / window.confirm) */}
      {notice.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={closeNotice}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* แถบสีด้านบนสุด */}
            <div
              className={`h-2 w-full ${
                notice.type === 'success'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                  : notice.type === 'warning'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                  : 'bg-gradient-to-r from-rose-500 to-red-500'
              }`}
            />

            <div className="p-6 text-center">
              {/* ไอคอนวงกลมตรงกลาง */}
              <div
                className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${
                  notice.type === 'success'
                    ? 'bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60'
                    : notice.type === 'warning'
                    ? 'bg-amber-50 text-amber-600 ring-8 ring-amber-50/60'
                    : 'bg-rose-50 text-rose-600 ring-8 ring-rose-50/60'
                }`}
              >
                {notice.type === 'success' && (
                  <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
                {notice.type === 'warning' && (
                  <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  </svg>
                )}
                {notice.type === 'error' && (
                  <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
              </div>

              <h3 className="text-lg font-extrabold text-slate-900">{notice.title}</h3>
              {notice.subtitle && (
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">{notice.subtitle}</p>
              )}

              {/* การ์ดสรุปตัวเลขสำหรับกรณีนำเข้า Excel */}
              {notice.stats && (
                <div className="mt-5 space-y-2.5 text-left">
                  <div className="flex items-center justify-between rounded-2xl bg-slate-50 border border-slate-200/80 px-4 py-3">
                    <span className="text-xs font-semibold text-slate-600">
                      ข้อมูลรวมในระบบทั้งหมด
                    </span>
                    <span className="text-base font-extrabold text-slate-900">
                      {notice.stats.total.toLocaleString()} {notice.stats.unit}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200/70 p-3">
                      <div className="text-[11px] font-semibold text-emerald-700">
                        + เพิ่มรายการใหม่
                      </div>
                      <div className="mt-0.5 text-lg font-extrabold text-emerald-800">
                        {notice.stats.added.toLocaleString()}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-blue-50/80 border border-blue-200/70 p-3">
                      <div className="text-[11px] font-semibold text-blue-700">
                        ↻ อัปเดตทับของเดิม
                      </div>
                      <div className="mt-0.5 text-lg font-extrabold text-blue-800">
                        {notice.stats.updated.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {notice.stats.duplicatesRemoved > 0 && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200/80 px-3.5 py-2 text-[11px] font-medium text-amber-800 flex items-center justify-between">
                      <span>ตัดแถวที่ซ้ำกันเองในไฟล์ออก</span>
                      <span className="font-bold">
                        {notice.stats.duplicatesRemoved.toLocaleString()} แถว
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* ปุ่มด้านล่าง */}
              <div className="mt-6 flex items-center justify-center gap-2.5">
                {notice.onConfirm && (
                  <button
                    type="button"
                    onClick={closeNotice}
                    className="flex-1 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 py-2.5 text-xs font-bold text-slate-700 transition-colors"
                  >
                    ยกเลิก
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (notice.onConfirm) {
                      notice.onConfirm();
                    } else {
                      closeNotice();
                    }
                  }}
                  className={`flex-1 rounded-xl py-2.5 text-xs font-bold text-white shadow-sm transition-colors ${
                    notice.type === 'success'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : notice.type === 'warning'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {notice.confirmLabel || 'ตกลง'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};