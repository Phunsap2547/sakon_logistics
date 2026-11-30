// //ไฟล์สุดท้าย: เชื่อมทั้ง 3 หน้าเข้าด้วยกันใน frontend/src/App.tsx
// import React, { useEffect, useMemo, useState } from 'react';
// import { supabase } from './lib/supabase';
// import { DispatchPage } from './pages/DispatchPage';
// import { ImportOrdersPage } from './pages/ImportOrdersPage';
// import { MasterDataPage } from './pages/MasterDataPage';
// import type { OrderItem, Product, Store, Vehicle, Warehouse } from './types/database';
// import { allocateTripsCombinedGroups } from './utils/routeOptimizer';

// export function App() {
//   const [activeTab, setActiveTab] = useState<'orders' | 'dispatch' | 'master'>('orders');
//   const [deliveryDate, setDeliveryDate] = useState<string>(
//     new Date().toISOString().split('T')[0]
//   );
//   const [dispatchTripIdx, setDispatchTripIdx] = useState<number>(0);

//   const [warehouses, setWarehouses] = useState<Warehouse[]>([
//     {
//       id: 'WH-01',
//       name: 'โกดังวสันต์มาร์เก็ตติ้ง สกลนคร',
//       address: 'จ.สกลนคร',
//       lat: 17.1546,
//       lng: 104.1462,
//     },
//   ]);
//   const [vehicles, setVehicles] = useState<Vehicle[]>([]);
//   const [stores, setStores] = useState<Store[]>([]);
//   const [products, setProducts] = useState<Product[]>([]);
//   const [orders, setOrders] = useState<OrderItem[]>([]);

//   // โหลดข้อมูลตั้งต้นจาก Supabase (ถ้าเชื่อมต่อแล้ว)
//   useEffect(() => {
//     async function fetchInitialData() {
//       if (!supabase) return;
//       const [whRes, vRes, sRes, pRes] = await Promise.all([
//         supabase.from('warehouses').select('*'),
//         supabase.from('vehicles').select('*'),
//         supabase.from('stores').select('*'),
//         supabase.from('products').select('*'),
//       ]);
//       if (whRes.data?.length) setWarehouses(whRes.data);
//       if (vRes.data?.length) setVehicles(vRes.data);
//       if (sRes.data?.length) setStores(sRes.data);
//       if (pRes.data?.length) setProducts(pRes.data);
//     }
//     fetchInitialData();
//   }, []);

//   const dayOrders = useMemo(
//     () => orders.filter((o) => o.delivery_date === deliveryDate),
//     [orders, deliveryDate]
//   );

//   const trips = useMemo(
//     () =>
//       allocateTripsCombinedGroups(dayOrders, stores, products, vehicles, warehouses[0], {
//         strategy: 'geo_cluster',
//         safetyWeightPct: 95,
//         safetyVolumePct: 90,
//         useVolumeLimit: false,
//       }),
//     [dayOrders, stores, products, vehicles, warehouses]
//   );

//   const handleAddOrder = (
//     storeId: string,
//     productId: string,
//     totalPieces: number,
//     invoiceNo?: string
//   ) => {
//     setOrders((prev) => {
//       const idx = prev.findIndex(
//         (o) =>
//           o.delivery_date === deliveryDate &&
//           o.store_id === storeId &&
//           o.product_id === productId
//       );
//       if (idx > -1) {
//         const next = [...prev];
//         next[idx] = { ...next[idx], total_pieces: next[idx].total_pieces + totalPieces };
//         return next;
//       }
//       return [
//         ...prev,
//         {
//           id: `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
//           delivery_date: deliveryDate,
//           store_id: storeId,
//           product_id: productId,
//           total_pieces: totalPieces,
//           invoice_no: invoiceNo,
//         },
//       ];
//     });
//   };

//   return (
//     <div className="min-h-screen bg-slate-50 text-slate-900">
//       <header className="bg-white border-b border-slate-200 sticky top-0 z-30 print:hidden">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
//           <div>
//             <h1 className="text-lg font-bold text-slate-900">
//               ระบบจัดรถ เส้นทาง และกระจายสินค้า (สกลนคร)
//             </h1>
//             <p className="text-xs text-slate-500">
//               แยกกลุ่มเบิกของ (URC / SWC / น้ำ / คลังสินค้า) • จัดรถรวมทุกกลุ่ม
//             </p>
//           </div>

