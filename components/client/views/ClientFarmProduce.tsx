import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Trash2, Pencil, Boxes, ChevronDown } from 'lucide-react';
import CpPage from '../CpPage';
import FarmRangeBar, { rangeFor, rangeLabel, type FarmRange } from './FarmRangeBar';
import LoadingSpinner from '../../shared/common/LoadingSpinner';
import SearchableDropdown from '../../shared/common/SearchableDropdown';
import { clientPortalAPI, type ProduceItem, type ProduceMove, type PortalAnimalGroup } from '../../../services/modules/clientPortal.api';
import { toast } from '../../../services';
import { useActiveFarm, dayKey } from '../useActiveFarm';
import { trim } from './farmStock';
import { PRODUCE_UNITS, speciesConfig } from './farmSpecies';

const KES = (n: number) => `KES ${Math.round(n).toLocaleString()}`;
const KIND_LABEL: Record<string, string> = { PRODUCED: 'Produced', SOLD: 'Sold', LOST: 'Lost', ADJUST: 'Stock count' };
const KIND_TONE: Record<string, string> = { PRODUCED: 'bg-emerald-50 text-emerald-700', SOLD: 'bg-amber-50 text-amber-700', LOST: 'bg-rose-50 text-rose-700', ADJUST: 'bg-slate-100 text-slate-600' };
const guessKind = (n: string) => (/milk/i.test(n) ? 'MILK' : /egg/i.test(n) ? 'EGGS' : 'OTHER');

/**
 * Produce is a page of its own: your inventory (each item with a selling price, so stock on hand has a cash value),
 * and below it the records, as cards, with search, a date range and a type filter. "Add record" is how produce
 * comes in (produced) or goes out (sold, lost). A sale also lands in the farm's money-in.
 */
