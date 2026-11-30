// import type {
//   AllocatedTrip,
//   OrderItem,
//   Product,
//   Store,
//   TripStop,
//   Vehicle,
//   Warehouse,
// } from '../types/database';
// import { formatBoxAndPiece, normalizeProductGroup } from './excelParser';

// export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
//   const R = 6371;
//   const dLat = ((lat2 - lat1) * Math.PI) / 180;
//   const dLon = ((lon2 - lon1) * Math.PI) / 180;
//   const a =
//     Math.sin(dLat / 2) ** 2 +
//     Math.cos((lat1 * Math.PI) / 180) *
//       Math.cos((lat2 * Math.PI) / 180) *
//       Math.sin(dLon / 2) ** 2;
//   return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
// }

// export function optimizeStopsNearestNeighbor(stops: TripStop[], warehouse?: Warehouse): TripStop[] {
//   if (!warehouse || stops.length <= 1) return [...stops];
//   const remaining = [...stops];
//   const ordered: TripStop[] = [];
//   let curLat = warehouse.lat;
//   let curLng = warehouse.lng;

//   while (remaining.length > 0) {
//     let bestIdx = 0;
//     let bestDist = Infinity;
//     for (let i = 0; i < remaining.length; i++) {
//       const d = haversineKm(curLat, curLng, remaining[i].store.lat, remaining[i].store.lng);
//       if (d < bestDist) {
//         bestDist = d;
//         bestIdx = i;
//       }
//     }
//     const next = remaining.splice(bestIdx, 1)[0];
//     ordered.push(next);
//     curLat = next.store.lat;
//     curLng = next.store.lng;
//   }
//   return ordered;
// }

// export interface AllocationOptions {
//   strategy: 'geo_cluster' | 'by_store';
//   safetyWeightPct: number;
//   safetyVolumePct: number;
//   useVolumeLimit: boolean;
// }

// export function allocateTripsCombinedGroups(
//   orders: OrderItem[],
//   stores: Store[],
//   products: Product[],
//   vehicles: Vehicle[],
//   warehouse: Warehouse | undefined,
//   options: AllocationOptions
// ): AllocatedTrip[] {
//   const activeVehicles = vehicles.filter((v) => v.active);
//   if (!orders.length || !activeVehicles.length) return [];

//   // 1. มัดรวมออเดอร์ทุกกลุ่ม (URC, SWC, น้ำ, คลังสินค้า) ของร้านเดียวกันเข้าด้วยกัน
//   const stopMap = new Map<string, TripStop & { bearing: number; distFromWh: number }>();

//   orders.forEach((o) => {
//     const store = stores.find((s) => s.id === o.store_id);
//     const product = products.find((p) => p.id === o.product_id);
//     if (!store || !product) return;

//     const group = normalizeProductGroup(product.product_group);
//     const qtyDetail = formatBoxAndPiece(o.total_pieces, product);
//     const weightKg = qtyDetail.equivalentBoxes * (product.weight_kg || 0);
//     const volumeM3 =
//       qtyDetail.equivalentBoxes *
//       (((product.width_cm || 0) * (product.length_cm || 0) * (product.height_cm || 0)) / 1_000_000);

//     if (!stopMap.has(store.id)) {
//       stopMap.set(store.id, {
//         store,
//         items: [],
//         totalWeightKg: 0,
//         totalVolumeM3: 0,
//         distFromWh: warehouse ? haversineKm(warehouse.lat, warehouse.lng, store.lat, store.lng) : 0,
//         bearing: warehouse ? Math.atan2(store.lng - warehouse.lng, store.lat - warehouse.lat) : 0,
//       });
//     }

//     const entry = stopMap.get(store.id)!;
//     entry.items.push({ ...o, product, group, qtyDetail, weightKg, volumeM3 });
//     entry.totalWeightKg += weightKg;
//     entry.totalVolumeM3 += volumeM3;
//   });

//   const allStops = Array.from(stopMap.values());
//   if (options.strategy === 'geo_cluster') {
//     allStops.sort((a, b) => a.bearing - b.bearing || a.distFromWh - b.distFromWh);
//   } else {
//     allStops.sort((a, b) => b.totalWeightKg - a.totalWeightKg);
//   }

//   // 2. จัดร้านค้าลงรถแต่ละรอบ
//   const safetyW = (options.safetyWeightPct || 95) / 100;
//   const safetyV = (options.safetyVolumePct || 90) / 100;
//   const trips: AllocatedTrip[] = [];
//   let vCursor = 0;

