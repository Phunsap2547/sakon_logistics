// //frontend/src/pages/ImportOrdersPage.tsx
// //หน้าที่: นำเข้าไฟล์ Excel (SmartSales / PO) → จับคู่ร้านค้า/สินค้า → เลือกวันส่ง → บันทึกลง Supabase
// import React, { useState } from 'react';
// import {
//   PRODUCT_GROUPS,
//   type AllocatedTrip,
//   type OrderItem,
//   type Product,
//   type ProductGroup,
//   type Store,
//   type Vehicle,
// } from '../types/database';
// import {
//   formatBoxAndPiece,
//   getPiecesPerBox,
//   normalizeProductGroup,
//   parseSmartSalesExcel,
// } from '../utils/excelParser';

// interface Props {
//   deliveryDate: string;
//   stores: Store[];
//   products: Product[];
//   vehicles: Vehicle[];
//   orders: OrderItem[];
//   trips: AllocatedTrip[];
//   onAddOrder: (storeId: string, productId: string, totalPieces: number, invoiceNo?: string) => void;
//   onRemoveOrder: (orderId: string) => void;
//   onClearOrders: () => void;
//   onToggleVehicle: (vehicleId: string, active: boolean) => void;
//   onOpenTripDispatch: (tripIndex: number) => void;
// }

// const GROUP_BADGE_STYLE: Record<ProductGroup, string> = {
//   URC: 'bg-blue-100 text-blue-800 border-blue-200',
//   SWC: 'bg-purple-100 text-purple-800 border-purple-200',
//   น้ำ: 'bg-cyan-100 text-cyan-800 border-cyan-200',
//   คลังสินค้า: 'bg-amber-100 text-amber-800 border-amber-200',
// };

// export const ImportOrdersPage: React.FC<Props> = ({
//   deliveryDate,
//   stores,
//   products,
//   vehicles,
//   orders,
//   trips,
//   onAddOrder,
//   onRemoveOrder,
//   onClearOrders,
//   onToggleVehicle,
//   onOpenTripDispatch,
// }) => {
//   const [storeSearch, setStoreSearch] = useState('');
//   const [prodSearch, setProdSearch] = useState('');
//   const [selectedStoreId, setSelectedStoreId] = useState(stores[0]?.id || '');
//   const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
//   const [boxQty, setBoxQty] = useState<number>(5);
//   const [pieceQty, setPieceQty] = useState<number>(0);
//   const [groupFilter, setGroupFilter] = useState<string>('ALL');

//   const filteredStores = stores.filter(
//     (s) =>
//       s.name.toLowerCase().includes(storeSearch.toLowerCase()) ||
//       (s.district || '').toLowerCase().includes(storeSearch.toLowerCase())
//   );

//   const filteredProducts = products.filter(
//     (p) =>
//       p.name.toLowerCase().includes(prodSearch.toLowerCase()) ||
//       p.sku.toLowerCase().includes(prodSearch.toLowerCase()) ||
//       normalizeProductGroup(p.product_group).includes(prodSearch)
//   );

//   // สรุปยอดแยกตามกลุ่มสินค้า
//   const groupSummary = PRODUCT_GROUPS.reduce((acc, g) => {
//     acc[g] = { boxes: 0, weight: 0 };
//     return acc;
//   }, {} as Record<ProductGroup, { boxes: number; weight: number }>);

//   orders.forEach((o) => {
//     const prod = products.find((p) => p.id === o.product_id);
//     if (!prod) return;
//     const g = normalizeProductGroup(prod.product_group);
//     const bp = formatBoxAndPiece(o.total_pieces, prod);
//     groupSummary[g].boxes += bp.equivalentBoxes;
//     groupSummary[g].weight += bp.equivalentBoxes * (prod.weight_kg || 0);
//   });

//   const handleManualSubmit = (e: React.FormEvent) => {
//     e.preventDefault();
//     const sId = selectedStoreId || filteredStores[0]?.id;
//     const pId = selectedProductId || filteredProducts[0]?.id;
//     const prod = products.find((p) => p.id === pId);
//     if (!sId || !prod) return;

//     const totalPieces = boxQty * getPiecesPerBox(prod) + pieceQty;
//     if (totalPieces <= 0) return;

//     onAddOrder(sId, pId, totalPieces);
//     setBoxQty(5);
//     setPieceQty(0);
//   };

//   const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
//     const file = e.target.files?.[0];
//     if (!file) return;
//     const parsedRows = await parseSmartSalesExcel(file);
//     parsedRows.forEach((r) => {
//       const store = stores.find(
//         (s) =>
//           (r.storeCode && (s.code === r.storeCode || s.id === r.storeCode)) ||
//           s.name.includes(r.storeName)
//       );
//       const prod = products.find(
//         (p) =>
//           (r.prodCode && (p.sku === r.prodCode || p.id === r.prodCode)) ||
//           p.name.includes(r.prodName)
//       );
//       if (store && prod) {
//         const ppb = getPiecesPerBox(prod);
//         const isLoose =
//           /(ชิ้น|ซอง|ขวด|กระป๋อง|ถุง|กล่อง|ห่อ)/.test(r.unitRaw) &&
//           !/(ลัง|หีบ|กระสอบ)/.test(r.unitRaw);
//         const totalPieces = isLoose ? Math.round(r.qtyRaw) : Math.round(r.qtyRaw * ppb);
//         onAddOrder(store.id, prod.id, totalPieces, r.invoiceNo);
//       }
//     });
//     e.target.value = '';
//   };

//   const visibleOrders = orders.filter((o) => {
//     if (groupFilter === 'ALL') return true;
//     const prod = products.find((p) => p.id === o.product_id);
//     return normalizeProductGroup(prod?.product_group) === groupFilter;
//   });

//   return (
//     <div className="space-y-6">
//       {/* แถบสรุปยอดแยกตามกลุ่มสินค้า */}
//       <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
//         <div className="flex flex-wrap items-center gap-2 text-xs">
//           <span className="font-bold text-slate-700">ยอดแยกตามกลุ่ม (จัดรถรวมทุกกลุ่ม):</span>
//           {PRODUCT_GROUPS.map((g) => (
//             <span
//               key={g}
//               className={`px-2.5 py-1 rounded-lg font-semibold border ${GROUP_BADGE_STYLE[g]}`}
//             >
//               {g}: {groupSummary[g].boxes.toFixed(1)} ลัง ({groupSummary[g].weight.toFixed(1)} กก.)
//             </span>
//           ))}
//         </div>
//         <select
//           value={groupFilter}
//           onChange={(e) => setGroupFilter(e.target.value)}
//           className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold"
//         >
//           <option value="ALL">แสดงทุกกลุ่มรวมกัน</option>
//           {PRODUCT_GROUPS.map((g) => (
//             <option key={g} value={g}>
//               เฉพาะกลุ่ม {g}
//             </option>
//           ))}
//         </select>
//       </div>

//       {/* ฟอร์มเพิ่มออเดอร์ & เลือกรถ */}
//       <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
//         <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
//           <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
//             <div>
//               <h2 className="text-base font-bold text-slate-900">
//                 รายการสั่งซื้อวันที่ {deliveryDate}
//               </h2>
//               <p className="text-xs text-slate-500">
//                 ระบุจำนวนสั่งซื้อเป็น ลัง + เศษชิ้น หรือนำเข้าไฟล์ SmartSales Excel
//               </p>
//             </div>
//             <div className="flex items-center gap-2">
//               <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-xs font-semibold">
//                 นำเข้า Excel / SmartSales
//                 <input
//                   type="file"
//                   accept=".xlsx,.xls,.csv"
//                   className="hidden"
//                   onChange={handleExcelUpload}
//                 />
//               </label>
//               <button
//                 onClick={onClearOrders}
//                 className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700"
//               >
//                 ล้างรายการ
//               </button>
//             </div>
//           </div>

//           <form
//             onSubmit={handleManualSubmit}
//             className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200"
//           >
//             <div className="sm:col-span-4">
//               <input
//                 type="search"
//                 placeholder="ค้นหาร้านค้า..."
//                 value={storeSearch}
//                 onChange={(e) => setStoreSearch(e.target.value)}
//                 className="w-full mb-1.5 rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-xs"
//               />
//               <select
//                 value={selectedStoreId}
//                 onChange={(e) => setSelectedStoreId(e.target.value)}
//                 className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium"
//               >
//                 {filteredStores.map((s) => (
//                   <option key={s.id} value={s.id}>
//                     {s.name} ({s.district})
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div className="sm:col-span-4">
//               <input
//                 type="search"
//                 placeholder="ค้นหาสินค้า / SKU / กลุ่ม..."
//                 value={prodSearch}
//                 onChange={(e) => setProdSearch(e.target.value)}
//                 className="w-full mb-1.5 rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-xs"
//               />
//               <select
//                 value={selectedProductId}
//                 onChange={(e) => setSelectedProductId(e.target.value)}
//                 className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium"
//               >
//                 {filteredProducts.map((p) => (
//                   <option key={p.id} value={p.id}>
//                     [{normalizeProductGroup(p.product_group)}] {p.sku} - {p.name}
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div className="sm:col-span-4 flex flex-col justify-between">
//               <div className="grid grid-cols-2 gap-1.5 mb-1.5">
//                 <div className="relative">
//                   <input
//                     type="number"
//                     min={0}
//                     value={boxQty}
//                     onChange={(e) => setBoxQty(Number(e.target.value))}
//                     className="w-full rounded-xl border border-slate-300 bg-white pl-2.5 pr-7 py-1 text-xs font-semibold"
//                   />
//                   <span className="absolute right-2 top-1 text-[10px] text-slate-400">ลัง</span>
//                 </div>
//                 <div className="relative">
//                   <input
//                     type="number"
//                     min={0}
//                     value={pieceQty}
//                     onChange={(e) => setPieceQty(Number(e.target.value))}
//                     className="w-full rounded-xl border border-slate-300 bg-white pl-2.5 pr-7 py-1 text-xs font-semibold"
//                   />
//                   <span className="absolute right-2 top-1 text-[10px] text-slate-400">ชิ้น</span>
//                 </div>
//               </div>
//               <button
//                 type="submit"
//                 className="w-full py-1.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
//               >
//                 + เพิ่มรายการสั่งซื้อ
//               </button>
//             </div>
//           </form>

