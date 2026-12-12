import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Wheat, Plus } from 'lucide-react';
import CpBand from '../CpBand';
import CpPage from '../CpPage';
import FarmDayStrip from './FarmDayStrip';
import FeedFromStoreForm from './FeedFromStoreForm';
import LoadingSpinner from '../../shared/common/LoadingSpinner';
import { clientPortalAPI, type PortalFeeding, type PortalFeedingPlan } from '../../../services/modules/clientPortal.api';
import { useActiveFarm, dayKey, addDays } from '../useActiveFarm';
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
  const [date, setDate] = useState(today);
  const [rows, setRows] = useState<PortalFeeding[]>([]);
  const [plans, setPlans] = useState<PortalFeedingPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  // The Record buttons elsewhere land here with ?record=1: open the form straight away.
  useEffect(() => { if (sp.get('record')) { setRecording(true); setSp({}, { replace: true }); } }, [sp, setSp]);
  const tomorrow = addDays(today, 1);
  // Forward only when a feeding plan exists for tomorrow.
  const maxDate = f.isFull && plans.length > 0 ? tomorrow : today;

  const load = useCallback(() => {
    if (!f.farmId) return;
    setLoading(true);
    clientPortalAPI.feedingHistory(f.farmId, addDays(today, -50), tomorrow)
      .then((r) => { if (r.success && r.data) setRows(r.data.feedings); })
      .finally(() => setLoading(false));
  }, [f.farmId, today, tomorrow]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!f.farmId || !f.isFull) { setPlans([]); return; }
    clientPortalAPI.getFarmFeeding(f.farmId, { showError: false }).then((r) => { if (r.success && r.data) setPlans(r.data.plans); }).catch(() => {});
  }, [f.farmId, f.isFull]);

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
          onDone={() => { setRecording(false); setDate(today); load(); }}
        />
      </CpPage>
    );
  }

  const dayRows = rows.filter((r) => dayKey(new Date(r.occurredAt)) === date);
  const totalCost = dayRows.reduce((n, r) => n + (r.cost ?? 0), 0);
  const planned = date > today ? plans : [];

  return (
    <div className="space-y-4">
      <CpBand
        icon={Wheat}
        title="Feeding"
        eyebrow={f.farm.name}
        subtitle="What was fed, day by day."
        actions={<button type="button" onClick={() => setRecording(true)} className="cp-btn !py-2 !px-3.5 text-[11px] inline-flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" /> Record feeding</button>}
      />
      {f.farms.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {f.farms.map((x) => (
            <button key={x.id} onClick={() => f.setFarmId(x.id)} className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest whitespace-nowrap ${x.id === f.farmId ? 'bg-pine text-white' : 'bg-white text-slate-500 border border-slate-200'}`}>{x.name}</button>
          ))}
        </div>
      )}

      <div className="cp-card p-3 sm:p-4">
        <FarmDayStrip value={date} onChange={setDate} maxDate={maxDate} />
      </div>

      {date <= today ? (
        <div className="cp-card p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-black">{date === today ? 'Today' : new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <p className="text-[11px] cp-muted">{dayRows.length} feeding{dayRows.length === 1 ? '' : 's'}{totalCost > 0 ? ` · KES ${Math.round(totalCost).toLocaleString()} of feed` : ''}</p>
          </div>
          {loading && dayRows.length === 0 ? <div className="py-8 text-center"><LoadingSpinner size="sm" /></div> : dayRows.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm cp-muted">Nothing recorded {date === today ? 'yet today' : 'on this day'}.</p>
              <button type="button" onClick={() => setRecording(true)} className="cp-btn mt-3 !py-2 !px-4 text-[11px]">Record feeding</button>
            </div>
          ) : (
            <div className="mt-3 divide-y" style={{ borderColor: 'var(--cp-border)' }}>
              {dayRows.map((r) => (
                <div key={r.id} className="py-3 flex items-center gap-3">
                  <span className="w-11 text-[11px] font-bold tabular-nums cp-muted shrink-0">{hhmm(r.occurredAt)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-bold truncate">{r.itemName}</span>
                    <span className="block text-[11px] cp-muted truncate">{r.whoName}{r.note ? ` · ${r.note}` : ''}</span>
                  </span>
                  <span className="text-right shrink-0">
                    <span className="block text-[13px] font-black tabular-nums">{trim(r.enteredQty ?? r.quantity)} {(r.enteredUnit || r.baseUnit || '').toLowerCase().replace('_', ' ')}</span>
                    {r.cost != null && <span className="block text-[11px] cp-muted tabular-nums">KES {Math.round(r.cost).toLocaleString()}</span>}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="cp-card p-4 sm:p-5">
          <p className="text-sm font-black">Planned for tomorrow</p>
          <div className="mt-3 space-y-2">
            {planned.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 text-[13px]">
                <span className="font-bold truncate">{p.name}</span>
                <span className="cp-muted text-[11px] truncate">{p.farmAnimalName || p.animalGroupName || 'All animals'}{p.stockItemName ? ` · ${p.stockItemName}` : ''}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientFarmFeeding;
