import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { stockMovementsAPI, toast } from '../../../services';
import { walletAPI } from '../../../services/modules/wallet.api';
import type { InventoryItem } from '../../../types';
import Modal from '../../supplier/inventory/Modal';

/**
 * Goods in — the clinic twin of the supplier's ReceiveStockModal (same layout,
 * same "Record as an expense" block), keeping what a clinic needs on top: the
 * sale price and receiving by the box/bottle/vial with units per container.
 *
 * Expense ticked: the amount paid leaves the clinic wallet and shows as a stock
 * purchase expense. Unticked: only the stock value is recorded, paid = 0.
 * The wallet is checked here AND by the server before any stock moves.
 */

const CONTAINERS: { value: string; label: string; per?: number }[] = [
  { value: 'pack', label: 'Pack' }, { value: 'box', label: 'Box' }, { value: 'carton', label: 'Carton' },
  { value: 'case', label: 'Case' }, { value: 'crate', label: 'Crate' }, { value: 'dozen', label: 'Dozen', per: 12 },
  { value: 'bag', label: 'Bag' }, { value: 'sack', label: 'Sack' }, { value: 'tray', label: 'Tray' },
  { value: 'bottle', label: 'Bottle' }, { value: 'vial', label: 'Vial' }, { value: 'strip', label: 'Strip' },
  { value: 'blister', label: 'Blister' }, { value: 'roll', label: 'Roll' }, { value: 'tin', label: 'Tin' },
  { value: 'jar', label: 'Jar' }, { value: 'tube', label: 'Tube' }, { value: 'sachet', label: 'Sachet' },
  { value: 'bucket', label: 'Bucket' }, { value: 'drum', label: 'Drum' },
];

interface Line {
  itemId: string;
  quantity: string;
  mode: string; // 'unit' or a container value
  packSize: string;
  costPrice: string;
  sellingPrice: string;
  batchNumber: string;
  expiryDate: string;
}
const blank = (): Line => ({ itemId: '', quantity: '', mode: 'unit', packSize: '', costPrice: '', sellingPrice: '', batchNumber: '', expiryDate: '' });

