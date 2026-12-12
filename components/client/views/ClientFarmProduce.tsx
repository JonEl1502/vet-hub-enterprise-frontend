import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Milk, Plus } from 'lucide-react';
import CpBand from '../CpBand';
import CpPage from '../CpPage';
import FarmDayStrip from './FarmDayStrip';
import LoadingSpinner from '../../shared/common/LoadingSpinner';
import { clientPortalAPI, LEDGER_CATEGORIES, type PortalLedgerEntry } from '../../../services/modules/clientPortal.api';
import { toast } from '../../../services';
import { useActiveFarm, dayKey, addDays } from '../useActiveFarm';
import { trim } from './farmStock';

const PRODUCE = [
  { key: 'MILK_SALE', label: 'Milk', unit: 'L', unitLabel: 'litres' },
  { key: 'EGG_SALE', label: 'Eggs', unit: 'TRAY', unitLabel: 'trays' },
  { key: 'PRODUCE_SALE', label: 'Other produce', unit: 'KG', unitLabel: 'kg' },
] as const;
const PRODUCE_KEYS: string[] = PRODUCE.map((p) => p.key);
const unitWord = (e: PortalLedgerEntry) => (e.unit || '').toLowerCase().replace('tray', 'trays').replace('l', e.unit === 'L' ? 'L' : 'l');

/**
 * Produce: what came off the farm, day by day, with a button to record it. A herd or flock can be named (poultry
 * is a flock), and on the paid plan one animal (user, 2026-12-12).
 */
