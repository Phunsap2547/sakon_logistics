// //frontend/src/utils/excelParser.ts
// //หน้าที่: อ่านไฟล์ Excel (ทั้งแบบ PO ทั่วไป และไฟล์ส่งออกจาก SmartSales) แล้วจับคู่ ร้านค้า (เช็กจากรหัสลูกค้าแยกสาย store_accounts → รหัสร้าน → ชื่อที่เคยจำไว้ store_aliases → ชื่อร้าน) และจับคู่ สินค้า (จาก SKU หรือชื่อสินค้า)
// // frontend/src/utils/excelParser.ts
// import * as XLSX from 'xlsx';
// import type { FormattedQty, Product, ProductGroup, Store } from '../types/database';

// export function normalizeProductGroup(group?: string): ProductGroup {
//   const g = String(group || '').trim();
//   if (g === 'URC') return 'URC';
//   if (g === 'SWC') return 'SWC';
//   if (g === 'น้ำ') return 'น้ำ';
//   return 'คลังสินค้า';
// }

// export function getPiecesPerBox(product?: Product): number {
//   if (!product) return 1;
//   if (product.pieces_per_box && product.pieces_per_box > 0) return product.pieces_per_box;

//   const packStr = String(product.pack || '');
//   const mTotal = packStr.match(/รวม\s*([\d,]+)/);
//   if (mTotal) {
//     const val = parseInt(mTotal[1].replace(/,/g, ''), 10);
//     if (val > 0) return val;
//   }
//   const mUnit = packStr.match(/(\d+)\s*(ชิ้น|ซอง|ขวด|กระป๋อง|ถุง|กล่อง|แกลลอน|ห่อ|อัน|ตัว)/);
//   if (mUnit) {
//     const val = parseInt(mUnit[1], 10);
//     if (val > 0) return val;
//   }
//   return 1;
// }

// export function getPieceUnitLabel(product?: Product): string {
//   const packStr = String(product?.pack || '');
//   const m = packStr.match(/รวม\s*[\d,]+\s*([ก-๙a-zA-Z]+)/);
//   return m ? m[1] : 'ชิ้น';
// }

// export function formatBoxAndPiece(totalPieces: number, product?: Product): FormattedQty {
//   const ppb = getPiecesPerBox(product);
//   const unitLabel = getPieceUnitLabel(product);
//   const safePieces = Math.max(0, Math.round(Number(totalPieces) || 0));

//   if (ppb <= 1) {
//     return {
//       boxes: safePieces,
//       loosePieces: 0,
//       totalPieces: safePieces,
//       equivalentBoxes: safePieces,
//       unitLabel: 'ลัง',
//       ppb: 1,
//       formatted: `${safePieces.toLocaleString()} ลัง`,
//     };
//   }

//   const boxes = Math.floor(safePieces / ppb);
//   const loosePieces = safePieces % ppb;
//   const equivalentBoxes = safePieces / ppb;

//   let formatted = '';
//   if (boxes > 0 && loosePieces > 0) {
//     formatted = `${boxes.toLocaleString()} ลัง ${loosePieces.toLocaleString()} ${unitLabel}`;
//   } else if (boxes > 0) {
//     formatted = `${boxes.toLocaleString()} ลัง`;
//   } else {
//     formatted = `${loosePieces.toLocaleString()} ${unitLabel}`;
//   }

//   return { boxes, loosePieces, totalPieces: safePieces, equivalentBoxes, unitLabel, ppb, formatted };
// }

// export interface ParsedExcelRow {
//   rawStoreKey: string;
//   storeCode: string;
//   storeName: string;
//   rawProdKey: string;
//   prodCode: string;
//   prodName: string;
//   qtyRaw: number;
//   unitRaw: string;
//   invoiceNo: string;
// }

// export interface ParsedPOSheetItem {
//   prodCode: string;
//   prodName: string;
//   qtyRaw: number;
//   unitRaw: string;
// }

// export interface ParsedPOSheet {
//   sheetName: string;
//   deliveryDateLabel: string; // เช่น "19/11/2026" หรือ "ไม่ระบุวันที่"
//   deliveryDateISO: string;   // เช่น "2026-11-19"
//   rawStoreName: string;
//   storeCode: string;
//   invoiceNo: string;
//   items: ParsedPOSheetItem[];
// }

// export interface MultiSheetParseResult {
//   fileName: string;
//   sheets: ParsedPOSheet[];
//   skippedSheetsCount: number;
// }

// // แปลงวันที่จากข้อความหรือเลข Serial Excel เป็นรูปแบบ DD/MM/YYYY (ค.ศ.) และ YYYY-MM-DD
// function parseThaiOrExcelDate(raw: unknown): { label: string; iso: string } | null {
//   if (raw == null || raw === '') return null;

//   if (typeof raw === 'number' && raw > 30000 && raw < 70000) {
//     const utcDays = Math.floor(raw - 25569);
//     const d = new Date(utcDays * 86400 * 1000);
//     if (!isNaN(d.getTime())) {
//       const dd = String(d.getUTCDate()).padStart(2, '0');
//       const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
//       let yyyy = d.getUTCFullYear();
//       if (yyyy > 2400) yyyy -= 543;
//       return { label: `${dd}/${mm}/${yyyy}`, iso: `${yyyy}-${mm}-${dd}` };
//     }
//   }

//   const str = String(raw).trim();
//   const m = str.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
//   if (m) {
//     const dd = m[1].padStart(2, '0');
//     const mm = m[2].padStart(2, '0');
//     let yyyy = parseInt(m[3], 10);
//     if (yyyy < 100) yyyy += 2500;
//     if (yyyy > 2400) yyyy -= 543;
//     return { label: `${dd}/${mm}/${yyyy}`, iso: `${yyyy}-${mm}-${dd}` };
//   }
//   return null;
// }

// // อ่านไฟล์ Excel แบบหลายชีต (1 ชีต = 1 ใบสั่งซื้อร้านค้า) และแบบตารางรวม
// // แทนที่ฟังก์ชัน parseMultiSheetPOExcel ใน frontend/src/utils/excelParser.ts
// export async function parseMultiSheetPOExcel(
//   file: File,
//   fallbackDateISO: string
// ): Promise<MultiSheetParseResult> {
//   const buffer = await file.arrayBuffer();
//   const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });

//   const sheets: ParsedPOSheet[] = [];
//   let skippedSheetsCount = 0;

//   const fallbackParts = fallbackDateISO.split('-');
//   const fallbackLabel =
//     fallbackParts.length === 3
//       ? `${fallbackParts[2]}/${fallbackParts[1]}/${fallbackParts[0]}`
//       : fallbackDateISO;

