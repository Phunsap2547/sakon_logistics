// // frontend/src/pages/RouteMapPage.tsx
// import React, { useEffect, useMemo, useState } from 'react';
// import L from 'leaflet';
// import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
// import type { AllocatedTrip, Warehouse } from '../types/database';

// interface Props {
//   warehouse?: Warehouse;
//   trips: AllocatedTrip[];
//   initialTripIndex?: number;
//   onUpdateTrips: (nextTrips: AllocatedTrip[]) => void;
//   onGoToDispatch: (tripIdx: number) => void;
// }

// // สูตรคำนวณระยะทางเส้นตรง Haversine (กม.)
// function calcHaversineKm(lat1?: number, lng1?: number, lat2?: number, lng2?: number): number {
//   if (
//     lat1 == null ||
//     lng1 == null ||
//     lat2 == null ||
//     lng2 == null ||
//     Number.isNaN(lat1) ||
//     Number.isNaN(lng1) ||
//     Number.isNaN(lat2) ||
//     Number.isNaN(lng2)
//   ) {
//     return 0;
//   }
//   const R = 6371;
//   const dLat = ((lat2 - lat1) * Math.PI) / 180;
//   const dLng = ((lng2 - lng1) * Math.PI) / 180;
//   const a =
//     Math.sin(dLat / 2) * Math.sin(dLat / 2) +
//     Math.cos((lat1 * Math.PI) / 180) *
//       Math.cos((lat2 * Math.PI) / 180) *
//       Math.sin(dLng / 2) *
//       Math.sin(dLng / 2);
//   return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
// }

// // สร้างไอคอนหมุดตัวเลข 1, 2, 3... และหมุดโกดัง W
// function createPinIcon(label: string, colorHex: string) {
//   return L.divIcon({
//     className: 'custom-map-pin',
//     html: `<div style="
//       background:${colorHex};
//       color:#fff;
//       width:28px;
//       height:28px;
//       border-radius:9999px;
//       display:flex;
//       align-items:center;
//       justify-content:center;
//       font-weight:800;
//       font-size:12px;
//       border:2.5px solid #fff;
//       box-shadow:0 2px 6px rgba(0,0,0,0.35);
//     ">${label}</div>`,
//     iconSize: [28, 28],
//     iconAnchor: [14, 14],
//   });
// }

// // ปรับกรอบแผนที่อัตโนมัติให้เห็นครบทุกจุด
// const FitMapBounds: React.FC<{ points: [number, number][] }> = ({ points }) => {
//   const map = useMap();
//   useEffect(() => {
//     if (points.length === 0) return;
//     if (points.length === 1) {
//       map.setView(points[0], 13);
//       return;
//     }
//     const bounds = L.latLngBounds(points);
//     map.fitBounds(bounds, { padding: [45, 45] });
//   }, [map, points]);
//   return null;
// };

// export const RouteMapPage: React.FC<Props> = ({
//   warehouse,
//   trips,
//   initialTripIndex = 0,
//   onUpdateTrips,
//   onGoToDispatch,
// }) => {
//   const [selectedIdx, setSelectedIdx] = useState<number>(initialTripIndex);

//   useEffect(() => {
//     setSelectedIdx(initialTripIndex);
//   }, [initialTripIndex]);

//   if (!trips.length) {
//     return (
//       <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">
//         ยังไม่มีข้อมูลรอบรถ — กรุณาเพิ่มใบสั่งซื้อในแท็บที่ 1 ก่อน
//       </div>
//     );
//   }

//   const safeIdx = Math.min(selectedIdx, trips.length - 1);
//   const currentTrip = trips[safeIdx];

//   const whLat = warehouse?.lat ?? 17.1546;
//   const whLng = warehouse?.lng ?? 104.1462;

//   // คำนวณระยะทางทีละช่วง (โกดัง -> ร้าน 1 -> ร้าน 2 ... -> กลับโกดัง)
//   const routeStats = useMemo(() => {
//     let prevLat = whLat;
//     let prevLng = whLng;
//     let totalKm = 0;