//           <div className="flex items-center gap-2">
//             <input
//               type="date"
//               value={deliveryDate}
//               onChange={(e) => setDeliveryDate(e.target.value)}
//               className="rounded-xl border border-slate-300 bg-amber-50 px-3 py-1.5 text-xs font-bold"
//             />
//             <span className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200">
//               {trips.length} รอบรถ
//             </span>
//           </div>
//         </div>

//         <nav className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-2 pb-2.5">
//           <button
//             onClick={() => setActiveTab('orders')}
//             className={`px-4 py-2 rounded-xl text-sm font-semibold ${
//               activeTab === 'orders'
//                 ? 'bg-blue-600 text-white'
//                 : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
//             }`}
//           >
//             1 · ใบสั่งซื้อ & การจัดรถ
//           </button>
//           <button
//             onClick={() => setActiveTab('dispatch')}
//             className={`px-4 py-2 rounded-xl text-sm font-semibold ${
//               activeTab === 'dispatch'
//                 ? 'bg-blue-600 text-white'
//                 : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
//             }`}
//           >
//             2 · ใบเบิกแยกกลุ่ม & ใบจัดส่ง
//           </button>
//           <button
//             onClick={() => setActiveTab('master')}
//             className={`px-4 py-2 rounded-xl text-sm font-semibold ${
//               activeTab === 'master'
//                 ? 'bg-blue-600 text-white'
//                 : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
//             }`}
//           >
//             3 · ฐานข้อมูลสินค้า & รถ
//           </button>
//         </nav>
//       </header>

//       <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
//         {activeTab === 'orders' && (
//           <ImportOrdersPage
//             deliveryDate={deliveryDate}
//             stores={stores}
//             products={products}
//             vehicles={vehicles}
//             orders={dayOrders}
//             trips={trips}
//             onAddOrder={handleAddOrder}
//             onRemoveOrder={(id) => setOrders((prev) => prev.filter((o) => o.id !== id))}
//             onClearOrders={() =>
//               setOrders((prev) => prev.filter((o) => o.delivery_date !== deliveryDate))
//             }
//             onToggleVehicle={(vId, active) =>
//               setVehicles((prev) => prev.map((v) => (v.id === vId ? { ...v, active } : v)))
//             }
//             onOpenTripDispatch={(idx) => {
//               setDispatchTripIdx(idx);
//               setActiveTab('dispatch');
//             }}
//           />
//         )}

//         {activeTab === 'dispatch' && (
//           <DispatchPage
//             deliveryDate={deliveryDate}
//             warehouse={warehouses[0]}
//             trips={trips}
//             initialTripIndex={dispatchTripIdx}
//           />
//         )}

//         {activeTab === 'master' && (
//           <MasterDataPage
//             products={products}
//             stores={stores}
//             vehicles={vehicles}
//             warehouses={warehouses}
//             onUpdateProducts={setProducts}
//             onUpdateStores={setStores}
//             onUpdateVehicles={setVehicles}
//           />
//         )}
//       </main>
//     </div>
//   );
// }

// export default App;

// // frontend/src/App.tsx
// import React, { useEffect, useMemo, useState } from 'react';
// import { supabase } from './lib/supabase';
// import { DispatchPage } from './pages/DispatchPage';
// import { ImportOrdersPage } from './pages/ImportOrdersPage';
// import { MasterDataPage } from './pages/MasterDataPage';
// import type {
//   AllocationOptions,
//   OrderItem,
//   Product,
//   Store,
//   Vehicle,
//   Warehouse,
// } from './types/database';
// import { allocateTripsCombinedGroups } from './utils/routeOptimizer';

// export function App() {
//   const [activeTab, setActiveTab] = useState<'orders' | 'dispatch' | 'master'>('orders');
//   const [deliveryDate, setDeliveryDate] = useState<string>(
//     new Date().toISOString().split('T')[0]
//   );
//   const [dispatchTripIdx, setDispatchTripIdx] = useState<number>(0);