//   for (const sheetName of workbook.SheetNames) {
//     const lowerName = sheetName.toLowerCase();
//     // 1. ข้ามชีตที่ไม่ใช่ใบสั่งซื้อ (ใบเบิก, ฟอร์มส่งเงิน, สรุปยอด, ค่าตักพาเลท)
//     if (
//       lowerName.includes('ใบเบิก') ||
//       lowerName.includes('ส่งเงิน') ||
//       lowerName.includes('รับใบกำกับ') ||
//       lowerName.includes('วางบิล') ||
//       lowerName.includes('สรุป') ||
//       lowerName.includes('ฐาน') ||
//       lowerName.includes('ของ---') ||
//       lowerName.includes('bb ') ||
//       lowerName.includes('ค่าตักพาเลท') ||
//       lowerName.includes('หักคืน') ||
//       lowerName.includes('ออนไลน์') ||
//       lowerName.startsWith('sheet')
//     ) {
//       skippedSheetsCount++;
//       continue;
//     }

//     const ws = workbook.Sheets[sheetName];
//     const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
//     if (!grid.length) {
//       skippedSheetsCount++;
//       continue;
//     }

//     // ตรวจสอบว่าเป็นฟอร์ม "ใบสั่งซื้อสินค้า" (แบบหลัก) หรือ "ใบสั่งซื้อ" (แบบย่อย)
//     const top10Text = grid
//       .slice(0, 10)
//       .flat()
//       .map((c) => String(c || '').trim())
//       .join(' ');
//     if (!top10Text.includes('ใบสั่งซื้อ')) {
//       skippedSheetsCount++;
//       continue;
//     }

//     // 2. ค้นหาแถวหัวตารางรายการสินค้า (สแกนถึงแถวที่ 50 เพื่อรองรับหัวตารางแถวที่ 40)
//     let headerRowIdx = -1;
//     let colCode = -1;
//     let colName = -1;
//     let colQty = -1;
//     let colQtySub = -1;
//     let colUnit = -1;

//     for (let r = 0; r < Math.min(grid.length, 50); r++) {
//       const row = grid[r].map((c) => String(c || '').trim().toLowerCase());
//       const foundQty = row.findIndex((c) =>
//         ['จำนวนสั่งซื้อ', 'จำนวน', 'qty', 'quantity'].some((k) => c.includes(k))
//       );
//       const foundProd = row.findIndex((c) =>
//         ['รหัสสินค้า', 'รหัส', 'รายการสินค้า', 'ชื่อสินค้า'].some((k) => c.includes(k))
//       );

//       if (foundQty !== -1 && foundProd !== -1) {
//         headerRowIdx = r;
//         colCode = row.findIndex((c) => ['รหัสสินค้า', 'รหัส'].some((k) => c.includes(k)));
//         colName = row.findIndex((c) => ['รายการสินค้า', 'ชื่อสินค้า'].some((k) => c.includes(k)));
//         colQty = foundQty;
//         // กรณีฟอร์มหลัก แถวถัดไป (r+1) มี Q1 / Q2 แยกหีบกับเศษ
//         const nextRow = (grid[r + 1] || []).map((c) => String(c || '').trim().toLowerCase());
//         if (nextRow[colQty] === 'q1' && nextRow[colQty + 1] === 'q2') {
//           colQtySub = colQty + 1;
//         }
//         colUnit = row.findIndex((c) => ['หน่วย', 'unit'].some((k) => c.includes(k)));
//         break;
//       }
//     }

//     if (headerRowIdx === -1) {
//       skippedSheetsCount++;
//       continue;
//     }

//     // 3. อ่านข้อมูลส่วนหัวใบสั่งซื้อ (รหัสลูกค้า, ชื่อลูกค้า, วันที่จัดส่ง)
//     let detectedStoreName = '';
//     let detectedStoreCode = '';
//     let detectedDate: { label: string; iso: string } | null = null;
//     let detectedInvoice = '';

//     for (let r = 0; r < headerRowIdx; r++) {
//       const row = grid[r];
//       for (let c = 0; c < row.length; c++) {
//         const cellText = String(row[c] || '').trim();
//         if (!cellText) continue;
//         const lower = cellText.toLowerCase();

//         // หารหัสลูกค้า (เช่น รหัสลูกค้า: อยู่แถว 21 แต่ค่า WAS002529 / B00005 อยู่แถว 20 หรือช่องถัดไป)
//         if (!detectedStoreCode && lower.includes('รหัสลูกค้า')) {
//           const inlineCode = cellText.replace(/^.*?รหัสลูกค้า\s*[:：]?\s*/i, '').trim();
//           const rightVal = String(row[c + 1] || row[c + 2] || row[c + 3] || '').trim();
//           const aboveVal =
//             r > 0 ? String(grid[r - 1][c + 3] || grid[r - 1][c + 2] || grid[r - 1][c] || '').trim() : '';
//           detectedStoreCode = inlineCode || rightVal || aboveVal;
//         }

//         // หาชื่อลูกค้า / ชื่อร้าน
//         if (
//           !detectedStoreName &&
//           (lower.includes('ชื่อลูกค้า') || lower === 'ร้าน' || lower.startsWith('ร้าน :') || lower.startsWith('ร้าน:'))
//         ) {
//           const inlineVal = cellText.replace(/^.*?(ชื่อลูกค้า|ร้าน)\s*[:：]?\s*/i, '').trim();
//           // ค้นหาข้อความที่ไม่ว่างทางขวาของป้ายชื่อร้าน (ข้ามเซลล์ Merge)
//           let rightVal = '';
//           for (let offset = 1; offset <= 6; offset++) {
//             const v = String(row[c + offset] || '').trim();
//             if (v && !v.includes('วันที่') && !v.includes('TAX')) {
//               rightVal = v;
//               break;
//             }
//           }
//           const candidate = inlineVal || rightVal;
//           if (candidate && candidate.length > 1 && candidate !== '#N/A') {
//             detectedStoreName = candidate;
//           }
//         }

//         // หาวันที่จัดส่งสินค้า (ให้ความสำคัญกับ "วันที่จัดส่ง" ก่อน "วันที่สั่งซื้อ")
//         if (lower.includes('วันที่จัดส่ง') || (!detectedDate && lower.includes('วันที่'))) {
//           for (let offset = 0; offset <= 6; offset++) {
//             const parsed = parseThaiOrExcelDate(row[c + offset]);
//             if (parsed) {
//               detectedDate = parsed;
//               break;
//             }
//           }
//         }

