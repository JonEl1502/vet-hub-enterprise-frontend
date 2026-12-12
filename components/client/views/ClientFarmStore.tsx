/**
 * Store — what the farm has in hand: feed, hay, salt, minerals, drugs, supplies.
 * Bought stock goes in (and, with a price, is also filed as a farm expense);
 * feeding takes it out. Counted in one base unit per item, entered in whatever
 * the farmer bought it in — kg, a 20/50/100 kg bag, a bale, litres.
 */
import React, { useCallback, useEffect, useState } from 'react';
import CpBand from '../CpBand';
import { useNavigate } from 'react-router-dom';
import { Plus, AlertTriangle, ArrowDownToLine, ClipboardCheck, Wheat, Package, Ruler, Trash2 } from 'lucide-react';
import {
  clientPortalAPI, type PortalFarm, type FarmStockItem, type FarmStockMovement, type StockCategory, type StockUnit,
} from '../../../services/modules/clientPortal.api';
import { toast } from '../../../services';
import CpModal from '../CpModal';
import CpPage from '../CpPage';
import { Chip, onEnter, localToday } from './AnimalRecordForms';
import { STOCK_CATEGORIES, catOf, unitChoices, unitSize, fmtQty, packHint, baseWord, trim } from './farmStock';
import LoadingSpinner from '../../shared/common/LoadingSpinner';

