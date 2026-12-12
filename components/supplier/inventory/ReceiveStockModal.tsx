import React, { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { supplierStockAPI, toast, type SupplierStockRow, type SupplierSource } from '../../../services';
import Modal from './Modal';

/**
 * Goods in.
 *
 * A batch number and expiry are OPTIONAL per line and prompted for anyway,
 * because for the half of an agrovet's shelf that expires — vaccines,
 * agrochemicals, medicated feed — a receipt without them is a recall you cannot
 * action later.
 */

interface Line {
  supplierProductId: string;
  quantity: string;
  costPrice: string;
  batchNumber: string;
  expiryDate: string;
}

const blank = (): Line => ({ supplierProductId: '', quantity: '', costPrice: '', batchNumber: '', expiryDate: '' });

const ReceiveStockModal: React.FC<{
  branchId: string;
  products: SupplierStockRow[];
  sources: SupplierSource[];
  /** Opened from a low-stock row: that product is pre-picked, with its last cost. */
  presetProductId?: string | null;
  currency?: string;
  onClose: () => void;
  onDone: () => void;
}> = ({ branchId, products, sources, presetProductId, currency = 'KES', onClose, onDone }) => {
  const [lines, setLines] = useState<Line[]>(() => {
    const p = presetProductId ? products.find((x) => x.id === presetProductId) : null;
    return [p ? { ...blank(), supplierProductId: p.id, costPrice: p.costPrice ? String(p.costPrice) : '' } : blank()];
  });
  // Purchase or not: when it is an expense the amount paid leaves the wallet; when it is not, only the stock value is recorded (paid = 0).
  const [asExpense, setAsExpense] = useState(false);
  const [paid, setPaid] = useState('');
  const [paidTouched, setPaidTouched] = useState(false);
  const [sourceId, setSourceId] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (i: number, patch: Partial<Line>) =>
    setLines((prev) => prev.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  const value = lines.reduce((n, l) => n + (Number(l.quantity) || 0) * (Number(l.costPrice) || 0), 0);
  const fmtMoney = (n: number) => `${currency} ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  const paidNow = asExpense ? (paidTouched ? Number(paid) || 0 : value) : 0;

  const submit = async () => {
    const items = lines
      .filter((l) => l.supplierProductId && Number(l.quantity) > 0)
      .map((l) => ({
        supplierProductId: l.supplierProductId,
        quantity: Number(l.quantity),
        costPrice: l.costPrice ? Number(l.costPrice) : undefined,
        batchNumber: l.batchNumber.trim() || undefined,
        expiryDate: l.expiryDate || undefined,
      }));
    if (!items.length) return toast.error('Add at least one line with a quantity');
    if (asExpense && paidNow > value + 0.005 && value > 0) return toast.error('The amount paid is more than the stock is worth');

    setBusy(true);
    try {
      await supplierStockAPI.receive({ branchId, sourceId: sourceId || undefined, notes: notes.trim() || undefined, items, recordExpense: asExpense, paidAmount: asExpense ? paidNow : 0 });
      toast.success(`Received ${items.length} line${items.length === 1 ? '' : 's'}`);
      onDone();
    } catch (e: any) {
      toast.error(e?.message || 'Could not receive that stock');
      setBusy(false);
    }
  };

  return (
    <Modal title="Receive stock" onClose={onClose} wide>
      <label className="sup-label">Received from</label>
      <select value={sourceId} onChange={(e) => setSourceId(e.target.value)} className="sup-input mb-3">
        <option value="">Not recorded</option>
        {sources.map((s) => (
          <option key={s.id} value={s.id}>{s.name} · {s.type.toLowerCase()}</option>
        ))}
      </select>

      <div className="space-y-2.5">
        {lines.map((l, i) => (
          <div key={i} className="border border-slate-200 dark:border-zinc-800 rounded-xl p-3 space-y-2">
            <div className="flex gap-2">
              <select
                value={l.supplierProductId}
                onChange={(e) => set(i, { supplierProductId: e.target.value })}
                className="sup-input flex-1"
              >
                <option value="">Choose a product…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                ))}
              </select>
              {lines.length > 1 && (
                <button
                  onClick={() => setLines((prev) => prev.filter((_, j) => j !== i))}
                  className="px-2 text-slate-400 hover:text-red-500"
                  aria-label="Remove line"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input value={l.quantity} onChange={(e) => set(i, { quantity: e.target.value })}
                     inputMode="decimal" placeholder="Quantity" className="sup-input" />
              <input value={l.costPrice} onChange={(e) => set(i, { costPrice: e.target.value })}
                     inputMode="decimal" placeholder="Unit cost" className="sup-input" />
              <input value={l.batchNumber} onChange={(e) => set(i, { batchNumber: e.target.value })}
                     placeholder="Batch no." className="sup-input" />
              <input value={l.expiryDate} onChange={(e) => set(i, { expiryDate: e.target.value })}
                     type="date" placeholder="Expiry" className="sup-input" />
            </div>
          </div>
        ))}
      </div>

      <button onClick={() => setLines((p) => [...p, blank()])} className="sup-btn-ghost mt-2.5">
        <Plus size={14} /> Add another line
      </button>

      <div className="mt-4 rounded-xl border border-slate-200 dark:border-zinc-800 p-3 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-500">Stock value (qty × unit cost)</span>
          <span className="font-black tabular-nums text-pine dark:text-zinc-100">{fmtMoney(value)}</span>
        </div>
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input type="checkbox" checked={asExpense} onChange={(e) => setAsExpense(e.target.checked)} className="mt-0.5 accent-emerald-600" />
          <span className="text-xs">
            <span className="font-black text-pine dark:text-zinc-100">Record as an expense</span>
            <span className="block text-slate-400 font-semibold">Ticked: the amount paid is taken from your wallet and counted as a purchase expense. Unticked: only the stock value is recorded, paid = {fmtMoney(0)}.</span>
          </span>
        </label>
        {asExpense && (
          <div>
            <label className="sup-label">Amount paid ({currency})</label>
            <input
              value={paidTouched ? paid : value ? String(value) : ''}
              onChange={(e) => { setPaidTouched(true); setPaid(e.target.value); }}
              inputMode="decimal" className="sup-input" placeholder="0"
            />
            <p className="text-[10px] font-semibold text-slate-400 mt-1">{paidNow >= value && value > 0 ? 'Paid in full.' : value > 0 ? `${fmtMoney(Math.max(0, value - paidNow))} still owed.` : ''}</p>
          </div>
        )}
      </div>

      <label className="sup-label mt-3">Note (optional)</label>
      <input value={notes} onChange={(e) => setNotes(e.target.value)}
             placeholder="Delivery note number, driver…" className="sup-input" />

      <div className="flex gap-2 mt-5">
        <button onClick={onClose} className="sup-btn-ghost flex-1">Cancel</button>
        <button onClick={submit} disabled={busy} className="sup-btn flex-1">
          {busy ? 'Receiving…' : 'Receive'}
        </button>
      </div>
    </Modal>
  );
};

export default ReceiveStockModal;
