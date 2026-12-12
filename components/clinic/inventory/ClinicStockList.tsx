import React, { useEffect, useMemo, useState } from 'react';
import { Package, TrendingDown, AlertTriangle, Layers, Search, MoreVertical } from 'lucide-react';
import type { InventoryItem, InventoryStatus } from '../../../types';
import { SoftTile } from '../../shared/stats/ColorTiles';
import Pagination from '../../shared/common/Pagination';
import { usePagination } from '../../../hooks/usePagination';

/**
 * The clinic's stock list, in the supplier stockroom's layout: four clickable
 * tiles (Low / Out filter the list), search + status + category, and a row per
 * product with Restock and Adjust at the end. One branch only — whichever the
 * sidebar has selected; there is deliberately no switcher on this page.
 */

type Status = InventoryStatus | 'ALL';

export interface StockTileSummary { lines: number; low: number; out: number; value: number }

/**
 * ⚠️ DERIVED from quantity and the reorder level, not trusted from `status`: the dashboard's alerts count the
 * same way, and a stored status can lag a sale (the tile said 0 low while the dashboard listed 3).
 */
export const stateOf = (i: InventoryItem): InventoryStatus => {
  if (i.status === 'EXPIRED') return 'EXPIRED';
  const q = Number(i.quantity), min = Number(i.minThreshold ?? 0);
  if (q <= 0) return 'OUT_OF_STOCK';
  if (min > 0 && q <= min) return 'LOW_STOCK';
  return 'IN_STOCK';
};

export const summarise = (items: InventoryItem[]): StockTileSummary => ({
  lines: items.length,
  low: items.filter((i) => stateOf(i) === 'LOW_STOCK').length,
  out: items.filter((i) => stateOf(i) === 'OUT_OF_STOCK').length,
  value: items.reduce((s, i) => s + Number(i.quantity) * Number(i.costPrice || 0), 0),
});

export const StockTiles: React.FC<{
  summary: StockTileSummary; currency: string;
  onPick: (s: Status) => void;
}> = ({ summary, currency, onPick }) => (
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
    <SoftTile compact label="Stock lines" value={String(summary.lines)} icon={Package} tone="sky" onClick={() => onPick('ALL')} />
    <SoftTile compact label="Low stock" value={String(summary.low)} icon={TrendingDown} tone={summary.low ? 'amber' : 'violet'} onClick={() => onPick('LOW_STOCK')} />
    <SoftTile compact label="Out of stock" value={String(summary.out)} icon={AlertTriangle} tone={summary.out ? 'rose' : 'indigo'} onClick={() => onPick('OUT_OF_STOCK')} />
    <SoftTile compact label="Stock value at cost" value={`${currency} ${Math.round(summary.value).toLocaleString()}`} icon={Layers} tone="pine" />
  </div>
);

export interface RowAction { label: string; on: (i: InventoryItem) => void; show: boolean }