//         // หาเลขที่ OR / เลขที่ใบสั่งซื้อ
//         if (!detectedInvoice && (lower.includes('เลขที่ or') || lower.includes('เลขที่ใบ'))) {
//           for (let offset = 1; offset <= 5; offset++) {
//             const v = String(row[c + offset] || '').trim();
//             if (v) {
//               detectedInvoice = v;
//               break;
//             }
//           }
//         }
//       }
//     }

//     const cleanSheetStore = sheetName.replace(/[\s\-_]*\(?\d+\)?$/, '').trim();
//     const finalStoreName = detectedStoreName || cleanSheetStore || sheetName;

//     // ข้ามใบค่าแรงที่หลุดเข้ามา
//     if (finalStoreName.includes('ค่าตักพาเลท')) {
//       skippedSheetsCount++;
//       continue;
//     }

//     // 4. อ่านรายการสินค้าใต้หัวตาราง (ข้ามแถวหัวตารางย่อย Q1/Q2 ถ้ามี)
//     const startItemRow = colQtySub !== -1 ? headerRowIdx + 2 : headerRowIdx + 1;
//     const items: ParsedPOSheetItem[] = [];

//     for (let r = startItemRow; r < grid.length; r++) {
//       const row = grid[r];
//       const rawCode = colCode >= 0 ? String(row[colCode] || '').trim() : '';
//       const rawName = colName >= 0 ? String(row[colName] || '').trim() : '';
//       const checkTotal = `${rawCode} ${rawName}`.toLowerCase();

//       if (
//         checkTotal.includes('รวมทั้งสิ้น') ||
//         checkTotal.includes('รวมทั้งหมด') ||
//         checkTotal.includes('หมายเหตุ') ||
//         rawCode === '#N/A' ||
//         rawName === '#N/A'
//       ) {
//         continue;
//       }

//       // แปลงจำนวนสั่งซื้อ (รองรับทั้งตัวเลขล้วน และรูปแบบ "144/หีบ" หรือ "5/ลัง")
//       const rawQtyCell = String(row[colQty] || '').trim();
//       const qtyMatch = rawQtyCell.match(/^([\d,.]+)\s*(?:\/\s*([ก-๙a-zA-Z]+))?/);
//       const qty = qtyMatch ? parseFloat(qtyMatch[1].replace(/,/g, '')) : NaN;
//       const slashUnit = qtyMatch?.[2] || '';

//       if ((!rawCode && !rawName) || isNaN(qty) || qty <= 0) continue;

//       const unitRaw =
//         slashUnit ||
//         (colUnit >= 0 ? String(row[colUnit] || '').trim() : '') ||
//         (colUnit === -1 && String(row[colQty + 1] || '').trim().match(/^(ลัง|หีบ|แพ็ค|ชิ้น|ถุง|กระสอบ)$/)
//           ? String(row[colQty + 1] || '').trim()
//           : 'ลัง');

//       items.push({
//         prodCode: rawCode,
//         prodName: rawName || rawCode,
//         qtyRaw: qty,
//         unitRaw,
//       });

//       // กรณีมีช่องเศษ Q2 แยกอีกคอลัมน์
//       if (colQtySub !== -1) {
//         const subRaw = String(row[colQtySub] || '').trim();
//         const subMatch = subRaw.match(/^([\d,.]+)/);
//         const subQty = subMatch ? parseFloat(subMatch[1].replace(/,/g, '')) : 0;
//         if (subQty > 0) {
//           items.push({
//             prodCode: rawCode,
//             prodName: rawName || rawCode,
//             qtyRaw: subQty,
//             unitRaw: 'ชิ้น',
//           });
//         }
//       }
//     }

//     if (items.length === 0) {
//       skippedSheetsCount++;
//       continue;
//     }

//     sheets.push({
//       sheetName,
//       deliveryDateLabel: detectedDate?.label || fallbackLabel,
//       deliveryDateISO: detectedDate?.iso || fallbackDateISO,
//       rawStoreName: finalStoreName,
//       storeCode: detectedStoreCode,
//       invoiceNo: detectedInvoice || sheetName,
//       items,
//     });
//   }

//   return {
//     fileName: file.name,
//     sheets,
//     skippedSheetsCount,
//   };
// }


// // ฟังก์ชันค้นหาร้านค้าที่ตรงกัน หรือแนะนำร้านใกล้เคียง (เช่น "เจ๊แอม" -> "เจ๊แอมพาณิชย์")
// // export function findMatchingStore(
// //   rawName: string,
// //   storeCode: string,
// //   stores: Store[],
// //   savedAliases: Record<string, string>
// // ): { matched?: Store; suggestions: Store[] } {
// //   const norm = (s: string) =>
// //     s
// //       .toLowerCase()
// //       .replace(/\(.*?\)/g, '')
// //       .replace(/(หจก\.?|บจก\.?|บริษัท|ร้าน|สำนักงานใหญ่|สาขา|\s+)/g, '')
// //       .trim();

// //   // 1. ตรวจจากชื่อที่ผู้ใช้เคยจับคู่จำไว้ในระบบ
// //   const aliasStoreId = savedAliases[rawName.trim()] || savedAliases[norm(rawName)];
// //   if (aliasStoreId) {
// //     const found = stores.find((s) => s.id === aliasStoreId);
// //     if (found) return { matched: found, suggestions: [] };
// //   }

// //   // 2. ตรวจจากรหัสร้านค้า
// //   if (storeCode) {
// //     const byCode = stores.find(
// //       (s) => (s.code || s.id).toLowerCase() === storeCode.toLowerCase()
// //     );
// //     if (byCode) return { matched: byCode, suggestions: [] };
// //   }

// //   // 3. ตรวจจากชื่อตรงตัวเป๊ะ
// //   const exact = stores.find(
// //     (s) => s.name.trim().toLowerCase() === rawName.trim().toLowerCase()
// //   );
// //   if (exact) return { matched: exact, suggestions: [] };

// //   // 4. หาคำที่ใกล้เคียงเพื่อแนะนำให้ผู้ใช้คลิกเลือกง่ายๆ
// //   const target = norm(rawName);
// //   const suggestions =
// //     target.length >= 2
// //       ? stores
// //           .filter((s) => {
// //             const sn = norm(s.name);
// //             return sn.includes(target) || target.includes(sn);
// //           })
// //           .slice(0, 5)
// //       : [];

// //   return { matched: undefined, suggestions };
// // }

