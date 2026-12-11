/**
 * "What did they eat?" — a search into the clinic's consumables (user,
 * 2026-12-11: "let be the search into consumables, and if not in it user can
 * type it and type the prices or state if owner brought it").
 *
 * - Pick a stocked item: it is logged against the stay at the record's time
 *   (stock goes down, the price goes on the bill) and written into the notes.
 * - Not in the list: type it, then say WHO supplied it:
 *     · the owner brought it → written down, no charge;
 *     · the clinic provided it → a price is required, and it goes on the bill
 *       as a "Meals & food" line.
 *
 * Both write straight to the visit, like the "Items used" search below it, so
 * nothing waits on "Save care record".
 */
import React from 'react';
import { Search, Plus, X, Loader2, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import { useData } from '../../../contexts/DataContext';
import { consumablesAPI, visitsAPI } from '../../../services';
import QtyUnitControl, { sellUnitOf, defaultSellQty } from './QtyUnitControl';

interface Props {
  /** The stay's visit. Without it only plain notes are possible. */
  appointmentId?: string | number | null;
  /** ISO time of the record being written, so the item lands on the right day. */
  recordedAt?: string | null;
  value: string;
  onChange: (v: string) => void;
  /** Called after an item or a charge was written to the visit. */
  onLogged?: () => void;
  currency?: string;
}

const isFood = (i: any) => /food|diet|kibble|feed|nutri|meat|beef|chicken|fish|lamb|treat|biscuit|milk|formula|pellet|mash|hay/i
  .test(`${i?.category ?? ''} ${i?.name ?? ''}`);

const input = 'w-full px-3 py-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg text-sm text-pine dark:text-zinc-100';
const label = 'block text-[12px] font-semibold text-slate-600 dark:text-zinc-300 mb-1';

const FoodEatenField: React.FC<Props> = ({ appointmentId, recordedAt, value, onChange, onLogged, currency = 'KES' }) => {
  const { inventory, ensureInventory } = useData() as any;
  React.useEffect(() => { ensureInventory?.(); }, [ensureInventory]);

  const canCharge = appointmentId != null && appointmentId !== '';
  const [q, setQ] = React.useState('');
  const [picked, setPicked] = React.useState<any | null>(null);
  const [qty, setQty] = React.useState(1);
  const [manual, setManual] = React.useState<null | { name: string; owner: boolean; price: string }>(null);
  const [busy, setBusy] = React.useState(false);

  const append = (line: string) => onChange(value.trim() ? `${value.trim()}; ${line}` : line);

  const matches = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (needle.length < 2) return [] as any[];
    const hits = (inventory || []).filter((i: any) => `${i.name} ${i.sku ?? ''} ${i.category ?? ''}`.toLowerCase().includes(needle));
    return [...hits].sort((a: any, b: any) => Number(isFood(b)) - Number(isFood(a))).slice(0, 6);
  }, [inventory, q]);

  const choose = (i: any) => { setPicked(i); setQty(defaultSellQty(i)); setQ(''); };

  const addItem = async () => {
    if (!picked || !canCharge) return;
    setBusy(true);
    try {
      const billable = picked.billable !== false;
      const res = await consumablesAPI.log(appointmentId!, {
        inventoryItemId: picked.id, quantity: qty, billable,
        unitPrice: billable ? Number(picked.price) || 0 : undefined,
        recordedAt: recordedAt || undefined,
      });
      if (res.success) {
        const total = billable ? (Number(picked.price) || 0) * qty : 0;
        append(`${picked.name} × ${qty} ${sellUnitOf(picked)}`);
        toast.success(`${picked.name} added${total ? ` · ${currency} ${total.toLocaleString()}` : ''}`);
        setPicked(null); onLogged?.();
      }
    } catch (e: any) { toast.error(e?.response?.data?.message || e?.message || 'Could not add the food'); }
    finally { setBusy(false); }
  };

  const addManual = async () => {
    if (!manual) return;
    const name = manual.name.trim();
    if (!name) { toast.error('Type what they ate'); return; }
    if (manual.owner) { append(`${name} (owner's food)`); setManual(null); setQ(''); return; }
    const price = Number(manual.price);
    if (!canCharge) { toast.error('This stay has no bill to charge it to'); return; }
    if (!Number.isFinite(price) || price <= 0) { toast.error('Enter the price you are charging, or choose "Owner brought it"'); return; }
    setBusy(true);
    try {
      // Its own category: "Food Program" is the stay's running food line, which
      // is re-priced from the plan and must never be reused for a one-off meal.
      await visitsAPI.addTask(Number(appointmentId), { name: `Food — ${name}`, category: 'Meals & food', price, status: 'PENDING' } as any);
      append(`${name} (clinic food, ${currency} ${price.toLocaleString()})`);
      toast.success(`${name} added · ${currency} ${price.toLocaleString()}`);
      setManual(null); setQ(''); onLogged?.();
    } catch (e: any) { toast.error(e?.response?.data?.message || e?.message || 'Could not add the food'); }
    finally { setBusy(false); }
  };

  return (
    <div>
      <span className={label}>What did they eat?</span>

      {!picked && !manual && (
        <>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className={`${input} pl-9`} value={q} onChange={e => setQ(e.target.value)}
              placeholder={canCharge ? 'Search food in stock, or type what they ate' : 'Type what they ate'} />
          </div>
          {q.trim().length >= 2 && (
            <div className="mt-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
              {canCharge && matches.map((i: any) => (
                <button key={i.id} type="button" onClick={() => choose(i)}
                  className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-seafoam/10 border-b border-slate-100 dark:border-zinc-800 last:border-b-0">
                  <Package size={13} className="text-seafoam shrink-0" />
                  <span className="min-w-0 flex-1 text-[13px] font-semibold text-pine dark:text-zinc-100 truncate">{i.name}</span>
                  <span className="shrink-0 text-[11px] text-slate-500 dark:text-zinc-400">{currency} {(Number(i.price) || 0).toLocaleString()} per {sellUnitOf(i)}</span>
                </button>
              ))}
              {canCharge && matches.length === 0 && <p className="px-3 py-2 text-[12px] text-slate-400">Nothing in stock matches “{q.trim()}”.</p>}
              <button type="button" onClick={() => setManual({ name: q.trim(), owner: true, price: '' })}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-left bg-amber-50/70 dark:bg-amber-950/20 hover:bg-amber-100/70 text-[13px] font-semibold text-amber-800 dark:text-amber-300">
                <Plus size={14} /> {canCharge ? `Not in the list? Add “${q.trim()}” by hand` : `Write “${q.trim()}” on the record`}
              </button>
            </div>
          )}
        </>
      )}

      {picked && (
        <div className="rounded-xl border border-seafoam/40 bg-seafoam/[0.05] p-3 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-semibold text-pine dark:text-zinc-100">{picked.name}
              <span className="font-normal text-slate-500"> · {currency} {(Number(picked.price) || 0).toLocaleString()} per {sellUnitOf(picked)} · {Number(picked.quantity)} {picked.unit} in stock</span></p>
            <button type="button" onClick={() => setPicked(null)} aria-label="Cancel" className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[12px] font-semibold text-slate-600 dark:text-zinc-300">How much?</span>
            <QtyUnitControl item={picked} value={qty} onChange={setQty} />
            <span className="text-[13px] font-semibold text-pine dark:text-zinc-100">
              {picked.billable === false ? 'No charge' : `${currency} ${((Number(picked.price) || 0) * qty).toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
            </span>
          </div>
          <button type="button" onClick={addItem} disabled={busy || qty <= 0}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-seafoam text-white text-[13px] font-semibold hover:bg-pine disabled:opacity-50 active:scale-[0.98] transition">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Add to this record
          </button>
        </div>
      )}

      {manual && (
        <div className="rounded-xl border border-amber-300/70 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/10 p-3 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-semibold text-pine dark:text-zinc-100">Food that is not in the stock list</p>
            <button type="button" onClick={() => setManual(null)} aria-label="Cancel" className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
          </div>
          <label className="block">
            <span className={label}>What did they eat?</span>
            <input className={input} value={manual.name} onChange={e => setManual({ ...manual, name: e.target.value })} autoFocus />
          </label>
          <div>
            <span className={label}>Who supplied it?</span>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setManual({ ...manual, owner: true })}
                className={`h-10 px-4 rounded-xl border text-[13px] font-semibold transition ${manual.owner ? 'bg-seafoam text-white border-seafoam' : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700'}`}>
                Owner brought it · no charge
              </button>
              {canCharge && (
                <button type="button" onClick={() => setManual({ ...manual, owner: false })}
                  className={`h-10 px-4 rounded-xl border text-[13px] font-semibold transition ${!manual.owner ? 'bg-seafoam text-white border-seafoam' : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700'}`}>
                  Clinic provided · charge for it
                </button>
              )}
            </div>
          </div>
          {!manual.owner && (
            <label className="block max-w-[220px]">
              <span className={label}>Price to charge ({currency})</span>
              <input className={input} type="number" min="0" step="0.01" inputMode="decimal" value={manual.price}
                onChange={e => setManual({ ...manual, price: e.target.value })} placeholder="e.g. 250" />
            </label>
          )}
          <button type="button" onClick={addManual} disabled={busy}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-seafoam text-white text-[13px] font-semibold hover:bg-pine disabled:opacity-50 active:scale-[0.98] transition">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            {manual.owner ? 'Add to this record' : 'Add and charge'}
          </button>
        </div>
      )}

      {value.trim() && (
        <label className="block mt-2">
          <span className="block text-[11px] text-slate-500 dark:text-zinc-400 mb-0.5">Written on the record (you can edit it)</span>
          <input className={input} value={value} onChange={e => onChange(e.target.value)} />
        </label>
      )}
    </div>
  );
};

export default FoodEatenField;