/** The store as a short list for the farm home: what is low first, then the rest. */
export const FarmStoreCard: React.FC<{ farmId: string }> = ({ farmId }) => {
  const [items, setItems] = useState<FarmStockItem[] | null>(null);
  const navigate = useNavigate();
  useEffect(() => {
    clientPortalAPI.listFarmStock(farmId).then((r) => setItems(r.success && r.data ? r.data.items : [])).catch(() => setItems([]));
  }, [farmId]);
  if (items === null) return null;
  const sorted = [...items].sort((a, b) => Number(b.low || b.empty) - Number(a.low || a.empty));
  const low = items.filter((i) => i.low || (i.empty && i.minThreshold > 0)).length;
  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">Store</h3>
        <div className="flex items-center gap-3">
          {items.length > 0 && (
            <button className="text-[10px] font-black uppercase tracking-widest cp-accent-text" onClick={() => navigate('/client/farm/store')}>Open store</button>
          )}
          <button className="text-[10px] font-black uppercase tracking-widest cp-accent-text" onClick={() => navigate('/client/farm/store')} data-testid="store-add-link">
            + Add item
          </button>
        </div>
      </div>
      {items.length === 0 ? (
        <button className="cp-card p-4 w-full text-left" onClick={() => navigate('/client/farm/store')}>
          <p className="text-sm font-black text-slate-800 dark:text-zinc-100">Keep track of feed, salt and supplies</p>
          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">Add what you have and it goes down as you feed — you will see what is running low.</p>
        </button>
      ) : (
        <div className="cp-card overflow-hidden divide-y divide-slate-100 dark:divide-zinc-800">
          {low > 0 && (
            <p className="px-3.5 py-2 text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 flex items-center gap-1.5">
              <AlertTriangle size={12} /> {low} running low
            </p>
          )}
          {sorted.slice(0, 4).map((i) => {
            const Icon = catOf(i.category).icon;
            return (
              <button key={i.id} className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left" onClick={() => navigate('/client/farm/store')}>
                <span className="cp-icon-chip"><Icon size={16} /></span>
                <span className="flex-1 min-w-0 text-sm font-bold text-slate-800 dark:text-zinc-100 truncate">{i.name}</span>
                <span className={`text-sm font-black tabular-nums ${i.low || i.empty ? 'text-amber-600' : 'text-slate-700 dark:text-zinc-200'}`}>{fmtQty(i)}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};

/** The store's tabs (user, 2026-11-23): feeds, salts, liquids and other consumables. */
const STORE_TABS: Array<{ key: string; label: string; cats: string[] }> = [
  { key: 'ALL', label: 'All', cats: [] },
  { key: 'FEEDS', label: 'Feeds', cats: ['FEED', 'FORAGE'] },
  { key: 'SALTS', label: 'Salts & minerals', cats: ['SALT', 'MINERAL'] },
  { key: 'LIQUIDS', label: 'Liquids', cats: ['WATER', 'CALF_MILK'] },
  { key: 'OTHER', label: 'Other consumables', cats: ['DRUG', 'SUPPLY'] },
];

type Dialog = { kind: 'ADD' } | { kind: 'STOCK'; item: FarmStockItem } | { kind: 'COUNT'; item: FarmStockItem } | { kind: 'HISTORY'; item: FarmStockItem } | { kind: 'UNITS'; item: FarmStockItem } | null;

const ClientFarmStore: React.FC = () => {
  const [farms, setFarms] = useState<PortalFarm[]>([]);
  const [farmId, setFarmId] = useState('');
  const [items, setItems] = useState<FarmStockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [tab, setTab] = useState('ALL');
  const navigate = useNavigate();

  // add item
  const [name, setName] = useState('');
  const [cat, setCat] = useState<StockCategory>('FEED');
  const [min, setMin] = useState('');
  // add stock / count
  const [qty, setQty] = useState('');
  const [unit, setUnit] = useState('KG');
  const [price, setPrice] = useState('');
  // The price can be typed as the TOTAL paid, or as the price of ONE pack (bag, bale, kg); the other is worked out.
  const [priceMode, setPriceMode] = useState<'TOTAL' | 'EACH'>('TOTAL');
  const [vendor, setVendor] = useState('');
  const [baleKg, setBaleKg] = useState('');
  const [history, setHistory] = useState<FarmStockMovement[] | null>(null);
  // units editor rows
  const [unitRows, setUnitRows] = useState<{ code?: string; label: string; size: string; use: StockUnit['use'] }[]>([]);

  useEffect(() => {
    clientPortalAPI.getMyFarms({ showError: false }).then((r) => {
      if (r.success && r.data?.farms) { setFarms(r.data.farms); if (r.data.farms[0]) setFarmId(r.data.farms[0].id); }
    }).finally(() => setLoading(false));
  }, []);

  const load = useCallback(() => {
    if (!farmId) return;
    clientPortalAPI.listFarmStock(farmId).then((r) => { if (r.success && r.data) setItems(r.data.items); });
  }, [farmId]);
  useEffect(() => { load(); }, [load]);

  const open = (d: Dialog) => {
    setDialog(d); setQty(''); setPrice(''); setPriceMode('TOTAL'); setVendor(''); setBaleKg('');
    if (d && 'item' in d) setUnit(d.item.baseUnit);
    if (d?.kind === 'ADD') { setName(''); setCat('FEED'); setMin(''); }
    if (d?.kind === 'UNITS') setUnitRows((d.item.units ?? []).map((u) => ({ code: u.code, label: u.label, size: String(u.size), use: u.use })));
    if (d?.kind === 'HISTORY') {
      setHistory(null);
      clientPortalAPI.farmStockMovements(d.item.id).then((r) => setHistory(r.success && r.data ? r.data.movements : []));
    }
  };

  const addItem = async () => {
    if (!name.trim()) { toast.error('Name it — "Dairy meal", "Hay", "Salt lick"'); return; }
    setSaving(true);
    try {
      const r = await clientPortalAPI.createFarmStockItem(farmId, {
        name: name.trim(), category: cat, baseUnit: catOf(cat).unit, minThreshold: min === '' ? null : Number(min),
      });
      if (r.success && r.data) { setDialog(null); load(); open({ kind: 'STOCK', item: r.data.item }); }
    } finally { setSaving(false); }
  };

  const saveUnits = async (item: FarmStockItem) => {
    const rows = unitRows.filter((r) => r.label.trim() || r.size);
    for (const r of rows) {
      if (!r.label.trim()) { toast.error('Name each unit — "Bag (70 kg)", "Scoop"'); return; }
      if (!(Number(r.size) > 0)) { toast.error(`How many ${baseWord(item.baseUnit)} in one "${r.label}"?`); return; }
    }
    setSaving(true);
    try {
      const r = await clientPortalAPI.updateFarmStockItem(item.id, { units: rows.map((x) => ({ code: x.code, label: x.label.trim(), size: Number(x.size), use: x.use })) });
      if (r.success) { toast.success('Units saved'); setDialog(null); load(); }
    } finally { setSaving(false); }
  };

  const needsBale = (item: FarmStockItem) => unit === 'BALE' && !item.baleKg;
  const submitStock = async (item: FarmStockItem) => {
    const n = Number(qty);
    if (!(n > 0)) { toast.error('How much did you get?'); return; }
    if (needsBale(item) && !(Number(baleKg) > 0)) { toast.error('How many kg in one bale?'); return; }
    setSaving(true);
    try {
      if (needsBale(item)) await clientPortalAPI.updateFarmStockItem(item.id, { baleKg: Number(baleKg) });
      const r = await clientPortalAPI.purchaseFarmStock(item.id, {
        quantity: n, unit, amount: price === '' ? null : Math.round((priceMode === 'EACH' ? Number(price) * n : Number(price)) * 100) / 100, vendorName: vendor.trim() || undefined, date: localToday(),
      });
      if (r.success) { toast.success(`${item.name} added`); setDialog(null); load(); }
    } finally { setSaving(false); }
  };

  const submitCount = async (item: FarmStockItem) => {
    if (qty === '' || !(Number(qty) >= 0)) { toast.error('Enter what is on hand now — 0 if it has run out'); return; }
    setSaving(true);
    try {
      if (needsBale(item) && Number(qty) > 0) {
        if (!(Number(baleKg) > 0)) { toast.error('How many kg in one bale?'); setSaving(false); return; }
        await clientPortalAPI.updateFarmStockItem(item.id, { baleKg: Number(baleKg) });
      }
      const r = await clientPortalAPI.adjustFarmStock(item.id, { quantity: Number(qty), unit });
      if (r.success) { toast.success('Store updated'); setDialog(null); load(); }
    } finally { setSaving(false); }
  };

  if (loading) return <div className="cp-card px-5 py-12 text-center"><LoadingSpinner size="sm" /></div>;
  if (farms.length === 0) {
    return (
      <div className="cp-card px-5 py-12 text-center">
        <p className="text-sm font-bold text-slate-700 dark:text-zinc-200">Add your farm first</p>
        <button className="cp-btn mt-3" onClick={() => navigate('/client/farm')}>Go to My Farm</button>
      </div>
    );
  }

  const unitRow = (item: FarmStockItem, purpose: 'BUY' | 'ANY' = 'ANY') => (
    <>
      <div className="flex flex-wrap gap-1.5">
        {unitChoices(item, purpose).map((u) => <Chip key={u.code} active={unit === u.code} onClick={() => setUnit(u.code)}>{u.label}</Chip>)}
      </div>
      {needsBale(item) && (
        <div className="mt-2">
          <label className="cp-label">How many kg in one bale?</label>
          <input className="cp-input w-full" type="number" inputMode="decimal" min="0" placeholder="e.g. 20" value={baleKg} onChange={(e) => setBaleKg(e.target.value)} />
        </div>
      )}
    </>
  );

  const activeTab = STORE_TABS.find((t) => t.key === tab) ?? STORE_TABS[0];
  const shown = tab === 'ALL' ? items : items.filter((i) => activeTab.cats.includes(i.category));
  const groupsByCat = STOCK_CATEGORIES.map((c) => ({ c, rows: shown.filter((i) => i.category === c.key) })).filter((g) => g.rows.length);

  return (
    <div className="space-y-4">
      <CpBand title="Store" />

      {/* What the store holds, in three numbers (user, 2026-11-23: "a
          statistics tab showing total feed by weight or litres … or total
          items in store"). */}
      {items.length > 0 && (() => {
        const kg = items.filter((i) => i.baseUnit === 'KG' && (i.category === 'FEED' || i.category === 'FORAGE')).reduce((n, i) => n + i.quantity, 0);
        const litres = items.filter((i) => i.baseUnit === 'L').reduce((n, i) => n + i.quantity, 0);
        const low = items.filter((i) => i.low || i.empty).length;
        const tiles: Array<[string, string, string, string]> = [
          ['Feed by weight', `${Math.round(kg * 10) / 10} kg`, 'bg-amber-50 border-amber-200 text-amber-950 dark:bg-amber-500/10 dark:border-amber-500/25 dark:text-amber-50', 'feeds and forage'],
          ['Liquids', `${Math.round(litres * 10) / 10} L`, 'bg-sky-50 border-sky-200 text-sky-950 dark:bg-sky-500/10 dark:border-sky-500/25 dark:text-sky-50', 'water, calf milk'],
          ['Items in store', String(items.length), 'bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-emerald-500/10 dark:border-emerald-500/25 dark:text-emerald-50', low ? `${low} low or out` : 'all stocked'],
        ];
        return (
          <div className="grid grid-cols-3 gap-2">
            {tiles.map(([label, value, tone, sub]) => (
              <div key={label} className={`rounded-2xl border p-3 h-full ${tone}`}>
                <p className="text-[10px] font-bold uppercase tracking-wide opacity-70 truncate">{label}</p>
                <p className="mt-1 text-lg sm:text-xl font-black tabular-nums leading-none">{value}</p>
                <p className="mt-1 text-[10px] font-semibold opacity-70 truncate">{sub}</p>
              </div>
            ))}
          </div>
        );
      })()}

      {/* Feeds · Salts · Liquids · Other consumables, with Add beside them. */}
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0 overflow-x-auto no-scrollbar">
          <div className="inline-flex min-w-max p-1 rounded-2xl border" style={{ background: 'var(--cp-surface-2)', borderColor: 'var(--cp-border)' }}>
            {STORE_TABS.map((t) => {
              const n = t.key === 'ALL' ? items.length : items.filter((i) => t.cats.includes(i.category)).length;
              return (
                <button key={t.key} type="button" onClick={() => setTab(t.key)}
                  className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold whitespace-nowrap transition-colors ${tab === t.key ? 'bg-[var(--cp-accent)] text-white shadow-sm' : 'cp-muted hover:text-[var(--cp-ink)]'}`}>
                  {t.label}{n > 0 ? <span className="ml-1 opacity-70">{n}</span> : null}
                </button>
              );
            })}
          </div>
        </div>
        <button className="cp-btn !py-2 !px-3.5 !text-xs flex items-center gap-1.5 shrink-0" onClick={() => open({ kind: 'ADD' })}><Plus size={14} /> Add item</button>
      </div>

      {farms.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {farms.map((f) => (
            <button key={f.id} onClick={() => setFarmId(f.id)}
              className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest whitespace-nowrap ${f.id === farmId ? 'bg-pine text-white shadow' : 'bg-white text-slate-500 border border-slate-200'}`}>{f.name}</button>
          ))}
        </div>
      )}

      {items.length === 0 ? (
        <div className="cp-card px-5 py-10 text-center">
          <Wheat size={22} className="mx-auto cp-accent-text" />
          <p className="mt-2 text-sm font-black text-slate-800 dark:text-zinc-100">Nothing in the store yet</p>
          <p className="text-[11px] text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">Add dairy meal, hay, salt — whatever you feed. When you record a feeding it comes off the balance.</p>
          <button className="cp-btn mt-4" onClick={() => open({ kind: 'ADD' })}>Add your first item</button>
        </div>
      ) : groupsByCat.length === 0 ? (
        <div className="cp-card px-5 py-8 text-center text-xs text-slate-500">
          Nothing under {activeTab.label.toLowerCase()} yet.
          <button className="cp-btn mt-3 mx-auto flex items-center gap-1.5" onClick={() => open({ kind: 'ADD' })}><Plus size={14} /> Add item</button>
        </div>
      ) : groupsByCat.map(({ c, rows }) => (
        <section key={c.key}>
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-2">{c.label}</h3>
          <div className="cp-card overflow-hidden divide-y divide-slate-100 dark:divide-zinc-800">
            {rows.map((i) => (
              <div key={i.id} className="px-3.5 py-3">
                <div className="flex items-center gap-3">
                  <span className="cp-icon-chip"><c.icon size={16} /></span>
                  <button className="flex-1 min-w-0 text-left" onClick={() => open({ kind: 'HISTORY', item: i })}>
                    <p className="text-sm font-black text-slate-800 dark:text-zinc-100 truncate">{i.name}</p>
                    <p className="text-[10px] text-slate-400">{packHint(i) ?? (i.empty ? 'None left' : 'On hand')}</p>
                  </button>
                  <div className="text-right">
                    <p className={`text-base font-black tabular-nums ${i.low || i.empty ? 'text-amber-600' : 'text-slate-800 dark:text-zinc-100'}`}>{fmtQty(i)}</p>
                    {(i.low || i.empty) && <p className="text-[10px] font-black uppercase tracking-widest text-amber-600">{i.empty ? 'Out' : 'Low'}</p>}
                  </div>
                </div>
                <div className="mt-2.5 flex gap-2">
                  <button className="cp-btn-ghost flex-1 !py-2 !text-[11px] flex items-center justify-center gap-1.5" onClick={() => open({ kind: 'STOCK', item: i })}>
                    <ArrowDownToLine size={13} /> Add stock
                  </button>
                  <button className="cp-btn-ghost flex-1 !py-2 !text-[11px] flex items-center justify-center gap-1.5" onClick={() => open({ kind: 'COUNT', item: i })}>
                    <ClipboardCheck size={13} /> Count it
                  </button>
                  <button className="cp-btn-ghost !py-2 !px-3 !text-[11px] flex items-center justify-center gap-1.5" onClick={() => open({ kind: 'UNITS', item: i })} title="How you buy it and how you feed it">
                    <Ruler size={13} /> Units{i.units?.length ? ` · ${i.units.length}` : ''}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}

      {items.length > 0 && (
        <button className="cp-btn w-full !py-3 flex items-center justify-center gap-2" onClick={() => open({ kind: 'ADD' })} data-testid="add-item-bottom">
          <Plus size={16} /> Add item to store
        </button>
      )}

      {dialog?.kind === 'ADD' && (
        <CpModal title="Add to store" onClose={() => setDialog(null)}>
          <div className="space-y-3">
            <input className="cp-input w-full" placeholder="Name — Dairy meal, Hay, Salt lick…" value={name} autoFocus
              onChange={(e) => setName(e.target.value)} onKeyDown={onEnter(addItem)} />
            <div className="flex flex-wrap gap-1.5">
              {STOCK_CATEGORIES.map((c) => <Chip key={c.key} active={cat === c.key} onClick={() => setCat(c.key)}>{c.label}</Chip>)}
            </div>
            <div>
              <label className="cp-label">Warn me when it is below <span className="text-slate-400 font-normal normal-case tracking-normal">— optional, in {catOf(cat).unit === 'KG' ? 'kg' : catOf(cat).unit === 'L' ? 'litres' : 'pieces'}</span></label>
              <input className="cp-input w-full" type="number" inputMode="decimal" min="0" placeholder="e.g. 50" value={min} onChange={(e) => setMin(e.target.value)} />
            </div>
            <button className="cp-btn w-full" disabled={saving} onClick={addItem}>{saving ? 'Adding…' : 'Add and enter stock'}</button>
          </div>
        </CpModal>
      )}

      {dialog?.kind === 'STOCK' && (
        <CpModal title={`Add ${dialog.item.name}`} onClose={() => setDialog(null)}>
          <div className="space-y-3">
            <div>
              <label className="cp-label">How much did you get?</label>
              <input className="cp-input w-full text-center text-2xl font-black tabular-nums" type="number" inputMode="decimal" min="0" step="0.1" placeholder="0"
                value={qty} autoFocus onChange={(e) => setQty(e.target.value)} onKeyDown={onEnter(() => submitStock(dialog.item))} />
              <div className="mt-2">{unitRow(dialog.item, 'BUY')}</div>
              {(() => {
                const it = dialog.item;
                const size = unit === 'BALE' && !it.baleKg ? (Number(baleKg) > 0 ? Number(baleKg) : null) : unitSize(it, unit);
                const n = Number(qty);
                if (!(n > 0) || !size || size === 1) return null;
                return <p className="mt-2 text-center text-[13px] font-bold text-pine">{trim(n)} × {unitChoices(it, 'BUY').find((c) => c.code === unit)?.label ?? unit} = {trim(n * size)} {baseWord(it.baseUnit)}</p>;
              })()}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="cp-label">{priceMode === 'EACH' ? `Price of one ${(unitChoices(dialog.item, 'BUY').find((c) => c.code === unit)?.label ?? 'unit').replace(/\s*\(.*\)/, '')} (KES)` : 'Total paid (KES)'} <span className="text-slate-400 font-normal normal-case tracking-normal">— optional</span></label>
                <input className="cp-input w-full" type="number" inputMode="decimal" min="0" placeholder="0" value={price} onChange={(e) => setPrice(e.target.value)} />
                <button type="button" onClick={() => setPriceMode((m) => (m === 'TOTAL' ? 'EACH' : 'TOTAL'))} className="mt-1 text-[11px] font-bold text-seafoam underline">
                  {priceMode === 'EACH' ? 'I know the total instead' : 'I know the price of one pack'}
                </button>
              </div>
              <div>
                <label className="cp-label">Bought from</label>
                <input className="cp-input w-full" placeholder="Agrovet" value={vendor} onChange={(e) => setVendor(e.target.value)} />
              </div>
            </div>
            {price !== '' && Number(price) > 0 && (() => {
              const n = Number(qty) || 0;
              const total = priceMode === 'EACH' ? Number(price) * n : Number(price);
              const size = unit === 'BALE' && !dialog.item.baleKg ? Number(baleKg) || 0 : (unitSize(dialog.item, unit) ?? 0);
              const perBase = n > 0 && size > 0 ? total / (n * size) : null;
              return (
                <p className="text-[11px] text-slate-500">
                  Total KES {Math.round(total).toLocaleString()}{perBase ? ` · KES ${perBase.toFixed(2)} per ${baseWord(dialog.item.baseUnit)}` : ''}. This is also recorded as a farm expense.
                </p>
              );
            })()}
            <button className="cp-btn w-full" disabled={saving} onClick={() => submitStock(dialog.item)}>{saving ? 'Saving…' : 'Add to store'}</button>
          </div>
        </CpModal>
      )}

      {dialog?.kind === 'COUNT' && (
        <CpModal title={`Count ${dialog.item.name}`} onClose={() => setDialog(null)}>
          <div className="space-y-3">
            <p className="text-xs text-slate-500">The store says {fmtQty(dialog.item)}. Enter what is really on hand now.</p>
            <input className="cp-input w-full text-center text-2xl font-black tabular-nums" type="number" inputMode="decimal" min="0" step="0.1" placeholder="0"
              value={qty} autoFocus onChange={(e) => setQty(e.target.value)} onKeyDown={onEnter(() => submitCount(dialog.item))} />
            {unitRow(dialog.item)}
            <button className="cp-btn w-full" disabled={saving} onClick={() => submitCount(dialog.item)}>{saving ? 'Saving…' : 'Set balance'}</button>
          </div>
        </CpModal>
      )}

      {dialog?.kind === 'UNITS' && (
        <CpModal title={`Units for ${dialog.item.name}`} onClose={() => setDialog(null)}>
          <div className="space-y-3">
            <p className="text-xs text-slate-500 leading-relaxed">
              The store counts {dialog.item.name} in <b>{baseWord(dialog.item.baseUnit)}</b>. Add the units you <b>buy</b> it in
              (a 70 kg bag) and the units you <b>feed</b> it in (a scoop, a tin). Each one is converted to {baseWord(dialog.item.baseUnit)},
              so feeding always comes off the right balance.
              {dialog.item.baseUnit === 'KG' && ' Grams are always there for feeding.'}
              {dialog.item.baseUnit === 'L' && ' Millilitres are always there for feeding.'}
            </p>
            {unitRows.length === 0 && <p className="text-[11px] text-slate-400 italic">No units of your own yet.</p>}
            {unitRows.map((r, i) => (
              <div key={i} className="rounded-xl border border-slate-200 dark:border-zinc-700 p-2.5 space-y-2">
                <div className="flex gap-2">
                  <input className="cp-input flex-1 min-w-0" placeholder="Name — Bag, Scoop, Tin" value={r.label}
                    onChange={(e) => setUnitRows((rs) => rs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                  <button type="button" className="p-2 text-slate-400 hover:text-rose-500" aria-label="Remove unit"
                    onClick={() => setUnitRows((rs) => rs.filter((_, j) => j !== i))}><Trash2 size={15} /></button>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="shrink-0">One is</span>
                  <input className="cp-input w-24 text-center tabular-nums" type="number" inputMode="decimal" min="0" step="any" placeholder="0" value={r.size}
                    onChange={(e) => setUnitRows((rs) => rs.map((x, j) => (j === i ? { ...x, size: e.target.value } : x)))} />
                  <span className="shrink-0">{baseWord(dialog.item.baseUnit)}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {([['BUY', 'For buying'], ['DISPENSE', 'For feeding'], ['BOTH', 'Both']] as const).map(([v, l]) => (
                    <Chip key={v} active={r.use === v} onClick={() => setUnitRows((rs) => rs.map((x, j) => (j === i ? { ...x, use: v } : x)))}>{l}</Chip>
                  ))}
                </div>
              </div>
            ))}
            {unitRows.length < 8 && (
              <button type="button" className="cp-btn-ghost w-full !py-2 !text-xs flex items-center justify-center gap-1.5"
                onClick={() => setUnitRows((rs) => [...rs, { label: '', size: '', use: 'DISPENSE' }])}>
                <Plus size={13} /> Add a unit
              </button>
            )}
            <button className="cp-btn w-full" disabled={saving} onClick={() => saveUnits(dialog.item)}>{saving ? 'Saving…' : 'Save units'}</button>
          </div>
        </CpModal>
      )}

      {dialog?.kind === 'HISTORY' && (
        <CpModal title={dialog.item.name} onClose={() => setDialog(null)}>
          {history === null ? <div className="py-6 text-center"><LoadingSpinner size="sm" /></div>
            : history.length === 0 ? <p className="text-xs text-slate-500 py-4 text-center">Nothing recorded yet.</p>
            : (
              <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                {history.map((m) => (
                  <div key={m.id} className="py-2.5 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-700 dark:text-zinc-200">{m.kind === 'PURCHASE' ? 'Added' : m.kind === 'USE' ? 'Fed' : 'Counted'}{m.note ? ` · ${m.note}` : ''}</p>
                      <p className="text-[10px] text-slate-400">{new Date(m.occurredAt).toLocaleDateString()}</p>
                    </div>
                    <p className={`text-sm font-black tabular-nums ${m.quantity < 0 ? 'text-rose-500' : 'text-emerald-600'}`}>
                      {m.quantity > 0 ? '+' : ''}{fmtQty(dialog.item, m.quantity)}
                    </p>
                  </div>
                ))}
              </div>
            )}
        </CpModal>
      )}
    </div>
  );
};

export default ClientFarmStore;
