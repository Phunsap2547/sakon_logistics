import type {
  AllocatedTrip,
  OrderItem,
  Product,
  Store,
  TripStop,
  Vehicle,
  Warehouse,
} from '../types/database';
import { formatBoxAndPiece, normalizeProductGroup } from './excelParser';

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function optimizeStopsNearestNeighbor(stops: TripStop[], warehouse?: Warehouse): TripStop[] {
  if (!warehouse || stops.length <= 1) return [...stops];
  const remaining = [...stops];
  const ordered: TripStop[] = [];
  let curLat = warehouse.lat;
  let curLng = warehouse.lng;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineKm(curLat, curLng, remaining[i].store.lat, remaining[i].store.lng);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const next = remaining.splice(bestIdx, 1)[0];
    ordered.push(next);
    curLat = next.store.lat;
    curLng = next.store.lng;
  }
  return ordered;
}

export interface AllocationOptions {
  strategy: 'geo_cluster' | 'by_store';
  safetyWeightPct: number;
  safetyVolumePct: number;
  useVolumeLimit: boolean;
}

export function allocateTripsCombinedGroups(
  orders: OrderItem[],
  stores: Store[],
  products: Product[],
  vehicles: Vehicle[],
  warehouse: Warehouse | undefined,
  options: AllocationOptions
): AllocatedTrip[] {
  const activeVehicles = vehicles.filter((v) => v.active);
  if (!orders.length || !activeVehicles.length) return [];

  // 1. มัดรวมออเดอร์ทุกกลุ่ม (URC, SWC, น้ำ, คลังสินค้า) ของร้านเดียวกันเข้าด้วยกัน
  const stopMap = new Map<string, TripStop & { bearing: number; distFromWh: number }>();

  orders.forEach((o) => {
    const store = stores.find((s) => s.id === o.store_id);
    const product = products.find((p) => p.id === o.product_id);
    if (!store || !product) return;

    const group = normalizeProductGroup(product.product_group);
    const qtyDetail = formatBoxAndPiece(o.total_pieces, product);
    const weightKg = qtyDetail.equivalentBoxes * (product.weight_kg || 0);
    const volumeM3 =
      qtyDetail.equivalentBoxes *
      (((product.width_cm || 0) * (product.length_cm || 0) * (product.height_cm || 0)) / 1_000_000);

    if (!stopMap.has(store.id)) {
      stopMap.set(store.id, {
        store,
        items: [],
        totalWeightKg: 0,
        totalVolumeM3: 0,
        distFromWh: warehouse ? haversineKm(warehouse.lat, warehouse.lng, store.lat, store.lng) : 0,
        bearing: warehouse ? Math.atan2(store.lng - warehouse.lng, store.lat - warehouse.lat) : 0,
      });
    }

    const entry = stopMap.get(store.id)!;
    entry.items.push({ ...o, product, group, qtyDetail, weightKg, volumeM3 });
    entry.totalWeightKg += weightKg;
    entry.totalVolumeM3 += volumeM3;
  });

  const allStops = Array.from(stopMap.values());
  if (options.strategy === 'geo_cluster') {
    allStops.sort((a, b) => a.bearing - b.bearing || a.distFromWh - b.distFromWh);
  } else {
    allStops.sort((a, b) => b.totalWeightKg - a.totalWeightKg);
  }

  // 2. จัดร้านค้าลงรถแต่ละรอบ
  const safetyW = (options.safetyWeightPct || 95) / 100;
  const safetyV = (options.safetyVolumePct || 90) / 100;
  const trips: AllocatedTrip[] = [];
  let vCursor = 0;

  allStops.forEach((stop) => {
    let placed = false;
    for (const trip of trips) {
      const fitW = trip.usedWeightKg + stop.totalWeightKg <= trip.maxW;
      const fitV = !options.useVolumeLimit || trip.usedVolumeM3 + stop.totalVolumeM3 <= trip.maxV;
      if (fitW && fitV) {
        trip.stops.push({
          store: stop.store,
          items: stop.items,
          totalWeightKg: stop.totalWeightKg,
          totalVolumeM3: stop.totalVolumeM3,
        });
        trip.usedWeightKg += stop.totalWeightKg;
        trip.usedVolumeM3 += stop.totalVolumeM3;
        placed = true;
        break;
      }
    }

    if (!placed) {
      const v = activeVehicles[vCursor % activeVehicles.length];
      vCursor++;
      // คำนวณความจุตู้รถจาก กว้าง × ยาว × สูง (ซม.) -> ลบ.ม. (ถ้าใส่ 0 แปลว่าไม่จำกัด)
      const calcVolM3 =
        v.width_cm && v.length_cm && v.height_cm
          ? (v.width_cm * v.length_cm * v.height_cm) / 1_000_000
          : v.max_volume_m3 || Infinity;

      trips.push({
        roundNo: trips.length + 1,
        vehicle: v,
        maxW: (v.max_weight_kg || 2000) * safetyW,
        maxV: calcVolM3 === Infinity ? Infinity : calcVolM3 * safetyV,
        stops: [
          {
            store: stop.store,
            items: stop.items,
            totalWeightKg: stop.totalWeightKg,
            totalVolumeM3: stop.totalVolumeM3,
          },
        ],
        usedWeightKg: stop.totalWeightKg,
        usedVolumeM3: stop.totalVolumeM3,
      });
    }
  });

  // 3. เรียงลำดับจุดส่งในแต่ละคัน
  return trips.map((t) => ({
    ...t,
    stops: optimizeStopsNearestNeighbor(t.stops, warehouse),
  }));
}