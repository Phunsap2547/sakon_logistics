// // frontend/src/services/logisticsDb.ts
// import { supabase } from '../lib/supabase';
// import type {
//     AllocatedTrip,
//     OrderItem,
//     Product,
//     ProductGroup,
//     Store,
//     Vehicle,
//     Warehouse,
// } from '../types/database';
// import { getPiecesPerBox, normalizeProductGroup } from '../utils/excelParser';

// // ช่วยแปลงตัวเลขให้ปลอดภัย (ป้องกัน NaN หรือ Infinity ทำให้ PostgreSQL Error)
// function safeNumber(val: unknown, fallback = 0): number {
//     const n = Number(val);
//     return Number.isFinite(n) ? n : fallback;
// }

// // 1. โหลดข้อมูลหลักทั้งหมดจาก Supabase
// // 1. โหลดข้อมูลหลักทั้งหมดจาก Supabase (รองรับข้อมูลมากกว่า 1,000 แถว)
// export async function loadAllMasterData() {
//     // ฟังก์ชันช่วยดึงข้อมูลทั้งหมดแบบแบ่งหน้าทีละ 1,000 แถว
//     async function fetchAllRows(table: string, orderCol?: string) {
//         const allRows: any[] = [];
//         const pageSize = 1000;
//         let from = 0;

//         while (true) {
//             let query = supabase
//                 .from(table)
//                 .select('*')
//                 .eq('active', true)
//                 .range(from, from + pageSize - 1);

//             if (orderCol) {
//                 query = query.order(orderCol);
//             }

//             const { data, error } = await query;
//             if (error) {
//                 console.error(`Load ${table} error:`, error);
//                 break;
//             }
//             if (!data || data.length === 0) break;

//             allRows.push(...data);
//             if (data.length < pageSize) break;
//             from += pageSize;
//         }
//         return allRows;
//     }

//     const [whData, vData, sData, pData, aliasRes] = await Promise.all([
//         fetchAllRows('warehouses'),
//         fetchAllRows('vehicles', 'plate'),
//         fetchAllRows('stores', 'id'),
//         fetchAllRows('products', 'sku'),
//         supabase.from('store_aliases').select('alias_display, alias_norm, store_id'),
//     ]);

//     const warehouses: Warehouse[] = whData.map((w) => ({
//         id: w.id,
//         name: w.name,
//         address: w.address || '',
//         lat: safeNumber(w.lat, 17.1546),
//         lng: safeNumber(w.lng, 104.1462),
//     }));

//     const vehicles: Vehicle[] = vData.map((v) => ({
//         id: v.id,
//         plate: v.plate,
//         name: v.vehicle_type || v.note || 'รถขนส่ง',
//         max_weight_kg: safeNumber(v.max_weight_kg, 0),
//         width_cm: Math.round(safeNumber(v.width_m, 0) * 100),
//         length_cm: Math.round(safeNumber(v.length_m, 0) * 100),
//         height_cm: Math.round(safeNumber(v.height_m, 0) * 100),
//         max_volume_m3: v.max_volume_m3 ? safeNumber(v.max_volume_m3, 0) : undefined,
//         active: Boolean(v.active),
//     }));

//     const stores: Store[] = sData.map((s) => ({
//         id: s.id,
//         code: s.code || s.id,
//         name: s.name,
//         district: s.district || '',
//         lat: safeNumber(s.lat, 17.1546),
//         lng: safeNumber(s.lng, 104.1462),
//     }));

//     const products: Product[] = pData.map((p) => {
//         const mapped: Product = {
//             id: p.id,
//             sku: p.sku || p.id,
//             name: p.name,
//             product_group: normalizeProductGroup(p.business_line_id || p.legacy_group) as ProductGroup,
//             weight_kg: safeNumber(p.weight_kg, 0),
//             width_cm: safeNumber(p.width_cm, 0),
//             length_cm: safeNumber(p.length_cm, 0),
//             height_cm: safeNumber(p.height_cm, 0),
//             pack: p.pack || '',
//         };
//         mapped.pieces_per_box = getPiecesPerBox(mapped);
//         return mapped;
//     });

//     const aliases: Record<string, string> = {};
//     (aliasRes.data || []).forEach((a) => {
//         if (a.alias_display) aliases[a.alias_display] = a.store_id;
//         if (a.alias_norm) aliases[a.alias_norm] = a.store_id;
//     });

//     return { warehouses, vehicles, stores, products, aliases };
// }

// // 2. โหลดรายการสั่งซื้อตามวันที่จัดส่ง
// export async function loadOrdersByDate(deliveryDate: string): Promise<OrderItem[]> {
//     const { data, error } = await supabase
//         .from('purchase_orders')
//         .select('id, delivery_date, store_id, source_ref, po_lines(id, product_id, qty)')
//         .eq('delivery_date', deliveryDate)
//         .neq('status', 'cancelled');

