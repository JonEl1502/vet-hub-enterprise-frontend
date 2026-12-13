import React, { useState, useRef, useEffect, useLayoutEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import {
  startOfToday,
  startOfDay,
  endOfDay,
  startOfMonth,
  startOfWeek,
  addDays,
  addMonths,
  subMonths,
  subDays,
  subYears,
  startOfYear,
  endOfMonth,
  isSameDay,
  isSameMonth,
  isWithinInterval,
  format,
} from 'date-fns';

export interface DateRange {
  start: Date | null;
  end: Date | null;
}

export interface DateRangePickerProps {
  value: DateRange | null;
  onChange: (range: DateRange | null) => void;
  className?: string;
  buttonClassName?: string;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/**
 * Quick ranges run **today → a year** (user, 2026-08-23: *"start pressets with
 * today up to a year"*).
 *
 * They used to be Grafana's minute/hour ladder — Last 30 minutes, Last 1 hour,
 * Last 6 hours. Nobody filters a vet clinic's visits by the last 30 minutes;
 * the question is always "today", "this month", "this year". A preset list
 * whose top half is unusable pushes the useful entries out of sight.
 */
const PRESETS: { label: string; range: () => DateRange }[] = [
  { label: 'Today', range: () => ({ start: startOfToday(), end: endOfDay(new Date()) }) },
  { label: 'Yesterday', range: () => ({ start: startOfDay(subDays(new Date(), 1)), end: endOfDay(subDays(new Date(), 1)) }) },
  { label: '7 days', range: () => ({ start: startOfDay(subDays(new Date(), 6)), end: endOfDay(new Date()) }) },
  { label: '30 days', range: () => ({ start: startOfDay(subDays(new Date(), 29)), end: endOfDay(new Date()) }) },
  { label: 'This month', range: () => ({ start: startOfMonth(new Date()), end: endOfDay(new Date()) }) },
  { label: 'Last month', range: () => ({ start: startOfMonth(subMonths(new Date(), 1)), end: endOfDay(endOfMonth(subMonths(new Date(), 1))) }) },
  { label: '3 months', range: () => ({ start: startOfDay(subMonths(new Date(), 3)), end: endOfDay(new Date()) }) },
  { label: 'This year', range: () => ({ start: startOfYear(new Date()), end: endOfDay(new Date()) }) },
  { label: '1 year', range: () => ({ start: startOfDay(subYears(new Date(), 1)), end: endOfDay(new Date()) }) },
];

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const fmtInput = (d: Date | null) => (d ? format(d, 'yyyy-MM-dd') : '');

/**
 * COMPACT date range picker (user, 2026-12-13: "very very small, one month,
 * just the width of that button, presets on the side, individual dates at the
 * bottom, and always open inside the UI it is constrained in").
 *
 * The popover is portalled to <body> and positioned with `fixed` from the
 * trigger's rect, then clamped to the viewport — so a card with
 * `overflow-hidden` (or a modal) can never cut it off, and it flips above the
 * trigger when there is no room below.
 */
export const DateRangePicker = ({ value, onChange, className = '', buttonClassName = '' }: DateRangePickerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<Date>(startOfMonth(value?.start ?? new Date()));
  const [draft, setDraft] = useState<DateRange>({ start: value?.start ?? null, end: value?.end ?? null });
  const [mode, setMode] = useState<'days' | 'months'>('days');
  const [yearCursor, setYearCursor] = useState(() => (value?.start ?? new Date()).getFullYear());
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const today = startOfToday();

  useEffect(() => {
    if (!isOpen) return;
    setDraft({ start: value?.start ?? null, end: value?.end ?? null });
    setViewMonth(startOfMonth(value?.start ?? new Date()));
    setMode('days');
    setYearCursor((value?.start ?? new Date()).getFullYear());
  // Keyed on the dates, not the object: callers often build `value` inline, and a new object every render re-ran this and reset the popover forever.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, value?.start?.getTime(), value?.end?.getTime()]);

  // Place the popover: below the trigger, clamped inside the viewport, flipped
  // above when it would run off the bottom.
  const place = () => {
    const t = triggerRef.current?.getBoundingClientRect();
    if (!t) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const width = Math.min(312, vw - 16);
    const h = popRef.current?.offsetHeight ?? 320;
    const left = Math.max(8, Math.min(t.left, vw - width - 8));
    let top = t.bottom + 6;
    if (top + h > vh - 8) top = t.top - h - 6 >= 8 ? t.top - h - 6 : Math.max(8, vh - h - 8);
    // Only when it moved: `place` runs after every render, and a fresh object each time is an endless render loop (white screen).
    setPos((p) => (p && p.top === top && p.left === left && p.width === width ? p : { top, left, width }));
  };
  useLayoutEffect(() => { if (isOpen) place(); });
  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [isOpen]);

  // Close on outside click (the popover lives outside the wrapper, in a portal).
  useEffect(() => {
    if (!isOpen) return;
    const onDocClick = (e: MouseEvent) => {
      const n = e.target as Node;
      if (wrapRef.current?.contains(n) || popRef.current?.contains(n)) return;
      setIsOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [isOpen]);

  const gridStart = startOfWeek(startOfMonth(viewMonth), { weekStartsOn: 0 });
  const days = useMemo(() => Array.from({ length: 42 }, (_, i) => addDays(gridStart, i)), [gridStart]);

  const onDayClick = (day: Date) => {
    setDraft((prev) => {
      if (!prev.start || (prev.start && prev.end)) return { start: startOfDay(day), end: null };
      if (day < prev.start) return { start: startOfDay(day), end: null };
      return { start: prev.start, end: endOfDay(day) };
    });
  };

  const setEdge = (which: 'start' | 'end', raw: string) => {
    if (!raw) return setDraft((d) => ({ ...d, [which]: null }));
    const [y, m, d] = raw.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    if (isNaN(dt.getTime())) return;
    setDraft((cur) => ({ ...cur, [which]: which === 'start' ? startOfDay(dt) : endOfDay(dt) }));
    setViewMonth(startOfMonth(dt));
  };

  const applyPreset = (range: DateRange) => { setDraft(range); onChange(range); setIsOpen(false); };

  const applyDraft = () => {
    if (!draft.start) { onChange({ start: null, end: null }); setIsOpen(false); return; }
    onChange({ start: draft.start, end: draft.end ?? endOfDay(draft.start) });
    setIsOpen(false);
  };

  const label = (() => {
    if (!value || (!value.start && !value.end)) return 'Select range';
    const s = value.start ? format(value.start, 'MMM d') : '…';
    const e = value.end ? (isSameDay(value.end, today) ? 'Today' : format(value.end, 'MMM d')) : '…';
    return `${s} – ${e}`;
  })();

  const dateInput = 'w-full min-w-0 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-md px-1.5 py-1 text-[11px] font-semibold text-pine dark:text-zinc-100 outline-none focus:border-seafoam';

  return (
    <div className={`relative ${className}`} ref={wrapRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((o) => !o)}
        className={`flex items-center gap-2 px-3.5 py-2 bg-white dark:bg-zinc-900 border rounded-xl text-xs sm:text-sm font-bold text-pine dark:text-zinc-100 transition-all ${
          isOpen
            ? 'border-pine dark:border-seafoam ring-2 ring-pine/20 dark:ring-seafoam/30'
            : 'border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800'
        } ${buttonClassName}`}
      >
        <Calendar size={15} className="text-seafoam shrink-0" />
        <span className="truncate text-left">{label}</span>
        <ChevronDown size={15} className={`shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && createPortal(
        <div
          ref={popRef}
          style={{ position: 'fixed', top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: pos?.width ?? 312, maxHeight: 'calc(100vh - 16px)' }}
          className="z-[10000] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-2xl overflow-y-auto"
        >
          <div className="flex">
            {/* Presets — a slim column on the side */}
            <div className="w-[84px] shrink-0 border-r border-slate-200 dark:border-zinc-800 p-1 space-y-px">
              {PRESETS.map((p) => (
                <button key={p.label} type="button" onClick={() => applyPreset(p.range())}
                  className="w-full text-left px-2 py-1 rounded-md text-[11px] font-semibold text-pine dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 whitespace-nowrap">
                  {p.label}
                </button>
              ))}
            </div>

            {/* One month */}
            <div className="flex-1 min-w-0 p-1.5">
              <div className="flex items-center justify-between mb-1">
                <button type="button" onClick={() => { setYearCursor(viewMonth.getFullYear()); setMode((m) => (m === 'days' ? 'months' : 'days')); }}
                  className="flex items-center gap-0.5 text-[11px] font-black text-pine dark:text-zinc-100 hover:text-seafoam" title="Jump to a month">
                  {format(viewMonth, 'MMM yyyy')}
                  <ChevronDown size={11} className={mode === 'months' ? 'rotate-180' : ''} />
                </button>
                <div className={`flex items-center ${mode === 'months' ? 'invisible' : ''}`}>
                  <button type="button" onClick={() => setViewMonth((m) => subMonths(m, 1))} className="w-6 h-6 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800" aria-label="Previous month"><ChevronLeft size={14} /></button>
                  <button type="button" onClick={() => setViewMonth((m) => addMonths(m, 1))} className="w-6 h-6 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800" aria-label="Next month"><ChevronRight size={14} /></button>
                </div>
              </div>

              {mode === 'months' ? (
                <div className="flex gap-1 h-[172px]">
                  <div className="w-12 shrink-0 overflow-y-auto custom-scrollbar">
                    {Array.from({ length: 12 }, (_, i) => today.getFullYear() + 1 - i).map((y) => (
                      <button key={y} type="button" onClick={() => setYearCursor(y)}
                        className={`w-full py-1 rounded-md text-[11px] font-bold ${y === yearCursor ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900' : 'text-pine dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800'}`}>{y}</button>
                    ))}
                  </div>
                  <div className="flex-1 grid grid-cols-3 gap-1 content-start">
                    {MONTHS_SHORT.map((m, i) => (
                      <button key={m} type="button" onClick={() => { setViewMonth(new Date(yearCursor, i, 1)); setMode('days'); }}
                        className={`py-1.5 rounded-md text-[11px] font-bold ${viewMonth.getFullYear() === yearCursor && viewMonth.getMonth() === i ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900' : 'text-pine dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800'}`}>{m}</button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-7">
                    {WEEKDAYS.map((w) => <div key={w} className="h-4 flex items-center justify-center text-[9px] font-bold text-slate-400">{w}</div>)}
                  </div>
                  <div className="grid grid-cols-7">
                    {days.map((day) => {
                      const outside = !isSameMonth(day, viewMonth);
                      const isStart = !!draft.start && isSameDay(day, draft.start);
                      const isEnd = !!draft.end && isSameDay(day, draft.end);
                      const hasRange = !!draft.start && !!draft.end;
                      const inRange = hasRange && isWithinInterval(startOfDay(day), { start: startOfDay(draft.start!), end: startOfDay(draft.end!) });
                      const edge = isStart || isEnd;
                      return (
                        <div key={day.toISOString()} className="relative h-6 flex items-center justify-center">
                          {inRange && !edge && <div className="absolute inset-y-0.5 inset-x-0 bg-slate-100 dark:bg-zinc-800" />}
                          <button type="button" onClick={() => onDayClick(day)}
                            className={`relative z-10 w-6 h-6 flex items-center justify-center rounded-md text-[10px] font-bold ${
                              edge ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                              : outside ? 'text-slate-300 dark:text-zinc-600 hover:bg-slate-100 dark:hover:bg-zinc-800'
                              : 'text-pine dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800'}`}>
                            {format(day, 'd')}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Individual dates + Apply */}
          <div className="flex items-center gap-1.5 px-1.5 py-1.5 border-t border-slate-200 dark:border-zinc-800">
            <input type="date" value={fmtInput(draft.start)} onChange={(e) => setEdge('start', e.target.value)} className={dateInput} aria-label="Start date" />
            <input type="date" value={fmtInput(draft.end)} onChange={(e) => setEdge('end', e.target.value)} className={dateInput} aria-label="End date" />
            <button type="button" onClick={applyDraft} className="shrink-0 px-2.5 py-1 bg-pine hover:opacity-90 text-white rounded-md text-[11px] font-bold">Apply</button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default DateRangePicker;
