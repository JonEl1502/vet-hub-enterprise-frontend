import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, RefreshCw, Check } from 'lucide-react';
import { supplierShopAPI, type SupplierTransaction } from '../../../services/modules/supplierShop.api';
import { DateRangePicker, type DateRange } from '../../shared/common/DateRangePicker';
import { useSupplierBranch } from '../../../contexts/SupplierBranchContext';
import { useAuth } from '../../../contexts/AuthContext';
import ShopOrderControls from '../orders/ShopOrderControls';
import LoadingSpinner from '../../shared/common/LoadingSpinner';

const SOURCES = [
  { id: 'ALL', label: 'All' },
  { id: 'SHOP', label: 'VetHubCore shop' },
  { id: 'WEBSITE', label: 'Own website' },
  { id: 'TILL', label: 'Till (POS)' },
  { id: 'CLINIC', label: 'Clinic orders' },
] as const;

const SRC_BADGE: Record<string, string> = {
  SHOP: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  TILL: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  CLINIC: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
};
const SRC_LABEL: Record<string, string> = { SHOP: 'VetHubCore shop', WEBSITE: 'Own website', TILL: 'Till', CLINIC: 'Clinic order' };

/** Every sale in one list: till, shop-page orders and clinic orders, filterable by where it came from. */
const SupplierTransactions: React.FC = () => {
  const { user } = useAuth();
  const { activeBranchIds, mainBranchId } = useSupplierBranch();
  const currency = (user?.supplier as any)?.currency || 'KES';
  const [source, setSource] = useState<(typeof SOURCES)[number]['id']>('ALL');
  const [q, setQ] = useState('');
  const [range, setRange] = useState<DateRange | null>(() => {
    const end = new Date(); end.setHours(23, 59, 59, 999);
    const start = new Date(); start.setDate(start.getDate() - 29); start.setHours(0, 0, 0, 0);
    return { start, end };
  });
  const [rows, setRows] = useState<SupplierTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const branchIds = useMemo(
    () => activeBranchIds.map((id) => (id === '__main__' ? String(mainBranchId || '') : String(id))).filter((x) => /^\d+$/.test(x)).join(','),
    [activeBranchIds, mainBranchId],
  );

  const load = useCallback(() => {
    setLoading(true);
    const to = range?.end ? new Date(new Date(range.end).setHours(23, 59, 59, 999)).toISOString() : undefined;
    supplierShopAPI.transactions({ source, q: q.trim(), from: range?.start ? new Date(new Date(range.start).setHours(0, 0, 0, 0)).toISOString() : '', to: to || '', branchIds })
      .then((r) => { if (r.success && r.data) setRows(r.data.transactions); })
      .finally(() => setLoading(false));
  }, [source, q, range, branchIds]);
  useEffect(() => { const t = setTimeout(load, q ? 300 : 0); return () => clearTimeout(t); }, [load, q]);

  const money = (n: number) => `${currency} ${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  const counted = rows.filter((r) => r.fulfilment !== 'CANCELLED' && r.fulfilment !== 'VOIDED');
  const total = counted.reduce((n, r) => n + r.total, 0);
  const unpaid = counted.filter((r) => r.payment === 'UNPAID').reduce((n, r) => n + r.total, 0);

  const statusPill = (r: SupplierTransaction) => {
    const f = r.fulfilment, p = r.payment;
    if (f === 'VOIDED') return <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-slate-200 text-slate-600">Voided</span>;
    if (f === 'CANCELLED') return <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-rose-100 text-rose-700">Cancelled</span>;
    return (
      <span className="inline-flex gap-1">
        <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase ${f === 'FULFILLED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{f === 'FULFILLED' ? 'Fulfilled' : 'Not fulfilled'}</span>
        <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase ${p === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{p === 'PAID' ? 'Paid' : 'Not paid'}</span>
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-pine dark:text-zinc-100">All transactions</h1>
        <p className="text-[11px] font-bold text-slate-400 mt-0.5">Till sales, shop-page orders and clinic orders in one place.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[12rem]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Reference, customer or phone" className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm" />
        </div>
        <DateRangePicker value={range} onChange={setRange} />
        <button onClick={load} className="p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 text-slate-400 hover:text-pine" aria-label="Refresh"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /></button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {SOURCES.map((s) => (
          <button key={s.id} onClick={() => setSource(s.id)} className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider border ${source === s.id ? 'bg-pine text-white border-pine' : 'bg-white dark:bg-zinc-900 text-slate-500 border-slate-200 dark:border-zinc-800'}`}>{s.label}</button>
        ))}
        <span className="ml-auto text-[11px] font-bold text-slate-500 dark:text-zinc-400">{counted.length} transactions · {money(total)}{unpaid > 0 ? ` · ${money(unpaid)} not paid` : ''}</span>
      </div>

      {loading && rows.length === 0 ? <div className="py-16 text-center"><LoadingSpinner size="sm" /></div> : rows.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-14 text-center text-sm text-slate-500">No transactions in these dates.</div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
          <div className="hidden md:grid grid-cols-[7.5rem_9rem_1fr_9rem_5rem_8rem] gap-3 px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100 dark:border-zinc-800">
            <span>Date</span><span>Reference</span><span>Customer</span><span>Source</span><span className="text-right">Items</span><span className="text-right">Total</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-zinc-800">
            {rows.map((r) => (
              <div key={r.key} className="px-4 py-3">
                <div className="grid md:grid-cols-[7.5rem_9rem_1fr_9rem_5rem_8rem] gap-x-3 gap-y-1 items-center">
                  <span className="text-[12px] text-slate-500 tabular-nums">{new Date(r.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: '2-digit' })}<span className="text-slate-300"> · {new Date(r.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></span>
                  <span className="text-[12px] font-mono font-bold text-pine dark:text-zinc-100 truncate">{r.reference}</span>
                  <span className="min-w-0 text-[13px] font-semibold truncate">{r.customer}{r.branch ? <span className="text-slate-400 font-normal"> · {r.branch}</span> : null}</span>
                  <span><span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${SRC_BADGE[r.source]}`}>{SRC_LABEL[r.channel === 'WEBSITE' ? 'WEBSITE' : r.source]}</span></span>
                  <span className="text-right text-[12px] text-slate-500 tabular-nums">{r.items}</span>
                  <span className="text-right text-[13px] font-black tabular-nums">{money(r.total)}
                    {r.payment === 'PAID' ? <Check size={13} className="ml-auto text-emerald-600" aria-label="Paid" /> : r.payment === 'UNPAID' ? <span className="block text-slate-400 leading-none" aria-label="Not paid">—</span> : null}
                  </span>
                </div>
                <div className="mt-2">
                  {r.source === 'SHOP' ? (
                    <ShopOrderControls
                      compact
                      orderId={r.id}
                      fulfilment={r.fulfilment}
                      payment={r.payment}
                      onChanged={(n) => setRows((cur) => cur.map((x) => (x.key === r.key ? { ...x, fulfilment: n.fulfilmentStatus, payment: n.paymentStatus } : x)))}
                    />
                  ) : (<span className="inline-flex items-center gap-2">{statusPill(r)}{r.source === 'CLINIC' && <span className="text-[10px] font-semibold text-slate-400">Follows the clinic's order, not editable here</span>}</span>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SupplierTransactions;