const ClinicStockList: React.FC<{
  items: InventoryItem[];
  currency: string;
  canStock: boolean;
  menu: RowAction[];
  onRestock: (i: InventoryItem) => void;
  onAdjust: (i: InventoryItem) => void;
  onOpen: (i: InventoryItem) => void;
  /** Tile picks made on another page arrive here. */
  initialStatus?: Status;
  loading?: boolean;
}> = ({ items, currency, canStock, menu, onRestock, onAdjust, onOpen, initialStatus = 'ALL' }) => {
  const [status, setStatus] = useState<Status>(initialStatus);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [menuId, setMenuId] = useState<string | null>(null);

  const summary = useMemo(() => summarise(items), [items]);
  const categories = useMemo(() => [...new Set(items.map((i) => i.category).filter(Boolean))].sort(), [items]);
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (q && !(i.name.toLowerCase().includes(q) || (i.sku || '').toLowerCase().includes(q))) return false;
      if (category !== 'ALL' && i.category !== category) return false;
      if (status !== 'ALL' && stateOf(i) !== status) return false;
      return true;
    });
  }, [items, search, category, status]);

  const { paginatedItems, paginationMeta, handlePageChange, handleLimitChange, resetPage } = usePagination(visible, 25);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { resetPage(); }, [search, category, status]);

  const fmtDate = (v?: string | null) => {
    const d = v ? new Date(v) : null;
    return d && !isNaN(d.getTime()) ? d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  };
  const money = (n: number) => `${currency} ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  const COLS = 'md:grid-cols-[2.5fr_1fr_1fr_1.1fr_1fr_auto]';

  return (
    <>
      <StockTiles summary={summary} currency={currency} onPick={(s) => { setStatus(s); document.getElementById('stock-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} />

      <div id="stock-list" className="flex flex-wrap gap-2 scroll-mt-20">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or SKU"
            className="w-full pl-9 pr-3 py-2 text-xs font-semibold border border-slate-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-900" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value as Status)} className="sup-select">
          <option value="ALL">All stock</option>
          <option value="IN_STOCK">In stock</option>
          <option value="LOW_STOCK">Low stock</option>
          <option value="OUT_OF_STOCK">Out of stock</option>
          <option value="EXPIRED">Expired</option>
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="sup-select">
          <option value="ALL">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl">
        <div className={`hidden md:grid ${COLS} gap-3 px-4 py-2.5 border-b border-slate-100 dark:border-zinc-800 text-[9px] font-black uppercase tracking-widest text-slate-400`}>
          <span>Product</span><span>On shelf</span><span>Reorder at</span><span>Expires</span><span>Value at cost</span><span />
        </div>
        {visible.length === 0 ? (
          <p className="text-center text-sm text-slate-400 py-14 font-bold">{items.length === 0 ? 'Nothing stocked yet' : 'Nothing matches'}</p>
        ) : paginatedItems.map((i) => (
          <div key={i.id} className={`grid ${COLS} gap-1 md:gap-3 px-4 py-3 border-b last:border-b-0 border-slate-100 dark:border-zinc-800 items-center`}>
            <button type="button" onClick={() => onOpen(i)} className="min-w-0 text-left" title="View details">
              <p className="text-xs font-black text-pine dark:text-zinc-100 truncate hover:text-seafoam">{i.name}</p>
              <p className="text-[10px] text-slate-400 font-semibold truncate">
                {i.sku}{i.batchNumber ? ` · batch ${i.batchNumber}` : ''}{i.status === 'EXPIRED' ? ' · EXPIRED STOCK' : ''}
              </p>
            </button>
            <div className="flex md:block items-center gap-2">
              <span className={`text-sm font-black tabular-nums ${stateOf(i) === 'OUT_OF_STOCK' ? 'text-red-500' : stateOf(i) === 'LOW_STOCK' ? 'text-amber-600' : 'text-pine dark:text-zinc-100'}`}>{i.quantity}</span>
              <span className="text-[10px] text-slate-400 font-semibold ml-1">{(i.unit || '').toLowerCase()}</span>
            </div>
            <p className="text-[11px] text-slate-400 font-semibold tabular-nums">{i.minThreshold}</p>
            <p className={`text-[11px] font-semibold ${i.status === 'EXPIRED' ? 'text-red-500' : 'text-slate-500 dark:text-zinc-400'}`}>{fmtDate(i.expiryDate)}</p>
            <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 tabular-nums">{money(Number(i.quantity) * Number(i.costPrice || 0))}</p>
            <div className="flex items-center gap-1.5 justify-self-end relative">
              {canStock && (
                <>
                  <button onClick={() => onRestock(i)} className="sup-btn !py-1.5 !px-2.5">Restock</button>
                  <button onClick={() => onAdjust(i)} className="sup-btn-ghost !py-1.5 !px-2.5">Adjust</button>
                </>
              )}
              <button onClick={() => setMenuId(menuId === String(i.id) ? null : String(i.id))} className="p-1.5 text-slate-400 hover:text-pine rounded-lg" title="More"><MoreVertical size={15} /></button>
              {menuId === String(i.id) && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuId(null)} />
                  <div className="absolute right-0 top-8 z-20 w-40 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xl py-1">
                    {menu.filter((m) => m.show).map((m) => (
                      <button key={m.label} onClick={() => { setMenuId(null); m.on(i); }}
                        className="w-full px-3 py-2 text-left text-[11px] font-bold text-pine dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800">{m.label}</button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
        <Pagination meta={paginationMeta} onPageChange={handlePageChange} onLimitChange={handleLimitChange} showLimitSelector />
      </div>
    </>
  );
};

export default ClinicStockList;