//     if (error || !data) {
//         if (error) console.error('loadOrdersByDate error:', error);
//         return [];
//     }

//     const items: OrderItem[] = [];
//     data.forEach((po: any) => {
//         (po.po_lines || []).forEach((line: any) => {
//             items.push({
//                 id: line.id,
//                 delivery_date: po.delivery_date,
//                 store_id: po.store_id,
//                 product_id: line.product_id,
//                 total_pieces: Math.round(safeNumber(line.qty, 0)),
//                 invoice_no: po.source_ref || undefined,
//             });
//         });
//     });

//     return items;
// }

// // 3. บันทึกรายการสั่งซื้อของวันนั้นลง Supabase
// export async function saveDayOrdersToSupabase(
//     deliveryDate: string,
//     dayOrders: OrderItem[],
//     stores: Store[]
// ) {
//     const { data: oldPos } = await supabase
//         .from('purchase_orders')
//         .select('id')
//         .eq('delivery_date', deliveryDate);

//     if (oldPos && oldPos.length > 0) {
//         const oldIds = oldPos.map((p) => p.id);
//         await supabase.from('po_lines').delete().in('purchase_order_id', oldIds);
//         await supabase.from('purchase_orders').delete().in('id', oldIds);
//     }

//     if (dayOrders.length === 0) return;

//     const byStore = new Map<string, OrderItem[]>();
//     dayOrders.forEach((o) => {
//         const list = byStore.get(o.store_id) || [];
//         list.push(o);
//         byStore.set(o.store_id, list);
//     });

//     const { data: batch } = await supabase
//         .from('import_batches')
//         .insert({
//             source: 'web_app',
//             file_name: `orders_${deliveryDate}`,
//             po_count: byStore.size,
//             line_count: dayOrders.length,
//         })
//         .select('id')
//         .single();

//     for (const [storeId, storeLines] of byStore.entries()) {
//         const storeObj = stores.find((s) => s.id === storeId);
//         const { data: poRow, error: poErr } = await supabase
//             .from('purchase_orders')
//             .insert({
//                 source: 'web_app',
//                 source_ref: storeLines[0]?.invoice_no || null,
//                 store_id: storeId,
//                 customer_name_raw: storeObj?.name || storeId,
//                 order_date: deliveryDate,
//                 delivery_date: deliveryDate,
//                 status: 'open',
//                 import_batch_id: batch?.id || null,
//             })
//             .select('id')
//             .single();

//         if (poErr || !poRow) {
//             console.error('Insert PO error:', poErr);
//             continue;
//         }

//         const linesPayload = storeLines
//             .filter((l) => safeNumber(l.total_pieces, 0) > 0)
//             .map((l) => ({
//                 purchase_order_id: poRow.id,
//                 product_id: l.product_id,
//                 qty: safeNumber(l.total_pieces, 1),
//                 unit_raw: 'ชิ้น',
//             }));

//         if (linesPayload.length > 0) {
//             const { error: lineErr } = await supabase.from('po_lines').insert(linesPayload);
//             if (lineErr) console.error('Insert po_lines error:', lineErr);
//         }
//     }
// }

// // 4. บันทึกฐานข้อมูลรถขนส่ง (แปลง cm -> m ให้ตรงคอลัมน์ใน Supabase)
// export async function syncVehiclesToSupabase(vehicles: Vehicle[]) {
//     if (!vehicles.length) return;
//     const payload = vehicles.map((v) => {
//         const w = safeNumber(v.width_cm, 0);
//         const l = safeNumber(v.length_cm, 0);
//         const h = safeNumber(v.height_cm, 0);
//         return {
//             id: v.id,
//             plate: v.plate.trim(),
//             vehicle_type: v.name.trim() || 'รถขนส่ง',
//             max_weight_kg: Math.max(0, safeNumber(v.max_weight_kg, 0)),
//             width_m: Number((w / 100).toFixed(2)),
//             length_m: Number((l / 100).toFixed(2)),
//             height_m: Number((h / 100).toFixed(2)),
//             max_volume_m3: Number(((w * l * h) / 1_000_000).toFixed(3)),
//             active: Boolean(v.active),
//         };
//     });

//     const { error } = await supabase.from('vehicles').upsert(payload, { onConflict: 'id' });
//     if (error) {
//         console.error('syncVehicles error:', error);
//         alert(`บันทึกรถขนส่งลง Supabase ไม่สำเร็จ: ${error.message}`);
//     }
// }

