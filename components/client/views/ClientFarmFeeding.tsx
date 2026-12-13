import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, ChevronDown } from 'lucide-react';
import CpPage from '../CpPage';
import FarmRangeBar, { rangeFor, rangeLabel, type FarmRange } from './FarmRangeBar';
import FeedFromStoreForm from './FeedFromStoreForm';
import LoadingSpinner from '../../shared/common/LoadingSpinner';
import { clientPortalAPI, type PortalFeeding } from '../../../services/modules/clientPortal.api';
import { useActiveFarm, dayKey } from '../useActiveFarm';
import { trim } from './farmStock';

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/**
 * Feeding: the day's history first (with a day strip to go back through the weeks), and a button to record a
 * feeding. Recording opens the form; saving brings you back to today's list (user, 2026-12-12).
 */
const ClientFarmFeeding: React.FC = () => {
  const f = useActiveFarm();
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const today = dayKey(new Date());
  const [range, setRange] = useState<FarmRange>(rangeFor('month'));
  const [q, setQ] = useState('');
  const [who, setWho] = useState('ALL');
  const [rows, setRows] = useState<PortalFeeding[]>([]);
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  // The Record buttons elsewhere land here with ?record=1: open the form straight away.
  useEffect(() => { if (sp.get('record')) { setRecording(true); setSp({}, { replace: true }); } }, [sp, setSp]);
  const load = useCallback(() => {
    if (!f.farmId) return;
    setLoading(true);
    clientPortalAPI.feedingHistory(f.farmId, range.from, range.to)
      .then((r) => { if (r.success && r.data) setRows(r.data.feedings); })
      .finally(() => setLoading(false));
  }, [f.farmId, range.from, range.to]);
  useEffect(() => { load(); }, [load]);

  if (f.loading) return <div className="cp-card px-5 py-12 text-center"><LoadingSpinner size="sm" /></div>;
  if (!f.farm) {
    return (
      <div className="cp-card px-5 py-12 text-center">
        <p className="text-sm font-bold">Add your farm first</p>
        <button className="cp-btn mt-3" onClick={() => navigate('/client/farm')}>Go to My Farm</button>
      </div>
    );
  }

  if (recording) {
    return (
      <CpPage title="Record feeding" subtitle={f.farm.name} onBack={() => setRecording(false)}>
        <FeedFromStoreForm
          farmId={f.farmId}
          groups={f.groups}
          animals={f.animals}
          isFull={f.isFull}
          onDone={() => { setRecording(false); load(); }}
        />
      </CpPage>
    );
  }

  const needle = q.trim().toLowerCase();
  const shown = rows
    .filter((r) => { const d = dayKey(new Date(r.occurredAt)); return d >= range.from && d <= range.to; })
    .filter((r) => who === 'ALL' || (r.who === 'ALL' ? who === 'FARM' : r.who === 'GROUP' ? who === 'GROUP' : who === 'ANIMAL'))
    .filter((r) => !needle || `${r.itemName} ${r.whoName} ${r.note ?? ''}`.toLowerCase().includes(needle));
  const spent = shown.reduce((n, r) => n + (r.cost ?? 0), 0);

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Feeding</h1>
      {f.farms.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {f.farms.map((x) => (
            <button key={x.id} onClick={() => f.setFarmId(x.id)} className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest whitespace-nowrap ${x.id === f.farmId ? 'bg-pine text-white' : 'bg-white text-slate-500 border border-slate-200'}`}>{x.name}</button>
          ))}
        </div>
      )}
      <FarmRangeBar
        range={range} onRange={setRange} q={q} onQ={setQ} placeholder="Search feed or herd"
        filters={[{ key: 'ALL', label: 'All' }, { key: 'FARM', label: 'Whole farm' }, { key: 'GROUP', label: 'Herds / flocks' }, ...(f.isFull ? [{ key: 'ANIMAL', label: 'Single animals' }] : [])]}
        filter={who} onFilter={setWho}
      />
      <div className="cp-card p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-black uppercase tracking-widest cp-muted">Spent on feed · {rangeLabel(range)}</p>
          <p className="text-xl font-black tabular-nums mt-0.5">KES {Math.round(spent).toLocaleString()}</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <p className="text-[11px] cp-muted text-right">{shown.length} feeding{shown.length === 1 ? '' : 's'}</p>
          <button type="button" onClick={() => setRecording(true)} className="cp-btn !py-2 !px-3.5 text-[11px] inline-flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" /> Add record</button>
        </div>
      </div>
      {loading && shown.length === 0 ? <div className="py-8 text-center"><LoadingSpinner size="sm" /></div> : shown.length === 0 ? (
        <div className="cp-card py-8 text-center">
          <p className="text-sm cp-muted">Nothing recorded in this period.</p>
          <button type="button" onClick={() => setRecording(true)} className="cp-btn mt-3 !py-2 !px-4 text-[11px]">Add record</button>
        </div>
      ) : (
        <div className="space-y-2">
          {shown.map((r) => (
            <div key={r.id} className="cp-card">
              <div className="p-3.5 flex items-center gap-3 cursor-pointer" onClick={() => setOpenId(openId === r.id ? null : r.id)}>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] cp-muted">{new Date(r.occurredAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} · {hhmm(r.occurredAt)}</p>
                  <p className="text-[13px] font-black truncate mt-0.5">{r.itemName}</p>
                  <p className="text-[11px] cp-muted truncate">{r.whoName}{r.note ? ` · ${r.note}` : ''}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[13px] font-black tabular-nums">{trim(r.enteredQty ?? r.quantity)} {(r.enteredUnit || r.baseUnit || '').toLowerCase().replace('_', ' ')}</p>
                  {r.cost != null && <p className="text-[11px] cp-muted tabular-nums">KES {Math.round(r.cost).toLocaleString()}</p>}
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${openId === r.id ? 'rotate-180' : ''}`} />
              </div>
              {openId === r.id && (
                <div className="px-3.5 pb-3.5 text-[12px] space-y-1 border-t" style={{ borderColor: 'var(--cp-border)' }}>
                  <p className="pt-2.5"><span className="cp-muted">Fed</span> · {new Date(r.occurredAt).toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                  <p><span className="cp-muted">To</span> · {r.whoName}</p>
                  <p><span className="cp-muted">Amount</span> · {trim(r.enteredQty ?? r.quantity)} {(r.enteredUnit || r.baseUnit || '').toLowerCase().replace('_', ' ')}{r.enteredQty != null && r.quantity !== r.enteredQty ? ` (${trim(r.quantity)} ${(r.baseUnit || '').toLowerCase()})` : ''}</p>
                  {r.cost != null && <p><span className="cp-muted">Cost</span> · KES {Math.round(r.cost).toLocaleString()}</p>}
                  {r.note && <p><span className="cp-muted">Note</span> · {r.note}</p>}
                  {(r as any).updatedAt && new Date((r as any).updatedAt).getTime() - new Date(r.occurredAt).getTime() > 60000 && <p><span className="cp-muted">Updated</span> · {new Date((r as any).updatedAt).toLocaleString()}</p>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ClientFarmFeeding;