//           {/* ตารางรายการสั่งซื้อ */}
//           <div className="overflow-x-auto max-h-80">
//             <table className="w-full text-left border-collapse text-xs">
//               <thead className="bg-slate-100 text-slate-600 font-semibold sticky top-0">
//                 <tr>
//                   <th className="py-2 px-3">ร้านค้า</th>
//                   <th className="py-2 px-2">กลุ่ม</th>
//                   <th className="py-2 px-3">สินค้า</th>
//                   <th className="py-2 px-3 text-right">จำนวน (ลัง/ชิ้น)</th>
//                   <th className="py-2 px-3 text-right">น้ำหนัก</th>
//                   <th className="py-2 px-2 text-center">ลบ</th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-slate-100">
//                 {visibleOrders.map((o) => {
//                   const store = stores.find((s) => s.id === o.store_id);
//                   const prod = products.find((p) => p.id === o.product_id);
//                   if (!store || !prod) return null;
//                   const g = normalizeProductGroup(prod.product_group);
//                   const bp = formatBoxAndPiece(o.total_pieces, prod);
//                   return (
//                     <tr key={o.id} className="hover:bg-slate-50">
//                       <td className="py-2 px-3 font-medium">{store.name}</td>
//                       <td className="py-2 px-2">
//                         <span
//                           className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${GROUP_BADGE_STYLE[g]}`}
//                         >
//                           {g}
//                         </span>
//                       </td>
//                       <td className="py-2 px-3">{prod.name}</td>
//                       <td className="py-2 px-3 text-right font-bold text-blue-700">
//                         {bp.formatted}
//                       </td>
//                       <td className="py-2 px-3 text-right">
//                         {(bp.equivalentBoxes * prod.weight_kg).toFixed(2)} กก.
//                       </td>
//                       <td className="py-2 px-2 text-center">
//                         <button
//                           onClick={() => onRemoveOrder(o.id)}
//                           className="text-rose-600 font-bold"
//                         >
//                           ✕
//                         </button>
//                       </td>
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           </div>
//         </div>

//         {/* รถขนส่งที่เปิดใช้งาน */}
//         <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
//           <h3 className="text-base font-bold text-slate-900">รถขนส่งที่เปิดใช้งาน</h3>
//           <div className="space-y-2">
//             {vehicles.map((v) => (
//               <label
//                 key={v.id}
//                 className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 cursor-pointer"
//               >
//                 <span className="flex items-center gap-2">
//                   <input
//                     type="checkbox"
//                     checked={v.active}
//                     onChange={(e) => onToggleVehicle(v.id, e.target.checked)}
//                   />
//                   <span className="font-bold">{v.plate}</span>
//                   <span className="text-slate-500 truncate max-w-[130px]">{v.name}</span>
//                 </span>
//                 <span className="font-mono">{v.max_weight_kg} กก.</span>
//               </label>
//             ))}
//           </div>
//         </div>
//       </div>

//       {/* การ์ดผลการคำนวณจัดรอบรถ (รวมทุกกลุ่ม) */}
//       <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
//         {trips.map((t, idx) => {
//           const groupsPresent = Array.from(
//             new Set(t.stops.flatMap((st) => st.items.map((it) => it.group)))
//           );
//           return (
//             <div
//               key={t.roundNo}
//               className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
//             >
//               <div className="flex justify-between items-start">
//                 <div>
//                   <span className="px-2.5 py-0.5 rounded-lg bg-blue-600 text-white text-xs font-bold">
//                     รอบที่ {t.roundNo}
//                   </span>
//                   <h4 className="text-base font-bold mt-1">
//                     {t.vehicle.plate} — {t.vehicle.name}
//                   </h4>
//                 </div>
//                 <div className="text-right text-xs">
//                   <div className="font-bold text-blue-700 text-sm">
//                     {t.usedWeightKg.toFixed(1)} / {t.maxW.toFixed(0)} กก.
//                   </div>
//                   <div className="text-slate-500">{t.stops.length} ร้านค้า</div>
//                 </div>
//               </div>

//               <div className="flex flex-wrap items-center gap-1.5 text-xs">
//                 <span className="text-slate-500">กลุ่มในคันนี้:</span>
//                 {PRODUCT_GROUPS.filter((g) => groupsPresent.includes(g)).map((g) => (
//                   <span
//                     key={g}
//                     className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${GROUP_BADGE_STYLE[g]}`}
//                   >
//                     {g}
//                   </span>
//                 ))}
//               </div>

//               <button
//                 onClick={() => onOpenTripDispatch(idx)}
//                 className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
//               >
//                 พิมพ์ใบเบิกแยกกลุ่ม (ลัง/ชิ้น) & ใบจัดส่ง
//               </button>
//             </div>
//           );
//         })}
//       </div>
//     </div>
//   );
// };

// // frontend/src/pages/ImportOrdersPage.tsx
// import React, { useMemo, useState } from 'react';
// import * as XLSX from 'xlsx';
// import {
//   PRODUCT_GROUPS,
//   type AllocationOptions,
//   type AllocatedTrip,
//   type OrderItem,
//   type Product,
//   type ProductGroup,
//   type Store,
//   type Vehicle,
//   type Warehouse,
// } from '../types/database';
// import {
//   formatBoxAndPiece,
//   getPieceUnitLabel,
//   getPiecesPerBox,
//   normalizeProductGroup,
//   parseSmartSalesExcel,
// } from '../utils/excelParser';

// interface Props {
//   deliveryDate: string;
//   stores: Store[];
//   products: Product[];
//   vehicles: Vehicle[];
//   warehouses: Warehouse[];
//   selectedWarehouseId: string;
//   orders: OrderItem[];
//   trips: AllocatedTrip[];
//   options: AllocationOptions;
//   onChangeOptions: (next: AllocationOptions) => void;
//   onUpdateOrders: (next: OrderItem[]) => void;
//   onUpdateVehicles: (next: Vehicle[]) => void;
//   onSelectTripForRoute: (roundNo: number) => void;
//   onSelectTripForPrint: (roundNo: number) => void;
// }

// const GROUP_BADGE_STYLES: Record<ProductGroup, string> = {
//   URC: 'bg-blue-50 text-blue-700 border-blue-200',
//   SWC: 'bg-purple-50 text-purple-700 border-purple-200',
//   น้ำ: 'bg-cyan-50 text-cyan-700 border-cyan-200',
//   คลังสินค้า: 'bg-amber-50 text-amber-800 border-amber-200',
// };

// export const ImportOrdersPage: React.FC<Props> = ({
//   deliveryDate,
//   stores,
//   products,
//   vehicles,
//   orders,
//   trips,
//   options,
//   onChangeOptions,
//   onUpdateOrders,
//   onUpdateVehicles,
//   onSelectTripForRoute,
//   onSelectTripForPrint,
// }) => {
//   const [storeSearch, setStoreSearch] = useState('');
//   const [prodSearch, setProdSearch] = useState('');
//   const [selectedStoreId, setSelectedStoreId] = useState<string>(stores[0]?.id || '');
//   const [selectedProdId, setSelectedProdId] = useState<string>(products[0]?.id || '');
//   const [boxesInput, setBoxesInput] = useState<number>(5);
//   const [piecesInput, setPiecesInput] = useState<number>(0);
//   const [groupFilter, setGroupFilter] = useState<string>('ALL');
//   const [recalcTick, setRecalcTick] = useState(0);

//   // กรองรายชื่อร้านค้าและสินค้าตามคำค้นหา
//   const filteredStores = useMemo(() => {
//     const q = storeSearch.trim().toLowerCase();
//     if (!q) return stores.slice(0, 150);
//     return stores
//       .filter(
//         (s) =>
//           (s.code || '').toLowerCase().includes(q) ||
//           s.name.toLowerCase().includes(q) ||
//           (s.district || '').toLowerCase().includes(q)
//       )
//       .slice(0, 150);
//   }, [stores, storeSearch]);

//   const filteredProducts = useMemo(() => {
//     const q = prodSearch.trim().toLowerCase();
//     if (!q) return products.slice(0, 150);
//     return products
//       .filter(
//         (p) =>
//           p.sku.toLowerCase().includes(q) ||
//           p.name.toLowerCase().includes(q) ||
//           normalizeProductGroup(p.product_group).toLowerCase().includes(q)
//       )
//       .slice(0, 150);
//   }, [products, prodSearch]);

//   const activeStoreId =
//     filteredStores.some((s) => s.id === selectedStoreId)
//       ? selectedStoreId
//       : filteredStores[0]?.id || stores[0]?.id || '';

//   const activeProdId =
//     filteredProducts.some((p) => p.id === selectedProdId)
//       ? selectedProdId
//       : filteredProducts[0]?.id || products[0]?.id || '';

//   const currentProduct = products.find((p) => p.id === activeProdId);

//   // คำนวณยอดรวมทั้งหมด + ยอดแยกตาม 4 กลุ่ม (URC / SWC / น้ำ / คลังสินค้า)
//   const summary = useMemo(() => {
//     const uniqueStores = new Set<string>();
//     let totalWeightKg = 0;
//     let totalVolumeM3 = 0;
//     let totalEqBoxes = 0;

//     const byGroup: Record<ProductGroup, { boxes: number; weightKg: number }> = {
//       URC: { boxes: 0, weightKg: 0 },
//       SWC: { boxes: 0, weightKg: 0 },
//       น้ำ: { boxes: 0, weightKg: 0 },
//       คลังสินค้า: { boxes: 0, weightKg: 0 },
//     };

//     orders.forEach((o) => {
//       uniqueStores.add(o.store_id);
//       const p = products.find((item) => item.id === o.product_id);
//       if (!p) return;

//       const g = normalizeProductGroup(p.product_group);
//       const qtyInfo = formatBoxAndPiece(o.total_pieces, p);
//       const w = qtyInfo.equivalentBoxes * (p.weight_kg || 0);
//       const v =
//         qtyInfo.equivalentBoxes *
//         (((p.width_cm || 0) * (p.length_cm || 0) * (p.height_cm || 0)) / 1_000_000);

//       totalWeightKg += w;
//       totalVolumeM3 += v;
//       totalEqBoxes += qtyInfo.equivalentBoxes;

//       byGroup[g].boxes += qtyInfo.equivalentBoxes;
//       byGroup[g].weightKg += w;
//     });