//     const legDistances = currentTrip.stops.map((st) => {
//       const sLat = st.store.lat ?? prevLat;
//       const sLng = st.store.lng ?? prevLng;
//       const dist = calcHaversineKm(prevLat, prevLng, sLat, sLng);
//       totalKm += dist;
//       prevLat = sLat;
//       prevLng = sLng;
//       return dist;
//     });

//     // ขากลับโกดัง
//     const returnKm = calcHaversineKm(prevLat, prevLng, whLat, whLng);
//     totalKm += returnKm;

//     // ประมาณเวลาขับรถ (ความเร็วเฉลี่ย 45 กม./ชม. + จอดส่งจุดละ 15 นาที)
//     const driveMinutes = Math.round((totalKm / 45) * 60 + currentTrip.stops.length * 15);

//     return { legDistances, returnKm, totalKm, driveMinutes };
//   }, [currentTrip, whLat, whLng]);

//   // พิกัดเส้นทางสำหรับวาดบนแผนที่
//   const polylinePoints = useMemo(() => {
//     const pts: [number, number][] = [[whLat, whLng]];
//     currentTrip.stops.forEach((st) => {
//       if (st.store.lat != null && st.store.lng != null) {
//         pts.push([st.store.lat, st.store.lng]);
//       }
//     });
//     if (pts.length > 1) {
//       pts.push([whLat, whLng]);
//     }
//     return pts;
//   }, [currentTrip, whLat, whLng]);

//   // สลับลำดับจุดส่งขึ้น-ลง
//   const handleMoveStop = (index: number, direction: -1 | 1) => {
//     const targetIdx = index + direction;
//     if (targetIdx < 0 || targetIdx >= currentTrip.stops.length) return;

//     const nextStops = [...currentTrip.stops];
//     const [moved] = nextStops.splice(index, 1);
//     nextStops.splice(targetIdx, 0, moved);

//     const nextTrips = trips.map((t, i) =>
//       i === safeIdx ? { ...t, stops: nextStops } : t
//     );
//     onUpdateTrips(nextTrips);
//   };

//   // เรียงลำดับอัตโนมัติแบบ Nearest Neighbor เริ่มจากโกดัง
//   const handleAutoNearestNeighbor = () => {
//     const remaining = [...currentTrip.stops];
//     const ordered: typeof currentTrip.stops = [];
//     let curLat = whLat;
//     let curLng = whLng;

//     while (remaining.length > 0) {
//       let bestIdx = 0;
//       let bestDist = Infinity;

//       remaining.forEach((st, idx) => {
//         const d = calcHaversineKm(curLat, curLng, st.store.lat ?? curLat, st.store.lng ?? curLng);
//         if (d < bestDist) {
//           bestDist = d;
//           bestIdx = idx;
//         }
//       });

//       const [picked] = remaining.splice(bestIdx, 1);
//       ordered.push(picked);
//       curLat = picked.store.lat ?? curLat;
//       curLng = picked.store.lng ?? curLng;
//     }

//     const nextTrips = trips.map((t, i) =>
//       i === safeIdx ? { ...t, stops: ordered } : t
//     );
//     onUpdateTrips(nextTrips);
//   };

//   return (
//     <div className="space-y-4">
//       {/* ส่วนหัวและตัวเลือกรอบรถ */}
//       <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
//         <div>
//           <h2 className="text-base font-extrabold text-slate-900">
//             การเรียงลำดับจุดส่งและแผนที่เส้นทาง
//           </h2>
//           <p className="text-xs text-slate-500">
//             คำนวณระยะทางระหว่างพิกัดละติจูด/ลองจิจูดด้วยสูตร Haversine และจัดลำดับอัตโนมัติแบบ Nearest Neighbor
//           </p>
//         </div>

//         <div className="flex flex-wrap items-center gap-2">
//           <span className="text-xs font-semibold text-slate-600">เลือกรอบรถ:</span>
//           <select
//             value={safeIdx}
//             onChange={(e) => setSelectedIdx(Number(e.target.value))}
//             className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800"
//           >
//             {trips.map((t, i) => (
//               <option key={t.roundNo} value={i}>
//                 รอบที่ {t.roundNo} — {t.vehicle.plate} ({t.stops.length} จุดส่ง)
//               </option>
//             ))}
//           </select>

