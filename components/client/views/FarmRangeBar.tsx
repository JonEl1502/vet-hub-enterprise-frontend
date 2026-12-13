import React from 'react';
import { DateRangePicker } from '../../shared/common/DateRangePicker';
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

const toKey = (d: Date) => dayKey(d);
const fromKey = (k: string) => new Date(`${k}T12:00:00`);

/** The farm pages use the app's one shared date range picker (same as the clinic and supplier sides). `dark` styles its button for the green hero. */
export const FarmDatePicker: React.FC<{ value: FarmRange; onChange: (r: FarmRange) => void; dark?: boolean }> = ({ value, onChange, dark }) => (
  <DateRangePicker
    value={{ start: fromKey(value.from), end: fromKey(value.to) }}
    onChange={(r) => {
      if (!r?.start || !r?.end) return onChange(rangeFor('today'));
      const from = toKey(r.start); const to = toKey(r.end > new Date() ? new Date() : r.end);
      onChange({ from, to, preset: 'custom' });
    }}
    buttonClassName={dark ? '!bg-white/10 !border-white/25 !text-white' : undefined}
  />
);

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
