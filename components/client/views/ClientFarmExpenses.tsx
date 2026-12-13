import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, ChevronRight } from 'lucide-react';
import FarmRangeBar, { rangeFor, rangeLabel, type FarmRange } from './FarmRangeBar';
import LoadingSpinner from '../../shared/common/LoadingSpinner';
import { clientPortalAPI, LEDGER_CATEGORIES, type PortalLedgerEntry } from '../../../services/modules/clientPortal.api';
import { useActiveFarm } from '../useActiveFarm';
import { trim } from './farmStock';

const KES = (n: number) => `KES ${Math.round(n).toLocaleString()}`;
const catLabel = (k: string) => LEDGER_CATEGORIES.EXPENSE.find((c) => c.key === k)?.label ?? k;

/** Everything the farm paid for: cards on a phone, a table on a desktop, with the shared date picker, search and a category filter. */
const ClientFarmExpenses: React.FC = () => {
  const f = useActiveFarm();
  const navigate = useNavigate();
  const [range, setRange] = useState<FarmRange>(rangeFor('month'));
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('ALL');
  const [rows, setRows] = useState<PortalLedgerEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    if (!f.farmId) return;
    setLoading(true);
    clientPortalAPI.getFarmLedger(f.farmId, { from: range.from, to: range.to, direction: 'EXPENSE', limit: 500 })
      .then((r) => { if (r.success && r.data) setRows(r.data.entries); })
      .finally(() => setLoading(false));
  }, [f.farmId, range.from, range.to]);
  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => rows
    .filter((e) => cat === 'ALL' || e.category === cat)
    .filter((e) => !q.trim() || `${e.item} ${e.animalGroupName ?? ''} ${e.farmAnimalName ?? ''} ${e.vendorName ?? ''}`.toLowerCase().includes(q.trim().toLowerCase())), [rows, cat, q]);
  const total = shown.reduce((n, e) => n + e.amount, 0);

  if (f.loading) return <div className="cp-card px-5 py-12 text-center"><LoadingSpinner size="sm" /></div>;
  if (!f.farm) return <div className="cp-card px-5 py-12 text-center"><p className="text-sm font-bold">Add your farm first</p><button className="cp-btn mt-3" onClick={() => navigate('/client/farm')}>Go to My Farm</button></div>;

  const who = (e: PortalLedgerEntry) => e.farmAnimalName || e.animalGroupName || 'Whole farm';
  return (
    <div className="space-y-4">
      <h1 className="sr-only">Expenses</h1>
      <FarmRangeBar
        range={range} onRange={setRange} q={q} onQ={setQ} placeholder="Search expenses"
        filters={[{ key: 'ALL', label: 'All' }, ...LEDGER_CATEGORIES.EXPENSE.map((c) => ({ key: c.key, label: c.label }))]}
        filter={cat} onFilter={setCat}
      />
      <div className="cp-card p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-black uppercase tracking-widest cp-muted">Spent · {rangeLabel(range)}</p>
          <p className="text-xl font-black tabular-nums mt-0.5">{KES(total)}</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <p className="text-[11px] cp-muted">{shown.length} expense{shown.length === 1 ? '' : 's'}</p>
          <button type="button" onClick={() => navigate('/client/farm?record=EXPENSE')} className="cp-btn !py-2 !px-3.5 text-[11px] inline-flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" /> Add expense</button>
        </div>
      </div>
      {loading && shown.length === 0 ? <div className="py-8 text-center"><LoadingSpinner size="sm" /></div> : shown.length === 0 ? (
        <div className="cp-card py-8 text-center"><p className="text-sm cp-muted">No expenses in this period.</p></div>
      ) : (
        <>
          <div className="space-y-2 md:hidden">
            {shown.map((e) => (
              <div key={e.id} className="cp-card p-3.5 flex items-center gap-3 cursor-pointer" onClick={() => navigate(`/client/farm/record/expense/${e.id}`)}>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] cp-muted">{new Date(e.entryDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} · {catLabel(e.category)}</p>
                  <p className="text-[13px] font-black truncate mt-0.5">{e.item}</p>
                  <p className="text-[11px] cp-muted truncate">{[who(e), e.quantity != null ? `${trim(e.quantity)} ${(e.unit || '').toLowerCase()}` : null, e.vendorName].filter(Boolean).join(' · ')}</p>
                </div>
                <p className="text-[13px] font-black tabular-nums shrink-0">{KES(e.amount)}</p>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
            ))}
          </div>
          <div className="cp-card overflow-hidden hidden md:block">
            <table className="w-full text-left text-[12px]">
              <thead className="text-[10px] uppercase tracking-widest cp-muted border-b" style={{ borderColor: 'var(--cp-border)' }}>
                <tr><th className="px-4 py-2.5">Date</th><th>Category</th><th>Item</th><th>For</th><th>Quantity</th><th>Paid to</th><th className="text-right pr-4">Amount</th></tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--cp-border)' }}>
                {shown.map((e) => (
                  <tr key={e.id} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-zinc-800/40" onClick={() => navigate(`/client/farm/record/expense/${e.id}`)}>
                    <td className="px-4 py-2.5 whitespace-nowrap cp-muted">{new Date(e.entryDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                    <td>{catLabel(e.category)}</td><td className="font-bold">{e.item}</td><td>{who(e)}</td>
                    <td className="tabular-nums cp-muted">{e.quantity != null ? `${trim(e.quantity)} ${(e.unit || '').toLowerCase()}` : '—'}</td>
                    <td className="cp-muted">{e.vendorName ?? '—'}</td>
                    <td className="text-right pr-4 font-black tabular-nums">{KES(e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default ClientFarmExpenses;
