import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

/**
 * Which animals a product is for (user, 2026-12-12): a line of choice chips for
 * the common ones, multi-choice, and at the end a searchable dropdown for the
 * rest. Nothing picked = suits any animal. Stored on the product as
 * `metadata.species`, the same field clinic stock items carry, so it rides onto
 * the clinic's stock on PO receive.
 */
export const COMMON_ANIMALS = ['Dog', 'Cat', 'Fish', 'Horse', 'Cattle', 'Goat', 'Sheep', 'Pig', 'Poultry', 'Rabbit', 'Bird'];
const EXTRA_ANIMALS = ['Camel', 'Donkey', 'Reptile', 'Tortoise', 'Hamster', 'Guinea pig', 'Small mammal', 'Duck', 'Turkey', 'Bee', 'Wildlife'];

interface Props {
  value: string[];
  onChange: (next: string[]) => void;
  /** Extra names from the species reference list. */
  extraOptions?: string[];
}

const AnimalPicker: React.FC<Props> = ({ value, onChange, extraOptions = [] }) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const norm = (s: string) => s.trim().toLowerCase();
  const has = (n: string) => value.some((v) => norm(v) === norm(n));
  const toggle = (n: string) => onChange(has(n) ? value.filter((v) => norm(v) !== norm(n)) : [...value, n]);

  const more = useMemo(() => {
    const seen = new Set(COMMON_ANIMALS.map(norm));
    return [...EXTRA_ANIMALS, ...extraOptions].filter((n) => {
      const k = norm(n);
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    }).sort((a, b) => a.localeCompare(b));
  }, [extraOptions]);
  const shown = more.filter((n) => norm(n).includes(norm(q)));
  // Picked names that are not one of the chips (from the dropdown, or typed).
  const picked = value.filter((v) => !COMMON_ANIMALS.some((c) => norm(c) === norm(v)));
  const canCreate = q.trim() && !more.some((n) => norm(n) === norm(q)) && !COMMON_ANIMALS.some((n) => norm(n) === norm(q)) && !has(q);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {COMMON_ANIMALS.map((a) => {
        const on = has(a);
        return (
          <button
            key={a}
            type="button"
            onClick={() => toggle(a)}
            aria-pressed={on}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold transition-all ${
              on
                ? 'bg-seafoam text-white border-seafoam shadow-sm'
                : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:border-seafoam/60'
            }`}
          >
            {on && <Check size={12} strokeWidth={3} />} {a}
          </button>
        );
      })}
      {picked.map((a) => (
        <button
          key={a}
          type="button"
          onClick={() => toggle(a)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold bg-seafoam text-white border-seafoam shadow-sm"
          title="Remove"
        >
          {a} <X size={12} strokeWidth={3} />
        </button>
      ))}

      <div className="relative" ref={wrap}>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-dashed border-slate-300 dark:border-zinc-600 text-xs font-bold text-slate-500 dark:text-zinc-400 hover:border-seafoam hover:text-seafoam transition-colors"
        >
          More animals <ChevronDown size={13} className={open ? 'rotate-180 transition-transform' : 'transition-transform'} />
        </button>
        {open && (
          <div className="absolute z-40 mt-2 w-64 rounded-2xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl p-2">
            <div className="relative mb-1.5">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (shown[0]) { if (!has(shown[0])) toggle(shown[0]); setQ(''); }
                    else if (canCreate) { toggle(q.trim()); setQ(''); }
                  }
                }}
                placeholder="Search animals…"
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-semibold outline-none focus:ring-2 focus:ring-seafoam/20"
              />
            </div>
            <div className="max-h-52 overflow-y-auto">
              {shown.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => toggle(n)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-left hover:bg-slate-50 dark:hover:bg-zinc-800"
                >
                  {n} {has(n) && <Check size={13} className="text-seafoam" />}
                </button>
              ))}
              {canCreate && (
                <button type="button" onClick={() => { toggle(q.trim()); setQ(''); }} className="w-full px-3 py-2 rounded-lg text-xs font-bold text-left text-seafoam hover:bg-seafoam/5">
                  Add “{q.trim()}”
                </button>
              )}
              {shown.length === 0 && !canCreate && <p className="px-3 py-2 text-xs text-slate-400">Nothing found</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnimalPicker;