// // แทนที่ฟังก์ชัน findMatchingStore ใน frontend/src/utils/excelParser.ts
// export function findMatchingStore(
//   rawName: string,
//   storeCode: string,
//   stores: Store[],
//   savedAliases: Record<string, string>
// ): { matched?: Store; suggestions: Store[] } {
//   const norm = (s: string) =>
//     s
//       .toLowerCase()
//       .replace(/\(.*?\)/g, '') // ตัดวงเล็บ เช่น (น้ำ), (2)
//       .replace(/\b(urc|swc)\b/gi, '') // ตัดชื่อสาย URC / SWC
//       .replace(/(น้ำ\d*|\d+\/\d+)/g, '') // ตัด น้ำ1, 1/2, 2/2
//       .replace(/(หจก\.?|บจก\.?|บริษัท|ร้าน|สำนักงานใหญ่|สาขา|\s+)/g, '')
//       .trim();

//   // 1. ตรวจจากชื่อที่ผู้ใช้เคยจับคู่จำไว้ในระบบ
//   const aliasStoreId = savedAliases[rawName.trim()] || savedAliases[norm(rawName)];
//   if (aliasStoreId) {
//     const found = stores.find((s) => s.id === aliasStoreId);
//     if (found) return { matched: found, suggestions: [] };
//   }

//   // 2. ตรวจจากรหัสร้านค้า
//   if (storeCode) {
//     const byCode = stores.find(
//       (s) => (s.code || s.id).toLowerCase() === storeCode.toLowerCase()
//     );
//     if (byCode) return { matched: byCode, suggestions: [] };
//   }

//   // 3. ตรวจจากชื่อตรงตัว หรือชื่อหลังตัดคำต่อท้ายแล้วตรงกัน
//   const target = norm(rawName);
//   const exact = stores.find(
//     (s) =>
//       s.name.trim().toLowerCase() === rawName.trim().toLowerCase() ||
//       (target.length >= 2 && norm(s.name) === target)
//   );
//   if (exact) return { matched: exact, suggestions: [] };

//   // 4. หาคำที่ใกล้เคียงเพื่อแนะนำ
//   const suggestions =
//     target.length >= 2
//       ? stores
//         .filter((s) => {
//           const sn = norm(s.name);
//           return sn.includes(target) || target.includes(sn);
//         })
//         .slice(0, 5)
//       : [];

//   return { matched: undefined, suggestions };
// }

// // อ่านชีต "ฐานสินค้า" จากไฟล์ ระบบคำนวณน้ำหนักรถ.xlsx
// export async function parseProductsMasterExcel(file: File): Promise<Product[]> {
//   const buffer = await file.arrayBuffer();
//   const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });
//   const sheetName = wb.SheetNames.find((n) => n.includes('ฐานสินค้า')) || wb.SheetNames[0];
//   const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], { header: 1, defval: '' });

//   const results: Product[] = [];
//   for (let i = 3; i < rows.length; i++) {
//     const r = rows[i] as unknown[];
//     const sku = String(r[0] || '').trim();
//     const name = String(r[1] || '').trim();
//     if (!sku || !name) continue;

//     const dimMatch = String(r[3] || '').match(/([\d.]+)\s*x\s*([\d.]+)\s*x\s*([\d.]+)/i);
//     const width_cm = dimMatch ? parseFloat(dimMatch[1]) : 25;
//     const length_cm = dimMatch ? parseFloat(dimMatch[2]) : 35;
//     const height_cm = dimMatch ? parseFloat(dimMatch[3]) : 20;

//     const weightMatch = String(r[12] || '').replace(/,/g, '').match(/([\d.]+)/);
//     const weight_kg = weightMatch ? parseFloat(weightMatch[1]) : 0;

//     const totalSubMatch = String(r[7] || '').replace(/,/g, '').match(/([\d.]+)/);
//     const pieces_per_box = totalSubMatch ? parseInt(totalSubMatch[1], 10) : 1;

//     results.push({
//       id: sku,
//       sku,
//       name,
//       product_group: normalizeProductGroup(String(r[14] || '')),
//       weight_kg,
//       width_cm,
//       length_cm,
//       height_cm,
//       pack: String(r[9] || '').trim(),
//       pieces_per_box: pieces_per_box > 0 ? pieces_per_box : 1,
//     });
//   }
//   return results;
// }

// // อ่านชีต "รหัสลูกค้า URC อัพ 26-11-2026" จากไฟล์ รหัสร้านค้า URC อัพ 26-11-2026.xlsx
// export async function parseStoresMasterExcel(file: File): Promise<Store[]> {
//   const buffer = await file.arrayBuffer();
//   const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });
//   const sheetName =
//     wb.SheetNames.find((n) => n.includes('รหัสลูกค้า') || n.includes('ร้านค้า')) ||
//     wb.SheetNames[wb.SheetNames.length - 1];
//   const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[sheetName], { defval: '' });

//   const results: Store[] = [];
//   for (const row of rows) {
//     const code = String(row['Customer Code'] || '').trim();
//     const name = String(row['Customer Name'] || '').trim();
//     if (!code || !name) continue;

//     const district = String(row['District '] || row['District'] || '').trim();
//     const subDistrict = String(row['Sub District '] || row['Sub District'] || '').trim();
//     const province = String(row['Province '] || row['Province'] || '').trim();
//     const lat = parseFloat(String(row['Gps Latitude'] || '0'));
//     const lng = parseFloat(String(row['Gps Longitude'] || '0'));

//     results.push({
//       id: code,
//       code,
//       name,
//       district: [subDistrict, district, province].filter(Boolean).join(' • '),
//       lat: !isNaN(lat) && lat !== 0 ? lat : 17.1546,
//       lng: !isNaN(lng) && lng !== 0 ? lng : 104.1462,
//     });
//   }
//   return results;
// }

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

export function getPiecesPerPack(product?: Product): number {
  if (!product) return 1;
  const ppb = getPiecesPerBox(product);
  const packStr = String(product.pack || '');

  // รูปแบบ "1 แพ็ค / 10 ถุง" หรือ "4 แพ็ค / 24 ขวด"
  const mPacks = packStr.match(/(\d+)\s*แพ[็ค]ค/);
  if (mPacks) {
    const packsPerBox = parseInt(mPacks[1], 10);
    if (packsPerBox > 0 && ppb >= packsPerBox) {
      return Math.max(1, Math.round(ppb / packsPerBox));
    }
  }

  // รูปแบบ "500ml x 4 x 6" -> ตัวเลขหลังสุดคือจำนวนชิ้นต่อแพ็ค
  const mTimes = packStr.match(/x\s*(\d+)\s*x\s*(\d+)/i);
  if (mTimes) {
    const perPack = parseInt(mTimes[2], 10);
    if (perPack > 0) return perPack;
  }

  // กรณีสินค้าขายยกแพ็คอยู่แล้ว (เช่น น้ำดื่ม 1 แพ็ค = 12 ขวด)
  return ppb > 1 ? ppb : 1;
}