//     return {
//       storeCount: uniqueStores.size,
//       totalWeightKg,
//       totalVolumeM3,
//       totalEqBoxes,
//       byGroup,
//     };
//   }, [orders, products]);

//   // เพิ่มรายการสั่งซื้อด้วยตนเอง (ลัง + เศษชิ้น)
//   const handleAddOrder = (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!activeStoreId || !activeProdId) return;
//     const p = products.find((item) => item.id === activeProdId);
//     const ppb = getPiecesPerBox(p);
//     const totalPieces = Math.max(0, Math.round((Number(boxesInput) || 0) * ppb + (Number(piecesInput) || 0)));
//     if (totalPieces <= 0) return;

//     const newOrder: OrderItem = {
//       id: `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
//       delivery_date: deliveryDate,
//       store_id: activeStoreId,
//       product_id: activeProdId,
//       total_pieces: totalPieces,
//     };

//     onUpdateOrders([newOrder, ...orders]);
//     setPiecesInput(0);
//   };

//   // นำเข้าไฟล์ Excel / SmartSales
//   const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
//     const file = e.target.files?.[0];
//     if (!file) return;
//     try {
//       const rows = await parseSmartSalesExcel(file);
//       if (!rows.length) {
//         alert('ไม่พบรายการสั่งซื้อในไฟล์ Excel');
//         return;
//       }

//       const importedOrders: OrderItem[] = [];
//       let skipped = 0;

//       rows.forEach((r, idx) => {
//         const matchedStore =
//           stores.find((s) => (s.code || s.id).toLowerCase() === r.storeCode.toLowerCase()) ||
//           stores.find((s) => s.name.toLowerCase().includes(r.storeName.toLowerCase()));

//         const matchedProd =
//           products.find((p) => p.sku.toLowerCase() === r.prodCode.toLowerCase()) ||
//           products.find((p) => p.name.toLowerCase().includes(r.prodName.toLowerCase()));

//         if (!matchedStore || !matchedProd) {
//           skipped++;
//           return;
//         }

//         const ppb = getPiecesPerBox(matchedProd);
//         const isBoxUnit =
//           !r.unitRaw ||
//           r.unitRaw.includes('ลัง') ||
//           r.unitRaw.toLowerCase().includes('box') ||
//           r.unitRaw.toLowerCase().includes('ctn');
//         const totalPieces = isBoxUnit ? Math.round(r.qtyRaw * ppb) : Math.round(r.qtyRaw);

//         if (totalPieces > 0) {
//           importedOrders.push({
//             id: `IMP-${Date.now()}-${idx}`,
//             delivery_date: deliveryDate,
//             store_id: matchedStore.id,
//             product_id: matchedProd.id,
//             total_pieces: totalPieces,
//             invoice_no: r.invoiceNo,
//           });
//         }
//       });

//       if (importedOrders.length > 0) {
//         onUpdateOrders([...importedOrders, ...orders]);
//         alert(
//           `นำเข้ารายการสั่งซื้อสำเร็จ ${importedOrders.length.toLocaleString()} รายการ` +
//             (skipped > 0 ? ` (ข้ามรายการที่ไม่พบรหัส ${skipped} แถว)` : '')
//         );
//       } else {
//         alert('ไม่พบรหัสร้านค้าหรือรหัสสินค้าที่ตรงกับฐานข้อมูลหลัก');
//       }
//     } catch (err) {
//       console.error(err);
//       alert('เกิดข้อผิดพลาดในการอ่านไฟล์ Excel');
//     } finally {
//       e.target.value = '';
//     }
//   };

//   // ดาวน์โหลดไฟล์ Excel ตัวอย่าง
//   const handleDownloadSampleExcel = () => {
//     const sampleStore = stores[0];
//     const sampleProd = products[0];
//     const ws = XLSX.utils.json_to_sheet([
//       {
//         รหัสร้านค้า: sampleStore?.code || 'WSM0000001',
//         ชื่อร้านค้า: sampleStore?.name || 'ที.เอส.เซ็นเตอร์',
//         รหัสสินค้า: sampleProd?.sku || 'A0001',
//         ชื่อสินค้า: sampleProd?.name || 'ข้าวตราฉัตร ถุงน้ำเงิน 1 kg',
//         จำนวน: 5,
//         หน่วย: 'ลัง',
//         เลขที่บิล: 'SO-20261128-01',
//       },
//     ]);
//     const wb = XLSX.utils.book_new();
//     XLSX.utils.book_append_sheet(wb, ws, 'Orders');
//     XLSX.writeFile(wb, 'ตัวอย่างใบสั่งซื้อ_SmartSales.xlsx');
//   };

//   const displayedOrders = useMemo(() => {
//     if (groupFilter === 'ALL') return orders;
//     return orders.filter((o) => {
//       const p = products.find((item) => item.id === o.product_id);
//       return normalizeProductGroup(p?.product_group) === groupFilter;
//     });
//   }, [orders, products, groupFilter]);

//   return (
//     <div className="space-y-4">
//       {/* 1. แถบสรุป 4 การ์ดด้านบน (สไตล์เดียวกับ Demo รูปที่ 1) */}
//       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
//         <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
//           <div className="text-xs font-medium text-slate-500">จำนวนรายการ/จุดส่งที่เลือก</div>
//           <div className="text-2xl font-extrabold text-slate-900 mt-1">
//             {summary.storeCount.toLocaleString()} จุด
//           </div>
//           <div className="text-[11px] text-slate-400 mt-0.5">
//             รวม {summary.totalEqBoxes.toFixed(1)} ลัง ({orders.length.toLocaleString()} รายการ)
//           </div>
//         </div>

//         <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
//           <div className="text-xs font-medium text-slate-500">น้ำหนักสินค้ารวมทั้งหมด</div>
//           <div className="text-2xl font-extrabold text-blue-600 mt-1">
//             {summary.totalWeightKg.toLocaleString('en-US', {
//               minimumFractionDigits: 2,
//               maximumFractionDigits: 2,
//             })}{' '}
//             กก.
//           </div>
//           <div className="text-[11px] text-slate-400 mt-0.5">
//             คำนวณจาก (น้ำหนักต่อลัง × จำนวนลัง/ชิ้น)
//           </div>
//         </div>

//         <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
//           <div className="text-xs font-medium text-slate-500">ปริมาตรกล่องรวมทั้งหมด</div>
//           <div className="text-2xl font-extrabold text-emerald-600 mt-1">
//             {summary.totalVolumeM3.toFixed(3)} m³
//           </div>
//           <div className="text-[11px] text-slate-400 mt-0.5">
//             {(summary.totalVolumeM3 * 1000).toFixed(1)} ลิตร
//           </div>
//         </div>

//         <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
//           <div className="text-xs font-medium text-slate-500">รอบรถ / คันรถที่จัดสรร</div>
//           <div className="text-2xl font-extrabold text-indigo-600 mt-1">
//             {trips.length.toLocaleString()} รอบ
//           </div>
//           <div className="text-[11px] text-emerald-600 font-semibold mt-0.5">
//             {trips.length > 0 ? 'น้ำหนักและปริมาตรอยู่ในพิกัด' : 'รอเพิ่มรายการสั่งซื้อ'}
//           </div>
//         </div>
//       </div>

//       {/* 2. แถบยอดแยกตามกลุ่ม (จัดรถรวมทุกกลุ่ม) — คงไว้ตามที่ต้องการ */}
//       <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
//         <div className="flex flex-wrap items-center gap-2 text-xs">
//           <span className="font-bold text-slate-700 mr-1">
//             ยอดแยกตามกลุ่ม (จัดรถรวมทุกกลุ่ม):
//           </span>
//           {PRODUCT_GROUPS.map((g) => {
//             const stat = summary.byGroup[g];
//             return (
//               <span
//                 key={g}
//                 className={`px-3 py-1 rounded-full border font-semibold ${GROUP_BADGE_STYLES[g]}`}
//               >
//                 {g}: {stat.boxes.toFixed(1)} ลัง ({stat.weightKg.toFixed(1)} กก.)
//               </span>
//             );
//           })}
//         </div>

//         <select
//           value={groupFilter}
//           onChange={(e) => setGroupFilter(e.target.value)}
//           className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
//         >
//           <option value="ALL">แสดงทุกกลุ่มรวมกัน</option>
//           {PRODUCT_GROUPS.map((g) => (
//             <option key={g} value={g}>
//               กรองเฉพาะกลุ่ม {g}
//             </option>
//           ))}
//         </select>
//       </div>

//       {/* 3. โซนหลัก 2 คอลัมน์: ซ้าย = เพิ่มใบสั่งซื้อ & ตาราง | ขวา = ตั้งค่าจัดรถอัตโนมัติ */}
//       <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
//         {/* คอลัมน์ซ้าย (7 ส่วน) */}
//         <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
//           <div className="flex flex-wrap items-start justify-between gap-2">
//             <div>
//               <h2 className="text-base font-extrabold text-slate-900">
//                 เพิ่มใบสั่งซื้อลงในรอบการจัดส่ง ({deliveryDate})
//               </h2>
//               <p className="text-xs text-slate-500">
//                 ระบุจำนวนสั่งซื้อเป็น ลัง + เศษชิ้น หรือนำเข้าไฟล์ Excel / SmartSales
//               </p>
//             </div>

//             <div className="flex flex-wrap items-center gap-2">
//               <button
//                 type="button"
//                 onClick={handleDownloadSampleExcel}
//                 className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
//               >
//                 โหลดใบสั่งซื้อตัวอย่าง
//               </button>

//               <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-semibold">
//                 นำเข้า Excel (.xlsx)
//                 <input
//                   type="file"
//                   accept=".xlsx,.xls,.csv"
//                   className="hidden"
//                   onChange={handleImportExcel}
//                 />
//               </label>

//               {orders.length > 0 && (
//                 <button
//                   type="button"
//                   onClick={() => {
//                     if (window.confirm('ต้องการล้างรายการสั่งซื้อทั้งหมดใช่หรือไม่?')) {
//                       onUpdateOrders([]);
//                     }
//                   }}
//                   className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold"
//                 >
//                   ล้างรายการ
//                 </button>
//               )}
//             </div>
//           </div>

