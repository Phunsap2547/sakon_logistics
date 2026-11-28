//frontend/src/utils/excelParser.ts
//หน้าที่: อ่านไฟล์ Excel (ทั้งแบบ PO ทั่วไป และไฟล์ส่งออกจาก SmartSales) แล้วจับคู่ ร้านค้า (เช็กจากรหัสลูกค้าแยกสาย store_accounts → รหัสร้าน → ชื่อที่เคยจำไว้ store_aliases → ชื่อร้าน) และจับคู่ สินค้า (จาก SKU หรือชื่อสินค้า)
import * as XLSX from 'xlsx';
import type { Product, Store, StoreAccount, StoreAlias } from '../types/database';

export interface StagedPoLine {
  rawSku: string;
  rawProdName: string;
  product_id: string;
  qty: number;
  unit_raw: string;
  is_free: boolean;
  raw: Record<string, unknown>;
}

export interface StagedPO {
  source_ref: string;
  rawStoreCode: string;
  rawStoreName: string;
  store_id: string;
  lines: StagedPoLine[];
}

export function normText(str: unknown): string {
  return String(str ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function matchStore(
  rawCode: unknown,
  rawName: unknown,
  stores: Store[],
  storeAccounts: StoreAccount[],
  storeAliases: StoreAlias[]
): Store | null {
  const codeNorm = normText(rawCode);
  const nameNorm = normText(rawName);

  // 1. หาจากรหัสลูกค้าใน store_accounts หรือ stores.code / stores.id
  if (codeNorm) {
    const acc = storeAccounts.find((a) => normText(a.customer_code) === codeNorm);
    if (acc) {
      const found = stores.find((s) => s.id === acc.store_id);
      if (found) return found;
    }
    const byCode = stores.find((s) => normText(s.code) === codeNorm || normText(s.id) === codeNorm);
    if (byCode) return byCode;
  }

  // 2. หาจากชื่อที่เคยจำไว้ใน store_aliases
  if (nameNorm) {
    const alias = storeAliases.find((a) => a.alias_norm === nameNorm);
    if (alias) {
      const found = stores.find((s) => s.id === alias.store_id);
      if (found) return found;
    }
    // 3. หาจากชื่อร้านตรงๆ
    const byName = stores.find((s) => normText(s.name) === nameNorm);
    if (byName) return byName;
  }

  return null;
}

export function matchProduct(rawSku: unknown, rawName: unknown, products: Product[]): Product | null {
  const skuNorm = normText(rawSku);
  const nameNorm = normText(rawName);

  if (skuNorm) {
    const bySku = products.find((p) => normText(p.sku) === skuNorm || normText(p.id) === skuNorm);
    if (bySku) return bySku;
  }
  if (nameNorm) {
    return products.find((p) => normText(p.name) === nameNorm) || null;
  }
  return null;
}

export async function parseOrdersExcel(
  file: File,
  master: {
    stores: Store[];
    storeAccounts: StoreAccount[];
    storeAliases: StoreAlias[];
    products: Product[];
  }
): Promise<StagedPO[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

  const poGroups: Record<string, StagedPO> = {};

  for (const r of rows) {
    const ref = String(
      r.order_no ?? r.po_no ?? r['เลขที่ใบสั่งซื้อ'] ?? r['เลขที่บิล'] ?? r['เลขที่เอกสาร'] ?? 'PO-IMPORT'
    ).trim();

    const rawStoreCode = r.store_code ?? r.customer_code ?? r['รหัสร้าน'] ?? r['รหัสลูกค้า'] ?? '';
    const rawStoreName = r.store_name ?? r.customer_name ?? r['ชื่อร้าน'] ?? r['ชื่อลูกค้า'] ?? '';
    const rawSku = r.product_sku ?? r.sku ?? r['รหัสสินค้า'] ?? '';
    const rawProdName = r.product_name ?? r['ชื่อสินค้า'] ?? '';
    const qty = Number(r.qty ?? r['จำนวน'] ?? 0);
    const isFree = Boolean(
      r.is_free || r['ของแถม'] || String(r['ประเภท'] ?? r['หมายเหตุ'] ?? '').includes('แถม')
    );

    if ((!rawSku && !rawProdName) || qty <= 0) continue;

    if (!poGroups[ref]) {
      const matchedSt = matchStore(
        rawStoreCode,
        rawStoreName,
        master.stores,
        master.storeAccounts,
        master.storeAliases
      );
      poGroups[ref] = {
        source_ref: ref,
        rawStoreCode: String(rawStoreCode).trim(),
        rawStoreName: String(rawStoreName || rawStoreCode).trim(),
        store_id: matchedSt ? matchedSt.id : '',
        lines: [],
      };
    }

    const matchedPr = matchProduct(rawSku, rawProdName, master.products);
    poGroups[ref].lines.push({
      rawSku: String(rawSku).trim(),
      rawProdName: String(rawProdName || rawSku).trim(),
      product_id: matchedPr ? matchedPr.id : '',
      qty,
      unit_raw: String(r.unit ?? r['หน่วย'] ?? '').trim(),
      is_free: isFree,
      raw: r,
    });
  }

  return Object.values(poGroups);
}