// แปลงจำนวนและหน่วยจากใบสั่งซื้อ (ลัง, หีบ, กระสอบ, แพ็ค, ชิ้น) ให้เป็นจำนวนชิ้นย่อยทั้งหมดอย่างแม่นยำ
export function convertOrderQtyToPieces(
  qtyRaw: number,
  unitRaw: string,
  product?: Product
): { totalPieces: number; isEstimatedPack: boolean } {
  const ppb = getPiecesPerBox(product);
  const uLower = String(unitRaw || '').trim().toLowerCase();

  // 1. หน่วยใหญ่ (ลัง / หีบ / กระสอบ / ตัว) -> 1 หน่วย = ppb ชิ้นเสมอ
  const isFullBoxUnit =
    !uLower ||
    ['ลัง', 'หีบ', 'กระสอบ', 'ตัว', 'box', 'ctn', 'case'].some((k) => uLower.includes(k));

  if (isFullBoxUnit) {
    return { totalPieces: Math.round(qtyRaw * ppb), isEstimatedPack: false };
  }

  // 2. หน่วย "แพ็ค" -> คูณด้วยจำนวนชิ้นต่อแพ็คจริงของสินค้านั้น
  const isPackUnit = uLower.includes('แพ็ค') || uLower.includes('แพค') || uLower.includes('pack');
  if (isPackUnit) {
    const piecesPerPack = getPiecesPerPack(product);
    return {
      totalPieces: Math.round(qtyRaw * piecesPerPack),
      isEstimatedPack: ppb <= 1,
    };
  }

  // 3. หน่วยย่อย (ชิ้น / ขวด / ซอง / ถุง / กระป๋อง)
  return { totalPieces: Math.round(qtyRaw), isEstimatedPack: false };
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
  deliveryDateLabel: string;
  deliveryDateISO: string;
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

export async function parseMultiSheetPOExcel(
  file: File,
  fallbackDateISO: string
): Promise<MultiSheetParseResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });

  const sheets: ParsedPOSheet[] = [];
  let skippedSheetsCount = 0;

  const fallbackParts = fallbackDateISO.split('-');
  const fallbackLabel =
    fallbackParts.length === 3
      ? `${fallbackParts[2]}/${fallbackParts[1]}/${fallbackParts[0]}`
      : fallbackDateISO;

  for (const sheetName of workbook.SheetNames) {
    const lowerName = sheetName.toLowerCase();
    if (
      lowerName.includes('ใบเบิก') ||
      lowerName.includes('ส่งเงิน') ||
      lowerName.includes('รับใบกำกับ') ||
      lowerName.includes('วางบิล') ||
      lowerName.includes('สรุป') ||
      lowerName.includes('ฐาน') ||
      lowerName.includes('ของ---') ||
      lowerName.includes('bb ') ||
      lowerName.includes('ค่าตักพาเลท') ||
      lowerName.includes('หักคืน') ||
      lowerName.includes('ออนไลน์') ||
      lowerName.startsWith('sheet')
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

    const top10Text = grid
      .slice(0, 10)
      .flat()
      .map((c) => String(c || '').trim())
      .join(' ');
    if (!top10Text.includes('ใบสั่งซื้อ')) {
      skippedSheetsCount++;
      continue;
    }

    // ค้นหาแถวหัวตารางรายการสินค้า (สแกนถึงแถวที่ 50)
    let headerRowIdx = -1;
    let colCode = -1;
    let colName = -1;
    let colQty = -1;
    let colQtySub = -1;
    let colUnit = -1;

    for (let r = 0; r < Math.min(grid.length, 50); r++) {
      const row = grid[r].map((c) => String(c || '').trim().toLowerCase());
      const foundQty = row.findIndex((c) =>
        ['จำนวนสั่งซื้อ', 'จำนวน', 'qty', 'quantity'].some((k) => c.includes(k))
      );
      const foundProd = row.findIndex((c) =>
        ['รหัสสินค้า', 'รหัส', 'รายการสินค้า', 'ชื่อสินค้า'].some((k) => c.includes(k))
      );

      if (foundQty !== -1 && foundProd !== -1) {
        headerRowIdx = r;
        colCode = row.findIndex((c) => ['รหัสสินค้า', 'รหัส'].some((k) => c.includes(k)));
        colName = row.findIndex((c) => ['รายการสินค้า', 'ชื่อสินค้า'].some((k) => c.includes(k)));
        colQty = foundQty;

        const nextRow = (grid[r + 1] || []).map((c) => String(c || '').trim().toLowerCase());
        if (nextRow[colQty] === 'q1' && nextRow[colQty + 1] === 'q2') {
          colQtySub = colQty + 1;
        }
        colUnit = row.findIndex((c) => ['หน่วย', 'unit'].some((k) => c.includes(k)));
        break;
      }
    }

    if (headerRowIdx === -1) {
      skippedSheetsCount++;
      continue;
    }

    // อ่านข้อมูลส่วนหัวใบสั่งซื้อ (รหัสลูกค้า, ชื่อลูกค้า, วันที่จัดส่ง)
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

        // จับรหัสลูกค้าอัตโนมัติ (เช่น WAS002529, WSM0001, B00005)
        if (!detectedStoreCode && /^(was|wsm|b)\d{4,}/i.test(cellText)) {
          detectedStoreCode = cellText;
        }

        if (!detectedStoreCode && lower.includes('รหัสลูกค้า')) {
          const inlineCode = cellText.replace(/^.*?รหัสลูกค้า\s*[:：]?\s*/i, '').trim();
          let foundCode = inlineCode;
          if (!foundCode) {
            for (let offset = 1; offset <= 6; offset++) {
              const v = String(row[c + offset] || '').trim();
              if (v && !v.includes('TAX')) {
                foundCode = v;
                break;
              }
            }
          }
          if (!foundCode && r > 0) {
            for (let offset = 0; offset <= 6; offset++) {
              const v = String(grid[r - 1][c + offset] || '').trim();
              if (v && !v.includes('ขายให้') && !v.includes('TAX')) {
                foundCode = v;
                break;
              }
            }
          }
          detectedStoreCode = foundCode;
        }

        // หาชื่อลูกค้า / ชื่อร้าน
        if (
          !detectedStoreName &&
          (lower.includes('ชื่อลูกค้า') || lower === 'ร้าน' || lower.startsWith('ร้าน :') || lower.startsWith('ร้าน:'))
        ) {
          const inlineVal = cellText.replace(/^.*?(ชื่อลูกค้า|ร้าน)\s*[:：]?\s*/i, '').trim();
          let rightVal = '';
          for (let offset = 1; offset <= 6; offset++) {
            const v = String(row[c + offset] || '').trim();
            if (v && !v.includes('วันที่') && !v.includes('TAX')) {
              rightVal = v;
              break;
            }
          }
          const candidate = inlineVal || rightVal;
          if (candidate && candidate.length > 1 && candidate !== '#N/A') {
            detectedStoreName = candidate;
          }
        }

        // หาวันที่จัดส่งสินค้า
        if (lower.includes('วันที่จัดส่ง') || (!detectedDate && lower.includes('วันที่'))) {
          for (let offset = 0; offset <= 6; offset++) {
            const parsed = parseThaiOrExcelDate(row[c + offset]);
            if (parsed) {
              detectedDate = parsed;
              break;
            }
          }
        }

        // หาเลขที่ OR / เลขที่ใบสั่งซื้อ
        if (!detectedInvoice && (lower.includes('เลขที่ or') || lower.includes('เลขที่ใบ'))) {
          for (let offset = 1; offset <= 5; offset++) {
            const v = String(row[c + offset] || '').trim();
            if (v) {
              detectedInvoice = v;
              break;
            }
          }
        }
      }
    }

    const cleanSheetStore = sheetName.replace(/[\s\-_]*\(?\d+\)?$/, '').trim();
    const finalStoreName = detectedStoreName || cleanSheetStore || sheetName;

    if (finalStoreName.includes('ค่าตักพาเลท')) {
      skippedSheetsCount++;
      continue;
    }

    // อ่านรายการสินค้าใต้หัวตาราง
    const startItemRow = colQtySub !== -1 ? headerRowIdx + 2 : headerRowIdx + 1;
    const items: ParsedPOSheetItem[] = [];

    for (let r = startItemRow; r < grid.length; r++) {
      const row = grid[r];
      const rawCode = colCode >= 0 ? String(row[colCode] || '').trim() : '';
      const rawName = colName >= 0 ? String(row[colName] || '').trim() : '';
      const checkTotal = `${rawCode} ${rawName}`.toLowerCase();

      if (
        checkTotal.includes('รวมทั้งสิ้น') ||
        checkTotal.includes('รวมทั้งหมด') ||
        checkTotal.includes('หมายเหตุ') ||
        rawCode === '#N/A' ||
        rawName === '#N/A'
      ) {
        continue;
      }

      const rawQtyCell = String(row[colQty] || '').trim();
      const qtyMatch = rawQtyCell.match(/^([\d,.]+)\s*(?:\/\s*([ก-๙a-zA-Z]+))?/);
      const qty = qtyMatch ? parseFloat(qtyMatch[1].replace(/,/g, '')) : NaN;
      const slashUnit = qtyMatch?.[2] || '';

      if ((!rawCode && !rawName) || isNaN(qty) || qty <= 0) continue;

      const unitRaw =
        slashUnit ||
        (colUnit >= 0 ? String(row[colUnit] || '').trim() : '') ||
        (colUnit === -1 && String(row[colQty + 1] || '').trim().match(/^(ลัง|หีบ|แพ็ค|ชิ้น|ถุง|กระสอบ)$/)
          ? String(row[colQty + 1] || '').trim()
          : 'ลัง');

      items.push({
        prodCode: rawCode,
        prodName: rawName || rawCode,
        qtyRaw: qty,
        unitRaw,
      });

      if (colQtySub !== -1) {
        const subRaw = String(row[colQtySub] || '').trim();
        const subMatch = subRaw.match(/^([\d,.]+)/);
        const subQty = subMatch ? parseFloat(subMatch[1].replace(/,/g, '')) : 0;
        if (subQty > 0) {
          items.push({
            prodCode: rawCode,
            prodName: rawName || rawCode,
            qtyRaw: subQty,
            unitRaw: 'ชิ้น',
          });
        }
      }
    }

    if (items.length === 0) {
      skippedSheetsCount++;
      continue;
    }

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