//           {/* กล่องฟอร์มเลือก ร้านค้า + สินค้า + ลัง/ชิ้น */}
//           <form
//             onSubmit={handleAddOrder}
//             className="bg-slate-50/80 rounded-2xl border border-slate-200 p-4 space-y-3 text-xs"
//           >
//             <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
//               {/* เลือกร้านค้า */}
//               <div className="sm:col-span-5 space-y-1.5">
//                 <label className="block text-[11px] font-bold text-slate-700">ร้านค้าปลายทาง</label>
//                 <input
//                   type="search"
//                   placeholder="พิมพ์ค้นหาร้าน (ชื่อ / รหัส / อำเภอ)..."
//                   value={storeSearch}
//                   onChange={(e) => setStoreSearch(e.target.value)}
//                   className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5"
//                 />
//                 <select
//                   value={activeStoreId}
//                   onChange={(e) => setSelectedStoreId(e.target.value)}
//                   className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-medium"
//                 >
//                   {filteredStores.map((s) => (
//                     <option key={s.id} value={s.id}>
//                       {s.name} [{s.code || s.id}]
//                     </option>
//                   ))}
//                 </select>
//               </div>

//               {/* เลือกสินค้า */}
//               <div className="sm:col-span-7 space-y-1.5">
//                 <label className="block text-[11px] font-bold text-slate-700">
//                   สินค้า (แยกกลุ่มอัตโนมัติ)
//                 </label>
//                 <input
//                   type="search"
//                   placeholder="พิมพ์ค้นหาสินค้า (ชื่อ / SKU / กลุ่ม)..."
//                   value={prodSearch}
//                   onChange={(e) => setProdSearch(e.target.value)}
//                   className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5"
//                 />
//                 <select
//                   value={activeProdId}
//                   onChange={(e) => setSelectedProdId(e.target.value)}
//                   className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-medium"
//                 >
//                   {filteredProducts.map((p) => (
//                     <option key={p.id} value={p.id}>
//                       [{normalizeProductGroup(p.product_group)}] {p.sku} - {p.name}
//                     </option>
//                   ))}
//                 </select>
//               </div>
//             </div>

//             {/* แถวกรอกจำนวน ลัง + เศษชิ้น + ปุ่มเพิ่ม */}
//             <div className="grid grid-cols-12 gap-2.5 items-end pt-1">
//               <div className="col-span-4 sm:col-span-3">
//                 <label className="block text-[11px] font-semibold text-slate-600 mb-1">
//                   จำนวน (ลัง)
//                 </label>
//                 <div className="relative">
//                   <input
//                     type="number"
//                     min={0}
//                     value={boxesInput}
//                     onChange={(e) => setBoxesInput(Number(e.target.value))}
//                     className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 pr-9 font-bold"
//                   />
//                   <span className="absolute right-3 top-2 text-slate-400 text-[11px]">ลัง</span>
//                 </div>
//               </div>

//               <div className="col-span-4 sm:col-span-3">
//                 <label className="block text-[11px] font-semibold text-slate-600 mb-1">
//                   เศษ ({getPieceUnitLabel(currentProduct)})
//                 </label>
//                 <div className="relative">
//                   <input
//                     type="number"
//                     min={0}
//                     value={piecesInput}
//                     onChange={(e) => setPiecesInput(Number(e.target.value))}
//                     className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 pr-10 font-bold"
//                   />
//                   <span className="absolute right-2.5 top-2 text-slate-400 text-[11px]">
//                     {getPieceUnitLabel(currentProduct)}
//                   </span>
//                 </div>
//               </div>

//               <div className="col-span-4 sm:col-span-6">
//                 <button
//                   type="submit"
//                   className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl py-2 px-4 shadow-sm"
//                 >
//                   + เพิ่มรายการสั่งซื้อ
//                 </button>
//               </div>
//             </div>
//           </form>

//           {/* ตารางรายการสั่งซื้อ */}
//           <div className="overflow-x-auto max-h-[440px]">
//             <table className="w-full text-left text-xs">
//               <thead className="bg-slate-50 text-slate-600 font-semibold border-y border-slate-200 sticky top-0">
//                 <tr>
//                   <th className="py-2.5 px-2.5">ร้านค้า</th>
//                   <th className="py-2.5 px-2 text-center">กลุ่ม</th>
//                   <th className="py-2.5 px-2.5">สินค้า</th>
//                   <th className="py-2.5 px-2 text-right">จำนวน</th>
//                   <th className="py-2.5 px-2.5 text-right">น้ำหนักรวม</th>
//                   <th className="py-2.5 px-2 text-right">ปริมาตร</th>
//                   <th className="py-2.5 px-2 text-center">จัดการ</th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-slate-100">
//                 {displayedOrders.length === 0 ? (
//                   <tr>
//                     <td colSpan={7} className="py-10 text-center text-slate-400">
//                       ยังไม่มีรายการสั่งซื้อ — เลือกร้านค้าและสินค้าด้านบน หรือนำเข้าไฟล์ Excel
//                     </td>
//                   </tr>
//                 ) : (
//                   displayedOrders.map((o) => {
//                     const s = stores.find((item) => item.id === o.store_id);
//                     const p = products.find((item) => item.id === o.product_id);
//                     const g = normalizeProductGroup(p?.product_group);
//                     const qtyInfo = formatBoxAndPiece(o.total_pieces, p);
//                     const weightKg = qtyInfo.equivalentBoxes * (p?.weight_kg || 0);
//                     const volM3 =
//                       qtyInfo.equivalentBoxes *
//                       (((p?.width_cm || 0) * (p?.length_cm || 0) * (p?.height_cm || 0)) / 1_000_000);

//                     return (
//                       <tr key={o.id} className="hover:bg-slate-50">
//                         <td className="py-2.5 px-2.5">
//                           <div className="font-bold text-slate-900">{s?.name || o.store_id}</div>
//                           <div className="text-[11px] text-slate-400">{s?.district}</div>
//                         </td>
//                         <td className="py-2.5 px-2 text-center">
//                           <span
//                             className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${GROUP_BADGE_STYLES[g]}`}
//                           >
//                             {g}
//                           </span>
//                         </td>
//                         <td className="py-2.5 px-2.5">
//                           <div className="font-semibold text-slate-800">{p?.name || o.product_id}</div>
//                           <div className="text-[11px] text-slate-400">
//                             {p?.weight_kg || 0} กก./ลัง • กล่อง {p?.width_cm || 0}×{p?.length_cm || 0}×
//                             {p?.height_cm || 0} ซม.
//                           </div>
//                         </td>
//                         <td className="py-2.5 px-2 text-right font-bold text-slate-900">
//                           {qtyInfo.formatted}
//                         </td>
//                         <td className="py-2.5 px-2.5 text-right font-extrabold text-blue-600">
//                           {weightKg.toFixed(2)} กก.
//                         </td>
//                         <td className="py-2.5 px-2 text-right font-semibold text-emerald-600">
//                           {volM3.toFixed(3)} m³
//                         </td>
//                         <td className="py-2.5 px-2 text-center">
//                           <button
//                             type="button"
//                             onClick={() => onUpdateOrders(orders.filter((item) => item.id !== o.id))}
//                             className="text-rose-600 hover:text-rose-800 font-semibold"
//                           >
//                             ลบ
//                           </button>
//                         </td>
//                       </tr>
//                     );
//                   })
//                 )}
//               </tbody>
//             </table>
//           </div>
//         </div>

//         {/* คอลัมน์ขวา (5 ส่วน) — ตั้งค่าการคำนวณจัดรถอัตโนมัติ */}
//         <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
//           <div>
//             <h2 className="text-base font-extrabold text-slate-900">
//               ตั้งค่าการคำนวณจัดรถอัตโนมัติ
//             </h2>
//             <p className="text-xs text-slate-500">
//               จำกัดตามพิกัดน้ำหนัก (กก.) และขนาดตู้รถ (กว้าง × ยาว × สูง) ของรถแต่ละคัน
//             </p>
//           </div>

//           <div className="space-y-3 text-xs">
//             <div>
//               <label className="block text-[11px] font-bold text-slate-700 mb-1">
//                 กลยุทธ์การแบ่งรถ/รอบส่ง
//               </label>
//               <select
//                 value={options.strategy}
//                 onChange={(e) =>
//                   onChangeOptions({
//                     ...options,
//                     strategy: e.target.value as AllocationOptions['strategy'],
//                   })
//                 }
//                 className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
//               >
//                 <option value="geo_cluster">จัดกลุ่มตามทิศทาง/พื้นที่ — ใช้รถน้อยที่สุด (แนะนำ)</option>
//                 <option value="heavy_first">เรียงร้านน้ำหนักมากลงรถก่อน</option>
//               </select>
//             </div>

//             <div className="grid grid-cols-2 gap-3">
//               <div>
//                 <label className="block text-[11px] font-bold text-slate-700 mb-1">
//                   เผื่อความปลอดภัยน้ำหนัก (%)
//                 </label>
//                 <input
//                   type="number"
//                   min={50}
//                   max={100}
//                   value={options.safetyWeightPct}
//                   onChange={(e) =>
//                     onChangeOptions({ ...options, safetyWeightPct: Number(e.target.value) })
//                   }
//                   className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
//                 />
//               </div>

//               <div>
//                 <label className="block text-[11px] font-bold text-slate-700 mb-1">
//                   เผื่อพื้นที่จัดเรียงกล่อง (%)
//                 </label>
//                 <input
//                   type="number"
//                   min={50}
//                   max={100}
//                   value={options.safetyVolumePct}
//                   onChange={(e) =>
//                     onChangeOptions({ ...options, safetyVolumePct: Number(e.target.value) })
//                   }
//                   className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
//                 />
//               </div>
//             </div>

//             {/* กล่องติ๊กตรวจปริมาตรกล่องด้วย */}
//             <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer">
//               <input
//                 type="checkbox"
//                 checked={options.useVolumeLimit}
//                 onChange={(e) =>
//                   onChangeOptions({ ...options, useVolumeLimit: e.target.checked })
//                 }
//                 className="mt-0.5 rounded text-blue-600"
//               />
//               <span className="text-[11px] text-slate-700 leading-relaxed">
//                 <b>ตรวจปริมาตรกล่องด้วย</b> (ถ้าไม่ติ๊ก = คิดจากน้ำหนักอย่างเดียว) — ติ๊กเมื่อกรอกขนาดตู้รถและขนาดกล่องสินค้าครบแล้วเท่านั้น
//               </span>
//             </label>