const ClinicReceiveStockModal: React.FC<{
  clinicId: number | string;
  items: InventoryItem[];
  /** Opened from a row's Restock button: that product is pre-picked, with its last prices. */
  presetItemId?: string | number | null;
  currency?: string;
  onClose: () => void;
  onDone: () => void;
}> = ({ clinicId, items, presetItemId, currency = 'KES', onClose, onDone }) => {
  const fill = (id: string, l: Line): Line => {
    const it = items.find((x) => String(x.id) === id);
    return it
      ? { ...l, itemId: id, costPrice: it.costPrice ? String(it.costPrice) : '', sellingPrice: it.price ? String(it.price) : '', packSize: (it as any).packSize ? String((it as any).packSize) : l.packSize }
      : { ...l, itemId: id };
  };
  const [lines, setLines] = useState<Line[]>(() => [presetItemId != null ? fill(String(presetItemId), blank()) : blank()]);
  const [asExpense, setAsExpense] = useState(false);
  const [paid, setPaid] = useState('');
  const [paidTouched, setPaidTouched] = useState(false);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);

  // The wallet balance, so a short wallet is refused before anything is sent.
  useEffect(() => {
    if (!asExpense || balance != null) return;
    walletAPI.ensure('CLINIC', String(clinicId))
      .then((r) => setBalance(Number((r?.data as any)?.wallet?.balance ?? 0)))
      .catch(() => setBalance(null));
  }, [asExpense, balance, clinicId]);

  const set = (i: number, patch: Partial<Line>) => setLines((prev) => prev.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const unitsOf = (l: Line) => {
    const q = Number(l.quantity) || 0;
    if (l.mode === 'unit') return q;
    const per = Number(l.packSize) || 0;
    return per > 0 ? q * per : 0;
  };
  const value = lines.reduce((n, l) => n + unitsOf(l) * (Number(l.costPrice) || 0), 0);
  const fmt = (n: number) => `${currency} ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  const paidNow = asExpense ? (paidTouched ? Number(paid) || 0 : value) : 0;
  const short = asExpense && balance != null && paidNow > balance + 0.005;

  const submit = async () => {
    const used = lines.filter((l) => l.itemId && Number(l.quantity) > 0);
    if (!used.length) return toast.error('Add at least one line with a quantity');
    for (const l of used) {
      if (l.mode !== 'unit' && !(Number(l.packSize) > 0)) return toast.error('Enter the units per container');
    }
    if (asExpense && paidNow > value + 0.005 && value > 0) return toast.error('The amount paid is more than the stock is worth');
    if (short) return toast.error(`Your wallet has ${fmt(balance!)}, but this payment is ${fmt(paidNow)}. Lower the amount paid, or untick "Record as an expense".`);

    setBusy(true);
    try {
      await stockMovementsAPI.receive({
        items: used.map((l) => ({
          inventoryItemId: l.itemId,
          quantity: unitsOf(l),
          costPrice: l.costPrice !== '' ? Number(l.costPrice) : undefined,
          sellingPrice: l.sellingPrice !== '' ? Number(l.sellingPrice) : undefined,
          batchNumber: l.batchNumber.trim() || undefined,
          expiryDate: l.expiryDate || undefined,
        })),
        notes: notes.trim() || undefined,
        recordExpense: asExpense,
        paidAmount: asExpense ? paidNow : 0,
      });
      toast.success(`Received ${used.length} line${used.length === 1 ? '' : 's'}`);
      onDone();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || e?.message || 'Could not receive that stock');
      setBusy(false);
    }
  };

  return (
    <Modal title="Receive stock" onClose={onClose} wide>
      <div className="space-y-2.5">
        {lines.map((l, i) => {
          const it = items.find((x) => String(x.id) === l.itemId);
          const unit = it?.unit?.toLowerCase() || 'unit';
          const total = unitsOf(l);
          return (
            <div key={i} className="border border-slate-200 dark:border-zinc-800 rounded-xl p-3 space-y-2">
              <div className="flex gap-2">
                <select value={l.itemId} onChange={(e) => set(i, fill(e.target.value, l))} className="sup-input flex-1">
                  <option value="">Choose a product…</option>
                  {items.map((p) => <option key={p.id} value={String(p.id)}>{p.name} ({p.sku})</option>)}
                </select>
                {lines.length > 1 && (
                  <button onClick={() => setLines((prev) => prev.filter((_, j) => j !== i))} className="px-2 text-slate-400 hover:text-red-500" aria-label="Remove line">
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input value={l.quantity} onChange={(e) => set(i, { quantity: e.target.value })} inputMode="decimal" placeholder="Quantity" className="sup-input" />
                <select
                  value={l.mode}
                  onChange={(e) => {
                    const def = CONTAINERS.find((c) => c.value === e.target.value)?.per;
                    set(i, { mode: e.target.value, ...(def != null ? { packSize: String(def) } : {}) });
                  }}
                  className="sup-input"
                  title="Received as"
                >
                  <option value="unit">{it ? `${unit} (single)` : 'Single units'}</option>
                  {CONTAINERS.map((c) => <option key={c.value} value={c.value}>{c.label}s</option>)}
                </select>
                {l.mode !== 'unit' ? (
                  <input value={l.packSize} onChange={(e) => set(i, { packSize: e.target.value })} inputMode="decimal" placeholder={`${unit} per ${l.mode}`} className="sup-input col-span-2" />
                ) : <span className="hidden sm:block col-span-2" />}
                <input value={l.costPrice} onChange={(e) => set(i, { costPrice: e.target.value })} inputMode="decimal" placeholder={`Unit cost / ${unit}`} className="sup-input" />
                <input value={l.sellingPrice} onChange={(e) => set(i, { sellingPrice: e.target.value })} inputMode="decimal" placeholder={`Sale price / ${unit}`} className="sup-input" />
                <input value={l.batchNumber} onChange={(e) => set(i, { batchNumber: e.target.value })} placeholder="Batch no." className="sup-input" />
                <input value={l.expiryDate} onChange={(e) => set(i, { expiryDate: e.target.value })} type="date" className="sup-input" />
              </div>
              {l.mode !== 'unit' && total > 0 && <p className="text-[10px] font-black text-seafoam">= {total} {unit} added to stock</p>}
            </div>
          );
        })}
      </div>

      <button onClick={() => setLines((p) => [...p, blank()])} className="sup-btn-ghost mt-2.5"><Plus size={14} /> Add another line</button>

      <div className="mt-4 rounded-xl border border-slate-200 dark:border-zinc-800 p-3 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-500">Stock value (qty × unit cost)</span>
          <span className="font-black tabular-nums text-pine dark:text-zinc-100">{fmt(value)}</span>
        </div>
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input type="checkbox" checked={asExpense} onChange={(e) => setAsExpense(e.target.checked)} className="mt-0.5 accent-emerald-600" />
          <span className="text-xs">
            <span className="font-black text-pine dark:text-zinc-100">Record as an expense</span>
            <span className="block text-slate-400 font-semibold">Ticked: the amount paid is taken from your wallet and counted as a purchase expense. Unticked: only the stock value is recorded, paid = {fmt(0)}.</span>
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
            <p className={`text-[10px] font-semibold mt-1 ${short ? 'text-red-500' : 'text-slate-400'}`}>
              {short
                ? `Your wallet has ${fmt(balance!)} — not enough for this payment.`
                : [balance != null ? `Wallet balance ${fmt(balance)}.` : '', paidNow >= value && value > 0 ? 'Paid in full.' : value > 0 ? `${fmt(Math.max(0, value - paidNow))} still owed.` : ''].filter(Boolean).join(' ')}
            </p>
          </div>
        )}
      </div>

      <label className="sup-label mt-3">Note (optional)</label>
      <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery note number, driver…" className="sup-input" />

      <div className="flex gap-2 mt-5">
        <button onClick={onClose} className="sup-btn-ghost flex-1">Cancel</button>
        <button onClick={submit} disabled={busy || short} className="sup-btn flex-1">{busy ? 'Receiving…' : 'Receive'}</button>
      </div>
    </Modal>
  );
};

export default ClinicReceiveStockModal;