function cleanStoreTitle(name: string): string {
  return String(name || '')
    .toLowerCase()
    .replace(/^(หจก\.?|ห้างหุ้นส่วนจำกัด|บจก\.?|บริษัท|ร้าน|urc\d*|swc\d*|onl|cpf)\s*/gi, '')
    .replace(/\(.*?\)/g, '')
    .replace(/\b(urc|swc|1\/2|2\/2|น้ำ\d*|ในตลาด|สำนักงานใหญ่|จำกัด|ซุปเปอร์สโตร์|ซุปเปอร์มาร์เก็ต|การค้า|พาณิชย์|พานิชย์)\b/gi, '')
    .replace(/[\s\.\-_\/]/g, '')
    .trim();
}

export function findMatchingStore(
  rawStoreName: string,
  storeCode: string,
  stores: Store[],
  savedAliases: Record<string, string>
): { matched?: Store; suggestions: Store[] } {
  const trimmedRaw = rawStoreName.trim();
  const targetClean = cleanStoreTitle(trimmedRaw);

  // 1. ตรวจจากชื่อที่เคยจำไว้ (Aliases)
  const aliasId = savedAliases[trimmedRaw] || (targetClean ? savedAliases[targetClean] : undefined);
  if (aliasId) {
    const aliasStore = stores.find((s) => s.id === aliasId);
    if (aliasStore) return { matched: aliasStore, suggestions: [] };
  }

  // 2. ตรวจจากรหัสลูกค้า (เช่น WAS002529, B00005)
  const cleanCode = String(storeCode || '').trim().toLowerCase();
  if (cleanCode && cleanCode !== '0' && cleanCode !== '#n/a') {
    const byCode = stores.find((s) => getStoreCodes(s).includes(cleanCode));
    if (byCode) return { matched: byCode, suggestions: [] };
  }

  // 3. ตรวจจากชื่อร้านตรงตัวหรือชื่อหลังตัดคำนำหน้า/คำต่อท้ายแล้ว
  if (targetClean.length >= 2) {
    const exactClean = stores.find(
      (s) =>
        s.name.trim().toLowerCase() === trimmedRaw.toLowerCase() ||
        cleanStoreTitle(s.name) === targetClean
    );
    if (exactClean) return { matched: exactClean, suggestions: [] };

    const partialMatches = stores.filter((s) => {
      const dbClean = cleanStoreTitle(s.name);
      return (
        dbClean.length >= 2 &&
        (dbClean.includes(targetClean) || targetClean.includes(dbClean))
      );
    });

    if (partialMatches.length === 1) {
      return { matched: partialMatches[0], suggestions: [] };
    }
    if (partialMatches.length > 1) {
      const sorted = [...partialMatches].sort(
        (a, b) =>
          Math.abs(cleanStoreTitle(a.name).length - targetClean.length) -
          Math.abs(cleanStoreTitle(b.name).length - targetClean.length)
      );
      if (cleanStoreTitle(sorted[0].name) === targetClean) {
        return { matched: sorted[0], suggestions: [] };
      }
      return { matched: undefined, suggestions: sorted.slice(0, 5) };
    }
  }

  // 4. หาชื่อใกล้เคียงเพื่อแนะนำ
  const suggestions = stores
    .filter((s) => {
      const sLow = s.name.toLowerCase();
      const rLow = trimmedRaw.toLowerCase();
      return (
        (rLow.length >= 3 && sLow.includes(rLow.slice(0, 4))) ||
        (sLow.length >= 3 && rLow.includes(sLow.slice(0, 4)))
      );
    })
    .slice(0, 5);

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

// ---------------- ฐานร้านค้า + กลุ่มสินค้าของร้าน ----------------

const GROUP_ORDER: ProductGroup[] = ['URC', 'SWC', 'น้ำ', 'คลังสินค้า'];
const DEFAULT_LAT = 17.1546;
const DEFAULT_LNG = 104.1462;

// ตรวจจับกลุ่มธุรกิจทั้งหมดที่ปรากฏในข้อความ (ชื่อไฟล์, โฟลเดอร์, ชีต หรือคอลัมน์กลุ่ม)
export function detectGroupsFromText(text: string): ProductGroup[] {
  // ตัดคำว่า "น้ำหนัก" ออกก่อน ไม่ให้ถูกนับเป็นกลุ่ม "น้ำ"
  const s = String(text || '').toUpperCase().replace(/น้ำหนัก/g, '');
  const found: ProductGroup[] = [];
  if (s.includes('URC')) found.push('URC');
  if (s.includes('SWC')) found.push('SWC');
  if (s.includes('น้ำ') || s.includes('WATER')) found.push('น้ำ');
  // "WS" ต้องเป็นคำเดี่ยว ๆ เท่านั้น (ไม่นับคำอย่าง NEWS)
  if (/คลัง|ค้าส่ง|STOCK|(^|[^A-Z])WS([^A-Z]|$)/.test(s)) found.push('คลังสินค้า');
  return found;
}

export function detectGroupFromPathOrName(text: string): ProductGroup | null {
  return detectGroupsFromText(text)[0] || null;
}

// กลุ่มทั้งหมดของร้าน (เรียงลำดับคงที่)
export function getStoreGroups(store?: Store): ProductGroup[] {
  const all = new Set<string>([
    ...(store?.groups || []),
    ...Object.keys(store?.account_codes || {}),
  ]);
  return GROUP_ORDER.filter((g) => all.has(g));
}

// รหัสทั้งหมดของร้าน (รหัสหลัก + รหัสแยกตามกลุ่ม) ไม่นับรหัสที่ระบบสร้างเอง
export function getStoreCodes(store: Store): string[] {
  const codes = [store.code, store.id, ...Object.values(store.account_codes || {})]
    .map((c) => String(c || '').trim().toLowerCase())
    .filter((c) => c && c !== '0' && c !== '#n/a' && !c.startsWith('store-'));
  return Array.from(new Set(codes));
}

const normHeader = (v: unknown) => String(v ?? '').toLowerCase().replace(/\s+/g, '');

// หัวคอลัมน์ที่รองรับ: ทั้งแบบภาษาอังกฤษ (ไฟล์เดิม) และภาษาไทย
const STORE_HEADERS = {
  code: ['customercode', 'รหัสลูกค้า', 'รหัสร้าน', 'รหัสร้านค้า', 'code', 'id'],
  name: ['customername', 'ชื่อลูกค้า', 'ชื่อร้านค้า', 'ชื่อร้าน', 'name'],
  subDistrict: ['subdistrict', 'ตำบล'],
  district: ['district', 'อำเภอ', 'พื้นที่', 'ที่อยู่'],
  province: ['province', 'จังหวัด'],
  lat: ['gpslatitude', 'latitude', 'lat', 'ละติจูด'],
  lng: ['gpslongitude', 'longitude', 'lng', 'ลองจิจูด'],
  group: ['กลุ่ม', 'กลุ่มสินค้า', 'สาย', 'businessline'],
};

type StoreColumns = Record<keyof typeof STORE_HEADERS, number>;

function findStoreHeader(grid: unknown[][]): { rowIdx: number; cols: StoreColumns } | null {
  for (let r = 0; r < Math.min(grid.length, 20); r++) {
    const cells = Array.from(grid[r] || [], normHeader);
    const cols = {} as StoreColumns;
    (Object.keys(STORE_HEADERS) as Array<keyof typeof STORE_HEADERS>).forEach((key) => {
      cols[key] = -1;
      for (const alias of STORE_HEADERS[key]) {
        const idx = cells.indexOf(alias);
        if (idx !== -1) {
          cols[key] = idx;
          break;
        }
      }
    });
    // ต้องมีทั้งคอลัมน์รหัสและชื่อร้าน จึงถือว่าเป็นตารางร้านค้า
    if (cols.code !== -1 && cols.name !== -1) return { rowIdx: r, cols };
  }
  return null;
}

// อ่านฐานร้านค้า และระบุกลุ่มจาก: คอลัมน์กลุ่มรายแถว → ชื่อไฟล์ → ชื่อโฟลเดอร์ → ชื่อชีต
export async function parseStoresMasterExcel(file: File): Promise<Store[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });

  // ลองชีตที่ชื่อมี "รหัสลูกค้า / ร้านค้า" ก่อน แล้วค่อยไล่จากชีตท้ายสุด
  const isStoreSheet = (n: string) => n.includes('รหัสลูกค้า') || n.includes('ร้านค้า');
  const candidates = [
    ...wb.SheetNames.filter(isStoreSheet),
    ...wb.SheetNames.filter((n) => !isStoreSheet(n)).reverse(),
  ];

  // เมื่อเลือกทั้งโฟลเดอร์ จะได้ path เช่น "SWC/รหัสร้านค้า.xlsx"
  const folders = String(file.webkitRelativePath || '').split('/').slice(0, -1).reverse();

  for (const sheetName of candidates) {
    const grid = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], {
      header: 1,
      defval: '',
    });
    const header = findStoreHeader(grid);
    if (!header) continue;

    // ใช้แหล่งแรกที่ระบุกลุ่มได้ (โฟลเดอร์ชั้นในสุดก่อน)
    const fileGroups =
      [file.name, ...folders, sheetName]
        .map(detectGroupsFromText)
        .find((g) => g.length > 0) || [];

    const { rowIdx, cols } = header;
    const result: Store[] = [];

    for (const row of grid.slice(rowIdx + 1)) {
      const cell = (i: number) => (i >= 0 ? String(row[i] ?? '').trim() : '');
      const code = cell(cols.code);
      const name = cell(cols.name);
      if (!name && !code) continue;

      const rowGroups = detectGroupsFromText(cell(cols.group));
      const groups = rowGroups.length ? rowGroups : fileGroups;
      const storeId = code || `STORE-${name.replace(/\s+/g, '')}`;

      const accounts: Record<string, string> = {};
      if (code) groups.forEach((g) => (accounts[g] = code));

      result.push({
        id: storeId,
        code: storeId,
        name: name || storeId,
        district: [cell(cols.subDistrict), cell(cols.district), cell(cols.province)]
          .filter(Boolean)
          .join(' • '),
        lat: parseFloat(cell(cols.lat)) || DEFAULT_LAT,
        lng: parseFloat(cell(cols.lng)) || DEFAULT_LNG,
        groups: [...groups],
        account_codes: accounts,
      });
    }

    if (result.length) return result;
  }

  return [];
}