//   allStops.forEach((stop) => {
//     let placed = false;
//     for (const trip of trips) {
//       const fitW = trip.usedWeightKg + stop.totalWeightKg <= trip.maxW;
//       const fitV = !options.useVolumeLimit || trip.usedVolumeM3 + stop.totalVolumeM3 <= trip.maxV;
//       if (fitW && fitV) {
//         trip.stops.push({
//           store: stop.store,
//           items: stop.items,
//           totalWeightKg: stop.totalWeightKg,
//           totalVolumeM3: stop.totalVolumeM3,
//         });
//         trip.usedWeightKg += stop.totalWeightKg;
//         trip.usedVolumeM3 += stop.totalVolumeM3;
//         placed = true;
//         break;
//       }
//     }

//     if (!placed) {
//       const v = activeVehicles[vCursor % activeVehicles.length];
//       vCursor++;
//       // คำนวณความจุตู้รถจาก กว้าง × ยาว × สูง (ซม.) -> ลบ.ม. (ถ้าใส่ 0 แปลว่าไม่จำกัด)
//       const calcVolM3 =
//         v.width_cm && v.length_cm && v.height_cm
//           ? (v.width_cm * v.length_cm * v.height_cm) / 1_000_000
//           : v.max_volume_m3 || Infinity;

//       trips.push({
//         roundNo: trips.length + 1,
//         vehicle: v,
//         maxW: (v.max_weight_kg || 2000) * safetyW,
//         maxV: calcVolM3 === Infinity ? Infinity : calcVolM3 * safetyV,
//         stops: [
//           {
//             store: stop.store,
//             items: stop.items,
//             totalWeightKg: stop.totalWeightKg,
//             totalVolumeM3: stop.totalVolumeM3,
//           },
//         ],
//         usedWeightKg: stop.totalWeightKg,
//         usedVolumeM3: stop.totalVolumeM3,
//       });
//     }
//   });

//   // 3. เรียงลำดับจุดส่งในแต่ละคัน
//   return trips.map((t) => ({
//     ...t,
//     stops: optimizeStopsNearestNeighbor(t.stops, warehouse),
//   }));
// }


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
  strategy: 'geo_cluster' | 'heavy_first' | 'by_store';
  safetyWeightPct: number;
  safetyVolumePct: number;
  useVolumeLimit: boolean;
}

interface VehicleSpec {
  vehicle: Vehicle;
  maxW: number;
  maxV: number;
}

// คำนวณความจุสุทธิ (หลังหัก % เผื่อความปลอดภัย) ของรถแต่ละคัน
function buildVehicleSpecs(
  vehicles: Vehicle[],
  safetyW: number,
  safetyV: number,
  useVolumeLimit: boolean
): VehicleSpec[] {
  return vehicles
    .filter((v) => v.active)
    .map((v) => {
      const rawW = Number(v.max_weight_kg) > 0 ? Number(v.max_weight_kg) : 2000;
      const calcVolM3 =
        (v.width_cm || 0) > 0 && (v.length_cm || 0) > 0 && (v.height_cm || 0) > 0
          ? ((v.width_cm || 0) * (v.length_cm || 0) * (v.height_cm || 0)) / 1_000_000
          : v.max_volume_m3 && v.max_volume_m3 > 0
          ? v.max_volume_m3
          : Infinity;

      return {
        vehicle: v,
        maxW: rawW * safetyW,
        maxV: !useVolumeLimit || calcVolM3 === Infinity ? Infinity : calcVolM3 * safetyV,
      };
    });
}

// ตรวจสอบว่ารถรับน้ำหนักและปริมาตรนี้ไหวหรือไม่
function canFit(spec: VehicleSpec, weightKg: number, volumeM3: number, useVolumeLimit: boolean): boolean {
  const fitW = weightKg <= spec.maxW + 1e-6;
  const fitV = !useVolumeLimit || spec.maxV === Infinity || volumeM3 <= spec.maxV + 1e-6;
  return fitW && fitV;
}