//           <button
//             type="button"
//             onClick={handleAutoNearestNeighbor}
//             className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
//           >
//             เรียงลำดับอัตโนมัติ (Nearest Neighbor)
//           </button>

//           <button
//             type="button"
//             onClick={() => onGoToDispatch(safeIdx)}
//             className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm"
//           >
//             ไปหน้าพิมพ์ใบจัดส่ง →
//           </button>
//         </div>
//       </div>

//       {/* การ์ดสรุป 4 ช่อง */}
//       <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
//         <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
//           <div className="text-xs font-medium text-slate-500">โกดังเริ่มต้น / สิ้นสุด</div>
//           <div className="text-sm font-extrabold text-slate-900 mt-1 truncate">
//             {warehouse?.name || 'โกดังสกลนคร'}
//           </div>
//         </div>

//         <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
//           <div className="text-xs font-medium text-slate-500">จำนวนจุดส่งในรอบนี้</div>
//           <div className="text-xl font-extrabold text-blue-600 mt-0.5">
//             {currentTrip.stops.length} จุด
//           </div>
//         </div>

//         <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
//           <div className="text-xs font-medium text-slate-500">ระยะทางรวม (เส้นตรง Haversine)</div>
//           <div className="text-xl font-extrabold text-emerald-600 mt-0.5">
//             {routeStats.totalKm.toFixed(2)} กม.
//           </div>
//         </div>

//         <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
//           <div className="text-xs font-medium text-slate-500">เวลาขับรถโดยประมาณ (45 กม./ชม.)</div>
//           <div className="text-xl font-extrabold text-indigo-600 mt-0.5">
//             {routeStats.driveMinutes} นาที
//           </div>
//         </div>
//       </div>

//       {/* โซนแผนที่ (ซ้าย) + รายการลำดับจุดส่งปรับขึ้น-ลง (ขวา) */}
//       <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
//         {/* แผนที่ Leaflet */}
//         <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-3 shadow-sm">
//           <div className="h-[480px] w-full rounded-xl overflow-hidden border border-slate-200 z-0">
//             <MapContainer
//               center={[whLat, whLng]}
//               zoom={10}
//               style={{ height: '100%', width: '100%' }}
//             >
//               <TileLayer
//                 attribution='&copy; OpenStreetMap contributors'
//                 url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
//               />
//               <FitMapBounds points={polylinePoints} />

//               {/* เส้นประเชื่อมเส้นทาง */}
//               {polylinePoints.length > 1 && (
//                 <Polyline
//                   positions={polylinePoints}
//                   pathOptions={{ color: '#2563eb', weight: 3.5, dashArray: '8, 8' }}
//                 />
//               )}

//               {/* หมุดโกดังต้นทาง */}
//               <Marker position={[whLat, whLng]} icon={createPinIcon('W', '#1d4ed8')}>
//                 <Popup>
//                   <b>โกดังต้นทาง:</b> {warehouse?.name || 'โกดังสกลนคร'}
//                 </Popup>
//               </Marker>

//               {/* หมุดร้านค้าแต่ละจุดส่ง */}
//               {currentTrip.stops.map((st, idx) => {
//                 if (st.store.lat == null || st.store.lng == null) return null;
//                 const isLast = idx === currentTrip.stops.length - 1;
//                 return (
//                   <Marker
//                     key={st.store.id}
//                     position={[st.store.lat, st.store.lng]}
//                     icon={createPinIcon(String(idx + 1), isLast ? '#059669' : '#ea580c')}
//                   >
//                     <Popup>
//                       <div className="text-xs space-y-1">
//                         <div className="font-bold">
//                           จุดที่ {idx + 1}: {st.store.name}
//                         </div>
//                         <div>{st.store.district}</div>
//                         <div>
//                           น้ำหนัก {st.totalWeightKg.toFixed(1)} กก. • {st.totalVolumeM3.toFixed(2)} m³
//                         </div>
//                       </div>
//                     </Popup>
//                   </Marker>
//                 );
//               })}
//             </MapContainer>
//           </div>
//           <div className="flex justify-between text-[11px] text-slate-400 mt-2 px-1">
//             <span>หมุดน้ำเงิน = โกดังต้นทาง • หมุดส้ม/เขียว = ลำดับจุดส่งร้านค้า</span>
//             <span>ระยะทางคำนวณจากพิกัด Lat/Lng จริง</span>
//           </div>
//         </div>

