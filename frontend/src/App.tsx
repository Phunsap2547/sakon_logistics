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
import { supabase } from './lib/supabase';
import { DispatchPage } from './pages/DispatchPage';
import { ImportOrdersPage } from './pages/ImportOrdersPage';
import { MasterDataPage } from './pages/MasterDataPage';
import { RouteMapPage } from './pages/RouteMapPage';
import type {
  AllocatedTrip,
  AllocationOptions,
  OrderItem,
  Product,
  Store,
  Vehicle,
  Warehouse,
} from './types/database';
import { allocateTripsCombinedGroups } from './utils/routeOptimizer';

export function App() {
  const [activeTab, setActiveTab] = useState<'orders' | 'route' | 'dispatch' | 'master'>('orders');
  const [deliveryDate, setDeliveryDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [selectedTripIdx, setSelectedTripIdx] = useState<number>(0);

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

  // เก็บผลการจัดรอบรถไว้ใน State เพื่อให้หน้าแผนที่สลับลำดับจุดส่งแล้วส่งต่อไปใบจัดส่งได้
  const [trips, setTrips] = useState<AllocatedTrip[]>([]);

  useEffect(() => {
    async function fetchInitialData() {
      if (!supabase) return;
      const [whRes, vRes, sRes, pRes] = await Promise.all([
        supabase.from('warehouses').select('*'),
        supabase.from('vehicles').select('*'),
        supabase.from('stores').select('*'),
        supabase.from('products').select('*'),
      ]);
      if (whRes.data?.length) {
        setWarehouses(whRes.data);
        setSelectedWarehouseId(whRes.data[0].id);
      }
      if (vRes.data?.length) setVehicles(vRes.data);
      if (sRes.data?.length) setStores(sRes.data);
      if (pRes.data?.length) setProducts(pRes.data);
    }
    fetchInitialData();
  }, []);

  const dayOrders = useMemo(
    () => orders.filter((o) => o.delivery_date === deliveryDate),
    [orders, deliveryDate]
  );

  const selectedWarehouse =
    warehouses.find((w) => w.id === selectedWarehouseId) || warehouses[0];

  // คำนวณรอบรถใหม่อัตโนมัติเมื่อออเดอร์ รถ หรือตั้งค่าเปลี่ยนแปลง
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

  const handleUpdateDayOrders = (nextDayOrders: OrderItem[]) => {
    setOrders((prev) => [
      ...prev.filter((o) => o.delivery_date !== deliveryDate),
      ...nextDayOrders,
    ]);
  };

  const handleOpenRouteByRound = (roundNo: number) => {
    const idx = trips.findIndex((t) => t.roundNo === roundNo);
    setSelectedTripIdx(idx >= 0 ? idx : 0);
    setActiveTab('route');
  };

  const handleOpenDispatchByRound = (roundNo: number) => {
    const idx = trips.findIndex((t) => t.roundNo === roundNo);
    setSelectedTripIdx(idx >= 0 ? idx : 0);
    setActiveTab('dispatch');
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
            onUpdateVehicles={setVehicles}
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
            onGoToDispatch={(idx) => {
              setSelectedTripIdx(idx);
              setActiveTab('dispatch');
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
            vehicles={vehicles}
            warehouses={warehouses}
            onUpdateProducts={setProducts}
            onUpdateStores={setStores}
            onUpdateVehicles={setVehicles}
          />
        )}
      </main>
    </div>
  );
}

export default App;