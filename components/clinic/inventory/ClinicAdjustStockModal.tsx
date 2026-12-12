import React, { useState } from 'react';
import { stockMovementsAPI, toast } from '../../../services';
import type { InventoryItem } from '../../../types';
import Modal from '../../supplier/inventory/Modal';

/**
 * Correcting a count — the clinic twin of the supplier's AdjustStockModal.
 * The reason CODE is a real movement type (damage, expiry and a plain miscount
 * are different business events), the note is kept on the ledger beside it.
 */
const REASONS: { type: 'DAMAGED' | 'EXPIRED' | 'RETURNED' | 'ADJUSTED'; label: string; hint: string; sign: -1 | 0 }[] = [
  { type: 'DAMAGED', label: 'Damaged', hint: 'Broken, spoiled, water damage', sign: -1 },
  { type: 'EXPIRED', label: 'Expired', hint: 'Past its date, taken off the shelf', sign: -1 },
  { type: 'RETURNED', label: 'Returned to supplier', hint: 'Sent back upstream', sign: -1 },
  { type: 'ADJUSTED', label: 'Miscount', hint: 'The shelf and the system disagree', sign: 0 },
];

const ClinicAdjustStockModal: React.FC<{ item: InventoryItem; onClose: () => void; onDone: () => void }> = ({ item, onClose, onDone }) => {
  const [type, setType] = useState<typeof REASONS[number]['type']>('DAMAGED');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const chosen = REASONS.find((r) => r.type === type)!;
  const n = Number(amount) || 0;
  const delta = chosen.sign === -1 ? -Math.abs(n) : n;
  const after = Number(item.quantity) + delta;
  const unit = (item.unit || '').toLowerCase();

  const submit = async () => {
    if (!n) return toast.error('How many?');
    if (!reason.trim()) return toast.error('Say what happened');
    setBusy(true);
    try {
      await stockMovementsAPI.create({ inventoryItemId: String(item.id), movementType: type, quantity: delta, notes: reason.trim() } as any);
      toast.success('Stock adjusted');
      onDone();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || e?.message || 'Could not adjust that stock');
      setBusy(false);
    }
  };

  return (
    <Modal title={`Adjust — ${item.name}`} onClose={onClose}>
      <p className="text-[11px] font-bold text-slate-400 mb-3">{item.quantity} {unit} on the shelf now</p>

      <label className="sup-label">What happened</label>
      <div className="grid grid-cols-2 gap-2">
        {REASONS.map((r) => (
          <button key={r.type} onClick={() => setType(r.type)}
            className={`text-left p-2.5 rounded-xl border transition-all ${type === r.type ? 'border-seafoam bg-seafoam/5' : 'border-slate-200 dark:border-zinc-800 hover:border-slate-300'}`}>
            <p className="text-[11px] font-black text-pine dark:text-zinc-100">{r.label}</p>
            <p className="text-[9px] text-slate-400 font-semibold leading-tight mt-0.5">{r.hint}</p>
          </button>
        ))}
      </div>

      <label className="sup-label mt-3">{chosen.sign === -1 ? 'How many to remove' : 'Change (use − to reduce)'}</label>
      <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="0" className="sup-input" />
      {!!n && (
        <p className={`text-[11px] font-bold mt-1 ${after < 0 ? 'text-red-500' : 'text-slate-400'}`}>
          {after < 0 ? `That would take the shelf below zero (${after})` : `${item.quantity} → ${after} ${unit}`}
        </p>
      )}

      <label className="sup-label mt-3">Reason</label>
      <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. two vials broke in the fridge" className="sup-input" />
      <p className="text-[10px] text-slate-400 mt-1">Kept on the ledger against this change. An unexplained adjustment is the one that starts an argument at stock take.</p>

      <div className="flex gap-2 mt-5">
        <button onClick={onClose} className="sup-btn-ghost flex-1">Cancel</button>
        <button onClick={submit} disabled={busy || after < 0} className="sup-btn flex-1">{busy ? 'Saving…' : 'Adjust stock'}</button>
      </div>
    </Modal>
  );
};

export default ClinicAdjustStockModal;