//   const [warehouses, setWarehouses] = useState<Warehouse[]>([
//     {
//       id: 'WH-01',
//       name: 'โกดังวสันต์มาร์เก็ตติ้ง สกลนคร',
//       address: 'จ.สกลนคร',
//       lat: 17.1546,
//       lng: 104.1462,
//     },
//   ]);
//   const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('WH-01');
//   const [vehicles, setVehicles] = useState<Vehicle[]>([]);
//   const [stores, setStores] = useState<Store[]>([]);
//   const [products, setProducts] = useState<Product[]>([]);
//   const [orders, setOrders] = useState<OrderItem[]>([]);

//   // ย้าย options มาเป็น State เพื่อให้ปรับค่าใน ImportOrdersPage แล้วคำนวณใหม่ได้จริง
//   const [options, setOptions] = useState<AllocationOptions>({
//     strategy: 'geo_cluster',
//     safetyWeightPct: 95,
//     safetyVolumePct: 90,
//     useVolumeLimit: false,
//   });

//   // โหลดข้อมูลตั้งต้นจาก Supabase (ถ้าเชื่อมต่อแล้ว)
//   useEffect(() => {
//     async function fetchInitialData() {
//       if (!supabase) return;
//       const [whRes, vRes, sRes, pRes] = await Promise.all([
//         supabase.from('warehouses').select('*'),
//         supabase.from('vehicles').select('*'),
//         supabase.from('stores').select('*'),
//         supabase.from('products').select('*'),
//       ]);
//       if (whRes.data?.length) {
//         setWarehouses(whRes.data);
//         setSelectedWarehouseId(whRes.data[0].id);
//       }
//       if (vRes.data?.length) setVehicles(vRes.data);
//       if (sRes.data?.length) setStores(sRes.data);
//       if (pRes.data?.length) setProducts(pRes.data);
//     }
//     fetchInitialData();
//   }, []);

//   const dayOrders = useMemo(
//     () => orders.filter((o) => o.delivery_date === deliveryDate),
//     [orders, deliveryDate]
//   );

//   const selectedWarehouse =
//     warehouses.find((w) => w.id === selectedWarehouseId) || warehouses[0];

//   const trips = useMemo(
//     () =>
//       allocateTripsCombinedGroups(
//         dayOrders,
//         stores,
//         products,
//         vehicles,
//         selectedWarehouse,
//         options
//       ),
//     [dayOrders, stores, products, vehicles, selectedWarehouse, options]
//   );

//   // อัปเดตรายการสั่งซื้อเฉพาะของวันที่เลือก (ไม่กระทบวันอื่น)
//   const handleUpdateDayOrders = (nextDayOrders: OrderItem[]) => {
//     setOrders((prev) => [
//       ...prev.filter((o) => o.delivery_date !== deliveryDate),
//       ...nextDayOrders,
//     ]);
//   };

//   // แปลง roundNo (เริ่มที่ 1) เป็น index (เริ่มที่ 0) เพื่อเปิดหน้า DispatchPage
//   const handleOpenTripByRound = (roundNo: number) => {
//     const idx = trips.findIndex((t) => t.roundNo === roundNo);
//     setDispatchTripIdx(idx >= 0 ? idx : 0);
//     setActiveTab('dispatch');
//   };

//   return (
//     <div className="min-h-screen bg-slate-50 text-slate-900">
//       <header className="bg-white border-b border-slate-200 sticky top-0 z-30 print:hidden">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
//           <div>
//             <h1 className="text-lg font-bold text-slate-900">
//               ระบบจัดรถ เส้นทาง และกระจายสินค้า (สกลนคร)
//             </h1>
//             <p className="text-xs text-slate-500">
//               แยกกลุ่มเบิกของ (URC / SWC / น้ำ / คลังสินค้า) • จัดรถรวมทุกกลุ่ม
//             </p>
//           </div>

//           <div className="flex items-center gap-2">
//             <input
//               type="date"
//               value={deliveryDate}
//               onChange={(e) => setDeliveryDate(e.target.value)}
//               className="rounded-xl border border-slate-300 bg-amber-50 px-3 py-1.5 text-xs font-bold"
//             />
//             <span className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200">
//               {trips.length} รอบรถ
//             </span>
//           </div>
//         </div>