// // 5. บันทึกฐานข้อมูลร้านค้า (กรองค่า NaN และกัน id ซ้ำใน batch เดียวกัน)
// export async function syncStoresToSupabase(stores: Store[]) {
//     if (!stores.length) return;
//     const uniqueMap = new Map<string, any>();

//     stores.forEach((s, idx) => {
//         const cleanId = String(s.id || s.code || `STORE-${idx}`).trim();
//         if (!cleanId) return;
//         uniqueMap.set(cleanId, {
//             id: cleanId,
//             code: String(s.code || cleanId).trim(),
//             name: String(s.name || 'ไม่ระบุชื่อร้าน').trim(),
//             district: s.district ? String(s.district).trim() : null,
//             lat: safeNumber(s.lat, 17.1546),
//             lng: safeNumber(s.lng, 104.1462),
//             active: true,
//         });
//     });

//     const payload = Array.from(uniqueMap.values());
//     for (let i = 0; i < payload.length; i += 500) {
//         const chunk = payload.slice(i, i + 500);
//         const { error } = await supabase.from('stores').upsert(chunk, { onConflict: 'id' });
//         if (error) {
//             console.error('syncStores error:', error);
//             alert(`บันทึกร้านค้าลง Supabase ไม่สำเร็จ (ชุดที่ ${i + 1}): ${error.message}`);
//             break;
//         }
//     }

//     // บันทึกลงตาราง store_accounts เพิ่มเติมใน syncStoresToSupabase
//     const accountsPayload: any[] = [];
//     stores.forEach((s) => {
//         const groups = s.groups && s.groups.length > 0 ? s.groups : (['URC'] as ProductGroup[]);
//         groups.forEach((g) => {
//             accountsPayload.push({
//                 store_id: s.id,
//                 business_line_id: g,
//                 account_code: s.account_codes?.[g] || s.code || s.id,
//                 active: true,
//             });
//         });
//     });

//     for (let i = 0; i < accountsPayload.length; i += 500) {
//         const chunk = accountsPayload.slice(i, i + 500);
//         await supabase
//             .from('store_accounts')
//             .upsert(chunk, { onConflict: 'store_id,business_line_id' });
//     }
// }

// // 6. บันทึกฐานข้อมูลสินค้า (แยกกลุ่มให้ตรง business_lines และกัน sku ซ้ำ)
// export async function syncProductsToSupabase(products: Product[]) {
//     if (!products.length) return;
//     const uniqueBySku = new Map<string, any>();

//     products.forEach((p) => {
//         const cleanSku = String(p.sku || '').trim();
//         if (!cleanSku) return;
//         const group = normalizeProductGroup(p.product_group);
//         uniqueBySku.set(cleanSku.toLowerCase(), {
//             id: String(p.id || cleanSku).trim(),
//             sku: cleanSku,
//             name: String(p.name || cleanSku).trim(),
//             business_line_id: group,
//             legacy_group: group,
//             weight_kg: Math.max(0, safeNumber(p.weight_kg, 0)),
//             width_cm: Math.max(0, safeNumber(p.width_cm, 0)),
//             length_cm: Math.max(0, safeNumber(p.length_cm, 0)),
//             height_cm: Math.max(0, safeNumber(p.height_cm, 0)),
//             pack: p.pack ? String(p.pack).trim() : '',
//             active: true,
//         });
//     });

//     const payload = Array.from(uniqueBySku.values());
//     for (let i = 0; i < payload.length; i += 500) {
//         const chunk = payload.slice(i, i + 500);
//         const { error } = await supabase.from('products').upsert(chunk, { onConflict: 'sku' });
//         if (error) {
//             console.error('syncProducts error:', error);
//             alert(`บันทึกสินค้าลง Supabase ไม่สำเร็จ (ชุดที่ ${i + 1}): ${error.message}`);
//             break;
//         }
//     }
// }

// // 7. บันทึกชื่อย่อร้านค้าที่ผู้ใช้จับคู่ไว้
// export async function saveStoreAliasesToSupabase(aliases: Record<string, string>) {
//     const entries = Object.entries(aliases);
//     if (!entries.length) return;
//     const payload = entries.map(([rawName, storeId]) => ({
//         alias_norm: rawName.trim().toLowerCase(),
//         alias_display: rawName.trim(),
//         store_id: storeId,
//     }));
//     const { error } = await supabase
//         .from('store_aliases')
//         .upsert(payload, { onConflict: 'alias_norm' });
//     if (error) console.error('saveStoreAliases error:', error);
// }

// // 8. บันทึกผลการจัดรอบรถและลำดับจุดส่ง
// export async function saveTripsToSupabase(
//     deliveryDate: string,
//     warehouseId: string,
//     trips: AllocatedTrip[]
// ) {
//     const { data: oldTrips } = await supabase
//         .from('trips')
//         .select('id')
//         .eq('delivery_date', deliveryDate);