// เลือกรถที่เหมาะสมที่สุดสำหรับเปิดรอบใหม่:
// - ถ้ายอดรวมทั้งหมดใส่รถเล็กได้พอดี -> เลือก "รถคันเล็กสุดที่รับไหว" (Best-Fit)
// - ถ้ายอดรวมเกินรถเล็ก -> เลือก "รถคันใหญ่สุดที่ว่างอยู่" เพื่อรวบจุดส่งให้ได้มากที่สุดในคันเดียว
function pickBestVehicleForOpening(
  specs: VehicleSpec[],
  usedVehicleIds: Set<string>,
  neededW: number,
  neededV: number,
  useVolumeLimit: boolean
): VehicleSpec {
  // ให้ความสำคัญกับรถที่ยังไม่ถูกใช้งานในรอบแรกก่อน
  const unused = specs.filter((s) => !usedVehicleIds.has(s.vehicle.id));
  const pool = unused.length > 0 ? unused : specs;

  // เรียงจากความจุเล็ก -> ใหญ่
  const asc = [...pool].sort((a, b) => a.maxW - b.maxW || a.maxV - b.maxV);

  // 1. หาคันที่เล็กที่สุดที่จุยอดรวมที่เหลือทั้งหมดได้พอดีในคันเดียว
  const exactOrSmallestFit = asc.find((s) => canFit(s, neededW, neededV, useVolumeLimit));
  if (exactOrSmallestFit) {
    return exactOrSmallestFit;
  }

  // 2. ถ้ายอดรวมเกินความจุรถ 1 คัน ให้หยิบคันที่ใหญ่ที่สุดในกลุ่มที่ว่างอยู่เพื่อบรรทุกให้คุ้มที่สุด
  return asc[asc.length - 1];
}

// ตรวจสอบหลังจัดร้านลงคันเสร็จแล้ว ว่าสามารถลดขนาดไปใช้รถคันที่เล็กกว่าได้หรือไม่ (Right-Sizing)
function downsizeVehicleIfPossible(
  currentSpec: VehicleSpec,
  allSpecs: VehicleSpec[],
  usedVehicleIds: Set<string>,
  actualW: number,
  actualV: number,
  useVolumeLimit: boolean
): VehicleSpec {
  const unusedSmaller = allSpecs
    .filter(
      (s) =>
        s.vehicle.id !== currentSpec.vehicle.id &&
        !usedVehicleIds.has(s.vehicle.id) &&
        s.maxW < currentSpec.maxW &&
        canFit(s, actualW, actualV, useVolumeLimit)
    )
    .sort((a, b) => a.maxW - b.maxW || a.maxV - b.maxV);

  if (unusedSmaller.length > 0) {
    return unusedSmaller[0];
  }

  // กรณีไม่มีรถว่างที่เล็กกว่า ลองดูรถทั้งหมดที่เล็กกว่า (เผื่อวิ่งรอบ 2 ด้วยรถกระบะคุ้มกว่าเอารถใหญ่ว่างออก)
  const anySmaller = allSpecs
    .filter(
      (s) =>
        s.vehicle.id !== currentSpec.vehicle.id &&
        s.maxW < currentSpec.maxW &&
        canFit(s, actualW, actualV, useVolumeLimit)
    )
    .sort((a, b) => a.maxW - b.maxW || a.maxV - b.maxV);

  return anySmaller[0] || currentSpec;
}

