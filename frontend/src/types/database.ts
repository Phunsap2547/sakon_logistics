//frontend/src/types/database.ts
export type ProductGroup = 'URC' | 'SWC' | 'น้ำ' | 'คลังสินค้า';

export const PRODUCT_GROUPS: ProductGroup[] = ['URC', 'SWC', 'น้ำ', 'คลังสินค้า'];

export interface Warehouse {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}
export interface Vehicle {
  id: string;
  plate: string;
  name: string;
  max_weight_kg: number;
  width_cm: number;      // กว้างกระบะ/ตู้รถ (ซม.)
  length_cm: number;     // ยาวกระบะ/ตู้รถ (ซม.)
  height_cm: number;     // สูงกระบะ/ตู้รถ (ซม.)
  max_volume_m3?: number; // เผื่อไว้คำนวณอัตโนมัติจาก กว้าง×ยาว×สูง
  active: boolean;
}

export interface Store {
  id: string;
  code?: string;
  name: string;
  district?: string;
  lat: number;
  lng: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  product_group: ProductGroup; // แยกกลุ่ม URC / SWC / น้ำ / คลังสินค้า
  weight_kg: number;
  width_cm: number;
  length_cm: number;
  height_cm: number;
  pack?: string;               // เช่น "1 ลัง / 12 แพ็ค (รวม 288 ซอง)"
  pieces_per_box?: number;     // จำนวนชิ้น/หน่วยย่อยต่อ 1 ลัง
}

export interface OrderItem {
  id: string;
  delivery_date: string;
  store_id: string;
  product_id: string;
  total_pieces: number;        // เก็บเป็นจำนวนชิ้น/หน่วยย่อยรวม เพื่อแปลงเป็น กี่ลัง กี่ชิ้น ได้แม่นยำ
  invoice_no?: string;
}

export interface FormattedQty {
  boxes: number;
  loosePieces: number;
  totalPieces: number;
  equivalentBoxes: number;
  unitLabel: string;
  ppb: number;
  formatted: string;
}

export interface TripOrderLine extends OrderItem {
  product: Product;
  group: ProductGroup;
  qtyDetail: FormattedQty;
  weightKg: number;
  volumeM3: number;
}

export interface TripStop {
  store: Store;
  items: TripOrderLine[];
  totalWeightKg: number;
  totalVolumeM3: number;
}

export interface AllocatedTrip {
  roundNo: number;
  vehicle: Vehicle;
  maxW: number;
  maxV: number;
  stops: TripStop[];
  usedWeightKg: number;
  usedVolumeM3: number;
}

export interface AllocationOptions {
  strategy: 'geo_cluster' | 'heavy_first';
  safetyWeightPct: number;
  safetyVolumePct: number;
  useVolumeLimit: boolean;
}

export interface Store {
  id: string;
  code?: string;
  name: string;
  district?: string;
  lat: number;
  lng: number;
  groups?: ProductGroup[];
  account_codes?: Partial<Record<ProductGroup, string>>;
}