//             {/* รายการรถขนส่งที่เปิดใช้งานในระบบ */}
//             <div className="border border-slate-200 rounded-2xl p-3.5 space-y-2">
//               <div className="text-[11px] font-bold text-slate-700">รถขนส่งที่เปิดใช้งานในระบบ</div>
//               <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
//                 {vehicles.map((v) => {
//                   const hasDim =
//                     (v.width_cm || 0) > 0 && (v.length_cm || 0) > 0 && (v.height_cm || 0) > 0;
//                   return (
//                     <label
//                       key={v.id}
//                       className="flex items-center justify-between p-2 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer"
//                     >
//                       <div className="flex items-center gap-2">
//                         <input
//                           type="checkbox"
//                           checked={v.active}
//                           onChange={() =>
//                             onUpdateVehicles(
//                               vehicles.map((item) =>
//                                 item.id === v.id ? { ...item, active: !item.active } : item
//                               )
//                             )
//                           }
//                           className="rounded text-blue-600"
//                         />
//                         <div>
//                           <span className="font-bold text-slate-900">{v.plate}</span>{' '}
//                           <span className="text-slate-500">({v.name})</span>
//                           {hasDim && (
//                             <div className="text-[10px] text-emerald-600 font-mono">
//                               ขนาด {v.width_cm}×{v.length_cm}×{v.height_cm} ซม.
//                             </div>
//                           )}
//                         </div>
//                       </div>
//                       <span className="font-bold text-slate-700">
//                         {Number(v.max_weight_kg || 0).toLocaleString()} กก.
//                       </span>
//                     </label>
//                   );
//                 })}
//               </div>
//             </div>

//             <button
//               type="button"
//               onClick={() => {
//                 setRecalcTick((t) => t + 1);
//                 onChangeOptions({ ...options });
//               }}
//               className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl py-2.5 px-4 shadow-sm"
//             >
//               ↻ คำนวณจัดรอบรถและเส้นทางใหม่ทันที {recalcTick > 0 ? '' : ''}
//             </button>
//           </div>
//         </div>
//       </div>

//       {/* 4. ผลการคำนวณจัดรอบรถ (Vehicle Load Breakdown — เหมือน Demo รูปที่ 2) */}
//       {trips.length > 0 && (
//         <div className="space-y-3 pt-2">
//           <div>
//             <h2 className="text-base font-extrabold text-slate-900">
//               ผลการคำนวณจัดรอบรถ (Vehicle Load Breakdown)
//             </h2>
//             <p className="text-xs text-slate-500">
//               แสดงสัดส่วนการใช้น้ำหนักและปริมาตรกล่องของแต่ละรอบรถ พร้อมปุ่มดูเส้นทางหรือพิมพ์ใบจัดส่ง
//             </p>
//           </div>

//           <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
//             {trips.map((trip) => {
//               const weightPct = Math.min(
//                 100,
//                 trip.vehicle.max_weight_kg > 0
//                   ? (trip.usedWeightKg / trip.vehicle.max_weight_kg) * 100
//                   : 0
//               );

//               return (
//                 <div
//                   key={trip.roundNo}
//                   className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5"
//                 >
//                   <div className="flex items-start justify-between gap-2">
//                     <div>
//                       <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">
//                         รอบที่ {trip.roundNo}
//                       </span>
//                       <div className="text-base font-extrabold text-slate-900 mt-1">
//                         {trip.vehicle.plate} — {trip.vehicle.name}
//                       </div>
//                       <div className="text-xs text-slate-500">{trip.stops.length} จุดส่ง</div>
//                     </div>

//                     <div className="flex items-center gap-2">
//                       <button
//                         type="button"
//                         onClick={() => onSelectTripForRoute(trip.roundNo)}
//                         className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
//                       >
//                         ดูแผนที่
//                       </button>
//                       <button
//                         type="button"
//                         onClick={() => onSelectTripForPrint(trip.roundNo)}
//                         className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold"
//                       >
//                         ใบจัดส่ง
//                       </button>
//                     </div>
//                   </div>

//                   {/* แถบน้ำหนักบรรทุก */}
//                   <div className="space-y-1 text-xs">
//                     <div className="flex justify-between font-semibold">
//                       <span className="text-slate-600">น้ำหนักบรรทุก</span>
//                       <span className="text-slate-900">
//                         {trip.usedWeightKg.toFixed(1)} / {trip.vehicle.max_weight_kg} กก. (
//                         {weightPct.toFixed(1)}%)
//                       </span>
//                     </div>
//                     <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
//                       <div
//                         className={`h-full rounded-full ${
//                           weightPct > 95 ? 'bg-rose-500' : 'bg-blue-600'
//                         }`}
//                         style={{ width: `${weightPct}%` }}
//                       />
//                     </div>
//                   </div>

//                   {/* ปริมาตรกล่อง */}
//                   <div className="flex justify-between text-xs font-semibold text-slate-600">
//                     <span>ปริมาตรกล่อง/พื้นที่บรรทุก</span>
//                     <span className="text-emerald-700">{trip.usedVolumeM3.toFixed(3)} m³</span>
//                   </div>

//                   {/* รายชื่อจุดส่งในรอบนี้ */}
//                   <div className="space-y-1.5 pt-1">
//                     <div className="text-[11px] font-bold text-slate-500">ลำดับจุดส่งในรอบนี้:</div>
//                     {trip.stops.map((st, i) => (
//                       <div
//                         key={st.store.id}
//                         className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-xs"
//                       >
//                         <div className="truncate pr-2">
//                           <span className="font-extrabold text-blue-600 mr-1.5">#{i + 1}</span>
//                           <span className="font-bold text-slate-900">{st.store.name}</span>{' '}
//                           <span className="text-slate-400">({st.store.district})</span>
//                         </div>
//                         <div className="font-semibold text-slate-700 whitespace-nowrap">
//                           {st.totalWeightKg.toFixed(1)} กก. • {st.totalVolumeM3.toFixed(2)} m³
//                         </div>
//                       </div>
//                     ))}
//                   </div>
//                 </div>
//               );
//             })}
//           </div>
//         </div>
//       )}
//     </div>
//   );
// };


// frontend/src/pages/ImportOrdersPage.tsx
import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  PRODUCT_GROUPS,
  type AllocationOptions,
  type AllocatedTrip,
  type OrderItem,
  type Product,
  type ProductGroup,
  type Store,
  type Vehicle,
  type Warehouse,
} from '../types/database';
import {
  findMatchingStore,
  formatBoxAndPiece,
  getPieceUnitLabel,
  getPiecesPerBox,
  normalizeProductGroup,
  parseMultiSheetPOExcel,
  type MultiSheetParseResult,
} from '../utils/excelParser';

interface Props {
  deliveryDate: string;
  stores: Store[];
  products: Product[];
  vehicles: Vehicle[];
  warehouses: Warehouse[];
  selectedWarehouseId: string;
  orders: OrderItem[];
  trips: AllocatedTrip[];
  options: AllocationOptions;
  onChangeOptions: (next: AllocationOptions) => void;
  onUpdateOrders: (next: OrderItem[]) => void;
  onUpdateVehicles: (next: Vehicle[]) => void;
  onSelectTripForRoute: (roundNo: number) => void;
  onSelectTripForPrint: (roundNo: number) => void;
}

const GROUP_BADGE_STYLES: Record<ProductGroup, string> = {
  URC: 'bg-blue-50 text-blue-700 border-blue-200',
  SWC: 'bg-purple-50 text-purple-700 border-purple-200',
  น้ำ: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  คลังสินค้า: 'bg-amber-50 text-amber-800 border-amber-200',
};

const STORE_ALIAS_STORAGE_KEY = 'wasan_store_aliases_v1';

