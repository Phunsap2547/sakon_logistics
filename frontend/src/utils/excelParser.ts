//frontend/src/utils/excelParser.ts
//หน้าที่: อ่านไฟล์ Excel (ทั้งแบบ PO ทั่วไป และไฟล์ส่งออกจาก SmartSales) แล้วจับคู่ ร้านค้า (เช็กจากรหัสลูกค้าแยกสาย store_accounts → รหัสร้าน → ชื่อที่เคยจำไว้ store_aliases → ชื่อร้าน) และจับคู่ สินค้า (จาก SKU หรือชื่อสินค้า)
// frontend/src/utils/excelParser.ts
import * as XLSX from 'xlsx';
import type { FormattedQty, Product, ProductGroup, Store } from '../types/database';

export function normalizeProductGroup(group?: string): ProductGroup {
  const g = String(group || '').trim();
  if (g === 'URC') return 'URC';
  if (g === 'SWC') return 'SWC';
  if (g === 'น้ำ') return 'น้ำ';
  return 'คลังสินค้า';
}

export function getPiecesPerBox(product?: Product): number {
  if (!product) return 1;
  if (product.pieces_per_box && product.pieces_per_box > 0) return product.pieces_per_box;

  const packStr = String(product.pack || '');
  const mTotal = packStr.match(/รวม\s*([\d,]+)/);
  if (mTotal) {
    const val = parseInt(mTotal[1].replace(/,/g, ''), 10);
    if (val > 0) return val;
  }
  const mUnit = packStr.match(/(\d+)\s*(ชิ้น|ซอง|ขวด|กระป๋อง|ถุง|กล่อง|แกลลอน|ห่อ|อัน|ตัว)/);
  if (mUnit) {
    const val = parseInt(mUnit[1], 10);
    if (val > 0) return val;
  }
  return 1;
}

export function getPieceUnitLabel(product?: Product): string {
  const packStr = String(product?.pack || '');
  const m = packStr.match(/รวม\s*[\d,]+\s*([ก-๙a-zA-Z]+)/);
  return m ? m[1] : 'ชิ้น';
}

export function formatBoxAndPiece(totalPieces: number, product?: Product): FormattedQty {
  const ppb = getPiecesPerBox(product);
  const unitLabel = getPieceUnitLabel(product);
  const safePieces = Math.max(0, Math.round(Number(totalPieces) || 0));

  if (ppb <= 1) {
    return {
      boxes: safePieces,
      loosePieces: 0,
      totalPieces: safePieces,
      equivalentBoxes: safePieces,
      unitLabel: 'ลัง',
      ppb: 1,
      formatted: `${safePieces.toLocaleString()} ลัง`,
    };
  }

  const boxes = Math.floor(safePieces / ppb);
  const loosePieces = safePieces % ppb;
  const equivalentBoxes = safePieces / ppb;

  let formatted = '';
  if (boxes > 0 && loosePieces > 0) {
    formatted = `${boxes.toLocaleString()} ลัง ${loosePieces.toLocaleString()} ${unitLabel}`;
  } else if (boxes > 0) {
    formatted = `${boxes.toLocaleString()} ลัง`;
  } else {
    formatted = `${loosePieces.toLocaleString()} ${unitLabel}`;
  }

  return { boxes, loosePieces, totalPieces: safePieces, equivalentBoxes, unitLabel, ppb, formatted };
}

export interface ParsedExcelRow {
  rawStoreKey: string;
  storeCode: string;
  storeName: string;
  rawProdKey: string;
  prodCode: string;
  prodName: string;
  qtyRaw: number;
  unitRaw: string;
  invoiceNo: string;
}

export interface ParsedPOSheetItem {
  prodCode: string;
  prodName: string;
  qtyRaw: number;
  unitRaw: string;
}

export interface ParsedPOSheet {
  sheetName: string;
  deliveryDateLabel: string; // เช่น "19/11/2026" หรือ "ไม่ระบุวันที่"
  deliveryDateISO: string;   // เช่น "2026-11-19"
  rawStoreName: string;
  storeCode: string;
  invoiceNo: string;
  items: ParsedPOSheetItem[];
}

export interface MultiSheetParseResult {
  fileName: string;
  sheets: ParsedPOSheet[];
  skippedSheetsCount: number;
}