function hasRealGps(s: Store): boolean {
  return (
    !!s.lat &&
    !!s.lng &&
    !(Math.abs(s.lat - DEFAULT_LAT) < 0.0001 && Math.abs(s.lng - DEFAULT_LNG) < 0.0001)
  );
}

// ชื่อสำหรับรวมร้านข้ามกลุ่ม: ตัดเฉพาะคำนำหน้านิติบุคคลและป้ายกลุ่ม (ไม่ตัด เจ๊/เฮีย เพราะอาจเป็นคนละร้าน)
function storeNameKey(name: string): string {
  return String(name || '')
    .toLowerCase()
    .replace(/\((urc|swc|น้ำ|คลังสินค้า|คลัง)\)/g, '')
    .replace(/หจก\.?|ห้างหุ้นส่วนจำกัด|บจก\.?|บริษัท|จำกัด|^ร้าน/g, '')
    .replace(/[\s.\-_/()]/g, '');
}

// พิกัดห่างกันเกินประมาณ 1 กม. หรือพื้นที่ไม่ตรงกัน = ถือว่าคนละร้าน
function isDifferentPlace(a: Store, b: Store): boolean {
  if (hasRealGps(a) && hasRealGps(b)) {
    return Math.abs(a.lat - b.lat) > 0.01 || Math.abs(a.lng - b.lng) > 0.01;
  }
  const da = String(a.district || '').replace(/[\s•]/g, '');
  const db = String(b.district || '').replace(/[\s•]/g, '');
  return !!da && !!db && !da.includes(db) && !db.includes(da);
}

