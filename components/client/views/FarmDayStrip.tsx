import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, dayKey } from '../useActiveFarm';

/**
 * A horizontal strip of days: tap one to see that day, or use the arrows. You can go back as far as `back` days;
 * going forward stops at `maxDate` (today, or tomorrow when a feeding plan exists for it).
 */
const FarmDayStrip: React.FC<{ value: string; onChange: (d: string) => void; maxDate: string; back?: number }> = ({ value, onChange, maxDate, back = 45 }) => {
  const days: string[] = [];
  for (let d = addDays(maxDate, -back); d <= maxDate; d = addDays(d, 1)) days.push(d);
  const today = dayKey(new Date());
  const sel = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { sel.current?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'auto' }); }, [value]);
  const i = days.indexOf(value);
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" aria-label="Earlier day" disabled={i <= 0} onClick={() => onChange(days[i - 1])} className="shrink-0 w-8 h-9 grid place-items-center rounded-lg cp-muted disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
      <div className="flex-1 min-w-0 overflow-x-auto no-scrollbar flex gap-1.5 py-1">
        {days.map((d) => {
          const on = d === value;
          const dt = new Date(`${d}T12:00:00`);
          return (
            <button
              key={d}
              ref={on ? sel : undefined}
              type="button"
              onClick={() => onChange(d)}
              className={`shrink-0 w-12 py-1.5 rounded-xl border text-center transition-colors ${on ? 'bg-pine text-white border-pine' : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 bg-white/60 dark:bg-zinc-900/40'}`}
            >
              <span className="block text-[9px] font-black uppercase tracking-wider opacity-80">{d === today ? 'Today' : d > today ? 'Next' : dt.toLocaleDateString(undefined, { weekday: 'short' })}</span>
              <span className="block text-[15px] font-black leading-tight tabular-nums">{dt.getDate()}</span>
              <span className="block text-[8px] font-bold uppercase opacity-70">{dt.toLocaleDateString(undefined, { month: 'short' })}</span>
            </button>
          );
        })}
      </div>
      <button type="button" aria-label="Later day" disabled={i < 0 || i >= days.length - 1} onClick={() => onChange(days[i + 1])} className="shrink-0 w-8 h-9 grid place-items-center rounded-lg cp-muted disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
    </div>
  );
};

export default FarmDayStrip;
