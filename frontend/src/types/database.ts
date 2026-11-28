//frontend/src/types/database.ts
export interface BusinessLine {
  id: string;
  name: string;
  sort_order: number;
  active: boolean;
}

export interface Warehouse {
  id: string;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  active: boolean;
}

export interface Vehicle {
  id: string;
  plate: string;
  vehicle_type: string | null;
  max_weight_kg: number;
  width_m: number | null;
  length_m: number | null;
  height_m: number | null;
  max_volume_m3: number | null;
  active: boolean;
  note: string | null;
}

export interface Product {
  id: string;
  sku: string | null;
  name: string;
  business_line_id: string | null;
  legacy_group: string | null;
  weight_kg: number;
  width_cm: number | null;
  length_cm: number | null;
  height_cm: number | null;
  pack: string | null;
  order_unit: string | null;
  active: boolean;
}

export interface Store {
  id: string;
  code: string | null;
  name: string;
  district: string | null;
  address: string | null;
  phone: string | null;
  lat: number | null;
  lng: number | null;
  gps_estimated: boolean;
  active: boolean;
  blocked: boolean;
}

export interface StoreAccount {
  id: string;
  store_id: string;
  business_line_id: string | null;
  customer_code: string;
}

export interface StoreAlias {
  alias_norm: string;
  alias_display: string | null;
  store_id: string;
}

export interface PurchaseOrder {
  id: string;
  source: string;
  source_ref: string | null;
  store_id: string;
  customer_name_raw: string | null;
  order_date: string | null;
  delivery_date: string | null;
  status: string;
  import_batch_id: string | null;
  created_at: string;
}

export interface PoLine {
  id: string;
  purchase_order_id: string;
  product_id: string;
  qty: number;
  unit_raw: string | null;
  is_free: boolean;
}

export interface Trip {
  id: string;
  delivery_date: string;
  vehicle_id: string;
  warehouse_id: string | null;
  status: string;
  total_weight_kg: number | null;
  total_volume_m3: number | null;
  total_km: number | null;
  created_at: string;
}

export interface TripStop {
  id: string;
  trip_id: string;
  stop_order: number;
  store_id: string;
  weight_kg: number | null;
  volume_m3: number | null;
}

export interface TripStopLine {
  id: string;
  trip_stop_id: string;
  po_line_id: string | null;
  product_id: string;
  qty: number;
}