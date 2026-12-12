import React, { useState } from 'react';
import SupplierAnalyticsView from './SupplierAnalyticsView';
import SupplierTransactions from './SupplierTransactions';

/**
 * Analytics: a dropdown between the business-intelligence report and the full list of transactions (till,
 * shop-page orders, clinic orders) (user, 2026-12-12).
 */
const SupplierAnalyticsHub: React.FC<{ setView?: (v: string) => void }> = ({ setView }) => {
  const [mode, setMode] = useState<'BI' | 'TX'>('BI');
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <label htmlFor="analytics-mode" className="text-[10px] font-black uppercase tracking-widest text-slate-400">View</label>
        <select
          id="analytics-mode"
          value={mode}
          onChange={(e) => setMode(e.target.value as 'BI' | 'TX')}
          className="text-sm font-bold border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 bg-white dark:bg-zinc-900 text-pine dark:text-zinc-100"
        >
          <option value="BI">Business intelligence</option>
          <option value="TX">All transactions</option>
        </select>
      </div>
      {mode === 'BI' ? <SupplierAnalyticsView setView={setView} /> : <SupplierTransactions />}
    </div>
  );
};

export default SupplierAnalyticsHub;