//     if (oldTrips && oldTrips.length > 0) {
//         const tripIds = oldTrips.map((t) => t.id);
//         const { data: oldStops } = await supabase
//             .from('trip_stops')
//             .select('id')
//             .in('trip_id', tripIds);
//         if (oldStops && oldStops.length > 0) {
//             await supabase
//                 .from('trip_stop_lines')
//                 .delete()
//                 .in(
//                     'trip_stop_id',
//                     oldStops.map((s) => s.id)
//                 );
//             await supabase.from('trip_stops').delete().in('trip_id', tripIds);
//         }
//         await supabase.from('trips').delete().in('id', tripIds);
//     }

//     for (const trip of trips) {
//         const { data: tripRow, error } = await supabase
//             .from('trips')
//             .insert({
//                 delivery_date: deliveryDate,
//                 vehicle_id: trip.vehicle.id,
//                 warehouse_id: warehouseId,
//                 status: 'confirmed',
//                 total_weight_kg: Number(safeNumber(trip.usedWeightKg, 0).toFixed(2)),
//                 total_volume_m3: Number(safeNumber(trip.usedVolumeM3, 0).toFixed(3)),
//             })
//             .select('id')
//             .single();

//         if (error || !tripRow) continue;

//         for (let idx = 0; idx < trip.stops.length; idx++) {
//             const st = trip.stops[idx];
//             const { data: stopRow } = await supabase
//                 .from('trip_stops')
//                 .insert({
//                     trip_id: tripRow.id,
//                     stop_order: idx + 1,
//                     store_id: st.store.id,
//                     weight_kg: Number(safeNumber(st.totalWeightKg, 0).toFixed(2)),
//                     volume_m3: Number(safeNumber(st.totalVolumeM3, 0).toFixed(3)),
//                 })
//                 .select('id')
//                 .single();

//             if (!stopRow) continue;

//             const stopLines = st.items
//                 .filter((item) => safeNumber(item.total_pieces, 0) > 0)
//                 .map((item) => ({
//                     trip_stop_id: stopRow.id,
//                     product_id: item.product_id,
//                     qty: safeNumber(item.total_pieces, 1),
//                 }));

//             if (stopLines.length > 0) {
//                 await supabase.from('trip_stop_lines').insert(stopLines);
//             }
//         }
//     }
// }

// frontend/src/services/logisticsDb.ts
import { supabase } from '../lib/supabase';
import { PRODUCT_GROUPS } from '../types/database';
import type {
    AllocatedTrip,
    OrderItem,
    Product,
    ProductGroup,
    Store,
    Vehicle,
    Warehouse,
} from '../types/database';
import { getPiecesPerBox, normalizeProductGroup } from '../utils/excelParser';

// ช่วยแปลงตัวเลขให้ปลอดภัย (ป้องกัน NaN หรือ Infinity ทำให้ PostgreSQL Error)
function safeNumber(val: unknown, fallback = 0): number {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
}

