//ไฟล์สุดท้าย: เชื่อมทั้ง 3 หน้าเข้าด้วยกันใน frontend/src/App.tsx
import { useCallback, useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { DispatchPage } from './pages/DispatchPage';
import { ImportOrdersPage } from './pages/ImportOrdersPage';
import { MasterDataPage } from './pages/MasterDataPage';
import type {
  BusinessLine,
  PoLine,
  Product,
  PurchaseOrder,
  Store,
  StoreAccount,
  StoreAlias,
  Vehicle,
  Warehouse,
} from './types/database';

export function App() {
  const today = new Date().toISOString().slice(0, 10);
  const [activeTab, setActiveTab] = useState<'master' | 'import' | 'dispatch'>('import');
  const [deliveryDate, setDeliveryDate] = useState(today);
  const [statusText, setStatusText] = useState('กำลังเชื่อมต่อ Supabase...');

  const [businessLines, setBusinessLines] = useState<BusinessLine[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [storeAccounts, setStoreAccounts] = useState<StoreAccount[]>([]);
  const [storeAliases, setStoreAliases] = useState<StoreAlias[]>([]);
  const [openPOs, setOpenPOs] = useState<PurchaseOrder[]>([]);
  const [poLines, setPoLines] = useState<PoLine[]>([]);

  const loadAll = useCallback(async () => {
    try {
      const [bl, wh, vh, pr, st, sa, sal, po, pol] = await Promise.all([
        supabase.from('business_lines').select('*').order('sort_order'),
        supabase.from('warehouses').select('*').eq('active', true),
        supabase.from('vehicles').select('*').order('plate'),
        supabase.from('products').select('*').eq('active', true),
        supabase.from('stores').select('*').eq('active', true),
        supabase.from('store_accounts').select('*'),
        supabase.from('store_aliases').select('*'),
        supabase.from('purchase_orders').select('*').eq('status', 'open').order('created_at', { ascending: false }),
        supabase.from('po_lines').select('*'),
      ]);

      const err = [bl, wh, vh, pr, st, sa, sal, po, pol].find((r) => r.error)?.error;
      if (err) throw err;

      setBusinessLines(bl.data || []);
      setWarehouses(wh.data || []);
      setVehicles(vh.data || []);
      setProducts(pr.data || []);
      setStores(st.data || []);
      setStoreAccounts(sa.data || []);
      setStoreAliases(sal.data || []);
      setOpenPOs(po.data || []);
      setPoLines(pol.data || []);
      setStatusText('เชื่อมต่อ Supabase สำเร็จ');
    } catch (e: unknown) {
      setStatusText('เชื่อมต่อไม่สำเร็จ: ' + (e instanceof Error ? e.message : String(e)));
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const mainWarehouse: Warehouse = warehouses[0] || {
    id: 'WH-MAIN',
    name: 'โกดังหลัก (รวมทุกสาย)',
    address: null,
    lat: 17.1546,
    lng: 104.1462,
    active: true,
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 no-print">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold text-slate-900">Sakon Logistics — จัดรถรวมสาย & ใบเบิกแยกสาย</h1>
            <p className="text-xs text-slate-500">{statusText} • จุดออกรถ: {mainWarehouse.name}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('master')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
                activeTab === 'master' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              1. ข้อมูลหลัก
            </button>
            <button
              onClick={() => setActiveTab('import')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
                activeTab === 'import' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              2. นำเข้าใบสั่งซื้อ
            </button>
            <button
              onClick={() => setActiveTab('dispatch')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
                activeTab === 'dispatch' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              3. จัดรถ & พิมพ์ใบเบิก
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {activeTab === 'master' && (
          <MasterDataPage
            businessLines={businessLines}
            warehouses={warehouses}
            vehicles={vehicles}
            products={products}
            stores={stores}
            onRefresh={loadAll}
          />
        )}
        {activeTab === 'import' && (
          <ImportOrdersPage
            stores={stores}
            storeAccounts={storeAccounts}
            storeAliases={storeAliases}
            products={products}
            openPOs={openPOs}
            poLines={poLines}
            onRefresh={loadAll}
            onImportedGoDispatch={(date) => {
              setDeliveryDate(date);
              setActiveTab('dispatch');
            }}
          />
        )}
        {activeTab === 'dispatch' && (
          <DispatchPage
            deliveryDate={deliveryDate}
            onChangeDate={setDeliveryDate}
            businessLines={businessLines}
            warehouse={mainWarehouse}
            vehicles={vehicles}
            stores={stores}
            products={products}
            openPOs={openPOs}
            poLines={poLines}
          />
        )}
      </main>
    </div>
  );
}

export default App;


// import { useState } from 'react'
// import heroImg from './assets/hero.png'
// import reactLogo from './assets/react.svg'
// import viteLogo from './assets/vite.svg'
// import './App.css'

// function App() {
//   const [count, setCount] = useState(0)

//   return (
//     <>
//       <section id="center">
//         <div className="hero">
//           <img src={heroImg} className="base" width="170" height="179" alt="" />
//           <img src={reactLogo} className="framework" alt="React logo" />
//           <img src={viteLogo} className="vite" alt="Vite logo" />
//         </div>
//         <div>
//           <h1>Get started</h1>
//           <p>
//             Edit <code>src/App.tsx</code> and save to test <code>HMR</code>
//           </p>
//         </div>
//         <button
//           type="button"
//           className="counter"
//           onClick={() => setCount((count) => count + 1)}
//         >
//           Count is {count}
//         </button>
//       </section>

//       <div className="ticks"></div>

//       <section id="next-steps">
//         <div id="docs">
//           <svg className="icon" role="presentation" aria-hidden="true">
//             <use href="/icons.svg#documentation-icon"></use>
//           </svg>
//           <h2>Documentation</h2>
//           <p>Your questions, answered</p>
//           <ul>
//             <li>
//               <a href="https://vite.dev/" target="_blank">
//                 <img className="logo" src={viteLogo} alt="" />
//                 Explore Vite
//               </a>
//             </li>
//             <li>
//               <a href="https://react.dev/" target="_blank">
//                 <img className="button-icon" src={reactLogo} alt="" />
//                 Learn more
//               </a>
//             </li>
//           </ul>
//         </div>
//         <div id="social">
//           <svg className="icon" role="presentation" aria-hidden="true">
//             <use href="/icons.svg#social-icon"></use>
//           </svg>
//           <h2>Connect with us</h2>
//           <p>Join the Vite community</p>
//           <ul>
//             <li>
//               <a href="https://github.com/vitejs/vite" target="_blank">
//                 <svg
//                   className="button-icon"
//                   role="presentation"
//                   aria-hidden="true"
//                 >
//                   <use href="/icons.svg#github-icon"></use>
//                 </svg>
//                 GitHub
//               </a>
//             </li>
//             <li>
//               <a href="https://chat.vite.dev/" target="_blank">
//                 <svg
//                   className="button-icon"
//                   role="presentation"
//                   aria-hidden="true"
//                 >
//                   <use href="/icons.svg#discord-icon"></use>
//                 </svg>
//                 Discord
//               </a>
//             </li>
//             <li>
//               <a href="https://x.com/vite_js" target="_blank">
//                 <svg
//                   className="button-icon"
//                   role="presentation"
//                   aria-hidden="true"
//                 >
//                   <use href="/icons.svg#x-icon"></use>
//                 </svg>
//                 X.com
//               </a>
//             </li>
//             <li>
//               <a href="https://bsky.app/profile/vite.dev" target="_blank">
//                 <svg
//                   className="button-icon"
//                   role="presentation"
//                   aria-hidden="true"
//                 >
//                   <use href="/icons.svg#bluesky-icon"></use>
//                 </svg>
//                 Bluesky
//               </a>
//             </li>
//           </ul>
//         </div>
//       </section>

//       <div className="ticks"></div>
//       <section id="spacer"></section>
//     </>
//   )
// }

// export default App