export const ImportOrdersPage: React.FC<Props> = ({
  deliveryDate,
  stores,
  products,
  vehicles,
  orders,
  trips,
  options,
  onChangeOptions,
  onUpdateOrders,
  onUpdateVehicles,
  onSelectTripForRoute,
  onSelectTripForPrint,
}) => {
  const [storeSearch, setStoreSearch] = useState('');
  const [prodSearch, setProdSearch] = useState('');
  const [selectedStoreId, setSelectedStoreId] = useState<string>(stores[0]?.id || '');
  const [selectedProdId, setSelectedProdId] = useState<string>(products[0]?.id || '');
  const [boxesInput, setBoxesInput] = useState<number>(5);
  const [piecesInput, setPiecesInput] = useState<number>(0);
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [recalcTick, setRecalcTick] = useState(0);

  // State สำหรับ Modal นำเข้าไฟล์ Excel แบบหลายชีต (เหมือนในภาพ Demo)
  const [importModalData, setImportModalData] = useState<MultiSheetParseResult | null>(null);
  const [selectedImportDate, setSelectedImportDate] = useState<string>('ALL');
  const [clearBeforeImport, setClearBeforeImport] = useState<boolean>(true);
  const [manualStoreMap, setManualStoreMap] = useState<Record<string, string>>({});
  const [manualStoreQuery, setManualStoreQuery] = useState<Record<string, string>>({});
  const [savedAliases, setSavedAliases] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem(STORE_ALIAS_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  });
  const [importSummaryPopup, setImportSummaryPopup] = useState<{
    importedSheets: number;
    importedItems: number;
    skippedSheets: string[];
    unitWarnings: string[];
  } | null>(null);

  const filteredStores = useMemo(() => {
    const q = storeSearch.trim().toLowerCase();
    if (!q) return stores.slice(0, 150);
    return stores
      .filter(
        (s) =>
          (s.code || '').toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          (s.district || '').toLowerCase().includes(q)
      )
      .slice(0, 150);
  }, [stores, storeSearch]);

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    if (!q) return products.slice(0, 150);
    return products
      .filter(
        (p) =>
          p.sku.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          normalizeProductGroup(p.product_group).toLowerCase().includes(q)
      )
      .slice(0, 150);
  }, [products, prodSearch]);

  const activeStoreId =
    filteredStores.some((s) => s.id === selectedStoreId)
      ? selectedStoreId
      : filteredStores[0]?.id || stores[0]?.id || '';

  const activeProdId =
    filteredProducts.some((p) => p.id === selectedProdId)
      ? selectedProdId
      : filteredProducts[0]?.id || products[0]?.id || '';

  const currentProduct = products.find((p) => p.id === activeProdId);

  const summary = useMemo(() => {
    const uniqueStores = new Set<string>();
    let totalWeightKg = 0;
    let totalVolumeM3 = 0;
    let totalEqBoxes = 0;

    const byGroup: Record<ProductGroup, { boxes: number; weightKg: number }> = {
      URC: { boxes: 0, weightKg: 0 },
      SWC: { boxes: 0, weightKg: 0 },
      น้ำ: { boxes: 0, weightKg: 0 },
      คลังสินค้า: { boxes: 0, weightKg: 0 },
    };

    orders.forEach((o) => {
      uniqueStores.add(o.store_id);
      const p = products.find((item) => item.id === o.product_id);
      if (!p) return;

      const g = normalizeProductGroup(p.product_group);
      const qtyInfo = formatBoxAndPiece(o.total_pieces, p);
      const w = qtyInfo.equivalentBoxes * (p.weight_kg || 0);
      const v =
        qtyInfo.equivalentBoxes *
        (((p.width_cm || 0) * (p.length_cm || 0) * (p.height_cm || 0)) / 1_000_000);

      totalWeightKg += w;
      totalVolumeM3 += v;
      totalEqBoxes += qtyInfo.equivalentBoxes;

      byGroup[g].boxes += qtyInfo.equivalentBoxes;
      byGroup[g].weightKg += w;
    });

    return {
      storeCount: uniqueStores.size,
      totalWeightKg,
      totalVolumeM3,
      totalEqBoxes,
      byGroup,
    };
  }, [orders, products]);

  const handleAddOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStoreId || !activeProdId) return;
    const p = products.find((item) => item.id === activeProdId);
    const ppb = getPiecesPerBox(p);
    const totalPieces = Math.max(
      0,
      Math.round((Number(boxesInput) || 0) * ppb + (Number(piecesInput) || 0))
    );
    if (totalPieces <= 0) return;

    const newOrder: OrderItem = {
      id: `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      delivery_date: deliveryDate,
      store_id: activeStoreId,
      product_id: activeProdId,
      total_pieces: totalPieces,
    };

    onUpdateOrders([newOrder, ...orders]);
    setPiecesInput(0);
  };

  // 1. อ่านไฟล์ Excel แล้วเปิดหน้าต่างเลือกวันที่และจับคู่ร้านค้า
  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseMultiSheetPOExcel(file, deliveryDate);
      if (!parsed.sheets.length) {
        alert('ไม่พบใบสั่งซื้อในไฟล์ Excel (ข้ามชีตที่ไม่ใช่ใบสั่งซื้อทั้งหมด)');
        return;
      }

      // เลือกวันที่ที่มีรายการเยอะที่สุดเป็นค่าเริ่มต้น
      const dateCounts = new Map<string, number>();
      parsed.sheets.forEach((s) => {
        dateCounts.set(s.deliveryDateLabel, (dateCounts.get(s.deliveryDateLabel) || 0) + 1);
      });
      const bestDate =
        Array.from(dateCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || 'ALL';

      setSelectedImportDate(dateCounts.size > 1 ? bestDate : 'ALL');
      setManualStoreMap({});
      setManualStoreQuery({});
      setImportModalData(parsed);
    } catch (err) {
      console.error(err);
      alert('เกิดข้อผิดพลาดในการอ่านไฟล์ Excel');
    } finally {
      e.target.value = '';
    }
  };

  // คำนวณสถิติวันที่และรายการร้านที่ยังจับคู่ไม่เจอใน Modal
  const modalStats = useMemo(() => {
    if (!importModalData) return null;

    const dateGroups = new Map<string, { label: string; sheetCount: number; itemCount: number }>();
    let totalItemsAll = 0;

    importModalData.sheets.forEach((s) => {
      totalItemsAll += s.items.length;
      const cur = dateGroups.get(s.deliveryDateLabel) || {
        label: s.deliveryDateLabel,
        sheetCount: 0,
        itemCount: 0,
      };
      cur.sheetCount += 1;
      cur.itemCount += s.items.length;
      dateGroups.set(s.deliveryDateLabel, cur);
    });

    const activeSheets =
      selectedImportDate === 'ALL'
        ? importModalData.sheets
        : importModalData.sheets.filter((s) => s.deliveryDateLabel === selectedImportDate);

    let readyCount = 0;
    const unmatchedSheets: Array<{
      sheet: (typeof activeSheets)[0];
      suggestions: Store[];
    }> = [];

    activeSheets.forEach((sh) => {
      const manualId = manualStoreMap[sh.sheetName];
      if (manualId) {
        readyCount++;
        return;
      }
      const { matched, suggestions } = findMatchingStore(
        sh.rawStoreName,
        sh.storeCode,
        stores,
        savedAliases
      );
      if (matched) {
        readyCount++;
      } else {
        unmatchedSheets.push({ sheet: sh, suggestions });
      }
    });

    const totalItemsSelected = activeSheets.reduce((sum, s) => sum + s.items.length, 0);

    return {
      dateList: Array.from(dateGroups.values()),
      totalSheetsAll: importModalData.sheets.length,
      totalItemsAll,
      activeSheets,
      readyCount,
      unmatchedSheets,
      totalItemsSelected,
    };
  }, [importModalData, selectedImportDate, manualStoreMap, stores, savedAliases]);

  // 2. กดปุ่ม "นำเข้า" จาก Modal
  const handleConfirmModalImport = () => {
    if (!importModalData || !modalStats) return;

    const nextAliases = { ...savedAliases };
    const importedOrders: OrderItem[] = [];
    const skippedSheets: string[] = [];
    const unitWarnings: string[] = [];
    let importedSheetCount = 0;

    modalStats.activeSheets.forEach((sh, sIdx) => {
      const manualId = manualStoreMap[sh.sheetName];
      const autoMatch = findMatchingStore(
        sh.rawStoreName,
        sh.storeCode,
        stores,
        savedAliases
      ).matched;
      const store = manualId ? stores.find((s) => s.id === manualId) : autoMatch;

      if (!store) {
        skippedSheets.push(`${sh.sheetName} (${sh.rawStoreName})`);
        return;
      }

      // บันทึกความจำชื่อร้านไว้ใช้ครั้งต่อไป
      if (manualId) {
        nextAliases[sh.rawStoreName.trim()] = manualId;
      }

      let sheetHasItem = false;
      sh.items.forEach((item, iIdx) => {
        const matchedProd =
          products.find((p) => p.sku.toLowerCase() === item.prodCode.toLowerCase()) ||
          products.find((p) => p.name.toLowerCase() === item.prodName.toLowerCase()) ||
          products.find((p) => p.name.toLowerCase().includes(item.prodName.toLowerCase()));

        if (!matchedProd) return;

        const ppb = getPiecesPerBox(matchedProd);
        const uLower = item.unitRaw.toLowerCase();
        const isBoxUnit =
          !item.unitRaw ||
          uLower.includes('ลัง') ||
          uLower.includes('box') ||
          uLower.includes('ctn');

        // แจ้งเตือนหากใบสั่งซื้อระบุหน่วยเป็น แพ็ค/ชิ้น แต่ฐานข้อมูลคิดเป็นลัง
        if (!isBoxUnit && ppb > 1) {
          unitWarnings.push(
            `${matchedProd.sku} ${matchedProd.name}: ใบสั่งซื้อเป็น "${item.unitRaw}" แต่ฐานข้อมูลคิดเป็น "ลัง" (${sh.sheetName})`
          );
        }

        const totalPieces = isBoxUnit
          ? Math.round(item.qtyRaw * ppb)
          : Math.round(item.qtyRaw);

        if (totalPieces > 0) {
          sheetHasItem = true;
          importedOrders.push({
            id: `IMP-${Date.now()}-${sIdx}-${iIdx}`,
            delivery_date: deliveryDate,
            store_id: store.id,
            product_id: matchedProd.id,
            total_pieces: totalPieces,
            invoice_no: sh.invoiceNo,
          });
        }
      });

      if (sheetHasItem) importedSheetCount++;
    });

    setSavedAliases(nextAliases);
    try {
      localStorage.setItem(STORE_ALIAS_STORAGE_KEY, JSON.stringify(nextAliases));
    } catch {
      // ignore storage quota errors
    }

    if (clearBeforeImport) {
      onUpdateOrders(importedOrders);
    } else {
      onUpdateOrders([...importedOrders, ...orders]);
    }

    setImportModalData(null);
    setImportSummaryPopup({
      importedSheets: importedSheetCount,
      importedItems: importedOrders.length,
      skippedSheets,
      unitWarnings,
    });
  };

  const handleDownloadSampleExcel = () => {
    const sampleStore = stores[0];
    const sampleProd = products[0];
    const ws = XLSX.utils.json_to_sheet([
      {
        รหัสร้านค้า: sampleStore?.code || 'WSM0000001',
        ชื่อร้านค้า: sampleStore?.name || 'ที.เอส.เซ็นเตอร์',
        รหัสสินค้า: sampleProd?.sku || 'A0001',
        ชื่อสินค้า: sampleProd?.name || 'ข้าวตราฉัตร ถุงน้ำเงิน 1 kg',
        จำนวน: 5,
        หน่วย: 'ลัง',
        เลขที่บิล: 'SO-20261128-01',
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Orders');
    XLSX.writeFile(wb, 'ตัวอย่างใบสั่งซื้อ_SmartSales.xlsx');
  };

  const displayedOrders = useMemo(() => {
    if (groupFilter === 'ALL') return orders;
    return orders.filter((o) => {
      const p = products.find((item) => item.id === o.product_id);
      return normalizeProductGroup(p?.product_group) === groupFilter;
    });
  }, [orders, products, groupFilter]);

  return (
    <div className="space-y-4">
      {/* 1. แถบสรุป 4 การ์ดด้านบน */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">จำนวนรายการ/จุดส่งที่เลือก</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {summary.storeCount.toLocaleString()} จุด
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            รวม {summary.totalEqBoxes.toFixed(1)} ลัง ({orders.length.toLocaleString()} รายการ)
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">น้ำหนักสินค้ารวมทั้งหมด</div>
          <div className="text-2xl font-extrabold text-blue-600 mt-1">
            {summary.totalWeightKg.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{' '}
            กก.
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            คำนวณจาก (น้ำหนักต่อลัง × จำนวนลัง/ชิ้น)
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">ปริมาตรกล่องรวมทั้งหมด</div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">
            {summary.totalVolumeM3.toFixed(3)} m³
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {(summary.totalVolumeM3 * 1000).toFixed(1)} ลิตร
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">รอบรถ / คันรถที่จัดสรร</div>
          <div className="text-2xl font-extrabold text-indigo-600 mt-1">
            {trips.length.toLocaleString()} รอบ
          </div>
          <div className="text-[11px] text-emerald-600 font-semibold mt-0.5">
            {trips.length > 0 ? 'น้ำหนักและปริมาตรอยู่ในพิกัด' : 'รอเพิ่มรายการสั่งซื้อ'}
          </div>
        </div>
      </div>

      {/* 2. แถบยอดแยกตามกลุ่ม */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-slate-700 mr-1">
            ยอดแยกตามกลุ่ม (จัดรถรวมทุกกลุ่ม):
          </span>
          {PRODUCT_GROUPS.map((g) => {
            const stat = summary.byGroup[g];
            return (
              <span
                key={g}
                className={`px-3 py-1 rounded-full border font-semibold ${GROUP_BADGE_STYLES[g]}`}
              >
                {g}: {stat.boxes.toFixed(1)} ลัง ({stat.weightKg.toFixed(1)} กก.)
              </span>
            );
          })}
        </div>

        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
        >
          <option value="ALL">แสดงทุกกลุ่มรวมกัน</option>
          {PRODUCT_GROUPS.map((g) => (
            <option key={g} value={g}>
              กรองเฉพาะกลุ่ม {g}
            </option>
          ))}
        </select>
      </div>

      {/* 3. โซนหลัก 2 คอลัมน์ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                เพิ่มใบสั่งซื้อลงในรอบการจัดส่ง ({deliveryDate})
              </h2>
              <p className="text-xs text-slate-500">
                ระบุจำนวนสั่งซื้อเป็น ลัง + เศษชิ้น หรือนำเข้าไฟล์ Excel หลายชีต / SmartSales
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadSampleExcel}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
              >
                โหลดใบสั่งซื้อตัวอย่าง
              </button>

              <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                นำเข้า Excel (.xlsx)
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={handleImportExcel}
                />
              </label>

              {orders.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('ต้องการล้างรายการสั่งซื้อทั้งหมดใช่หรือไม่?')) {
                      onUpdateOrders([]);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold"
                >
                  ล้างรายการ
                </button>
              )}
            </div>
          </div>

          <form
            onSubmit={handleAddOrder}
            className="bg-slate-50/80 rounded-2xl border border-slate-200 p-4 space-y-3 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-5 space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-700">ร้านค้าปลายทาง</label>
                <input
                  type="search"
                  placeholder="พิมพ์ค้นหาร้าน (ชื่อ / รหัส / อำเภอ)..."
                  value={storeSearch}
                  onChange={(e) => setStoreSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5"
                />
                <select
                  value={activeStoreId}
                  onChange={(e) => setSelectedStoreId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-medium"
                >
                  {filteredStores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} [{s.code || s.id}]
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-7 space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-700">
                  สินค้า (แยกกลุ่มอัตโนมัติ)
                </label>
                <input
                  type="search"
                  placeholder="พิมพ์ค้นหาสินค้า (ชื่อ / SKU / กลุ่ม)..."
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5"
                />
                <select
                  value={activeProdId}
                  onChange={(e) => setSelectedProdId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-medium"
                >
                  {filteredProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{normalizeProductGroup(p.product_group)}] {p.sku} - {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2.5 items-end pt-1">
              <div className="col-span-4 sm:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  จำนวน (ลัง)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    value={boxesInput}
                    onChange={(e) => setBoxesInput(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 pr-9 font-bold"
                  />
                  <span className="absolute right-3 top-2 text-slate-400 text-[11px]">ลัง</span>
                </div>
              </div>

              <div className="col-span-4 sm:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  เศษ ({getPieceUnitLabel(currentProduct)})
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    value={piecesInput}
                    onChange={(e) => setPiecesInput(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 pr-10 font-bold"
                  />
                  <span className="absolute right-2.5 top-2 text-slate-400 text-[11px]">
                    {getPieceUnitLabel(currentProduct)}
                  </span>
                </div>
              </div>

              <div className="col-span-4 sm:col-span-6">
                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl py-2 px-4 shadow-sm"
                >
                  + เพิ่มรายการสั่งซื้อ
                </button>
              </div>
            </div>
          </form>

          <div className="overflow-x-auto max-h-[440px]">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-y border-slate-200 sticky top-0">
                <tr>
                  <th className="py-2.5 px-2.5">ร้านค้า</th>
                  <th className="py-2.5 px-2 text-center">กลุ่ม</th>
                  <th className="py-2.5 px-2.5">สินค้า</th>
                  <th className="py-2.5 px-2 text-right">จำนวน</th>
                  <th className="py-2.5 px-2.5 text-right">น้ำหนักรวม</th>
                  <th className="py-2.5 px-2 text-right">ปริมาตร</th>
                  <th className="py-2.5 px-2 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      ยังไม่มีรายการสั่งซื้อ — เลือกร้านค้าและสินค้าด้านบน หรือนำเข้าไฟล์ Excel
                    </td>
                  </tr>
                ) : (
                  displayedOrders.map((o) => {
                    const s = stores.find((item) => item.id === o.store_id);
                    const p = products.find((item) => item.id === o.product_id);
                    const g = normalizeProductGroup(p?.product_group);
                    const qtyInfo = formatBoxAndPiece(o.total_pieces, p);
                    const weightKg = qtyInfo.equivalentBoxes * (p?.weight_kg || 0);
                    const volM3 =
                      qtyInfo.equivalentBoxes *
                      (((p?.width_cm || 0) * (p?.length_cm || 0) * (p?.height_cm || 0)) / 1_000_000);

                    return (
                      <tr key={o.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-2.5">
                          <div className="font-bold text-slate-900">{s?.name || o.store_id}</div>
                          <div className="text-[11px] text-slate-400">{s?.district}</div>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${GROUP_BADGE_STYLES[g]}`}
                          >
                            {g}
                          </span>
                        </td>
                        <td className="py-2.5 px-2.5">
                          <div className="font-semibold text-slate-800">{p?.name || o.product_id}</div>
                          <div className="text-[11px] text-slate-400">
                            {p?.weight_kg || 0} กก./ลัง • กล่อง {p?.width_cm || 0}×{p?.length_cm || 0}×
                            {p?.height_cm || 0} ซม.
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold text-slate-900">
                          {qtyInfo.formatted}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-extrabold text-blue-600">
                          {weightKg.toFixed(2)} กก.
                        </td>
                        <td className="py-2.5 px-2 text-right font-semibold text-emerald-600">
                          {volM3.toFixed(3)} m³
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => onUpdateOrders(orders.filter((item) => item.id !== o.id))}
                            className="text-rose-600 hover:text-rose-800 font-semibold"
                          >
                            ลบ
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* คอลัมน์ขวา — ตั้งค่าการคำนวณจัดรถอัตโนมัติ */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              ตั้งค่าการคำนวณจัดรถอัตโนมัติ
            </h2>
            <p className="text-xs text-slate-500">
              จำกัดตามพิกัดน้ำหนัก (กก.) และขนาดตู้รถ (กว้าง × ยาว × สูง) ของรถแต่ละคัน
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                กลยุทธ์การแบ่งรถ/รอบส่ง
              </label>
              <select
                value={options.strategy}
                onChange={(e) =>
                  onChangeOptions({
                    ...options,
                    strategy: e.target.value as AllocationOptions['strategy'],
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
              >
                <option value="geo_cluster">จัดกลุ่มตามทิศทาง/พื้นที่ — ใช้รถน้อยที่สุด (แนะนำ)</option>
                <option value="heavy_first">เรียงร้านน้ำหนักมากลงรถก่อน</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  เผื่อความปลอดภัยน้ำหนัก (%)
                </label>
                <input
                  type="number"
                  min={50}
                  max={100}
                  value={options.safetyWeightPct}
                  onChange={(e) =>
                    onChangeOptions({ ...options, safetyWeightPct: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  เผื่อพื้นที่จัดเรียงกล่อง (%)
                </label>
                <input
                  type="number"
                  min={50}
                  max={100}
                  value={options.safetyVolumePct}
                  onChange={(e) =>
                    onChangeOptions({ ...options, safetyVolumePct: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer">
              <input
                type="checkbox"
                checked={options.useVolumeLimit}
                onChange={(e) =>
                  onChangeOptions({ ...options, useVolumeLimit: e.target.checked })
                }
                className="mt-0.5 rounded text-blue-600"
              />
              <span className="text-[11px] text-slate-700 leading-relaxed">
                <b>ตรวจปริมาตรกล่องด้วย</b> (ถ้าไม่ติ๊ก = คิดจากน้ำหนักอย่างเดียว) — ติ๊กเมื่อกรอกขนาดตู้รถและขนาดกล่องสินค้าครบแล้วเท่านั้น
              </span>
            </label>

            <div className="border border-slate-200 rounded-2xl p-3.5 space-y-2">
              <div className="text-[11px] font-bold text-slate-700">รถขนส่งที่เปิดใช้งานในระบบ</div>
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {vehicles.map((v) => {
                  const hasDim =
                    (v.width_cm || 0) > 0 && (v.length_cm || 0) > 0 && (v.height_cm || 0) > 0;
                  return (
                    <label
                      key={v.id}
                      className="flex items-center justify-between p-2 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={v.active}
                          onChange={() =>
                            onUpdateVehicles(
                              vehicles.map((item) =>
                                item.id === v.id ? { ...item, active: !item.active } : item
                              )
                            )
                          }
                          className="rounded text-blue-600"
                        />
                        <div>
                          <span className="font-bold text-slate-900">{v.plate}</span>{' '}
                          <span className="text-slate-500">({v.name})</span>
                          {hasDim && (
                            <div className="text-[10px] text-emerald-600 font-mono">
                              ขนาด {v.width_cm}×{v.length_cm}×{v.height_cm} ซม.
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="font-bold text-slate-700">
                        {Number(v.max_weight_kg || 0).toLocaleString()} กก.
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setRecalcTick((t) => t + 1);
                onChangeOptions({ ...options });
              }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl py-2.5 px-4 shadow-sm"
            >
              ↻ คำนวณจัดรอบรถและเส้นทางใหม่ทันที {recalcTick > 0 ? '' : ''}
            </button>
          </div>
        </div>
      </div>

      {/* 4. ผลการคำนวณจัดรอบรถ */}
      {trips.length > 0 && (
        <div className="space-y-3 pt-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              ผลการคำนวณจัดรอบรถ (Vehicle Load Breakdown)
            </h2>
            <p className="text-xs text-slate-500">
              แสดงสัดส่วนการใช้น้ำหนักและปริมาตรกล่องของแต่ละรอบรถ พร้อมปุ่มดูเส้นทางหรือพิมพ์ใบจัดส่ง
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {trips.map((trip) => {
              const weightPct = Math.min(
                100,
                trip.vehicle.max_weight_kg > 0
                  ? (trip.usedWeightKg / trip.vehicle.max_weight_kg) * 100
                  : 0
              );

              return (
                <div
                  key={trip.roundNo}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">
                        รอบที่ {trip.roundNo}
                      </span>
                      <div className="text-base font-extrabold text-slate-900 mt-1">
                        {trip.vehicle.plate} — {trip.vehicle.name}
                      </div>
                      <div className="text-xs text-slate-500">{trip.stops.length} จุดส่ง</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectTripForRoute(trip.roundNo)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                      >
                        ดูแผนที่
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectTripForPrint(trip.roundNo)}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold"
                      >
                        ใบจัดส่ง
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span className="text-slate-600">น้ำหนักบรรทุก</span>
                      <span className="text-slate-900">
                        {trip.usedWeightKg.toFixed(1)} / {trip.vehicle.max_weight_kg} กก. (
                        {weightPct.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          weightPct > 95 ? 'bg-rose-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${weightPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <span>ปริมาตรกล่อง/พื้นที่บรรทุก</span>
                    <span className="text-emerald-700">{trip.usedVolumeM3.toFixed(3)} m³</span>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-bold text-slate-500">ลำดับจุดส่งในรอบนี้:</div>
                    {trip.stops.map((st, i) => (
                      <div
                        key={st.store.id}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                      >
                        <div className="truncate pr-2">
                          <span className="font-extrabold text-blue-600 mr-1.5">#{i + 1}</span>
                          <span className="font-bold text-slate-900">{st.store.name}</span>{' '}
                          <span className="text-slate-400">({st.store.district})</span>
                        </div>
                        <div className="font-semibold text-slate-700 whitespace-nowrap">
                          {st.totalWeightKg.toFixed(1)} กก. • {st.totalVolumeM3.toFixed(2)} m³
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL 1: นำเข้าใบสั่งซื้อจาก Excel (เลือกวันที่ + จับคู่ร้านค้า) */}
      {importModalData && modalStats && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* หัว Modal */}
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-lg font-extrabold text-slate-900">นำเข้าใบสั่งซื้อจาก Excel</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {importModalData.fileName} • พบใบสั่งซื้อ {modalStats.totalSheetsAll} ใบ • ข้าม{' '}
                {importModalData.skippedSheetsCount} ชีตที่ไม่ใช่ใบสั่งซื้อ (ใบเบิก/ฟอร์มอื่น)
              </p>
            </div>

            {/* เนื้อหา Modal */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
              {/* ส่วนที่ 1: เลือกวันที่จัดส่งที่จะจัดรถ */}
              <div className="space-y-2">
                <div className="font-bold text-slate-800">1) เลือกวันที่จัดส่งที่จะจัดรถ</div>

                <label
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                    selectedImportDate === 'ALL'
                      ? 'border-emerald-500 bg-emerald-50/40'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="importDate"
                      checked={selectedImportDate === 'ALL'}
                      onChange={() => setSelectedImportDate('ALL')}
                      className="text-emerald-600"
                    />
                    <span className="font-bold text-slate-900">ทุกวันรวมกัน</span>
                  </div>
                  <span className="text-slate-500 font-semibold">
                    {modalStats.totalSheetsAll} ใบ • {modalStats.totalItemsAll} รายการ
                  </span>
                </label>

                {modalStats.dateList.map((d) => (
                  <label
                    key={d.label}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                      selectedImportDate === d.label
                        ? 'border-emerald-500 bg-emerald-50/40'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="importDate"
                        checked={selectedImportDate === d.label}
                        onChange={() => setSelectedImportDate(d.label)}
                        className="text-emerald-600"
                      />
                      <span className="font-bold text-slate-900">ส่งวันที่ {d.label}</span>
                    </div>
                    <span className="text-slate-500 font-semibold">
                      {d.sheetCount} ใบ • {d.itemCount} รายการ
                    </span>
                  </label>
                ))}
              </div>

              {/* ตัวเลือกล้างรายการเดิม */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={clearBeforeImport}
                  onChange={(e) => setClearBeforeImport(e.target.checked)}
                  className="rounded text-blue-600"
                />
                <span className="font-bold text-slate-800">ล้างรายการสั่งซื้อเดิมก่อนนำเข้า</span>
                <span className="text-slate-400">(แนะนำ — กันรายการซ้ำเมื่อนำเข้าไฟล์เดิม)</span>
              </label>

              {/* กล่องสรุปสถานะวันที่เลือก */}
              <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-700">
                วันที่เลือก: <b className="text-emerald-700">{modalStats.readyCount}</b> ใบพร้อมนำเข้า •{' '}
                <b className="text-amber-600">{modalStats.unmatchedSheets.length}</b> ใบต้องเลือกร้าน •
                รวม {modalStats.totalItemsSelected} รายการสินค้า
              </div>

              {/* ส่วนที่ 2: จับคู่ร้านที่ระบบหาไม่เจอ */}
              {modalStats.unmatchedSheets.length > 0 && (
                <div className="space-y-3">
                  <div className="font-bold text-slate-800">
                    2) จับคู่ร้านที่ระบบหาไม่เจอ (ระบบจะจำชื่อนี้ให้ครั้งต่อไป)
                  </div>

                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                    {modalStats.unmatchedSheets.map(({ sheet, suggestions }) => {
                      const q = manualStoreQuery[sheet.sheetName] || '';
                      const selectedId = manualStoreMap[sheet.sheetName] || '';
                      const selectedStoreObj = stores.find((s) => s.id === selectedId);

                      const searchMatches = q.trim()
                        ? stores
                            .filter(
                              (s) =>
                                s.name.toLowerCase().includes(q.toLowerCase()) ||
                                (s.code || '').toLowerCase().includes(q.toLowerCase())
                            )
                            .slice(0, 6)
                        : [];

                      return (
                        <div key={sheet.sheetName} className="p-3.5 bg-white space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                            <div className="sm:col-span-5">
                              <div className="font-bold text-slate-900">{sheet.rawStoreName}</div>
                              <div className="text-[11px] text-slate-400">
                                ชีต: {sheet.sheetName} • {sheet.items.length} รายการ
                              </div>
                            </div>

                            <div className="sm:col-span-7 space-y-1.5">
                              {selectedStoreObj ? (
                                <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                                  <span>✓ {selectedStoreObj.name}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const copy = { ...manualStoreMap };
                                      delete copy[sheet.sheetName];
                                      setManualStoreMap(copy);
                                    }}
                                    className="text-rose-600 text-[11px] underline"
                                  >
                                    เปลี่ยน
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <input
                                    type="text"
                                    placeholder="พิมพ์ค้นหาร้าน (เว้นว่าง = ข้ามใบนี้)"
                                    value={q}
                                    onChange={(e) =>
                                      setManualStoreQuery({
                                        ...manualStoreQuery,
                                        [sheet.sheetName]: e.target.value,
                                      })
                                    }
                                    className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                                  />

                                  {searchMatches.length > 0 && (
                                    <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-28 overflow-y-auto">
                                      {searchMatches.map((m) => (
                                        <button
                                          key={m.id}
                                          type="button"
                                          onClick={() =>
                                            setManualStoreMap({
                                              ...manualStoreMap,
                                              [sheet.sheetName]: m.id,
                                            })
                                          }
                                          className="w-full text-left px-2.5 py-1.5 hover:bg-blue-50 text-slate-700 font-medium"
                                        >
                                          {m.name} <span className="text-slate-400">[{m.code}]</span>
                                        </button>
                                      ))}
                                    </div>
                                  )}

                                  {suggestions.length > 0 ? (
                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                      <span>ใกล้เคียง:</span>
                                      {suggestions.map((sg) => (
                                        <button
                                          key={sg.id}
                                          type="button"
                                          onClick={() =>
                                            setManualStoreMap({
                                              ...manualStoreMap,
                                              [sheet.sheetName]: sg.id,
                                            })
                                          }
                                          className="text-emerald-700 underline hover:text-emerald-900 font-semibold"
                                        >
                                          {sg.name}
                                        </button>
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="text-[11px] text-slate-400">
                                      ไม่พบในฐานข้อมูล — เพิ่มร้านในแท็บฐานข้อมูลก่อน หรือเลือกร้านที่ใกล้เคียง
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* ท้าย Modal */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportModalData(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmModalImport}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
              >
                นำเข้า
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: สรุปผลการนำเข้า + แจ้งเตือนใบที่ข้าม/หน่วยสินค้า */}
      {importSummaryPopup && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-emerald-700">
              ✅ นำเข้าใบสั่งซื้อ {importSummaryPopup.importedSheets} ใบ →{' '}
              {importSummaryPopup.importedItems} รายการ
            </h3>

            <div className="space-y-3 max-h-[60vh] overflow-y-auto text-xs">
              {importSummaryPopup.skippedSheets.length > 0 && (
                <div className="space-y-1">
                  <div className="font-bold text-amber-700">
                    ⚠️ ข้ามใบที่ยังไม่ได้เลือกร้าน ({importSummaryPopup.skippedSheets.length})
                  </div>
                  <ul className="list-disc pl-5 text-slate-600 space-y-0.5">
                    {importSummaryPopup.skippedSheets.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {importSummaryPopup.unitWarnings.length > 0 && (
                <div className="space-y-1">
                  <div className="font-bold text-blue-700">
                    🔍 ตรวจหน่วยสินค้า (นำเข้าตามจำนวนในใบ แต่น้ำหนักอาจคลาดเคลื่อน) (
                    {importSummaryPopup.unitWarnings.length})
                  </div>
                  <ul className="list-disc pl-5 text-slate-600 space-y-0.5">
                    {importSummaryPopup.unitWarnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setImportSummaryPopup(null)}
                className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                ตกลง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};