// รวมร้านค้า: รหัสตรงกัน = ร้านเดียวกัน, หรือชื่อตรงกันแต่มาจากคนละกลุ่ม = ร้านเดียวกันที่มีหลายกลุ่ม
export function mergeStoresDeduplicated(existing: Store[], incoming: Store[]) {
  const merged: Store[] = [...existing];
  const byCode = new Map<string, number>();
  const byName = new Map<string, number[]>();

  const index = (s: Store, i: number) => {
    getStoreCodes(s).forEach((c) => byCode.set(c, i));
    const key = storeNameKey(s.name);
    if (!key) return;
    const list = byName.get(key) || [];
    if (!list.includes(i)) byName.set(key, [...list, i]);
  };
  merged.forEach(index);

  let addedCount = 0;
  let updatedCount = 0;
  let duplicateInFileCount = 0;
  const seenInBatch = new Set<string>();
  const countedUpdates = new Set<number>();

  incoming.forEach((item) => {
    const codes = getStoreCodes(item);
    const nameKey = storeNameKey(item.name);
    if (!codes.length && !nameKey) return;

    const batchKey = `${codes[0] || nameKey}|${getStoreGroups(item).join(',')}`;
    if (seenInBatch.has(batchKey)) duplicateInFileCount++;
    seenInBatch.add(batchKey);

    const codeHit = codes.map((c) => byCode.get(c)).find((i) => i !== undefined);
    let target = codeHit;

    if (target === undefined && nameKey) {
      const itemGroups = getStoreGroups(item);
      const sameName = (byName.get(nameKey) || []).filter((i) => {
        const prev = merged[i];
        const prevGroups = getStoreGroups(prev);
        // ไม่มีรหัส: ใช้ชื่ออย่างเดียวได้ / มีรหัสต่างกัน: ต้องเป็นคนละกลุ่มเท่านั้น
        const groupsOk =
          !codes.length ||
          !getStoreCodes(prev).length ||
          (itemGroups.length > 0 &&
            prevGroups.length > 0 &&
            !itemGroups.some((g) => prevGroups.includes(g)));
        return groupsOk && !isDifferentPlace(prev, item);
      });
      // ถ้ามีร้านชื่อเดียวกันหลายร้าน จะไม่เดา
      if (sameName.length === 1) target = sameName[0];
    }

    if (target === undefined) {
      const id = merged.some((s) => s.id === item.id) ? `${item.id}-${merged.length}` : item.id;
      merged.push({ ...item, id });
      index(merged[merged.length - 1], merged.length - 1);
      addedCount++;
      return;
    }

    const prev = merged[target];
    const groups = GROUP_ORDER.filter(
      (g) => getStoreGroups(prev).includes(g) || getStoreGroups(item).includes(g)
    );
    const accounts: Record<string, string> = {
      ...((prev.account_codes || {}) as Record<string, string>),
      ...((item.account_codes || {}) as Record<string, string>),
    };
    const prevHasCode = !String(prev.code || '').toLowerCase().startsWith('store-') && !!prev.code;
    const matchedByCode = codeHit !== undefined;

    merged[target] = {
      ...prev,
      ...item,
      id: prev.id, // คง id เดิมไว้ เพราะรายการสั่งซื้ออ้างอิงอยู่
      code: prevHasCode ? prev.code : item.code,
      name: matchedByCode ? item.name : prev.name,
      district: item.district || prev.district,
      lat: hasRealGps(item) ? item.lat : prev.lat,
      lng: hasRealGps(item) ? item.lng : prev.lng,
      groups,
      account_codes: accounts,
    };
    index(merged[target], target);

    if (target < existing.length && !countedUpdates.has(target)) {
      countedUpdates.add(target);
      updatedCount++;
    }
  });

  return { merged, addedCount, updatedCount, duplicateInFileCount };
}