// 1. โหลดข้อมูลหลักทั้งหมดจาก Supabase
// 1. โหลดข้อมูลหลักทั้งหมดจาก Supabase (รองรับข้อมูลมากกว่า 1,000 แถว)
export async function loadAllMasterData() {
    // ฟังก์ชันช่วยดึงข้อมูลทั้งหมดแบบแบ่งหน้าทีละ 1,000 แถว
    async function fetchAllRows(table: string, ...orderCols: string[]) {
        const allRows: any[] = [];
        const pageSize = 1000;
        let from = 0;

        while (true) {
            let query = supabase
                .from(table)
                .select('*')
                .range(from, from + pageSize - 1);

            // ตาราง store_accounts ไม่มีคอลัมน์ active
            if (table !== 'store_accounts') {
                query = query.eq('active', true);
            }

            for (const col of orderCols) {
                query = query.order(col);
            }

            const { data, error } = await query;
            if (error) {
                console.error(`Load ${table} error:`, error);
                break;
            }
            if (!data || data.length === 0) break;

            allRows.push(...data);
            if (data.length < pageSize) break;
            from += pageSize;
        }
        return allRows;
    }

    const [whData, vData, sData, pData, aliasRes, accountData] = await Promise.all([
        fetchAllRows('warehouses'),
        fetchAllRows('vehicles', 'plate'),
        fetchAllRows('stores', 'id'),
        fetchAllRows('products', 'sku'),
        supabase.from('store_aliases').select('alias_display, alias_norm, store_id'),
        fetchAllRows('store_accounts', 'store_id', 'id'),
    ]);

    const warehouses: Warehouse[] = whData.map((w) => ({
        id: w.id,
        name: w.name,
        address: w.address || '',
        lat: safeNumber(w.lat, 17.1546),
        lng: safeNumber(w.lng, 104.1462),
    }));

    const vehicles: Vehicle[] = vData.map((v) => ({
        id: v.id,
        plate: v.plate,
        name: v.vehicle_type || v.note || 'รถขนส่ง',
        max_weight_kg: safeNumber(v.max_weight_kg, 0),
        width_cm: Math.round(safeNumber(v.width_m, 0) * 100),
        length_cm: Math.round(safeNumber(v.length_m, 0) * 100),
        height_cm: Math.round(safeNumber(v.height_m, 0) * 100),
        max_volume_m3: v.max_volume_m3 ? safeNumber(v.max_volume_m3, 0) : undefined,
        active: Boolean(v.active),
    }));

    // ร้านแต่ละร้านมีรหัสลูกค้าได้หลายกลุ่ม (1 แถวใน store_accounts = 1 กลุ่ม)
    const accountsByStore = new Map<string, Partial<Record<ProductGroup, string>>>();
    accountData.forEach((a) => {
        const group = PRODUCT_GROUPS.find((g) => g === a.business_line_id);
        if (!group) return;
        const codes = accountsByStore.get(a.store_id) || {};
        codes[group] = a.customer_code;
        accountsByStore.set(a.store_id, codes);
    });

    const stores: Store[] = sData.map((s) => {
        const accountCodes = accountsByStore.get(s.id) || {};
        return {
            id: s.id,
            code: s.code || s.id,
            name: s.name,
            district: s.district || '',
            lat: safeNumber(s.lat, 17.1546),
            lng: safeNumber(s.lng, 104.1462),
            groups: PRODUCT_GROUPS.filter((g) => g in accountCodes),
            account_codes: accountCodes,
        };
    });

    const products: Product[] = pData.map((p) => {
        const mapped: Product = {
            id: p.id,
            sku: p.sku || p.id,
            name: p.name,
            product_group: normalizeProductGroup(p.business_line_id || p.legacy_group) as ProductGroup,
            weight_kg: safeNumber(p.weight_kg, 0),
            width_cm: safeNumber(p.width_cm, 0),
            length_cm: safeNumber(p.length_cm, 0),
            height_cm: safeNumber(p.height_cm, 0),
            pack: p.pack || '',
        };
        mapped.pieces_per_box = getPiecesPerBox(mapped);
        return mapped;
    });

    const aliases: Record<string, string> = {};
    (aliasRes.data || []).forEach((a) => {
        if (a.alias_display) aliases[a.alias_display] = a.store_id;
        if (a.alias_norm) aliases[a.alias_norm] = a.store_id;
    });

    return { warehouses, vehicles, stores, products, aliases };
}

// 2. โหลดรายการสั่งซื้อตามวันที่จัดส่ง
export async function loadOrdersByDate(deliveryDate: string): Promise<OrderItem[]> {
    const { data, error } = await supabase
        .from('purchase_orders')
        .select('id, delivery_date, store_id, source_ref, po_lines(id, product_id, qty)')
        .eq('delivery_date', deliveryDate)
        .neq('status', 'cancelled');

    if (error || !data) {
        if (error) console.error('loadOrdersByDate error:', error);
        return [];
    }

    const items: OrderItem[] = [];
    data.forEach((po: any) => {
        (po.po_lines || []).forEach((line: any) => {
            items.push({
                id: line.id,
                delivery_date: po.delivery_date,
                store_id: po.store_id,
                product_id: line.product_id,
                total_pieces: Math.round(safeNumber(line.qty, 0)),
                invoice_no: po.source_ref || undefined,
            });
        });
    });

    return items;
}

// 2.1 โหลดประวัติว่าแต่ละร้านเคยสั่งสินค้าอะไรบ้าง (ทุกวันที่) คืนค่า store_id -> product_id[]
export async function loadStorePurchases(): Promise<Record<string, string[]>> {
    const byStore = new Map<string, Set<string>>();
    const pageSize = 1000;

    for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
            .from('purchase_orders')
            .select('id, store_id, po_lines(product_id)')
            .neq('status', 'cancelled')
            .order('id')
            .range(from, from + pageSize - 1);

        if (error) {
            console.error('loadStorePurchases error:', error);
            break;
        }

        (data || []).forEach((po: any) => {
            const ids = byStore.get(po.store_id) || new Set<string>();
            (po.po_lines || []).forEach((line: any) => ids.add(line.product_id));
            byStore.set(po.store_id, ids);
        });

        if (!data || data.length < pageSize) break;
    }

    return Object.fromEntries(
        Array.from(byStore, ([storeId, ids]) => [storeId, Array.from(ids)])
    );
}