// แปลงวันที่จากข้อความหรือเลข Serial Excel เป็นรูปแบบ DD/MM/YYYY (ค.ศ.) และ YYYY-MM-DD
function parseThaiOrExcelDate(raw: unknown): { label: string; iso: string } | null {
  if (raw == null || raw === '') return null;

  if (typeof raw === 'number' && raw > 30000 && raw < 70000) {
    const utcDays = Math.floor(raw - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    if (!isNaN(d.getTime())) {
      const dd = String(d.getUTCDate()).padStart(2, '0');
      const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
      let yyyy = d.getUTCFullYear();
      if (yyyy > 2400) yyyy -= 543;
      return { label: `${dd}/${mm}/${yyyy}`, iso: `${yyyy}-${mm}-${dd}` };
    }
  }

  const str = String(raw).trim();
  const m = str.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
  if (m) {
    const dd = m[1].padStart(2, '0');
    const mm = m[2].padStart(2, '0');
    let yyyy = parseInt(m[3], 10);
    if (yyyy < 100) yyyy += 2500;
    if (yyyy > 2400) yyyy -= 543;
    return { label: `${dd}/${mm}/${yyyy}`, iso: `${yyyy}-${mm}-${dd}` };
  }
  return null;
}

// อ่านไฟล์ Excel แบบหลายชีต (1 ชีต = 1 ใบสั่งซื้อร้านค้า) และแบบตารางรวม
export async function parseMultiSheetPOExcel(
  file: File,
  fallbackDateISO: string
): Promise<MultiSheetParseResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });

  const sheets: ParsedPOSheet[] = [];
  let skippedSheetsCount = 0;

  for (const sheetName of workbook.SheetNames) {
    const lowerName = sheetName.toLowerCase();
    // ข้ามชีตที่เป็นใบเบิก / ฟอร์มสรุป / ฐานข้อมูล
    if (
      lowerName.includes('ใบเบิก') ||
      lowerName.includes('สรุป') ||
      lowerName.includes('ฐาน') ||
      lowerName.includes('form') ||
      lowerName.includes('template')
    ) {
      skippedSheetsCount++;
      continue;
    }

    const ws = workbook.Sheets[sheetName];
    const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
    if (!grid.length) {
      skippedSheetsCount++;
      continue;
    }

    // 1. ค้นหาแถวหัวตารางรายการสินค้า (ต้องมีคอลัมน์รหัส/ชื่อสินค้า และจำนวน)
    let headerRowIdx = -1;
    let colCode = -1;
    let colName = -1;
    let colQty = -1;
    let colUnit = -1;

    for (let r = 0; r < Math.min(grid.length, 25); r++) {
      const row = grid[r].map((c) => String(c || '').trim().toLowerCase());
      const foundQty = row.findIndex((c) =>
        ['จำนวน', 'qty', 'quantity', 'ยอดสั่ง', 'สั่งซื้อ'].some((k) => c.includes(k))
      );
      const foundProd = row.findIndex((c) =>
        ['รหัสสินค้า', 'sku', 'รหัส', 'รายการสินค้า', 'ชื่อสินค้า', 'สินค้า', 'รายการ'].some((k) =>
          c.includes(k)
        )
      );

      if (foundQty !== -1 && foundProd !== -1) {
        headerRowIdx = r;
        colCode = row.findIndex((c) => ['รหัสสินค้า', 'sku', 'รหัส'].some((k) => c.includes(k)));
        colName = row.findIndex((c) =>
          ['รายการสินค้า', 'ชื่อสินค้า', 'สินค้า', 'รายการ', 'description'].some((k) => c.includes(k))
        );
        colQty = foundQty;
        colUnit = row.findIndex((c) => ['หน่วย', 'unit', 'uom'].some((k) => c.includes(k)));
        break;
      }
    }

    if (headerRowIdx === -1) {
      skippedSheetsCount++;
      continue;
    }

    // 2. อ่านข้อมูลส่วนหัวใบสั่งซื้อ (ชื่อร้าน, รหัสร้าน, วันที่ส่ง, เลขที่บิล) จากแถวเหนือหัวตาราง
    let detectedStoreName = '';
    let detectedStoreCode = '';
    let detectedDate: { label: string; iso: string } | null = null;
    let detectedInvoice = '';

    for (let r = 0; r < headerRowIdx; r++) {
      const row = grid[r];
      for (let c = 0; c < row.length; c++) {
        const cellText = String(row[c] || '').trim();
        if (!cellText) continue;
        const lower = cellText.toLowerCase();

        // หาวันที่ส่ง
        if (!detectedDate && (lower.includes('วันที่') || lower.includes('ส่ง') || lower.includes('date'))) {
          detectedDate =
            parseThaiOrExcelDate(cellText) ||
            parseThaiOrExcelDate(row[c + 1]) ||
            parseThaiOrExcelDate(row[c + 2]);
        }

        // หาชื่อร้านค้า
        if (
          !detectedStoreName &&
          ['ชื่อร้าน', 'ร้านค้า', 'ลูกค้า', 'นามลูกค้า', 'ส่งที่', 'ร้าน'].some((k) => lower.includes(k))
        ) {
          const inlineVal = cellText.replace(/^.*?(ชื่อร้าน|ร้านค้า|ลูกค้า|นามลูกค้า|ส่งที่|ร้าน)\s*[:：]?\s*/i, '').trim();
          const nextVal = String(row[c + 1] || row[c + 2] || '').trim();
          const candidate = inlineVal || nextVal;
          if (candidate && candidate.length > 1 && !candidate.includes('วันที่')) {
            detectedStoreName = candidate;
          }
        }

        // หารหัสร้านค้า
        if (!detectedStoreCode && ['รหัสร้าน', 'รหัสลูกค้า', 'cust'].some((k) => lower.includes(k))) {
          const inlineCode = cellText.replace(/^.*?(รหัสร้าน|รหัสลูกค้า|cust\w*)\s*[:：]?\s*/i, '').trim();
          detectedStoreCode = inlineCode || String(row[c + 1] || '').trim();
        }

        // หาเลขที่ใบสั่งซื้อ
        if (!detectedInvoice && ['เลขที่', 'invoice', 'so', 'po'].some((k) => lower.includes(k))) {
          const inlineDoc = cellText.replace(/^.*?(เลขที่\S*|invoice|so|po)\s*[:：]?\s*/i, '').trim();
          detectedInvoice = inlineDoc || String(row[c + 1] || '').trim();
        }
      }
    }

    // ถ้าในชีตไม่ระบุชื่อร้าน ให้ใช้ชื่อชีต (ตัดเลขต่อท้าย เช่น "ปลาทูทิพย์-2" -> "ปลาทูทิพย์")
    const cleanSheetStore = sheetName.replace(/[\s\-_]*\(?\d+\)?$/, '').trim();
    const finalStoreName = detectedStoreName || cleanSheetStore || sheetName;

    // 3. อ่านรายการสินค้าใต้หัวตาราง
    const items: ParsedPOSheetItem[] = [];
    for (let r = headerRowIdx + 1; r < grid.length; r++) {
      const row = grid[r];
      const rawCode = colCode >= 0 ? String(row[colCode] || '').trim() : '';
      const rawName = colName >= 0 ? String(row[colName] || '').trim() : '';
      const rawQtyStr = String(row[colQty] || '').replace(/,/g, '').trim();
      const qty = parseFloat(rawQtyStr);

      if ((!rawCode && !rawName) || isNaN(qty) || qty <= 0) continue;
      // ข้ามแถวสรุปรวมท้ายตาราง
      const checkTotal = `${rawCode} ${rawName}`.toLowerCase();
      if (checkTotal.includes('รวมทั้งสิ้น') || checkTotal.includes('รวมทั้งหมด') || checkTotal === 'รวม') {
        continue;
      }

      const unitRaw = colUnit >= 0 ? String(row[colUnit] || '').trim() || 'ลัง' : 'ลัง';
      items.push({
        prodCode: rawCode,
        prodName: rawName || rawCode,
        qtyRaw: qty,
        unitRaw,
      });
    }

    if (items.length === 0) {
      skippedSheetsCount++;
      continue;
    }

    const fallbackParts = fallbackDateISO.split('-');
    const fallbackLabel =
      fallbackParts.length === 3
        ? `${fallbackParts[2]}/${fallbackParts[1]}/${fallbackParts[0]}`
        : fallbackDateISO;

    sheets.push({
      sheetName,
      deliveryDateLabel: detectedDate?.label || fallbackLabel,
      deliveryDateISO: detectedDate?.iso || fallbackDateISO,
      rawStoreName: finalStoreName,
      storeCode: detectedStoreCode,
      invoiceNo: detectedInvoice || sheetName,
      items,
    });
  }

  return {
    fileName: file.name,
    sheets,
    skippedSheetsCount,
  };
}