//         {/* ลำดับการวิ่งรถ (ปรับขึ้น-ลงได้ด้วยตนเอง) */}
//         <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
//           <div className="flex items-center justify-between">
//             <h3 className="text-sm font-extrabold text-slate-900">
//               ลำดับการวิ่งรถ (ปรับขึ้น-ลงได้ด้วยตนเอง)
//             </h3>
//             <span className="text-[11px] text-slate-400">มาก่อน-หลัง</span>
//           </div>

//           <div className="space-y-2 max-h-[465px] overflow-y-auto pr-1">
//             {currentTrip.stops.map((st, idx) => (
//               <div
//                 key={st.store.id}
//                 className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white transition-colors"
//               >
//                 <div className="flex items-start gap-2.5 min-w-0">
//                   <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
//                     {idx + 1}
//                   </span>
//                   <div className="min-w-0">
//                     <div className="font-bold text-xs text-slate-900 truncate">
//                       {st.store.name}
//                     </div>
//                     <div className="text-[11px] text-slate-500 truncate">
//                       {st.store.address || st.store.district || 'ไม่ระบุที่อยู่'}
//                     </div>
//                     <div className="text-[11px] text-slate-600 font-medium mt-0.5">
//                       ระยะห่างจากจุดก่อนหน้า: {routeStats.legDistances[idx]?.toFixed(2)} กม. • น้ำหนัก{' '}
//                       {st.totalWeightKg.toFixed(1)} กก. • {st.totalVolumeM3.toFixed(2)} m³
//                     </div>
//                   </div>
//                 </div>

//                 {/* ปุ่มเลื่อนขึ้น-ลง */}
//                 <div className="flex flex-col gap-1 shrink-0">
//                   <button
//                     type="button"
//                     disabled={idx === 0}
//                     onClick={() => handleMoveStop(idx, -1)}
//                     className="w-7 h-6 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-30 text-[10px] font-bold"
//                     title="เลื่อนขึ้น"
//                   >
//                     ▲
//                   </button>
//                   <button
//                     type="button"
//                     disabled={idx === currentTrip.stops.length - 1}
//                     onClick={() => handleMoveStop(idx, 1)}
//                     className="w-7 h-6 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-30 text-[10px] font-bold"
//                     title="เลื่อนลง"
//                   >
//                     ▼
//                   </button>
//                 </div>
//               </div>
//             ))}
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };


