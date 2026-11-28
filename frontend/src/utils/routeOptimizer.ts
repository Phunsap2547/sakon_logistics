//frontend/src/utils/routeOptimizer.ts
// หน้าที่:
// รวมใบสั่งซื้อทุกสาย (URC, SWC, น้ำ, คลังสินค้า) เข้าด้วยกันตามร้านค้า (1 ร้าน = 1 จุดส่ง)
// จัดลงรถตาม พิกัดน้ำหนัก (max_weight_kg) เป็นหลัก (ไม่ต้องพึ่งปริมาตร)
// เรียงลำดับจุดส่งจาก โกดังจุดเดียว ด้วยสูตรระยะทาง Haversine + Nearest Neighbor
// แยกรายการสินค้าบนรถแต่ละคันออกมาเป็น ใบเบิกแยกตามสาย (business_line_id)
import type {
  BusinessLine,
  PoLine,
  Product,
  PurchaseOrder,
  Store,
  Vehicle,
  Warehouse,
} from '../types/database';

export interface StopLineItem extends PoLine {
  po: PurchaseOrder;
  product: Product;
  weightKg: number;
}

export interface PlannedStop {
  store: Store;
  lines: StopLineItem[];
  weightKg: number;
}

export interface PlannedTrip {
  tripNo: number;
  vehicle: Vehicle;
  warehouse: Warehouse;
  stops: PlannedStop[];
  totalWeightKg: number;
  totalKm: number;
}

export interface PickGroupByLine {
  lineId: string;
  lineName: string;
  sortOrder: number;
  totalWeightKg: number;
  items: {
    sku: string;
    name: string;
    is_free: boolean;
    qty: number;
    weightKg: number;
  }[];
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calcTotalRouteKm(warehouse: Warehouse, stops: PlannedStop[]): number {
  let total = 0;
  let prevLat = Number(warehouse.lat);
  let prevLng = Number(warehouse.lng);

  for (const st of stops) {
    const lat = Number(st.store.lat ?? prevLat);
    const lng = Number(st.store.lng ?? prevLng);
    total += haversineKm(prevLat, prevLng, lat, lng);
    prevLat = lat;
    prevLng = lng;
  }
  return Number(total.toFixed(2));
}

export function optimizeStopsFromWarehouse(warehouse: Warehouse, stops: PlannedStop[]): PlannedStop[] {
  const remaining = [...stops];
  const ordered: PlannedStop[] = [];
  let curLat = Number(warehouse.lat);
  let curLng = Number(warehouse.lng);

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;

    remaining.forEach((st, idx) => {
      const sLat = Number(st.store.lat ?? curLat);
      const sLng = Number(st.store.lng ?? curLng);
      const d = haversineKm(curLat, curLng, sLat, sLng);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });

    const chosen = remaining.splice(bestIdx, 1)[0];
    ordered.push(chosen);
    curLat = Number(chosen.store.lat ?? curLat);
    curLng = Number(chosen.store.lng ?? curLng);
  }

  return ordered;
}