// ฟังก์ชันค้นหาร้านค้าที่ตรงกัน หรือแนะนำร้านใกล้เคียง (เช่น "เจ๊แอม" -> "เจ๊แอมพาณิชย์")
export function findMatchingStore(
  rawName: string,
  storeCode: string,
  stores: Store[],
  savedAliases: Record<string, string>
): { matched?: Store; suggestions: Store[] } {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/\(.*?\)/g, '')
      .replace(/(หจก\.?|บจก\.?|บริษัท|ร้าน|สำนักงานใหญ่|สาขา|\s+)/g, '')
      .trim();

  // 1. ตรวจจากชื่อที่ผู้ใช้เคยจับคู่จำไว้ในระบบ
  const aliasStoreId = savedAliases[rawName.trim()] || savedAliases[norm(rawName)];
  if (aliasStoreId) {
    const found = stores.find((s) => s.id === aliasStoreId);
    if (found) return { matched: found, suggestions: [] };
  }

  // 2. ตรวจจากรหัสร้านค้า
  if (storeCode) {
    const byCode = stores.find(
      (s) => (s.code || s.id).toLowerCase() === storeCode.toLowerCase()
    );
    if (byCode) return { matched: byCode, suggestions: [] };
  }

  // 3. ตรวจจากชื่อตรงตัวเป๊ะ
  const exact = stores.find(
    (s) => s.name.trim().toLowerCase() === rawName.trim().toLowerCase()
  );
  if (exact) return { matched: exact, suggestions: [] };

  // 4. หาคำที่ใกล้เคียงเพื่อแนะนำให้ผู้ใช้คลิกเลือกง่ายๆ
  const target = norm(rawName);
  const suggestions =
    target.length >= 2
      ? stores
          .filter((s) => {
            const sn = norm(s.name);
            return sn.includes(target) || target.includes(sn);
          })
          .slice(0, 5)
      : [];

  return { matched: undefined, suggestions };
}