const ClientFarmProduce: React.FC = () => {
  const f = useActiveFarm();
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const today = dayKey(new Date());
  const [date, setDate] = useState(today);
  const [rows, setRows] = useState<PortalLedgerEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  // The Record buttons elsewhere land here with ?record=1: open the form straight away.
  useEffect(() => { if (sp.get('record')) { setRecording(true); setSp({}, { replace: true }); } }, [sp, setSp]);

  // form
  const [kind, setKind] = useState<(typeof PRODUCE)[number]>(PRODUCE[0]);
  const [groupId, setGroupId] = useState('');
  const [animalId, setAnimalId] = useState('');
  const [qty, setQty] = useState('');
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    if (!f.farmId) return;
    setLoading(true);
    clientPortalAPI.getFarmLedger(f.farmId, { from: addDays(today, -60), direction: 'INCOME', limit: 500 })
      .then((r) => { if (r.success && r.data) setRows(r.data.entries.filter((e) => PRODUCE_KEYS.includes(e.category))); })
      .finally(() => setLoading(false));
  }, [f.farmId, today]);
  useEffect(() => { load(); }, [load]);

  if (f.loading) return <div className="cp-card px-5 py-12 text-center"><LoadingSpinner size="sm" /></div>;
  if (!f.farm) {
    return (
      <div className="cp-card px-5 py-12 text-center">
        <p className="text-sm font-bold">Add your farm first</p>
        <button className="cp-btn mt-3" onClick={() => navigate('/client/farm')}>Go to My Farm</button>
      </div>
    );
  }

  const save = async () => {
    const q = Number(qty);
    if (!(q > 0)) return toast.error('How much was it?');
    setSaving(true);
    try {
      const now = new Date();
      const r = await clientPortalAPI.createLedgerEntry(f.farmId, {
        category: kind.key,
        item: kind.label,
        amount: Number(amount || 0),
        quantity: q,
        unit: kind.unit,
        entryDate: today,
        entryTime: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
        animalGroupId: groupId || undefined,
        farmAnimalId: f.isFull && animalId ? animalId : undefined,
      });
      if (r.success) {
        toast.success('Recorded');
        setQty(''); setAmount(''); setAnimalId('');
        setRecording(false); setDate(today); load();
      }
    } finally { setSaving(false); }
  };

  if (recording) {
    const animalsHere = f.animals.filter((a) => !groupId || a.animalGroupId === groupId);
    return (
      <CpPage title="Record produce" subtitle={f.farm.name} onBack={() => setRecording(false)}>
        <div className="cp-card p-4 sm:p-5 space-y-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest cp-muted mb-1.5">What</p>
            <div className="flex gap-2 flex-wrap">
              {PRODUCE.map((p) => (
                <button key={p.key} type="button" onClick={() => setKind(p)} className={`px-3.5 py-2 rounded-xl text-[12px] font-bold border ${kind.key === p.key ? 'bg-pine text-white border-pine' : 'bg-white text-slate-600 border-slate-200'}`}>{p.label}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest cp-muted mb-1.5">From</p>
            <select value={groupId} onChange={(e) => { setGroupId(e.target.value); setAnimalId(''); }} className="cp-input w-full">
              <option value="">Whole farm</option>
              {f.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
            {f.isFull && animalsHere.length > 0 && (
              <select value={animalId} onChange={(e) => setAnimalId(e.target.value)} className="cp-input w-full mt-2">
                <option value="">The whole {groupId ? 'herd / flock' : 'farm'}</option>
                {animalsHere.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            )}
            {!f.isFull && <p className="text-[11px] cp-muted mt-1.5">Choose one named animal on the paid plan.</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-[11px] font-black uppercase tracking-widest cp-muted">How much ({kind.unitLabel})</span>
              <input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" className="cp-input w-full mt-1.5" placeholder="0" /></label>
            <label className="block"><span className="text-[11px] font-black uppercase tracking-widest cp-muted">Worth / sold for (KES)</span>
              <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className="cp-input w-full mt-1.5" placeholder="0" /></label>
          </div>
          <button onClick={save} disabled={saving} className="cp-btn w-full">{saving ? 'Saving…' : 'Save produce'}</button>
        </div>
      </CpPage>
    );
  }

  const dayRows = rows.filter((r) => r.entryDate.slice(0, 10) === date);
  const total = dayRows.reduce((n, r) => n + r.amount, 0);
  const label = (k: string) => LEDGER_CATEGORIES.INCOME.find((c) => c.key === k)?.label ?? k;

  return (
    <div className="space-y-4">
      <CpBand
        icon={Milk}
        title="Produce"
        eyebrow={f.farm.name}
        subtitle="Milk, eggs and other produce, day by day."
        actions={<button type="button" onClick={() => setRecording(true)} className="cp-btn !py-2 !px-3.5 text-[11px] inline-flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" /> Record produce</button>}
      />
      {f.farms.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {f.farms.map((x) => (
            <button key={x.id} onClick={() => f.setFarmId(x.id)} className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest whitespace-nowrap ${x.id === f.farmId ? 'bg-pine text-white' : 'bg-white text-slate-500 border border-slate-200'}`}>{x.name}</button>
          ))}
        </div>
      )}
      <div className="cp-card p-3 sm:p-4"><FarmDayStrip value={date} onChange={setDate} maxDate={today} /></div>
      <div className="cp-card p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-black">{date === today ? 'Today' : new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <p className="text-[11px] cp-muted">{dayRows.length} record{dayRows.length === 1 ? '' : 's'}{total > 0 ? ` · KES ${Math.round(total).toLocaleString()}` : ''}</p>
        </div>
        {loading && dayRows.length === 0 ? <div className="py-8 text-center"><LoadingSpinner size="sm" /></div> : dayRows.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm cp-muted">Nothing recorded {date === today ? 'yet today' : 'on this day'}.</p>
            <button type="button" onClick={() => setRecording(true)} className="cp-btn mt-3 !py-2 !px-4 text-[11px]">Record produce</button>
          </div>
        ) : (
          <div className="mt-3 divide-y" style={{ borderColor: 'var(--cp-border)' }}>
            {dayRows.map((r) => (
              <div key={r.id} className="py-3 flex items-center gap-3">
                <span className="w-11 text-[11px] font-bold tabular-nums cp-muted shrink-0">{r.entryTime || ''}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold truncate">{label(r.category)}</span>
                  <span className="block text-[11px] cp-muted truncate">{r.farmAnimalName || r.animalGroupName || 'Whole farm'}</span>
                </span>
                <span className="text-right shrink-0">
                  {r.quantity != null && <span className="block text-[13px] font-black tabular-nums">{trim(r.quantity)} {unitWord(r)}</span>}
                  {r.amount > 0 && <span className="block text-[11px] cp-muted tabular-nums">KES {Math.round(r.amount).toLocaleString()}</span>}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientFarmProduce;
