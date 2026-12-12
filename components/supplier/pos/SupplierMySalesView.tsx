import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Receipt, RefreshCw, TrendingUp, ShoppingBag, Wallet, Info } from 'lucide-react';
import { supplierPosAPI, type MySalesReport } from '../../../services/modules/supplierPos.api';
import { SoftTile } from '../../shared/stats/ColorTiles';
import LoadingSpinner from '../../shared/common/LoadingSpinner';
import { useAuth } from '../../../contexts/AuthContext';

const ymd = (d: Date) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
const MAX_BACK = 14;

/**
 * My sales: the signed-in person's own takings, day by day. A cashier can look back two weeks, no further (the
 * server clamps it too). A manager or owner has no cap here (user, 2026-12-12).
 */
const SupplierMySalesView: React.FC = () => {
  const { user } = useAuth();
  const role = (user as any)?.supplierRole as string | undefined;
  const capped = !!role && !['OWNER', 'MANAGER'].includes(role);
  const today = ymd(new Date());
  const earliest = useMemo(() => { const d = new Date(); d.setDate(d.getDate() - (MAX_BACK - 1)); return ymd(d); }, []);
  const [from, setFrom] = useState(() => { const d = new Date(); d.setDate(d.getDate() - 6); return ymd(d); });
  const [to, setTo] = useState(today);
  const [data, setData] = useState<MySalesReport | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    supplierPosAPI.mySales({ from: new Date(`${from}T00:00:00`).toISOString(), to: new Date(`${to}T23:59:59`).toISOString() })
      .then((r) => { if (r.success && r.data) setData(r.data); })
      .finally(() => setLoading(false));
  }, [from, to]);
  useEffect(() => { load(); }, [load]);

  const preset = (days: number) => { const d = new Date(); d.setDate(d.getDate() - (days - 1)); setFrom(ymd(d)); setTo(today); };
  const money = (n: number) => `${data?.currency ?? 'KES'} ${Math.round(n).toLocaleString()}`;
  const minDate = capped ? earliest : undefined;
  const maxTotal = Math.max(1, ...(data?.days ?? []).map((d) => d.total));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-pine dark:text-zinc-100">My sales</h1>
          <p className="text-[11px] font-bold text-slate-400 mt-0.5">Your own till sales, day by day.</p>
        </div>
        <button onClick={load} className="p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 text-slate-400 hover:text-pine" aria-label="Refresh"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /></button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[['Today', 1], ['7 days', 7], ['14 days', 14]].map(([l, n]) => (
          <button key={String(l)} onClick={() => preset(Number(n))} className="px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-500 hover:text-seafoam hover:border-seafoam">{l}</button>
        ))}
        <input type="date" value={from} min={minDate} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} className="h-9 px-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm" />
        <span className="text-slate-400 text-xs">to</span>
        <input type="date" value={to} min={from} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} className="h-9 px-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm" />
      </div>
      {capped && <p className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5"><Info size={12} /> You can look back up to {MAX_BACK} days.</p>}

      {loading && !data ? <div className="py-16 text-center"><LoadingSpinner size="sm" /></div> : data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <SoftTile compact label="Sales" value={String(data.summary.count)} icon={Receipt} tone="sky" />
            <SoftTile compact label="Total taken" value={money(data.summary.total)} icon={Wallet} tone="pine" />
            <SoftTile compact label="Average sale" value={money(data.summary.average)} icon={TrendingUp} tone="violet" />
            <SoftTile compact label="Items sold" value={String(Math.round(data.summary.units))} icon={ShoppingBag} tone="amber" />
          </div>

          {Object.keys(data.summary.byMethod).length > 0 && (
            <div className="flex flex-wrap gap-2">
              {Object.entries(data.summary.byMethod).map(([m, v]) => (
                <span key={m} className="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-[11px] font-bold text-slate-600 dark:text-zinc-300">{m.replace('_', ' ')} · {money(v)}</span>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
            <p className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-3">Day by day</p>
            {data.days.length === 0 ? <p className="text-sm text-slate-400 py-6 text-center">No sales in these dates.</p> : (
              <div className="space-y-2.5">
                {data.days.map((d) => (
                  <div key={d.day}>
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="font-bold text-pine dark:text-zinc-100">{new Date(`${d.day}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                      <span className="tabular-nums text-slate-500">{d.count} sale{d.count === 1 ? '' : 's'} · <b className="text-pine dark:text-zinc-100">{money(d.total)}</b>{d.voided > 0 ? <span className="text-rose-500"> · {d.voided} voided</span> : null}</span>
                    </div>
                    <div className="h-2 mt-1 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-500" style={{ width: `${(d.total / maxTotal) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
            <p className="px-4 pt-4 pb-2 text-[11px] font-black uppercase tracking-widest text-slate-400">Sales</p>
            <div className="divide-y divide-slate-100 dark:divide-zinc-800">
              {data.sales.map((s) => (
                <div key={s.id} className="px-4 py-3 flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-mono font-bold text-pine dark:text-zinc-100">{s.saleNumber}{s.status === 'VOIDED' && <span className="ml-2 text-[9px] font-black uppercase text-rose-500">Voided</span>}</p>
                    <p className="text-[11px] text-slate-400 truncate">{new Date(s.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })} · {s.items.join(', ')}{s.itemCount > 3 ? ` +${s.itemCount - 3} more` : ''}</p>
                  </div>
                  <span className={`text-[13px] font-black tabular-nums ${s.status === 'VOIDED' ? 'text-slate-400 line-through' : 'text-pine dark:text-zinc-100'}`}>{money(s.total)}</span>
                </div>
              ))}
              {data.sales.length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-400">No sales yet.</p>}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default SupplierMySalesView;
