import React, { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { supplierShopAPI } from '../../../services/modules/supplierShop.api';
import { toast } from '../../../services/utils/toast';

type Fulfil = 'PENDING' | 'FULFILLED' | 'CANCELLED';
type Pay = 'UNPAID' | 'PAID';

/**
 * Fulfilment and payment for a shop-page order, set separately (user, 2026-12-12): fulfilled or not, paid or
 * not. A fulfilled order can still be unpaid, and a paid one still waiting to be fulfilled.
 */
const ShopOrderControls: React.FC<{
  orderId: string;
  fulfilment: Fulfil | string;
  payment: Pay | string;
  onChanged: (next: { fulfilmentStatus: Fulfil; paymentStatus: Pay }) => void;
  compact?: boolean;
}> = ({ orderId, fulfilment, payment, onChanged, compact }) => {
  const [busy, setBusy] = useState<string | null>(null);
  const set = async (key: string, body: { fulfilmentStatus?: Fulfil; paymentStatus?: Pay }) => {
    setBusy(key);
    try {
      const r = await supplierShopAPI.updateShopOrder(orderId, body);
      if (r.success && r.data) { onChanged({ fulfilmentStatus: r.data.order.fulfilmentStatus, paymentStatus: r.data.order.paymentStatus }); }
    } catch (e: any) { toast.error(e?.message || 'Could not update the order'); } finally { setBusy(null); }
  };
  const pill = (on: boolean, tone: 'green' | 'amber' | 'red' | 'slate') =>
    `inline-flex items-center gap-1 ${compact ? 'px-2 py-1' : 'px-2.5 py-1.5'} rounded-lg border text-[10px] font-black uppercase tracking-wider transition-colors ${
      on
        ? tone === 'green' ? 'bg-emerald-600 text-white border-emerald-600'
          : tone === 'amber' ? 'bg-amber-500 text-white border-amber-500'
          : tone === 'red' ? 'bg-rose-500 text-white border-rose-500'
          : 'bg-slate-700 text-white border-slate-700'
        : 'bg-white dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 border-slate-200 dark:border-zinc-700 hover:border-slate-400'
    } disabled:opacity-60`;
  const dot = (k: string) => (busy === k ? <Loader2 size={11} className="animate-spin" /> : null);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      <div className="flex items-center gap-1">
        <button className={pill(fulfilment === 'PENDING', 'amber')} disabled={!!busy} onClick={() => set('f1', { fulfilmentStatus: 'PENDING' })}>{dot('f1')}Not fulfilled</button>
        <button className={pill(fulfilment === 'FULFILLED', 'green')} disabled={!!busy} onClick={() => set('f2', { fulfilmentStatus: 'FULFILLED' })}>{dot('f2')}{fulfilment === 'FULFILLED' && <Check size={11} />}Fulfilled</button>
        <button className={pill(fulfilment === 'CANCELLED', 'red')} disabled={!!busy} onClick={() => set('f3', { fulfilmentStatus: 'CANCELLED' })}>{dot('f3')}Cancelled</button>
      </div>
      <div className="flex items-center gap-1">
        <button className={pill(payment === 'UNPAID', 'slate')} disabled={!!busy} onClick={() => set('p1', { paymentStatus: 'UNPAID' })}>{dot('p1')}Not paid</button>
        <button className={pill(payment === 'PAID', 'green')} disabled={!!busy} onClick={() => set('p2', { paymentStatus: 'PAID' })}>{dot('p2')}{payment === 'PAID' && <Check size={11} />}Paid</button>
      </div>
    </div>
  );
};

export default ShopOrderControls;