// 3. บันทึกรายการสั่งซื้อของวันนั้นลง Supabase
export async function saveDayOrdersToSupabase(
    deliveryDate: string,
    dayOrders: OrderItem[],
    stores: Store[]
) {
    const { data: oldPos } = await supabase
        .from('purchase_orders')
        .select('id')
        .eq('delivery_date', deliveryDate);

    if (oldPos && oldPos.length > 0) {
        const oldIds = oldPos.map((p) => p.id);
        await supabase.from('po_lines').delete().in('purchase_order_id', oldIds);
        await supabase.from('purchase_orders').delete().in('id', oldIds);
    }

    if (dayOrders.length === 0) return;

    const byStore = new Map<string, OrderItem[]>();
    dayOrders.forEach((o) => {
        const list = byStore.get(o.store_id) || [];
        list.push(o);
        byStore.set(o.store_id, list);
    });

    const { data: batch } = await supabase
        .from('import_batches')
        .insert({
            source: 'web_app',
            file_name: `orders_${deliveryDate}`,
            po_count: byStore.size,
            line_count: dayOrders.length,
        })
        .select('id')
        .single();

    for (const [storeId, storeLines] of byStore.entries()) {
        const storeObj = stores.find((s) => s.id === storeId);
        const { data: poRow, error: poErr } = await supabase
            .from('purchase_orders')
            .insert({
                source: 'web_app',
                source_ref: storeLines[0]?.invoice_no || null,
                store_id: storeId,
                customer_name_raw: storeObj?.name || storeId,
                order_date: deliveryDate,
                delivery_date: deliveryDate,
                status: 'open',
                import_batch_id: batch?.id || null,
            })
            .select('id')
            .single();

        if (poErr || !poRow) {
            console.error('Insert PO error:', poErr);
            continue;
        }

        const linesPayload = storeLines
            .filter((l) => safeNumber(l.total_pieces, 0) > 0)
            .map((l) => ({
                purchase_order_id: poRow.id,
                product_id: l.product_id,
                qty: safeNumber(l.total_pieces, 1),
                unit_raw: 'ชิ้น',
            }));

        if (linesPayload.length > 0) {
            const { error: lineErr } = await supabase.from('po_lines').insert(linesPayload);
            if (lineErr) console.error('Insert po_lines error:', lineErr);
        }
    }
}

// 4. บันทึกฐานข้อมูลรถขนส่ง (แปลง cm -> m ให้ตรงคอลัมน์ใน Supabase)
export async function syncVehiclesToSupabase(vehicles: Vehicle[]) {
    if (!vehicles.length) return;
    const payload = vehicles.map((v) => {
        const w = safeNumber(v.width_cm, 0);
        const l = safeNumber(v.length_cm, 0);
        const h = safeNumber(v.height_cm, 0);
        return {
            id: v.id,
            plate: v.plate.trim(),
            vehicle_type: v.name.trim() || 'รถขนส่ง',
            max_weight_kg: Math.max(0, safeNumber(v.max_weight_kg, 0)),
            width_m: Number((w / 100).toFixed(2)),
            length_m: Number((l / 100).toFixed(2)),
            height_m: Number((h / 100).toFixed(2)),
            max_volume_m3: Number(((w * l * h) / 1_000_000).toFixed(3)),
            active: Boolean(v.active),
        };
    });

    const { error } = await supabase.from('vehicles').upsert(payload, { onConflict: 'id' });
    if (error) {
        console.error('syncVehicles error:', error);
        alert(`บันทึกรถขนส่งลง Supabase ไม่สำเร็จ: ${error.message}`);
    }
}