//         <nav className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-2 pb-2.5">
//           <button
//             onClick={() => setActiveTab('orders')}
//             className={`px-4 py-2 rounded-xl text-sm font-semibold ${
//               activeTab === 'orders'
//                 ? 'bg-blue-600 text-white'
//                 : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
//             }`}
//           >
//             1 · ใบสั่งซื้อ & การจัดรถ
//           </button>
//           <button
//             onClick={() => setActiveTab('dispatch')}
//             className={`px-4 py-2 rounded-xl text-sm font-semibold ${
//               activeTab === 'dispatch'
//                 ? 'bg-blue-600 text-white'
//                 : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
//             }`}
//           >
//             2 · ใบเบิกแยกกลุ่ม & ใบจัดส่ง
//           </button>
//           <button
//             onClick={() => setActiveTab('master')}
//             className={`px-4 py-2 rounded-xl text-sm font-semibold ${
//               activeTab === 'master'
//                 ? 'bg-blue-600 text-white'
//                 : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
//             }`}
//           >
//             3 · ฐานข้อมูลสินค้า & รถ
//           </button>
//         </nav>
//       </header>

//       <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
//         {activeTab === 'orders' && (
//           <ImportOrdersPage
//             deliveryDate={deliveryDate}
//             stores={stores}
//             products={products}
//             vehicles={vehicles}
//             warehouses={warehouses}
//             selectedWarehouseId={selectedWarehouseId}
//             orders={dayOrders}
//             trips={trips}
//             options={options}
//             onChangeOptions={setOptions}
//             onUpdateOrders={handleUpdateDayOrders}
//             onUpdateVehicles={setVehicles}
//             onSelectTripForRoute={handleOpenTripByRound}
//             onSelectTripForPrint={handleOpenTripByRound}
//           />
//         )}

//         {activeTab === 'dispatch' && (
//           <DispatchPage
//             deliveryDate={deliveryDate}
//             warehouse={selectedWarehouse}
//             trips={trips}
//             initialTripIndex={dispatchTripIdx}
//           />
//         )}

//         {activeTab === 'master' && (
//           <MasterDataPage
//             products={products}
//             stores={stores}
//             vehicles={vehicles}
//             warehouses={warehouses}
//             onUpdateProducts={setProducts}
//             onUpdateStores={setStores}
//             onUpdateVehicles={setVehicles}
//           />
//         )}
//       </main>
//     </div>
//   );
// }

// export default App;


// frontend/src/App.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { DispatchPage } from './pages/DispatchPage';
import { ImportOrdersPage } from './pages/ImportOrdersPage';
import { MasterDataPage } from './pages/MasterDataPage';
import { RouteMapPage } from './pages/RouteMapPage';
import {
  loadAllMasterData,
  loadOrdersByDate,
  loadStorePurchases,
  saveStoreToSupabase,
  deleteStoreFromSupabase,
  saveDayOrdersToSupabase,
  saveTripsToSupabase,
  syncProductsToSupabase,
  syncStoresToSupabase,
  syncVehiclesToSupabase,
} from './services/logisticsDb';
import type {
  AllocatedTrip,
  AllocationOptions,
  OrderItem,
  Product,
  ProductGroup,
  Store,
  Vehicle,
  Warehouse,
} from './types/database';
import { PRODUCT_GROUPS } from './types/database';
import { normalizeProductGroup } from './utils/excelParser';
import { allocateTripsCombinedGroups } from './utils/routeOptimizer';

