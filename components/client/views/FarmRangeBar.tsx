import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import { addDays, dayKey } from '../useActiveFarm';

export interface FarmRange { from: string; to: string; preset: string }
const today = () => dayKey(new Date());
export const rangeFor = (preset: string, custom?: { from: string; to: string }): FarmRange => {
  const t = today();
  if (preset === 'today') return { from: t, to: t, preset };
  if (preset === '7d') return { from: addDays(t, -6), to: t, preset };
  if (preset === 'month') return { from: `${t.slice(0, 8)}01`, to: t, preset };
  if (preset === '90d') return { from: addDays(t, -89), to: t, preset };
  return { from: custom?.from ?? addDays(t, -29), to: custom?.to ?? t, preset: 'custom' };
};
export const rangeLabel = (r: FarmRange) =>
  r.preset === 'today' ? 'Today' : r.preset === '7d' ? 'Last 7 days' : r.preset === 'month' ? 'This month' : r.preset === '90d' ? 'Last 90 days'
    : `${new Date(`${r.from}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} – ${new Date(`${r.to}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;

const PRESETS = [['today', 'Today'], ['7d', '7 days'], ['month', 'This month'], ['90d', '90 days'], ['custom', 'Pick dates']] as const;

/** The date picker every farm page shares: presets plus a custom range. `dark` styles it for the green hero. */
export const FarmDatePicker: React.FC<{ value: FarmRange; onChange: (r: FarmRange) => void; dark?: boolean }> = ({ value, onChange, dark }) => {
  const [open, setOpen] = useState(value.preset === 'custom');
  const chip = (on: boolean) => dark
    ? `px-2.5 py-1 rounded-full text-[10px] font-black whitespace-nowrap ${on ? 'bg-white text-[#1b3520]' : 'bg-white/10 text-white/80 border border-white/20'}`
    : `px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap border ${on ? 'bg-pine text-white border-pine' : 'bg-white text-slate-600 border-slate-200'}`;
  return (
    <div>
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {PRESETS.map(([k, l]) => (
          <button key={k} type="button" className={chip(value.preset === k)} onClick={() => { if (k === 'custom') { setOpen(true); onChange(rangeFor('custom', value)); } else { setOpen(false); onChange(rangeFor(k)); } }}>{l}</button>
        ))}
      </div>
      {open && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <input type="date" value={value.from} max={value.to} onChange={(e) => e.target.value && onChange({ ...value, preset: 'custom', from: e.target.value })} className="cp-input w-full" />
          <input type="date" value={value.to} min={value.from} max={today()} onChange={(e) => e.target.value && onChange({ ...value, preset: 'custom', to: e.target.value })} className="cp-input w-full" />
        </div>
      )}
    </div>
  );
};

/** Search + date range + filter chips: the top of every record page. */
const FarmRangeBar: React.FC<{
  range: FarmRange; onRange: (r: FarmRange) => void; q: string; onQ: (q: string) => void; placeholder?: string;
  filters?: { key: string; label: string }[]; filter?: string; onFilter?: (k: string) => void;
}> = ({ range, onRange, q, onQ, placeholder = 'Search', filters, filter, onFilter }) => (
  <div className="cp-card p-3 space-y-2.5">
    <div className="relative">
      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input value={q} onChange={(e) => onQ(e.target.value)} placeholder={placeholder} className="cp-input w-full !pl-9 !pr-9" />
      {q && <button type="button" aria-label="Clear" onClick={() => onQ('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"><X className="w-4 h-4" /></button>}
    </div>
    <FarmDatePicker value={range} onChange={onRange} />
    {filters && onFilter && (
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {filters.map((f) => (
          <button key={f.key} type="button" onClick={() => onFilter(f.key)} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap ${filter === f.key ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`}>{f.label}</button>
        ))}
      </div>
    )}
  </div>
);

export default FarmRangeBar;