// อ่านชีต "ฐานสินค้า" จากไฟล์ ระบบคำนวณน้ำหนักรถ.xlsx
export async function parseProductsMasterExcel(file: File): Promise<Product[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });
  const sheetName = wb.SheetNames.find((n) => n.includes('ฐานสินค้า')) || wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], { header: 1, defval: '' });

  const results: Product[] = [];
  for (let i = 3; i < rows.length; i++) {
    const r = rows[i] as unknown[];
    const sku = String(r[0] || '').trim();
    const name = String(r[1] || '').trim();
    if (!sku || !name) continue;

    const dimMatch = String(r[3] || '').match(/([\d.]+)\s*x\s*([\d.]+)\s*x\s*([\d.]+)/i);
    const width_cm = dimMatch ? parseFloat(dimMatch[1]) : 25;
    const length_cm = dimMatch ? parseFloat(dimMatch[2]) : 35;
    const height_cm = dimMatch ? parseFloat(dimMatch[3]) : 20;

    const weightMatch = String(r[12] || '').replace(/,/g, '').match(/([\d.]+)/);
    const weight_kg = weightMatch ? parseFloat(weightMatch[1]) : 0;

    const totalSubMatch = String(r[7] || '').replace(/,/g, '').match(/([\d.]+)/);
    const pieces_per_box = totalSubMatch ? parseInt(totalSubMatch[1], 10) : 1;

    results.push({
      id: sku,
      sku,
      name,
      product_group: normalizeProductGroup(String(r[14] || '')),
      weight_kg,
      width_cm,
      length_cm,
      height_cm,
      pack: String(r[9] || '').trim(),
      pieces_per_box: pieces_per_box > 0 ? pieces_per_box : 1,
    });
  }
  return results;
}

// อ่านชีต "รหัสลูกค้า URC อัพ 26-11-2026" จากไฟล์ รหัสร้านค้า URC อัพ 26-11-2026.xlsx
export async function parseStoresMasterExcel(file: File): Promise<Store[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });
  const sheetName =
    wb.SheetNames.find((n) => n.includes('รหัสลูกค้า') || n.includes('ร้านค้า')) ||
    wb.SheetNames[wb.SheetNames.length - 1];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[sheetName], { defval: '' });

  const results: Store[] = [];
  for (const row of rows) {
    const code = String(row['Customer Code'] || '').trim();
    const name = String(row['Customer Name'] || '').trim();
    if (!code || !name) continue;

    const district = String(row['District '] || row['District'] || '').trim();
    const subDistrict = String(row['Sub District '] || row['Sub District'] || '').trim();
    const province = String(row['Province '] || row['Province'] || '').trim();
    const lat = parseFloat(String(row['Gps Latitude'] || '0'));
    const lng = parseFloat(String(row['Gps Longitude'] || '0'));

    results.push({
      id: code,
      code,
      name,
      district: [subDistrict, district, province].filter(Boolean).join(' • '),
      lat: !isNaN(lat) && lat !== 0 ? lat : 17.1546,
      lng: !isNaN(lng) && lng !== 0 ? lng : 104.1462,
    });
  }
  return results;
}