export function allocateTripsCombinedGroups(
  orders: OrderItem[],
  stores: Store[],
  products: Product[],
  vehicles: Vehicle[],
  warehouse: Warehouse | undefined,
  options: AllocationOptions
): AllocatedTrip[] {
  const safetyW = (options.safetyWeightPct || 95) / 100;
  const safetyV = (options.safetyVolumePct || 90) / 100;
  const vehicleSpecs = buildVehicleSpecs(vehicles, safetyW, safetyV, options.useVolumeLimit);

  if (!orders.length || !vehicleSpecs.length) return [];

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

  // หาพิกัดสูงสุดของรถที่ใหญ่ที่สุดในระบบ (เพื่อตรวจสอบร้านที่สั่งเกิน 1 คันรถ)
  const maxFleetW = Math.max(...vehicleSpecs.map((s) => s.maxW));
  const maxFleetV = Math.max(...vehicleSpecs.map((s) => s.maxV));

  // แตกบิลอัตโนมัติเฉพาะกรณีร้านเดียวสั่งเกินความจุรถคันใหญ่ที่สุด
  const normalizedStops: Array<TripStop & { bearing: number; distFromWh: number }> = [];
  stopMap.forEach((st) => {
    const overW = st.totalWeightKg > maxFleetW;
    const overV = options.useVolumeLimit && maxFleetV !== Infinity && st.totalVolumeM3 > maxFleetV;

    if (!overW && !overV) {
      normalizedStops.push(st);
      return;
    }

    // แบ่งรายการสินค้าของร้านนั้นออกเป็นหลายส่วนย่อยไม่ให้เกินรถคันใหญ่สุด
    let bucketItems: TripStop['items'] = [];
    let bucketW = 0;
    let bucketV = 0;

    st.items.forEach((item) => {
      if (
        bucketItems.length > 0 &&
        (bucketW + item.weightKg > maxFleetW ||
          (options.useVolumeLimit && maxFleetV !== Infinity && bucketV + item.volumeM3 > maxFleetV))
      ) {
        normalizedStops.push({
          ...st,
          items: bucketItems,
          totalWeightKg: bucketW,
          totalVolumeM3: bucketV,
        });
        bucketItems = [];
        bucketW = 0;
        bucketV = 0;
      }
      bucketItems.push(item);
      bucketW += item.weightKg;
      bucketV += item.volumeM3;
    });

    if (bucketItems.length > 0) {
      normalizedStops.push({
        ...st,
        items: bucketItems,
        totalWeightKg: bucketW,
        totalVolumeM3: bucketV,
      });
    }
  });

  // เรียงลำดับร้านค้าตามกลยุทธ์ที่เลือก
  if (options.strategy === 'geo_cluster') {
    normalizedStops.sort((a, b) => a.bearing - b.bearing || a.distFromWh - b.distFromWh);
  } else {
    normalizedStops.sort((a, b) => b.totalWeightKg - a.totalWeightKg);
  }

  // 2. จัดร้านค้าลงรถแต่ละรอบ พร้อมเลือกขนาดรถอัตโนมัติ
  interface DraftTrip {
    spec: VehicleSpec;
    stops: TripStop[];
    usedWeightKg: number;
    usedVolumeM3: number;
  }

  const draftTrips: DraftTrip[] = [];
  const usedVehicleIds = new Set<string>();

  normalizedStops.forEach((stop, idx) => {
    // 2.1 ลองใส่ลงในรอบรถที่เปิดไว้แล้วก่อน (First-Fit)
    let placed = false;
    for (const trip of draftTrips) {
      if (
        canFit(
          trip.spec,
          trip.usedWeightKg + stop.totalWeightKg,
          trip.usedVolumeM3 + stop.totalVolumeM3,
          options.useVolumeLimit
        )
      ) {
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

    // 2.2 ถ้าใส่คันเดิมไม่ได้ ให้คำนวณยอดที่เหลือทั้งหมดเพื่อเลือกรถคันใหม่ที่เหมาะสมที่สุด
    if (!placed) {
      const remainingStops = normalizedStops.slice(idx);
      const remTotalW = remainingStops.reduce((sum, s) => sum + s.totalWeightKg, 0);
      const remTotalV = remainingStops.reduce((sum, s) => sum + s.totalVolumeM3, 0);

      const chosenSpec = pickBestVehicleForOpening(
        vehicleSpecs,
        usedVehicleIds,
        Math.max(stop.totalWeightKg, remTotalW),
        Math.max(stop.totalVolumeM3, remTotalV),
        options.useVolumeLimit
      );

      usedVehicleIds.add(chosenSpec.vehicle.id);
      draftTrips.push({
        spec: chosenSpec,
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

  // 3. ตรวจสอบลดขนาดรถหลังจัดเสร็จ (Right-Sizing) + เรียงลำดับจุดส่ง Nearest Neighbor
  const assignedIdsAfterDownsize = new Set<string>();

  return draftTrips.map((trip, index) => {
    const finalSpec = downsizeVehicleIfPossible(
      trip.spec,
      vehicleSpecs,
      assignedIdsAfterDownsize,
      trip.usedWeightKg,
      trip.usedVolumeM3,
      options.useVolumeLimit
    );
    assignedIdsAfterDownsize.add(finalSpec.vehicle.id);

    return {
      roundNo: index + 1,
      vehicle: finalSpec.vehicle,
      maxW: finalSpec.maxW,
      maxV: finalSpec.maxV,
      stops: optimizeStopsNearestNeighbor(trip.stops, warehouse),
      usedWeightKg: trip.usedWeightKg,
      usedVolumeM3: trip.usedVolumeM3,
    };
  });
}