export function App() {
  const [activeTab, setActiveTab] = useState<'orders' | 'route' | 'dispatch' | 'master'>('orders');
  const [deliveryDate, setDeliveryDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [selectedTripIdx, setSelectedTripIdx] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const [warehouses, setWarehouses] = useState<Warehouse[]>([
    {
      id: 'WH-01',
      name: 'โกดังวสันต์มาร์เก็ตติ้ง สกลนคร',
      address: 'จ.สกลนคร',
      lat: 17.1546,
      lng: 104.1462,
    },
  ]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('WH-01');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);

  const [options, setOptions] = useState<AllocationOptions>({
    strategy: 'geo_cluster',
    safetyWeightPct: 95,
    safetyVolumePct: 90,
    useVolumeLimit: false,
  });

  const [trips, setTrips] = useState<AllocatedTrip[]>([]);
  const [storePurchases, setStorePurchases] = useState<Record<string, string[]>>({});

  // 1. โหลด Master Data ครั้งแรกจาก Supabase
  useEffect(() => {
    async function init() {
      setIsSyncing(true);
      try {
        const master = await loadAllMasterData();
        if (master.warehouses.length) {
          setWarehouses(master.warehouses);
          setSelectedWarehouseId(master.warehouses[0].id);
        }
        setVehicles(master.vehicles);
        setStores(master.stores);
        setProducts(master.products);
        if (Object.keys(master.aliases).length > 0) {
          localStorage.setItem('wasan_store_aliases_v1', JSON.stringify(master.aliases));
        }
      } finally {
        setIsSyncing(false);
      }
    }
    init();
  }, []);

  // 2. โหลดใบสั่งซื้อของวันที่ที่เลือกจาก Supabase
  useEffect(() => {
    async function fetchOrders() {
      setIsSyncing(true);
      try {
        const dayRows = await loadOrdersByDate(deliveryDate);
        setOrders((prev) => [
          ...prev.filter((o) => o.delivery_date !== deliveryDate),
          ...dayRows,
        ]);
      } finally {
        setIsSyncing(false);
      }
    }
    fetchOrders();
  }, [deliveryDate]);

  // โหลดประวัติการซื้อใหม่ทุกครั้งที่เปิดหน้าฐานข้อมูล (รอให้บันทึกเสร็จก่อน)
  useEffect(() => {
    if (activeTab !== 'master' || isSyncing) return;
    loadStorePurchases().then(setStorePurchases);
  }, [activeTab, isSyncing]);

  // กลุ่มสินค้าที่แต่ละร้านเคยซื้อ
  const boughtGroups = useMemo(() => {
    const groupOfProduct = new Map(
      products.map((p) => [p.id, normalizeProductGroup(p.product_group)])
    );
    const result: Record<string, ProductGroup[]> = {};
    Object.entries(storePurchases).forEach(([storeId, productIds]) => {
      const found = new Set(productIds.map((id) => groupOfProduct.get(id)));
      result[storeId] = PRODUCT_GROUPS.filter((g) => found.has(g));
    });
    return result;
  }, [storePurchases, products]);

  const dayOrders = useMemo(
    () => orders.filter((o) => o.delivery_date === deliveryDate),
    [orders, deliveryDate]
  );

  const selectedWarehouse =
    warehouses.find((w) => w.id === selectedWarehouseId) || warehouses[0];

  // คำนวณรอบรถใหม่อัตโนมัติ
  useEffect(() => {
    const calculated = allocateTripsCombinedGroups(
      dayOrders,
      stores,
      products,
      vehicles,
      selectedWarehouse,
      options
    );
    setTrips(calculated);
  }, [dayOrders, stores, products, vehicles, selectedWarehouse, options]);

  // บันทึกใบสั่งซื้อลง Supabase ทันทีที่มีการเพิ่ม/นำเข้า/ลบ
  const handleUpdateDayOrders = async (nextDayOrders: OrderItem[]) => {
    setOrders((prev) => [
      ...prev.filter((o) => o.delivery_date !== deliveryDate),
      ...nextDayOrders,
    ]);
    setIsSyncing(true);
    try {
      await saveDayOrdersToSupabase(deliveryDate, nextDayOrders, stores);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUpdateVehicles = async (nextVehicles: Vehicle[]) => {
    setVehicles(nextVehicles);
    await syncVehiclesToSupabase(nextVehicles);
  };

  const handleUpdateStores = async (nextStores: Store[]) => {
    setStores(nextStores);
    setIsSyncing(true);
    try {
      await syncStoresToSupabase(nextStores);
    } finally {
      setIsSyncing(false);
    }
  };

  // เพิ่ม / แก้ไขร้านค้าทีละร้าน (อัปเดตหน้าจอเมื่อบันทึกสำเร็จเท่านั้น)
  const handleSaveStore = async (store: Store) => {
    setIsSyncing(true);
    try {
      await saveStoreToSupabase(store);
      setStores((prev) =>
        prev.some((s) => s.id === store.id)
          ? prev.map((s) => (s.id === store.id ? store : s))
          : [store, ...prev]
      );
      return true;
    } catch (err) {
      console.error(err);
      alert(`บันทึกร้านค้าไม่สำเร็จ: ${(err as Error).message}`);
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteStore = async (storeId: string) => {
    setIsSyncing(true);
    try {
      await deleteStoreFromSupabase(storeId);
      setStores((prev) => prev.filter((s) => s.id !== storeId));
    } catch (err) {
      console.error(err);
      alert(`ลบร้านค้าไม่สำเร็จ: ${(err as Error).message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUpdateProducts = async (nextProducts: Product[]) => {
    setProducts(nextProducts);
    setIsSyncing(true);
    try {
      await syncProductsToSupabase(nextProducts);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleOpenRouteByRound = (roundNo: number) => {
    const idx = trips.findIndex((t) => t.roundNo === roundNo);
    setSelectedTripIdx(idx >= 0 ? idx : 0);
    setActiveTab('route');
  };

  const handleOpenDispatchByRound = async (roundNo: number) => {
    const idx = trips.findIndex((t) => t.roundNo === roundNo);
    setSelectedTripIdx(idx >= 0 ? idx : 0);
    setActiveTab('dispatch');
    await saveTripsToSupabase(deliveryDate, selectedWarehouseId, trips);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              ระบบบริหารจัดการขนส่งและจัดรอบรถ (สกลนคร)
            </h1>
            <p className="text-xs text-slate-500">
              แยกกลุ่มเบิกของ (URC / SWC / น้ำ / คลังสินค้า) • จัดรถรวมทุกกลุ่ม
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isSyncing && (
              <span className="px-2.5 py-1 rounded-xl bg-amber-50 text-amber-700 text-xs font-semibold border border-amber-200">
                กำลังบันทึก Supabase...
              </span>
            )}
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="rounded-xl border border-slate-300 bg-amber-50 px-3 py-1.5 text-xs font-bold"
            />
            <span className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200">
              {trips.length} รอบรถ
            </span>
          </div>
        </div>

        <nav className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap gap-2 pb-2.5">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              activeTab === 'orders'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            1 · ใบสั่งซื้อ & การจัดรถ
          </button>
          <button
            onClick={() => setActiveTab('route')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              activeTab === 'route'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            2 · ลำดับจุดส่งและแผนที่
          </button>
          <button
            onClick={() => setActiveTab('dispatch')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              activeTab === 'dispatch'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            3 · ใบเบิกแยกกลุ่ม & ใบจัดส่ง
          </button>
          <button
            onClick={() => setActiveTab('master')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              activeTab === 'master'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            4 · ฐานข้อมูลสินค้า & รถ
          </button>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'orders' && (
          <ImportOrdersPage
            deliveryDate={deliveryDate}
            stores={stores}
            products={products}
            vehicles={vehicles}
            warehouses={warehouses}
            selectedWarehouseId={selectedWarehouseId}
            orders={dayOrders}
            trips={trips}
            options={options}
            onChangeOptions={setOptions}
            onUpdateOrders={handleUpdateDayOrders}
            onUpdateVehicles={handleUpdateVehicles}
            onSelectTripForRoute={handleOpenRouteByRound}
            onSelectTripForPrint={handleOpenDispatchByRound}
          />
        )}

        {activeTab === 'route' && (
          <RouteMapPage
            warehouse={selectedWarehouse}
            trips={trips}
            initialTripIndex={selectedTripIdx}
            onUpdateTrips={setTrips}
            onGoToDispatch={async (idx) => {
              setSelectedTripIdx(idx);
              setActiveTab('dispatch');
              await saveTripsToSupabase(deliveryDate, selectedWarehouseId, trips);
            }}
          />
        )}

        {activeTab === 'dispatch' && (
          <DispatchPage
            deliveryDate={deliveryDate}
            warehouse={selectedWarehouse}
            trips={trips}
            initialTripIndex={selectedTripIdx}
          />
        )}

        {activeTab === 'master' && (
          <MasterDataPage
            products={products}
            stores={stores}
            boughtGroups={boughtGroups}
            vehicles={vehicles}
            warehouses={warehouses}
            onUpdateProducts={handleUpdateProducts}
            onUpdateStores={handleUpdateStores}
            onSaveStore={handleSaveStore}
            onDeleteStore={handleDeleteStore}
            onUpdateVehicles={handleUpdateVehicles}
          />
        )}
      </main>
    </div>
  );
}

export default App;