const ClientFarmProduce: React.FC = () => {
  const f = useActiveFarm();
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [range, setRange] = useState<FarmRange>(rangeFor('month'));
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('ALL');
  const [items, setItems] = useState<ProduceItem[]>([]);
  const [invValue, setInvValue] = useState(0);
  const [moves, setMoves] = useState<ProduceMove[]>([]);
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState<string | null>(null); // the kind being added
  const [editing, setEditing] = useState<ProduceItem | 'NEW' | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  useEffect(() => { if (sp.get('record')) { setRecording('PRODUCED'); setSp({}, { replace: true }); } }, [sp, setSp]);

  const load = useCallback(() => {
    if (!f.farmId) return;
    setLoading(true);
    Promise.all([
      clientPortalAPI.getProduceStock(f.farmId),
      clientPortalAPI.getProduceMoves(f.farmId, { from: range.from, to: range.to }),
    ]).then(([a, b]) => {
      if (a.success && a.data) { setItems(a.data.items); setInvValue(a.data.inventoryValue); }
      if (b.success && b.data) setMoves(b.data.moves);
    }).finally(() => setLoading(false));
  }, [f.farmId, range.from, range.to]);
  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => moves.filter((m) => (kind === 'ALL' || m.kind === kind) && (!q.trim() || `${m.itemName} ${m.buyer ?? ''} ${m.notes ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))), [moves, kind, q]);
  const soldTotal = shown.filter((m) => m.kind === 'SOLD').reduce((n, m) => n + m.amount, 0);

  if (f.loading) return <div className="cp-card px-5 py-12 text-center"><LoadingSpinner size="sm" /></div>;
  if (!f.farm) {
    return (
      <div className="cp-card px-5 py-12 text-center">
        <p className="text-sm font-bold">Add your farm first</p>
        <button className="cp-btn mt-3" onClick={() => navigate('/client/farm')}>Go to My Farm</button>
      </div>
    );
  }

  if (editing) return <ItemForm farmId={f.farmId} farmName={f.farm.name} item={editing === 'NEW' ? null : editing} onBack={() => setEditing(null)} onDone={() => { setEditing(null); load(); }} />;
  if (recording) return <MoveForm farmId={f.farmId} farmName={f.farm.name} items={items} initialKind={recording} onBack={() => setRecording(null)} onDone={() => { setRecording(null); load(); }} onNewItem={() => { setRecording(null); setEditing('NEW'); }} groups={f.groups} />;

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Produce</h1>
      {f.farms.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {f.farms.map((x) => (
            <button key={x.id} onClick={() => f.setFarmId(x.id)} className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest whitespace-nowrap ${x.id === f.farmId ? 'bg-pine text-white' : 'bg-white text-slate-500 border border-slate-200'}`}>{x.name}</button>
          ))}
        </div>
      )}

      {/* Inventory */}
      <div className="cp-card p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-widest cp-muted flex items-center gap-1.5"><Boxes className="w-3.5 h-3.5" /> Inventory</p>
            <p className="text-xl font-black tabular-nums mt-0.5">{KES(invValue)} <span className="text-[11px] font-semibold cp-muted">at your selling prices</span></p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={() => setEditing('NEW')} className="px-3 py-2 rounded-xl border text-[11px] font-black" style={{ borderColor: 'var(--cp-border)' }}>New item</button>
            <button type="button" onClick={() => setRecording('PRODUCED')} className="cp-btn !py-2 !px-3 text-[11px] inline-flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" /> Add record</button>
          </div>
        </div>
        {items.length === 0 ? (
          <p className="text-sm cp-muted mt-3">Add what you produce (milk, eggs, maize…) and the price you sell it at. Stock on hand then shows its cash value.</p>
        ) : (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {items.map((i) => (
              <div key={i.id} className="rounded-xl border p-3 flex items-center gap-3" style={{ borderColor: 'var(--cp-border)' }}>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-black truncate">{i.name}</p>
                  <p className="text-[11px] cp-muted tabular-nums">{trim(i.quantity)} {i.unit} · {KES(i.unitPrice)} each</p>
                </div>
                <p className="text-[13px] font-black tabular-nums shrink-0">{KES(i.value)}</p>
                <button type="button" aria-label={`Edit ${i.name}`} onClick={() => setEditing(i)} className="p-1.5 text-slate-400"><Pencil className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      <FarmRangeBar
        range={range} onRange={setRange} q={q} onQ={setQ} placeholder="Search produce or buyer"
        filters={[{ key: 'ALL', label: 'All' }, { key: 'PRODUCED', label: 'Produced' }, { key: 'SOLD', label: 'Sold' }, { key: 'LOST', label: 'Lost' }]}
        filter={kind} onFilter={setKind}
      />
      <div className="flex items-baseline justify-between px-1">
        <p className="text-[11px] font-black uppercase tracking-widest cp-muted">{rangeLabel(range)} · {shown.length} record{shown.length === 1 ? '' : 's'}</p>
        {soldTotal > 0 && <p className="text-[12px] font-black tabular-nums">Sold {KES(soldTotal)}</p>}
      </div>

      {loading && shown.length === 0 ? <div className="py-8 text-center"><LoadingSpinner size="sm" /></div> : shown.length === 0 ? (
        <div className="cp-card py-8 text-center">
          <p className="text-sm cp-muted">Nothing recorded in this period.</p>
          <button type="button" onClick={() => setRecording('PRODUCED')} className="cp-btn mt-3 !py-2 !px-4 text-[11px]">Add record</button>
        </div>
      ) : (
        <div className="space-y-2">
          {shown.map((m) => (
            <div key={m.id} className="cp-card">
              <div className="p-3.5 flex items-center gap-3 cursor-pointer" onClick={() => setOpenId(openId === m.id ? null : m.id)}>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${KIND_TONE[m.kind]}`}>{KIND_LABEL[m.kind]}</span>
                    <span className="text-[11px] cp-muted">{new Date(`${m.date}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
                  </div>
                  <p className="text-[13px] font-black truncate mt-1">{m.itemName}{m.buyer ? ` · ${m.buyer}` : ''}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[13px] font-black tabular-nums">{m.kind === 'PRODUCED' ? '+' : m.kind === 'ADJUST' ? '' : '−'}{trim(m.quantity)} {m.unit}</p>
                  {m.amount > 0 && <p className="text-[11px] cp-muted tabular-nums">{KES(m.amount)}</p>}
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${openId === m.id ? 'rotate-180' : ''}`} />
              </div>
              {openId === m.id && (
                <div className="px-3.5 pb-3.5 pt-0 text-[12px] space-y-1 border-t" style={{ borderColor: 'var(--cp-border)' }}>
                  <p className="pt-2.5"><span className="cp-muted">Date</span> · {new Date(`${m.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  {m.unitPrice > 0 && <p><span className="cp-muted">Price</span> · {KES(m.unitPrice)} per {m.unit}</p>}
                  {m.buyer && <p><span className="cp-muted">Sold to</span> · {m.buyer}</p>}
                  {m.notes && <p><span className="cp-muted">Notes</span> · {m.notes}</p>}
                  {m.kind !== 'ADJUST' && (
                    <button type="button" onClick={async () => { if (!window.confirm('Delete this record? Stock goes back as it was.')) return; const r = await clientPortalAPI.deleteProduceMove(f.farmId, m.id); if (r.success) { toast.success('Deleted'); load(); } }} className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-rose-500"><Trash2 className="w-3.5 h-3.5" /> Delete record</button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const ItemForm: React.FC<{ farmId: string; farmName: string; item: ProduceItem | null; onBack: () => void; onDone: () => void }> = ({ farmId, farmName, item, onBack, onDone }) => {
  const [name, setName] = useState(item?.name ?? '');
  const [unit, setUnit] = useState(item?.unit ?? 'litres');
  const [price, setPrice] = useState(item ? String(item.unitPrice) : '');
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!name.trim()) return toast.error('Name the produce');
    setSaving(true);
    try {
      const r = await clientPortalAPI.saveProduceItem(farmId, { name: name.trim(), unit, unitPrice: Number(price || 0), kind: guessKind(name) }, item?.id);
      if (r.success) { toast.success('Saved'); onDone(); }
    } finally { setSaving(false); }
  };
  return (
    <CpPage title={item ? 'Edit produce' : 'New produce'} subtitle={farmName} onBack={onBack}>
      <div className="cp-card p-4 sm:p-5 space-y-4">
        <label className="block"><span className="text-[11px] font-black uppercase tracking-widest cp-muted">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="cp-input w-full mt-1.5" placeholder="Milk, Eggs, Maize, Manure…" autoFocus /></label>
        <SearchableDropdown label="Sold by the" options={PRODUCE_UNITS} value={unit} onChange={setUnit} allowCreate createLabel="unit" placeholder="litres, kg, bags, trays…" />
        <label className="block"><span className="text-[11px] font-black uppercase tracking-widest cp-muted">Selling price per {unit} (KES)</span>
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" className="cp-input w-full mt-1.5" placeholder="0" /></label>
        <p className="text-[11px] cp-muted">Stock on hand times this price is your inventory value on the farm home.</p>
        <button onClick={save} disabled={saving} className="cp-btn w-full">{saving ? 'Saving…' : 'Save'}</button>
      </div>
    </CpPage>
  );
};

/**
 * ONE record holds what was produced, what was sold and what was lost (user,
 * 2026-12-13). Each non-zero amount is saved as its own movement so stock and
 * the farm's money-in keep working off the same ledger; the statistics are read
 * from those. The animal group + what it is kept for (dairy / beef / eggs / meat)
 * is noted on every one of them.
 */
const MoveForm: React.FC<{ farmId: string; farmName: string; items: ProduceItem[]; groups: PortalAnimalGroup[]; initialKind: string; onBack: () => void; onDone: () => void; onNewItem: () => void }> = ({ farmId, farmName, items, groups, onBack, onDone, onNewItem }) => {
  const [itemId, setItemId] = useState(items[0]?.id ?? '');
  const [produced, setProduced] = useState('');
  const [sold, setSold] = useState('');
  const [lost, setLost] = useState('');
  const [price, setPrice] = useState('');
  const [buyer, setBuyer] = useState('');
  const [note, setNote] = useState('');
  const [groupId, setGroupId] = useState('');
  const [purpose, setPurpose] = useState('');
  const [date, setDate] = useState(dayKey(new Date()));
  const [saving, setSaving] = useState(false);
  const item = items.find((i) => i.id === itemId);
  const group = groups.find((g) => g.id === groupId);
  const purposes = group ? speciesConfig(group.species).purposes : [];
  const unitPrice = price !== '' ? Number(price) : item?.unitPrice ?? 0;
  const total = Number(sold || 0) * unitPrice;
  if (items.length === 0) {
    return (
      <CpPage title="Add record" subtitle={farmName} onBack={onBack}>
        <div className="cp-card p-5 text-center">
          <p className="text-sm font-bold">Add what you produce first</p>
          <p className="text-xs cp-muted mt-1">Name it and set its selling price, then record what came in.</p>
          <button className="cp-btn mt-3" onClick={onNewItem}>Add produce item</button>
        </div>
      </CpPage>
    );
  }
  const num = (v: string) => (Number(v) > 0 ? Number(v) : 0);
  const save = async () => {
    if (!item || !(num(produced) || num(sold) || num(lost))) return toast.error('Enter what was produced, sold or lost');
    setSaving(true);
    try {
      const tag = [group?.name, purposes.find((p) => p.key === purpose)?.label, note.trim()].filter(Boolean).join(' · ') || undefined;
      const calls: [string, number, object][] = [['PRODUCED', num(produced), {}], ['SOLD', num(sold), { unitPrice, buyer: buyer || undefined }], ['LOST', num(lost), {}]];
      for (const [kind, qty, extra] of calls) {
        if (!qty) continue;
        const r = await clientPortalAPI.recordProduceMove(farmId, { itemId, kind, quantity: qty, date, notes: tag, ...extra });
        if (!r.success) return;
      }
      toast.success('Recorded');
      onDone();
    } finally { setSaving(false); }
  };
  const label = 'text-[11px] font-black uppercase tracking-widest cp-muted';
  return (
    <CpPage title="Add record" subtitle={farmName} onBack={onBack}>
      <div className="cp-card p-4 sm:p-5 space-y-4">
        <div>
          <p className={`${label} mb-1.5`}>What</p>
          <select value={itemId} onChange={(e) => setItemId(e.target.value)} className="cp-input w-full">
            {items.map((i) => <option key={i.id} value={i.id}>{i.name} ({trim(i.quantity)} {i.unit} in stock)</option>)}
          </select>
          <button type="button" onClick={onNewItem} className="text-[11px] font-bold cp-accent-text mt-1.5">+ New produce item</button>
        </div>
        {groups.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className={label}>From which group</span>
              <select value={groupId} onChange={(e) => { setGroupId(e.target.value); setPurpose(''); }} className="cp-input w-full mt-1.5">
                <option value="">Whole farm</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select></label>
            <label className="block"><span className={label}>Kept for</span>
              <select value={purpose} onChange={(e) => setPurpose(e.target.value)} disabled={!purposes.length} className="cp-input w-full mt-1.5">
                <option value="">{purposes.length ? 'Any' : '—'}</option>
                {purposes.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
              </select></label>
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          <label className="block"><span className={label}>Produced</span>
            <input value={produced} onChange={(e) => setProduced(e.target.value)} inputMode="decimal" className="cp-input w-full mt-1.5" placeholder="0" /></label>
          <label className="block"><span className={label}>Sold</span>
            <input value={sold} onChange={(e) => setSold(e.target.value)} inputMode="decimal" className="cp-input w-full mt-1.5" placeholder="0" /></label>
          <label className="block"><span className={label}>Lost</span>
            <input value={lost} onChange={(e) => setLost(e.target.value)} inputMode="decimal" className="cp-input w-full mt-1.5" placeholder="0" /></label>
        </div>
        <p className="text-[11px] cp-muted -mt-2">In {item?.unit}. Leave blank what did not happen.</p>
        {num(sold) > 0 && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className={label}>Price per {item?.unit}</span>
                <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" className="cp-input w-full mt-1.5" placeholder={String(item?.unitPrice ?? 0)} /></label>
              <label className="block"><span className={label}>Sold to</span>
                <input value={buyer} onChange={(e) => setBuyer(e.target.value)} className="cp-input w-full mt-1.5" placeholder="Optional" /></label>
            </div>
            <div className="rounded-xl bg-amber-50 text-amber-900 px-3.5 py-2.5 text-[13px] font-black tabular-nums">Sold total {KES(total)}</div>
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className={label}>Date</span>
            <input type="date" value={date} max={dayKey(new Date())} onChange={(e) => setDate(e.target.value)} className="cp-input w-full mt-1.5" /></label>
          <label className="block"><span className={label}>Note</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} className="cp-input w-full mt-1.5" placeholder="Optional" /></label>
        </div>
        <button onClick={save} disabled={saving} className="cp-btn w-full">{saving ? 'Saving…' : 'Save record'}</button>
      </div>
    </CpPage>
  );
};

export default ClientFarmProduce;