// 5. บันทึกฐานข้อมูลร้านค้า (กรองค่า NaN และกัน id ซ้ำใน batch เดียวกัน)
export async function syncStoresToSupabase(stores: Store[]) {
    if (!stores.length) return;
    const uniqueMap = new Map<string, any>();

    stores.forEach((s, idx) => {
        const cleanId = String(s.id || s.code || `STORE-${idx}`).trim();
        if (!cleanId) return;
        uniqueMap.set(cleanId, {
            id: cleanId,
            code: String(s.code || cleanId).trim(),
            name: String(s.name || 'ไม่ระบุชื่อร้าน').trim(),
            district: s.district ? String(s.district).trim() : null,
            lat: safeNumber(s.lat, 17.1546),
            lng: safeNumber(s.lng, 104.1462),
            active: true,
        });
    });

    const payload = Array.from(uniqueMap.values());
    for (let i = 0; i < payload.length; i += 500) {
        const chunk = payload.slice(i, i + 500);
        const { error } = await supabase.from('stores').upsert(chunk, { onConflict: 'id' });
        if (error) {
            console.error('syncStores error:', error);
            alert(`บันทึกร้านค้าลง Supabase ไม่สำเร็จ (ชุดที่ ${i + 1}): ${error.message}`);
            break;
        }
    }

    // บันทึกลงตาราง store_accounts เพิ่มเติมใน syncStoresToSupabase
    // ตารางกันซ้ำด้วย (business_line_id, customer_code) จึงใช้ Map กันแถวซ้ำใน batch เดียวกัน
    // และไม่เดากลุ่มให้ร้านที่ไม่มีข้อมูลกลุ่ม
    const accountMap = new Map<string, any>();
    stores.forEach((s) => {
        (s.groups || []).forEach((g: ProductGroup) => {
            const customerCode = String(s.account_codes?.[g] || s.code || s.id).trim();
            accountMap.set(`${g}|${customerCode}`, {
                store_id: String(s.id).trim(),
                business_line_id: g,
                customer_code: customerCode,
            });
        });
    });
    const accountsPayload = Array.from(accountMap.values());

    for (let i = 0; i < accountsPayload.length; i += 500) {
        const chunk = accountsPayload.slice(i, i + 500);
        const { error } = await supabase
            .from('store_accounts')
            .upsert(chunk, { onConflict: 'business_line_id,customer_code' });
        if (error) {
            console.error('syncStoreAccounts error:', error);
            alert(`บันทึกกลุ่มของร้านค้าลง Supabase ไม่สำเร็จ: ${error.message}`);
            break;
        }
    }
}

// 5.1 บันทึกร้านค้าร้านเดียว (ใช้ตอนเพิ่ม / แก้ไขจากหน้าเว็บ)
export async function saveStoreToSupabase(store: Store): Promise<void> {
    const { error } = await supabase.from('stores').upsert(
        [
            {
                id: store.id,
                code: String(store.code || store.id).trim(),
                name: store.name.trim(),
                district: store.district?.trim() || null,
                lat: safeNumber(store.lat, 17.1546),
                lng: safeNumber(store.lng, 104.1462),
                active: true,
            },
        ],
        { onConflict: 'id' }
    );
    if (error) throw new Error(error.message);

    await saveStoreGroups(store);
}

// บันทึกกลุ่มของร้านเดียว: เพิ่ม/แก้รหัสของกลุ่มที่เลือก และลบแถวของกลุ่มที่ติ๊กออก
async function saveStoreGroups(store: Store): Promise<void> {
    const groups = store.groups || [];
    const { data, error } = await supabase
        .from('store_accounts')
        .select('id, business_line_id, customer_code')
        .eq('store_id', store.id);
    if (error) throw new Error(error.message);
    const rows = data || [];

    for (const g of groups) {
        const customerCode = String(store.account_codes?.[g] || store.code || store.id).trim();
        const sameGroup = rows.filter((r) => r.business_line_id === g);
        if (sameGroup.some((r) => r.customer_code === customerCode)) continue;

        const { error: writeErr } = sameGroup.length
            ? await supabase
                  .from('store_accounts')
                  .update({ customer_code: customerCode })
                  .eq('id', sameGroup[0].id)
            : await supabase.from('store_accounts').insert({
                  store_id: store.id,
                  business_line_id: g,
                  customer_code: customerCode,
              });
        if (writeErr) {
            // 23505 = ผิดเงื่อนไขห้ามซ้ำ
            throw new Error(
                writeErr.code === '23505'
                    ? `รหัสลูกค้า ${customerCode} ของกลุ่ม ${g} ถูกใช้กับร้านอื่นแล้ว`
                    : writeErr.message
            );
        }
    }

    const removedIds = rows
        .filter((r) => PRODUCT_GROUPS.some((g) => g === r.business_line_id && !groups.includes(g)))
        .map((r) => r.id);
    if (removedIds.length) {
        const { data: deleted, error: delErr } = await supabase
            .from('store_accounts')
            .delete()
            .in('id', removedIds)
            .select('id');
        if (delErr) throw new Error(delErr.message);
        if ((deleted || []).length < removedIds.length) {
            throw new Error('นำกลุ่มออกไม่สำเร็จ (อาจไม่มีสิทธิ์ลบข้อมูลในตาราง store_accounts)');
        }
    }
}

// 5.2 ลบร้านค้า (ปิดการใช้งาน ไม่ลบแถวจริง เพื่อไม่ให้ใบสั่งซื้อเก่าเสียหาย)
export async function deleteStoreFromSupabase(storeId: string): Promise<void> {
    const { data, error } = await supabase
        .from('stores')
        .update({ active: false })
        .eq('id', storeId)
        .select('id');
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) {
        throw new Error('ไม่พบร้านนี้ในฐานข้อมูล หรือไม่มีสิทธิ์แก้ไข');
    }
}