// frontend/src/pages/RouteMapPage.tsx
import React, { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import type { AllocatedTrip, Warehouse } from '../types/database';

interface Props {
  warehouse?: Warehouse;
  trips: AllocatedTrip[];
  initialTripIndex?: number;
  onUpdateTrips: (nextTrips: AllocatedTrip[]) => void;
  onGoToDispatch: (tripIdx: number) => void;
}

// สูตรคำนวณระยะทางเส้นตรง Haversine (กม.)
function calcHaversineKm(lat1?: number, lng1?: number, lat2?: number, lng2?: number): number {
  if (
    lat1 == null ||
    lng1 == null ||
    lat2 == null ||
    lng2 == null ||
    Number.isNaN(lat1) ||
    Number.isNaN(lng1) ||
    Number.isNaN(lat2) ||
    Number.isNaN(lng2)
  ) {
    return 0;
  }
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// สร้างไอคอนหมุดตัวเลข 1, 2, 3... และหมุดโกดัง W
function createPinIcon(label: string, colorHex: string, zOffset = 0) {
  return L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="
      background:${colorHex};
      color:#fff;
      width:28px;
      height:28px;
      border-radius:9999px;
      display:flex;
      align-items:center;
      justify-content:center;
      font-weight:800;
      font-size:12px;
      border:2.5px solid #fff;
      box-shadow:0 2px 6px rgba(0,0,0,0.4);
      position:relative;
      z-index:${1000 + zOffset};
    ">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

// ปรับขนาดแผนที่และซูมให้เห็นครบทุกหมุด
const FitMapBounds: React.FC<{ points: [number, number][]; triggerKey: string }> = ({
  points,
  triggerKey,
}) => {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
      if (points.length === 1) {
        map.setView(points[0], 13);
      } else if (points.length > 1) {
        const bounds = L.latLngBounds(points);
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [map, points, triggerKey]);
  return null;
};

export const RouteMapPage: React.FC<Props> = ({
  warehouse,
  trips,
  initialTripIndex = 0,
  onUpdateTrips,
  onGoToDispatch,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(initialTripIndex);

  useEffect(() => {
    setSelectedIdx(initialTripIndex);
  }, [initialTripIndex]);

  if (!trips.length) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">
        ยังไม่มีข้อมูลรอบรถ — กรุณาเพิ่มใบสั่งซื้อในแท็บที่ 1 ก่อน
      </div>
    );
  }

  const safeIdx = Math.min(selectedIdx, trips.length - 1);
  const currentTrip = trips[safeIdx];

  const whLat = warehouse?.lat ?? 17.1546;
  const whLng = warehouse?.lng ?? 104.1462;

  // คำนวณพิกัดสำหรับแสดงบนแผนที่ (แยกหมุดที่พิกัดซ้ำกันออกเป็นวงเล็กๆ เพื่อไม่ให้บังตัวเลข 1, 2, 3, 4)
  const resolvedStops = useMemo(() => {
    const seenCoordCount = new Map<string, number>();

    return currentTrip.stops.map((st, idx) => {
      const rawLat = st.store.lat;
      const rawLng = st.store.lng;
      const isMissingOrDefault =
        rawLat == null ||
        rawLng == null ||
        rawLat === 0 ||
        rawLng === 0 ||
        (Math.abs(rawLat - 17.1546) < 0.0001 && Math.abs(rawLng - 104.1462) < 0.0001);

      const baseLat = isMissingOrDefault ? whLat : rawLat;
      const baseLng = isMissingOrDefault ? whLng : rawLng;
      const coordKey = `${baseLat.toFixed(4)},${baseLng.toFixed(4)}`;

      const dupCount = seenCoordCount.get(coordKey) || 0;
      seenCoordCount.set(coordKey, dupCount + 1);

      // ถ้าพิกัดซ้ำกับจุดก่อนหน้าหรือโกดัง ให้ขยับตำแหน่งแสดงผลเป็นวงกลมเล็กๆ รอบจุดเดิม
      let displayLat = baseLat;
      let displayLng = baseLng;
      if (isMissingOrDefault || dupCount > 0) {
        const angle = ((idx + 1) * 45 * Math.PI) / 180;
        const radius = 0.014 + dupCount * 0.004; // ประมาณ 1.5 กม. บนแผนที่เพื่อให้เห็นหมุดแยกกันชัดเจน
        displayLat = baseLat + Math.sin(angle) * radius;
        displayLng = baseLng + Math.cos(angle) * radius;
      }

      return {
        stop: st,
        actualLat: baseLat,
        actualLng: baseLng,
        displayLat,
        displayLng,
        isApproxGps: isMissingOrDefault,
      };
    });
  }, [currentTrip, whLat, whLng]);

  // คำนวณระยะทางจริงทีละช่วง
  const routeStats = useMemo(() => {
    let prevLat = whLat;
    let prevLng = whLng;
    let totalKm = 0;

    const legDistances = resolvedStops.map((item) => {
      const dist = calcHaversineKm(prevLat, prevLng, item.actualLat, item.actualLng);
      totalKm += dist;
      prevLat = item.actualLat;
      prevLng = item.actualLng;
      return dist;
    });

    const returnKm = calcHaversineKm(prevLat, prevLng, whLat, whLng);
    totalKm += returnKm;

    const driveMinutes = Math.round((totalKm / 45) * 60 + currentTrip.stops.length * 15);

    return { legDistances, returnKm, totalKm, driveMinutes };
  }, [resolvedStops, currentTrip.stops.length, whLat, whLng]);

  // พิกัดเส้นทางสำหรับวาดบนแผนที่
  const polylinePoints = useMemo(() => {
    const pts: [number, number][] = [[whLat, whLng]];
    resolvedStops.forEach((item) => {
      pts.push([item.displayLat, item.displayLng]);
    });
    if (pts.length > 1) {
      pts.push([whLat, whLng]);
    }
    return pts;
  }, [resolvedStops, whLat, whLng]);

  const handleMoveStop = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= currentTrip.stops.length) return;

    const nextStops = [...currentTrip.stops];
    const [moved] = nextStops.splice(index, 1);
    nextStops.splice(targetIdx, 0, moved);

    const nextTrips = trips.map((t, i) => (i === safeIdx ? { ...t, stops: nextStops } : t));
    onUpdateTrips(nextTrips);
  };

  const handleAutoNearestNeighbor = () => {
    const remaining = [...currentTrip.stops];
    const ordered: typeof currentTrip.stops = [];
    let curLat = whLat;
    let curLng = whLng;

    while (remaining.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;

      remaining.forEach((st, idx) => {
        const d = calcHaversineKm(curLat, curLng, st.store.lat ?? curLat, st.store.lng ?? curLng);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });

      const [picked] = remaining.splice(bestIdx, 1);
      ordered.push(picked);
      curLat = picked.store.lat ?? curLat;
      curLng = picked.store.lng ?? curLng;
    }

    const nextTrips = trips.map((t, i) => (i === safeIdx ? { ...t, stops: ordered } : t));
    onUpdateTrips(nextTrips);
  };

  return (
    <div className="space-y-4">
      {/* ส่วนหัวและตัวเลือกรอบรถ */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            การเรียงลำดับจุดส่งและแผนที่เส้นทาง
          </h2>
          <p className="text-xs text-slate-500">
            คำนวณระยะทางระหว่างพิกัดละติจูด/ลองจิจูดด้วยสูตร Haversine และจัดลำดับอัตโนมัติแบบ Nearest Neighbor
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-600">เลือกรอบรถ:</span>
          <select
            value={safeIdx}
            onChange={(e) => setSelectedIdx(Number(e.target.value))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800"
          >
            {trips.map((t, i) => (
              <option key={t.roundNo} value={i}>
                รอบที่ {t.roundNo} — {t.vehicle.plate} ({t.stops.length} จุดส่ง)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleAutoNearestNeighbor}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
          >
            เรียงลำดับอัตโนมัติ (Nearest Neighbor)
          </button>

          <button
            type="button"
            onClick={() => onGoToDispatch(safeIdx)}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm"
          >
            ไปหน้าพิมพ์ใบจัดส่ง →
          </button>
        </div>
      </div>

      {/* การ์ดสรุป 4 ช่อง */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">โกดังเริ่มต้น / สิ้นสุด</div>
          <div className="text-sm font-extrabold text-slate-900 mt-1 truncate">
            {warehouse?.name || 'โกดังสกลนคร'}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">จำนวนจุดส่งในรอบนี้</div>
          <div className="text-xl font-extrabold text-blue-600 mt-0.5">
            {currentTrip.stops.length} จุด
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">ระยะทางรวม (เส้นตรง Haversine)</div>
          <div className="text-xl font-extrabold text-emerald-600 mt-0.5">
            {routeStats.totalKm.toFixed(2)} กม.
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">เวลาขับรถโดยประมาณ (45 กม./ชม.)</div>
          <div className="text-xl font-extrabold text-indigo-600 mt-0.5">
            {routeStats.driveMinutes} นาที
          </div>
        </div>
      </div>

      {/* โซนแผนที่ (ซ้าย) + รายการลำดับจุดส่งปรับขึ้น-ลง (ขวา) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* แผนที่ Leaflet */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-3 shadow-sm">
          <div className="h-[480px] w-full rounded-xl overflow-hidden border border-slate-200 relative z-0">
            <MapContainer
              center={[whLat, whLng]}
              zoom={10}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                attribution='&copy; OpenStreetMap contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FitMapBounds
                points={polylinePoints}
                triggerKey={`${safeIdx}-${currentTrip.stops.length}`}
              />

              {/* เส้นประเชื่อมเส้นทาง */}
              {polylinePoints.length > 1 && (
                <Polyline
                  positions={polylinePoints}
                  pathOptions={{ color: '#2563eb', weight: 3.5, dashArray: '8, 8' }}
                />
              )}

              {/* หมุดโกดังต้นทาง */}
              <Marker
                position={[whLat, whLng]}
                icon={createPinIcon('W', '#1d4ed8', 50)}
                zIndexOffset={1000}
              >
                <Popup>
                  <b>โกดังต้นทาง:</b> {warehouse?.name || 'โกดังสกลนคร'}
                </Popup>
              </Marker>

              {/* หมุดร้านค้าแต่ละจุดส่ง (เรียงลำดับ 1, 2, 3, 4... ชัดเจนไม่ทับกัน) */}
              {resolvedStops.map((item, idx) => {
                const { stop: st, displayLat, displayLng, isApproxGps } = item;
                const isLast = idx === resolvedStops.length - 1;
                return (
                  <Marker
                    key={st.store.id}
                    position={[displayLat, displayLng]}
                    icon={createPinIcon(
                      String(idx + 1),
                      isLast ? '#059669' : '#ea580c',
                      resolvedStops.length - idx
                    )}
                    zIndexOffset={900 - idx}
                  >
                    <Popup>
                      <div className="text-xs space-y-1">
                        <div className="font-bold">
                          จุดที่ {idx + 1}: {st.store.name}
                        </div>
                        <div>{st.store.district}</div>
                        <div>
                          น้ำหนัก {st.totalWeightKg.toFixed(1)} กก. • {st.totalVolumeM3.toFixed(2)} m³
                        </div>
                        {isApproxGps && (
                          <div className="text-[10px] text-amber-600 font-semibold">
                            * ร้านนี้ยังไม่มีพิกัด GPS จริง (แสดงตำแหน่งประมาณการ)
                          </div>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>
          <div className="flex justify-between text-[11px] text-slate-400 mt-2 px-1">
            <span>หมุดน้ำเงิน (W) = โกดังต้นทาง • หมุดส้ม/เขียว = ลำดับจุดส่ง 1..{resolvedStops.length}</span>
            <span>คลิกที่ตัวเลขเพื่อดูชื่อร้าน</span>
          </div>
        </div>

        {/* ลำดับการวิ่งรถ (ปรับขึ้น-ลงได้ด้วยตนเอง) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">
              ลำดับการวิ่งรถ (ปรับขึ้น-ลงได้ด้วยตนเอง)
            </h3>
            <span className="text-[11px] text-slate-400">มาก่อน-หลัง</span>
          </div>

          <div className="space-y-2 max-h-[465px] overflow-y-auto pr-1">
            {resolvedStops.map((item, idx) => {
              const st = item.stop;
              return (
                <div
                  key={st.store.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white transition-colors"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-slate-900 truncate">
                        {st.store.name}{' '}
                        {item.isApproxGps && (
                          <span className="text-[10px] font-normal text-amber-600">(ไม่มี GPS)</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {st.store.address || st.store.district || 'ไม่ระบุที่อยู่'}
                      </div>
                      <div className="text-[11px] text-slate-600 font-medium mt-0.5">
                        ระยะห่างจากจุดก่อนหน้า: {routeStats.legDistances[idx]?.toFixed(2)} กม. • น้ำหนัก{' '}
                        {st.totalWeightKg.toFixed(1)} กก. • {st.totalVolumeM3.toFixed(2)} m³
                      </div>
                    </div>
                  </div>

                  {/* ปุ่มเลื่อนขึ้น-ลง */}
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveStop(idx, -1)}
                      className="w-7 h-6 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-30 text-[10px] font-bold"
                      title="เลื่อนขึ้น"
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      disabled={idx === resolvedStops.length - 1}
                      onClick={() => handleMoveStop(idx, 1)}
                      className="w-7 h-6 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-30 text-[10px] font-bold"
                      title="เลื่อนลง"
                    >
                      ▼
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};