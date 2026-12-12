import React, { useCallback, useEffect, useState } from 'react';
import { Search, RefreshCw, Phone, ShoppingBag, Check } from 'lucide-react';
import { supplierShopAPI, type ShopOrder } from '../../../services/modules/supplierShop.api';
import { DateRangePicker, type DateRange } from '../../shared/common/DateRangePicker';
import ShopOrderControls from './ShopOrderControls';
import LoadingSpinner from '../../shared/common/LoadingSpinner';

const FILTERS: { id: string; label: string; params: Record<string, string> }[] = [
  { id: 'all', label: 'All', params: {} },
  { id: 'open', label: 'Not fulfilled', params: { fulfilment: 'PENDING' } },
  { id: 'done', label: 'Fulfilled', params: { fulfilment: 'FULFILLED' } },
  { id: 'unpaid', label: 'Not paid', params: { payment: 'UNPAID' } },
];

/** Orders customers placed on the shop page: fulfil them and record whether they were paid. */
const SupplierShopOrders: React.FC<{ currency?: string }> = ({ currency = 'KES' }) => {
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [channel, setChannel] = useState<'' | 'SHOP_PAGE' | 'WEBSITE'>('');
  const [q, setQ] = useState('');
  const [range, setRange] = useState<DateRange | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    const f = FILTERS.find((x) => x.id === filter)!;
    const to = range?.end ? new Date(new Date(range.end).setHours(23, 59, 59, 999)).toISOString() : undefined;
    supplierShopAPI.listShopOrders({ ...f.params, channel: channel || undefined as any, q: q.trim() || undefined as any, from: range?.start ? range.start.toISOString() : undefined as any, to: to as any })
      .then((r) => { if (r.success && r.data) setOrders(r.data.orders); })
      .finally(() => setLoading(false));
  }, [filter, channel, q, range]);
  useEffect(() => { const t = setTimeout(load, q ? 300 : 0); return () => clearTimeout(t); }, [load, q]);

  const money = (n: number) => `${currency} ${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  const open = orders.filter((o) => o.fulfilmentStatus === 'PENDING').length;
  const unpaid = orders.filter((o) => o.paymentStatus === 'UNPAID' && o.fulfilmentStatus !== 'CANCELLED').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[12rem]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order number, name or phone" className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm" />
        </div>
        <DateRangePicker value={range} onChange={setRange} />
        <button onClick={load} className="p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 text-slate-400 hover:text-pine" aria-label="Refresh"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /></button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {([['', 'Both'], ['SHOP_PAGE', 'VetHubCore shop'], ['WEBSITE', 'Own website']] as const).map(([id, label]) => (
          <button key={id} onClick={() => setChannel(id)} className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider border ${channel === id ? 'bg-violet-600 text-white border-violet-600' : 'bg-white dark:bg-zinc-900 text-slate-500 border-slate-200 dark:border-zinc-800'}`}>{label}</button>
        ))}
        <span className="w-px h-5 bg-slate-200 dark:bg-zinc-700 mx-1" />
        {FILTERS.map((f) => (
          <button key={f.id} onClick={() => setFilter(f.id)} className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider border ${filter === f.id ? 'bg-pine text-white border-pine' : 'bg-white dark:bg-zinc-900 text-slate-500 border-slate-200 dark:border-zinc-800'}`}>{f.label}</button>
        ))}
        <span className="ml-auto text-[11px] font-bold text-slate-400">{orders.length} orders · {open} to fulfil · {unpaid} not paid</span>
      </div>

      {loading && orders.length === 0 ? <div className="py-16 text-center"><LoadingSpinner size="sm" /></div> : orders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-14 text-center">
          <ShoppingBag className="mx-auto text-slate-300" size={34} />
          <p className="mt-3 text-sm font-bold text-slate-600 dark:text-zinc-300">No shop-page orders here</p>
          <p className="text-xs text-slate-400 mt-1">Orders customers send from your shop page appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-black text-pine dark:text-zinc-100">{o.orderNumber} · {o.customerName} <span className="ml-1 px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase bg-violet-100 text-violet-700">{o.channel === 'WEBSITE' ? 'Own website' : 'VetHubCore shop'}</span></p>
                  <p className="text-[11px] text-slate-400 flex items-center gap-2">
                    {new Date(o.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                    {o.customerPhone && <a href={`tel:${o.customerPhone}`} className="inline-flex items-center gap-1 text-seafoam"><Phone size={10} />{o.customerPhone}</a>}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[15px] font-black tabular-nums text-pine dark:text-zinc-100">{money(o.total)}</p>
                  {o.paymentStatus === 'PAID' ? <Check size={14} className="ml-auto text-emerald-600" aria-label="Paid" /> : <span className="block text-slate-400 leading-none" aria-label="Not paid">—</span>}
                </div>
              </div>
              <p className="mt-2 text-[12px] text-slate-500 dark:text-zinc-400">{o.items.map((i) => `${i.quantity} × ${i.name}`).join(' · ')}</p>
              {o.note && <p className="mt-1 text-[11px] italic text-slate-400">“{o.note}”</p>}
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
                <ShopOrderControls
                  orderId={o.id}
                  fulfilment={o.fulfilmentStatus}
                  payment={o.paymentStatus}
                  onChanged={(n) => setOrders((cur) => cur.map((x) => (x.id === o.id ? { ...x, ...n } : x)))}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SupplierShopOrders;