// 6. บันทึกฐานข้อมูลสินค้า (แยกกลุ่มให้ตรง business_lines และกัน sku ซ้ำ)
export async function syncProductsToSupabase(products: Product[]) {
    if (!products.length) return;
    const uniqueBySku = new Map<string, any>();

    products.forEach((p) => {
        const cleanSku = String(p.sku || '').trim();
        if (!cleanSku) return;
        const group = normalizeProductGroup(p.product_group);
        uniqueBySku.set(cleanSku.toLowerCase(), {
            id: String(p.id || cleanSku).trim(),
            sku: cleanSku,
            name: String(p.name || cleanSku).trim(),
            business_line_id: group,
            legacy_group: group,
            weight_kg: Math.max(0, safeNumber(p.weight_kg, 0)),
            width_cm: Math.max(0, safeNumber(p.width_cm, 0)),
            length_cm: Math.max(0, safeNumber(p.length_cm, 0)),
            height_cm: Math.max(0, safeNumber(p.height_cm, 0)),
            pack: p.pack ? String(p.pack).trim() : '',
            active: true,
        });
    });

    const payload = Array.from(uniqueBySku.values());
    for (let i = 0; i < payload.length; i += 500) {
        const chunk = payload.slice(i, i + 500);
        const { error } = await supabase.from('products').upsert(chunk, { onConflict: 'sku' });
        if (error) {
            console.error('syncProducts error:', error);
            alert(`บันทึกสินค้าลง Supabase ไม่สำเร็จ (ชุดที่ ${i + 1}): ${error.message}`);
            break;
        }
    }
}

// 7. บันทึกชื่อย่อร้านค้าที่ผู้ใช้จับคู่ไว้
export async function saveStoreAliasesToSupabase(aliases: Record<string, string>) {
    const entries = Object.entries(aliases);
    if (!entries.length) return;
    const payload = entries.map(([rawName, storeId]) => ({
        alias_norm: rawName.trim().toLowerCase(),
        alias_display: rawName.trim(),
        store_id: storeId,
    }));
    const { error } = await supabase
        .from('store_aliases')
        .upsert(payload, { onConflict: 'alias_norm' });
    if (error) console.error('saveStoreAliases error:', error);
}

// 8. บันทึกผลการจัดรอบรถและลำดับจุดส่ง
export async function saveTripsToSupabase(
    deliveryDate: string,
    warehouseId: string,
    trips: AllocatedTrip[]
) {
    const { data: oldTrips } = await supabase
        .from('trips')
        .select('id')
        .eq('delivery_date', deliveryDate);

    if (oldTrips && oldTrips.length > 0) {
        const tripIds = oldTrips.map((t) => t.id);
        const { data: oldStops } = await supabase
            .from('trip_stops')
            .select('id')
            .in('trip_id', tripIds);
        if (oldStops && oldStops.length > 0) {
            await supabase
                .from('trip_stop_lines')
                .delete()
                .in(
                    'trip_stop_id',
                    oldStops.map((s) => s.id)
                );
            await supabase.from('trip_stops').delete().in('trip_id', tripIds);
        }
        await supabase.from('trips').delete().in('id', tripIds);
    }

    for (const trip of trips) {
        const { data: tripRow, error } = await supabase
            .from('trips')
            .insert({
                delivery_date: deliveryDate,
                vehicle_id: trip.vehicle.id,
                warehouse_id: warehouseId,
                status: 'confirmed',
                total_weight_kg: Number(safeNumber(trip.usedWeightKg, 0).toFixed(2)),
                total_volume_m3: Number(safeNumber(trip.usedVolumeM3, 0).toFixed(3)),
            })
            .select('id')
            .single();

        if (error || !tripRow) continue;

        for (let idx = 0; idx < trip.stops.length; idx++) {
            const st = trip.stops[idx];
            const { data: stopRow } = await supabase
                .from('trip_stops')
                .insert({
                    trip_id: tripRow.id,
                    stop_order: idx + 1,
                    store_id: st.store.id,
                    weight_kg: Number(safeNumber(st.totalWeightKg, 0).toFixed(2)),
                    volume_m3: Number(safeNumber(st.totalVolumeM3, 0).toFixed(3)),
                })
                .select('id')
                .single();

            if (!stopRow) continue;

            const stopLines = st.items
                .filter((item) => safeNumber(item.total_pieces, 0) > 0)
                .map((item) => ({
                    trip_stop_id: stopRow.id,
                    product_id: item.product_id,
                    qty: safeNumber(item.total_pieces, 1),
                }));

            if (stopLines.length > 0) {
                await supabase.from('trip_stop_lines').insert(stopLines);
            }
        }
    }
}