export function buildTripsFromOrders(params: {
  orders: PurchaseOrder[];
  poLines: PoLine[];
  stores: Store[];
  products: Product[];
  vehicles: Vehicle[];
  warehouse: Warehouse;
  weightCapPct: number; // เช่น 95 = ใช้ไม่เกิน 95% ของพิกัดน้ำหนักรถ
}): PlannedTrip[] {
  const { orders, poLines, stores, products, vehicles, warehouse, weightCapPct } = params;
  const capRatio = (weightCapPct || 95) / 100;

  const storeMap = new Map(stores.map((s) => [s.id, s]));
  const prodMap = new Map(products.map((p) => [p.id, p]));
  const poMap = new Map(orders.map((o) => [o.id, o]));

  // 1. รวมรายการทุกสายตามร้านค้า
  const byStore = new Map<string, PlannedStop>();
  for (const line of poLines) {
    const po = poMap.get(line.purchase_order_id);
    const prod = prodMap.get(line.product_id);
    if (!po || !prod) continue;

    const st = storeMap.get(po.store_id) || {
      id: po.store_id,
      code: po.store_id,
      name: po.customer_name_raw || po.store_id,
      district: null,
      address: null,
      phone: null,
      lat: warehouse.lat,
      lng: warehouse.lng,
      gps_estimated: true,
      active: true,
      blocked: false,
    };

    if (!byStore.has(st.id)) {
      byStore.set(st.id, { store: st, lines: [], weightKg: 0 });
    }
    const weightKg = (Number(prod.weight_kg) || 0) * Number(line.qty);
    const entry = byStore.get(st.id)!;
    entry.lines.push({ ...line, po, product: prod, weightKg });
    entry.weightKg += weightKg;
  }

  const stopsPool = Array.from(byStore.values()).sort((a, b) => b.weightKg - a.weightKg);
  const activeVehicles = vehicles.filter((v) => v.active && Number(v.max_weight_kg) > 0);
  const trips: PlannedTrip[] = [];

  if (stopsPool.length === 0) return trips;

  if (activeVehicles.length === 0) {
    const ordered = optimizeStopsFromWarehouse(warehouse, stopsPool);
    trips.push({
      tripNo: 1,
      vehicle: {
        id: '',
        plate: 'ยังไม่ระบุรถ',
        vehicle_type: 'กรุณาเพิ่มรถในหน้าข้อมูลหลัก',
        max_weight_kg: 0,
        width_m: null,
        length_m: null,
        height_m: null,
        max_volume_m3: null,
        active: true,
        note: null,
      },
      warehouse,
      stops: ordered,
      totalWeightKg: ordered.reduce((s, x) => s + x.weightKg, 0),
      totalKm: calcTotalRouteKm(warehouse, ordered),
    });
    return trips;
  }

  // 2. จัดร้านค้าลงรถตามพิกัดน้ำหนัก (First-Fit Decreasing)
  for (const stop of stopsPool) {
    let placed = false;
    for (const t of trips) {
      const maxAllowed = Number(t.vehicle.max_weight_kg) * capRatio;
      if (t.totalWeightKg + stop.weightKg <= maxAllowed) {
        t.stops.push(stop);
        t.totalWeightKg += stop.weightKg;
        placed = true;
        break;
      }
    }
    if (!placed) {
      const v = activeVehicles[trips.length % activeVehicles.length];
      trips.push({
        tripNo: trips.length + 1,
        vehicle: v,
        warehouse,
        stops: [stop],
        totalWeightKg: stop.weightKg,
        totalKm: 0,
      });
    }
  }

  // 3. เรียงลำดับจุดส่งจากโกดังจุดเดียวให้แต่ละคัน
  for (const t of trips) {
    t.stops = optimizeStopsFromWarehouse(warehouse, t.stops);
    t.totalKm = calcTotalRouteKm(warehouse, t.stops);
  }

  return trips;
}

export function groupTripItemsByBusinessLine(
  trip: PlannedTrip,
  businessLines: BusinessLine[]
): PickGroupByLine[] {
  const blMap = new Map(businessLines.map((b) => [b.id, b]));
  const groups = new Map<
    string,
    {
      lineId: string;
      lineName: string;
      sortOrder: number;
      totalWeightKg: number;
      itemMap: Map<string, { sku: string; name: string; is_free: boolean; qty: number; weightKg: number }>;
    }
  >();

  for (const st of trip.stops) {
    for (const ln of st.lines) {
      const lineId = ln.product.business_line_id || 'OTHER';
      const bl = blMap.get(lineId);
      if (!groups.has(lineId)) {
        groups.set(lineId, {
          lineId,
          lineName: bl ? bl.name : 'ทั่วไป / อื่นๆ',
          sortOrder: bl ? bl.sort_order : 99,
          totalWeightKg: 0,
          itemMap: new Map(),
        });
      }
      const g = groups.get(lineId)!;
      const key = `${ln.product.id}_${ln.is_free ? 'FREE' : 'SALE'}`;
      if (!g.itemMap.has(key)) {
        g.itemMap.set(key, {
          sku: ln.product.sku || ln.product.id,
          name: ln.product.name,
          is_free: ln.is_free,
          qty: 0,
          weightKg: 0,
        });
      }
      const item = g.itemMap.get(key)!;
      item.qty += Number(ln.qty);
      item.weightKg += ln.weightKg;
      g.totalWeightKg += ln.weightKg;
    }
  }

  return Array.from(groups.values())
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((g) => ({
      lineId: g.lineId,
      lineName: g.lineName,
      sortOrder: g.sortOrder,
      totalWeightKg: g.totalWeightKg,
      items: Array.from(g.itemMap.values()),
    }));
}