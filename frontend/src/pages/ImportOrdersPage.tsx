//frontend/src/pages/ImportOrdersPage.tsx
//หน้าที่: นำเข้าไฟล์ Excel (SmartSales / PO) → จับคู่ร้านค้า/สินค้า → เลือกวันส่ง → บันทึกลง Supabase
import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import type { PoLine, Product, PurchaseOrder, Store, StoreAccount, StoreAlias } from '../types/database';
import { normText, parseOrdersExcel, type StagedPO } from '../utils/excelParser';

interface Props {
  stores: Store[];
  storeAccounts: StoreAccount[];
  storeAliases: StoreAlias[];
  products: Product[];
  openPOs: PurchaseOrder[];
  poLines: PoLine[];
  onRefresh: () => Promise<void>;
  onImportedGoDispatch: (deliveryDate: string) => void;
}

export const ImportOrdersPage: React.FC<Props> = ({
  stores,
  storeAccounts,
  storeAliases,
  products,
  openPOs,
  poLines,
  onRefresh,
  onImportedGoDispatch,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const [deliveryDate, setDeliveryDate] = useState(today);
  const [fileName, setFileName] = useState('');
  const [stagedPOs, setStagedPOs] = useState<StagedPO[]>([]);
  const [saving, setSaving] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const parsed = await parseOrdersExcel(file, { stores, storeAccounts, storeAliases, products });
    setStagedPOs(parsed);
    e.target.value = '';
  };

  const updateStagedStore = (poIdx: number, storeId: string) => {
    setStagedPOs((prev) => prev.map((po, i) => (i === poIdx ? { ...po, store_id: storeId } : po)));
  };

  const updateStagedProduct = (poIdx: number, lineIdx: number, productId: string) => {
    setStagedPOs((prev) =>
      prev.map((po, i) =>
        i === poIdx
          ? {
              ...po,
              lines: po.lines.map((ln, j) => (j === lineIdx ? { ...ln, product_id: productId } : ln)),
            }
          : po
      )
    );
  };

  const handleCommit = async () => {
    if (!stagedPOs.length) return;
    const incomplete = stagedPOs.find((p) => !p.store_id || p.lines.some((l) => !l.product_id));
    if (incomplete) {
      alert('กรุณาจับคู่ร้านค้าและสินค้าให้ครบทุกรายการก่อนบันทึก');
      return;
    }

    setSaving(true);
    try {
      // 1. จำชื่อร้านใหม่ลง store_aliases
      for (const po of stagedPOs) {
        const norm = normText(po.rawStoreName);
        if (norm) {
          await supabase.from('store_aliases').upsert(
            { alias_norm: norm, alias_display: po.rawStoreName, store_id: po.store_id },
            { onConflict: 'alias_norm' }
          );
        }
      }

      // 2. สร้าง import_batches
      const totalLines = stagedPOs.reduce((sum, p) => sum + p.lines.length, 0);
      const { data: batch, error: bErr } = await supabase
        .from('import_batches')
        .insert({
          source: 'excel_smartsales',
          file_name: fileName,
          po_count: stagedPOs.length,
          line_count: totalLines,
        })
        .select()
        .single();
      if (bErr) throw bErr;

      // 3. บันทึก purchase_orders และ po_lines
      for (const po of stagedPOs) {
        const { data: createdPO, error: poErr } = await supabase
          .from('purchase_orders')
          .insert({
            source: 'excel_smartsales',
            source_ref: po.source_ref,
            store_id: po.store_id,
            customer_name_raw: po.rawStoreName,
            order_date: today,
            delivery_date: deliveryDate,
            status: 'open',
            import_batch_id: batch.id,
          })
          .select()
          .single();
        if (poErr) throw poErr;

        const lineRows = po.lines.map((l) => ({
          purchase_order_id: createdPO.id,
          product_id: l.product_id,
          qty: l.qty,
          unit_raw: l.unit_raw || null,
          is_free: l.is_free,
          raw: l.raw,
        }));
        const { error: lErr } = await supabase.from('po_lines').insert(lineRows);
        if (lErr) throw lErr;
      }

      setStagedPOs([]);
      setFileName('');
      await onRefresh();
      onImportedGoDispatch(deliveryDate);
    } catch (err: unknown) {
      alert('เกิดข้อผิดพลาด: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePO = async (poId: string) => {
    await supabase.from('po_lines').delete().eq('purchase_order_id', poId);
    await supabase.from('purchase_orders').delete().eq('id', poId);
    await onRefresh();
  };

  const storeMap = new Map(stores.map((s) => [s.id, s]));
  const prodMap = new Map(products.map((p) => [p.id, p]));

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div>
          <h2 className="text-base font-bold">นำเข้าใบสั่งซื้อ (Excel / SmartSales)</h2>
          <p className="text-xs text-slate-500">เลือกไฟล์ Excel → จับคู่ร้าน/สินค้า → เลือกวันส่ง → ระบบจะพาไปหน้าจัดรถรวมทุกสายทันที</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label className="block text-[11px] text-slate-500 mb-0.5">วันที่จัดส่ง</label>
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="border rounded-lg px-2.5 py-1.5 text-xs bg-white"
            />
          </div>
          <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-semibold">
            เลือกไฟล์ Excel (.xlsx)
            <input type="file" accept=".xlsx,.xls" onChange={handleFileChange} className="hidden" />
          </label>
        </div>
      </div>

      {/* กล่องพรีวิวและจับคู่ก่อนยืนยัน */}
      {stagedPOs.length > 0 && (
        <div className="space-y-3 bg-amber-50/70 border border-amber-200 rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-amber-900">
                ตรวจสอบการจับคู่: {fileName} ({stagedPOs.length} ใบสั่งซื้อ)
              </div>
              <div className="text-xs text-amber-700">หากเลือกร้านค้าให้รายการที่ยังไม่รู้จัก ระบบจะจำชื่อร้านลงฐานข้อมูลให้อัตโนมัติ</div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setStagedPOs([])} className="px-3 py-1.5 rounded-lg bg-white border text-xs">
                ยกเลิก
              </button>
              <button
                disabled={saving}
                onClick={handleCommit}
                className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold disabled:opacity-50"
              >
                {saving ? 'กำลังบันทึก...' : 'ยืนยันนำเข้า & ไปจัดรถ'}
              </button>
            </div>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {stagedPOs.map((po, pIdx) => (
              <div
                key={pIdx}
                className={`bg-white border rounded-xl p-3 text-xs space-y-2 ${
                  !po.store_id ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold">PO: {po.source_ref}</span> • ชื่อในไฟล์:{' '}
                    <span className="underline">{po.rawStoreName}</span>
                  </div>
                  <select
                    value={po.store_id}
                    onChange={(e) => updateStagedStore(pIdx, e.target.value)}
                    className={`border rounded-lg px-2 py-1 text-xs ${!po.store_id ? 'border-rose-500 bg-rose-50' : ''}`}
                  >
                    <option value="">-- เลือกร้านค้าในระบบ --</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code || s.id} - {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pl-3 border-l-2 space-y-1">
                  {po.lines.map((ln, lIdx) => (
                    <div key={lIdx} className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {ln.rawSku} {ln.rawProdName} × <b>{ln.qty}</b> {ln.is_free ? '(ของแถม)' : ''}
                      </span>
                      {ln.product_id ? (
                        <span className="text-emerald-700">✓ จับคู่สินค้าแล้ว</span>
                      ) : (
                        <select
                          value={ln.product_id}
                          onChange={(e) => updateStagedProduct(pIdx, lIdx, e.target.value)}
                          className="border border-rose-400 rounded px-2 py-0.5 text-xs"
                        >
                          <option value="">-- เลือกสินค้า --</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.sku || p.id} - {p.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ตาราง PO ที่รอจัดรถ */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold">ใบสั่งซื้อที่รอจัดรถ ({openPOs.length} ใบ)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600">
                <th className="p-2.5">วันส่ง</th>
                <th className="p-2.5">เลขที่อ้างอิง</th>
                <th className="p-2.5">ร้านค้า</th>
                <th className="p-2.5 text-right">รายการ</th>
                <th className="p-2.5 text-right">น้ำหนักรวม (กก.)</th>
                <th className="p-2.5 text-center">ลบ</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {openPOs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-400">
                    ยังไม่มีใบสั่งซื้อที่รอจัดรถ
                  </td>
                </tr>
              ) : (
                openPOs.map((po) => {
                  const st = storeMap.get(po.store_id);
                  const lines = poLines.filter((l) => l.purchase_order_id === po.id);
                  const kg = lines.reduce(
                    (s, l) => s + (Number(prodMap.get(l.product_id)?.weight_kg) || 0) * Number(l.qty),
                    0
                  );
                  return (
                    <tr key={po.id}>
                      <td className="p-2.5">{po.delivery_date || '-'}</td>
                      <td className="p-2.5 font-mono">{po.source_ref || '-'}</td>
                      <td className="p-2.5 font-medium">{st?.name || po.customer_name_raw || po.store_id}</td>
                      <td className="p-2.5 text-right">{lines.length}</td>
                      <td className="p-2.5 text-right font-semibold">{kg.toFixed(2)}</td>
                      <td className="p-2.5 text-center">
                        <button onClick={() => handleDeletePO(po.id)} className="text-rose-600 hover:underline">
                          ลบ
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};