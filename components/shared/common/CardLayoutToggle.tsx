import React, { useCallback, useState } from 'react';
import { LayoutGrid, Rows3 } from 'lucide-react';

/**
 * One card per row, or the usual several (user, 2026-12-12: "an icon to switch it to 1 by 1"). Remembered per page
 * on this device. `single` flips the page's grid to a single column.
 */
export const useCardLayout = (key: string) => {
  const storeKey = `vethub:cardlayout:${key}`;
  const [single, setSingle] = useState<boolean>(() => { try { return localStorage.getItem(storeKey) === '1'; } catch { return false; } });
  const toggle = useCallback(() => {
    setSingle((v) => { const n = !v; try { localStorage.setItem(storeKey, n ? '1' : '0'); } catch { /* ignore */ } return n; });
  }, [storeKey]);
  return { single, toggle };
};

const CardLayoutToggle: React.FC<{ single: boolean; onToggle: () => void; className?: string }> = ({ single, onToggle, className = '' }) => (
  <button
    type="button"
    onClick={onToggle}
    title={single ? 'Show cards side by side' : 'Show one card per row'}
    aria-label={single ? 'Show cards side by side' : 'Show one card per row'}
    className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 hover:text-seafoam hover:border-seafoam transition-colors text-[10px] font-black uppercase tracking-widest ${className}`}
  >
    {single ? <LayoutGrid size={13} /> : <Rows3 size={13} />}
    {single ? 'Grid' : '1 per row'}
  </button>
);

export default CardLayoutToggle;
