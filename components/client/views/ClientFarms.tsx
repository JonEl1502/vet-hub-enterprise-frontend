/**
 * Farm home for the pet-owner portal in FARM mode.
 *
 * The farmer's daily loop is: what needs feeding, what produce is due, log it.
 * So this screen leads with those two actions rather than with a farm list —
 * most accounts have one farm, and making them tap into it first would put a
 * navigation step in front of the only thing they came to do.
 *
 * Farms are created either by the clinic (which pays for that through the Farms
 * add-on, 230) or by the owner themselves on the Farmer rung and up (231). What
 * the vet maintains — herds, plans, schedules — stays read-only here; the daily
 * entries only the owner can make are the point of the screen.
 */
import QuickRecordButtons from '../QuickRecordButtons';
import { FarmDatePicker, rangeFor, type FarmRange } from './FarmRangeBar';
import React, { useCallback, useEffect, useState } from 'react';
import FeedingPlanForm from './FeedingPlanForm';
import { useNavigate } from 'react-router-dom';
import { Sprout, Milk, Wheat, Check, Loader2, CalendarClock, AlertTriangle, Plus, MapPin, Siren, Pencil, Building2, Search, X } from 'lucide-react';
import {
  clientPortalAPI,
  type PortalFarm, type PortalFarmSummary, type PortalFeedingPlan, type PortalProduceSchedule,
  type PortalProduceRecord, type PortalAnimalGroup, type PortalCropPlot,
  type PortalFarmVisitRequest, type PortalHoldings, type PortalClinic,
} from '../../../services/modules/clientPortal.api';
import { toast } from '../../../services';
import CpModal from '../CpModal';
import FarmRemindersCard from './FarmRemindersCard';
import { FarmStoreCard } from './ClientFarmStore';
import ClientFarmRecords from './ClientFarmRecords';
import { useFarmerPlan } from '../useFarmerPlan';

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('en-US', { dateStyle: 'medium' }) : '—';
const fmtWhen = (d?: string | null) =>
  d ? new Date(d).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : 'Never';
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

/** 'home' is the farm summary; 'visits' is the Vet visits page (its own menu entry, not mixed with the rest). */
const ClientFarms: React.FC<{ view?: 'home' | 'visits' }> = ({ view = 'home' }) => {
  const showHome = view !== 'visits';
  const showVisits = view === 'visits';
  const farmerPlan = useFarmerPlan();
  const [farms, setFarms] = useState<PortalFarm[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [groups, setGroups] = useState<PortalAnimalGroup[]>([]);
  const [plots, setPlots] = useState<PortalCropPlot[]>([]);
  const [plans, setPlans] = useState<PortalFeedingPlan[]>([]);
  const [schedules, setSchedules] = useState<PortalProduceSchedule[]>([]);
  const [records, setRecords] = useState<PortalProduceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [feeding, setFeeding] = useState<string | null>(null);
  const [recording, setRecording] = useState<PortalProduceSchedule | null>(null);
  const [visitRequests, setVisitRequests] = useState<PortalFarmVisitRequest[]>([]);
  const [requesting, setRequesting] = useState(false);
  const [reqReason, setReqReason] = useState('');
  const [reqUrgency, setReqUrgency] = useState('ROUTINE');
  const [reqGroup, setReqGroup] = useState('');
  const [editHead, setEditHead] = useState<PortalAnimalGroup | null>(null);
  const [headVal, setHeadVal] = useState('');
  const [qty, setQty] = useState('');
  const [saving, setSaving] = useState(false);
  // 231 — farm mode is the Farmer rung. A lapsed farmer keeps their data and
  // sees an upgrade prompt, never an error page.
  const [locked, setLocked] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  // 262 — which farm product this account is on. 'BASIC' is the free record
  // book; 'FULL' additionally has feeding plans, crops and the vet link.
  const [holdings, setHoldings] = useState<PortalHoldings | null>(null);
  const tier = holdings?.farmTier ?? 'BASIC';
  const isFull = tier === 'FULL';
  const [newFarmName, setNewFarmName] = useState('');
  // The date picker in the hero drives every figure in it. Today is the default.
  const [range, setRange] = useState<FarmRange>(rangeFor('today'));
  const [sum, setSum] = useState<(PortalFarmSummary & { inventoryValue?: number }) | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const kes = (n: number) => `KES ${Math.round(n).toLocaleString()}`;
  useEffect(() => {
    if (!activeId) return;
    clientPortalAPI.getFarmSummary(activeId, { from: range.from, to: range.to }, { showError: false })
      .then((r) => { if (r.success && r.data) setSum(r.data); }).catch(() => {});
  }, [activeId, range.from, range.to, records.length]);
  useEffect(() => {
    const el = document.getElementById('cp-main-scroll');
    if (!el) return;
    const on = () => setCollapsed(el.scrollTop > 90);
    el.addEventListener('scroll', on, { passive: true });
    return () => el.removeEventListener('scroll', on);
  }, []);
  const navigate = useNavigate();

  const loadFarms = useCallback(() => {
    setLoading(true);
    return clientPortalAPI.getMyFarms({ showError: false })
      .then((r) => {
        if (r.success && r.data?.farms) {
          setLocked(false);
          setFarms(r.data.farms);
          if (r.data.farms.length) setActiveId((id) => id || r.data!.farms[0].id);
        } else if (r.status === 403) {
          // The plan gate, not a failure. Show the upgrade path.
          setLocked(true);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadFarms(); }, [loadFarms]);

  useEffect(() => {
    clientPortalAPI.getHoldings({ showError: false })
      .then((r) => { if (r.success && r.data) setHoldings(r.data); })
      .catch(() => { /* falls back to BASIC, which shows less, never more */ });
  }, []);

  const addFarm = async () => {
    const name = newFarmName.trim();
    if (!name) return;
    setSaving(true);
    const r = await clientPortalAPI.createMyFarm({ name });
    setSaving(false);
    if (r.success) {
      setAddOpen(false);
      setNewFarmName('');
      await loadFarms();
    }
  };

  /**
   * ⚠️ Feeding plans and visit requests are the PAID product (262), so on the
   * free tier they are not fetched at all. Calling them anyway would work —
   * the gate returns a clean 403 — but it would fire two failing requests on
   * every farm switch and surface an error toast for a feature the farmer was
   * never offered.
   */
  const loadFarm = useCallback(async (farmId: string, full: boolean) => {
    if (!farmId) return;
    const [d, p, f, v] = await Promise.all([
      clientPortalAPI.getFarmDetail(farmId),
      clientPortalAPI.getFarmProduce(farmId),
      full ? clientPortalAPI.getFarmFeeding(farmId) : Promise.resolve(null),
      full ? clientPortalAPI.listVisitRequests(farmId) : Promise.resolve(null),
    ]);
    if (d.success && d.data) { setGroups(d.data.animalGroups); setPlots(d.data.cropPlots); }
    if (p.success && p.data) { setSchedules(p.data.schedules); setRecords(p.data.records); }
    if (f?.success && f.data) setPlans(f.data.plans);
    if (v?.success && v.data) setVisitRequests(v.data.requests);
  }, []);

  useEffect(() => { loadFarm(activeId, isFull); }, [activeId, isFull, loadFarm]);

  // The plan form (new or edit) — a page in the shell, not a modal.
  const [planForm, setPlanForm] = useState<PortalFeedingPlan | 'NEW' | null>(null);
  const [storeTick, setStoreTick] = useState(0);

  const logFeed = async (plan: PortalFeedingPlan, windowKey?: string) => {
    setFeeding(windowKey ? `${plan.id}:${windowKey}` : plan.id);
    try {
      const res = await clientPortalAPI.logFeeding(plan.id, windowKey ? { windowKey } : {});
      if (res.success && res.data?.log) {
        const l = res.data.log;
        if (l.ranShort) toast.warning(`${plan.name} recorded — but the store did not have enough. Add what you bought under Store.`);
        else toast.success(l.storeLeft != null ? `${plan.name} — fed. ${Math.round(l.storeLeft * 10) / 10} ${l.storeUnit === 'KG' ? 'kg' : l.storeUnit === 'L' ? 'L' : 'pcs'} left in the store.` : `${plan.name} — fed`);
        loadFarm(activeId, isFull); // slots, store balance and days-left all move
        setStoreTick((t) => t + 1); // the Store card fetches its own balance
      }
    } finally { setFeeding(null); }
  };

  const submitProduce = async () => {
    if (!recording || qty === '') { toast.error('Enter a quantity'); return; }
    setSaving(true);
    try {
      const res = await clientPortalAPI.recordProduce(activeId, {
        produceScheduleId: recording.id,
        quantity: Number(qty),
        unit: recording.unit,
      });
      if (res.success && res.data?.record) {
        setRecords((prev) => [res.data!.record, ...prev]);
        toast.success('Recorded');
        setRecording(null);
        setQty('');
        loadFarm(activeId, isFull); // next-due rolled forward server-side
      }
    } finally { setSaving(false); }
  };

  const submitVisitRequest = async () => {
    if (!reqReason.trim()) { toast.error('Tell them what the visit is for'); return; }
    setSaving(true);
    try {
      const res = await clientPortalAPI.requestFarmVisit(activeId, {
        reason: reqReason.trim(), urgency: reqUrgency, animalGroupId: reqGroup || undefined,
      });
      if (res.success && res.data?.request) {
        setVisitRequests((prev) => [res.data!.request, ...prev]);
        toast.success('Visit requested — your clinic will confirm');
        setRequesting(false); setReqReason(''); setReqUrgency('ROUTINE'); setReqGroup('');
      }
    } finally { setSaving(false); }
  };

  const saveHeadCount = async () => {
    if (!editHead || headVal === '') return;
    setSaving(true);
    try {
      const res = await clientPortalAPI.updateHeadCount(editHead.id, Number(headVal));
      if (res.success && res.data?.group) {
        setGroups((prev) => prev.map((g) => (g.id === editHead.id ? { ...g, headCount: res.data!.group.headCount } : g)));
        toast.success('Head count updated');
        setEditHead(null); setHeadVal('');
      }
    } finally { setSaving(false); }
  };

  const fedToday = (d: string | null) => !!d && new Date(d).toDateString() === new Date().toDateString();
  const isDue = (d: string | null) => !!d && new Date(d).getTime() <= Date.now();
  const active = farms.find((f) => f.id === activeId);

  if (loading) {
    return <div className="cp-card text-center px-5 py-12 text-sm text-slate-400">Loading your farm…</div>;
  }

  // Has farms (or wants them) but not the plan. Deliberately NOT phrased as an
  // error: nothing has been taken away, the records are still there, and the
  // one thing they need is named plainly.
  if (locked) {
    return (
      <div className="cp-card text-center px-5 py-14">
        <Sprout size={26} className="mx-auto cp-accent-text" />
        <p className="mt-3 text-sm font-bold text-slate-700">Farm mode is on the Farmer plan</p>
        <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
          Herds and flocks, feeding plans and produce records live here. Your pets, visits
          and invoices are unaffected — they stay on your current plan.
        </p>
        <button className="cp-btn mt-4" onClick={() => navigate('/client/plan')}>See plans</button>
      </div>
    );
  }

  if (farms.length === 0) {
    return (
      <>
        <div className="cp-card text-center px-5 py-14">
          <Sprout size={26} className="mx-auto text-slate-300" />
          <p className="mt-3 text-sm font-bold text-slate-700">No farm on your account yet</p>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Add your own, or let your clinic register it for you. Either way your herds,
            feeding plans and produce records appear here.
          </p>
          <button className="cp-btn mt-4 inline-flex items-center gap-1.5" onClick={() => setAddOpen(true)}>
            <Plus size={14} /> Add my farm
          </button>
        </div>

        {addOpen && (
        <CpModal onClose={() => setAddOpen(false)} title="Add your farm">
          <div className="space-y-3">
            <input
              className="cp-input w-full"
              placeholder="Farm name"
              value={newFarmName}
              onChange={(e) => setNewFarmName(e.target.value)}
              autoFocus
            />
            <p className="text-xs text-slate-500">
              You can link a clinic or a county vet officer later — a farm does not need
              either to exist.
            </p>
            <button className="cp-btn w-full" onClick={addFarm} disabled={saving || !newFarmName.trim()}>
              {saving ? 'Adding…' : 'Add farm'}
            </button>
          </div>
        </CpModal>
        )}
      </>
    );
  }

  if (planForm && activeId) {
    return (
      <FeedingPlanForm
        farmId={activeId}
        groups={groups}
        plan={planForm === 'NEW' ? null : planForm}
        onCancel={() => setPlanForm(null)}
        onDone={() => { setPlanForm(null); loadFarm(activeId, isFull); }}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Farm switcher — only when there's more than one */}
      {farms.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {farms.map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveId(f.id)}
              className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest whitespace-nowrap transition-all ${
                f.id === activeId ? 'bg-pine text-white shadow' : 'bg-white text-slate-500 border border-slate-200'
              }`}
            >
              {f.name}
            </button>
          ))}
        </div>
      )}

      {showHome && active && (
        <>
          {/* Thin bar that takes the hero's place once you scroll: connect icon + head and kinds, nothing else. */}
          <div className="sticky top-0 z-20 h-0 overflow-visible pointer-events-none">
            <div className={`absolute left-0 right-0 transition-all duration-200 ${collapsed ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-3'}`}>
              <div className="cp-hero !rounded-xl flex items-center justify-between gap-3 px-3 h-9 text-white">
                <button type="button" onClick={() => navigate('/client/farm/medical')} aria-label={active.clinic ? `Cared for by ${active.clinic.name}` : 'Connect a clinic'} className="w-7 h-7 rounded-lg bg-white/10 grid place-items-center text-[#f2d58a]"><Building2 size={14} /></button>
                <p className="text-[11px] font-black tabular-nums"><span>{active.headCount}</span> <span className="text-white/60 font-semibold">head</span> <span className="mx-1.5 text-white/30">·</span> <span>{active.animalGroupCount}</span> <span className="text-white/60 font-semibold">kinds</span></p>
              </div>
            </div>
          </div>
          <div className="cp-hero relative p-4 sm:p-6 text-white overflow-hidden">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#f2d58a]">{greeting()}</p>
                <h2 className="text-lg sm:text-xl font-black text-white truncate">{active.name}</h2>
              </div>
              <button type="button" onClick={() => navigate('/client/farm/medical')} className="shrink-0 group inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/20 px-2.5 py-1.5" title={active.clinic ? 'Manage this in Medical' : 'Connect a clinic in Medical'}>
                <Building2 size={13} className="text-[#f2d58a]" />
                <span className="text-[10px] font-black uppercase tracking-widest text-[#f2d58a] max-w-[7rem] truncate">{active.clinic ? active.clinic.name : 'Connect a clinic'}</span>
              </button>
            </div>
            <div className="mt-3"><FarmDatePicker value={range} onChange={setRange} dark /></div>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                ['Spent', sum ? kes(sum.expense) : '—'],
                ['Sold', sum ? kes(sum.income) : '—'],
                ['Inventory', sum ? kes(sum.inventoryValue ?? 0) : '—'],
                ['Head · kinds', `${active.headCount} · ${active.animalGroupCount}`],
              ].map(([l, v]) => (
                <div key={l} className="rounded-xl bg-white/10 border border-white/15 px-3 py-2">
                  <p className="text-[9px] uppercase tracking-widest text-white/60">{l}</p>
                  <p className="text-[15px] font-black text-white tabular-nums leading-tight mt-0.5 truncate">{v}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {showHome && active && <QuickRecordButtons />}

      {/* ── 262: the FREE record book ─────────────────────────────────────
          Renders on BOTH tiers. A paying farmer gains this on top of feeding
          plans and produce schedules — they do not lose a screen by gaining
          one. Everything below is the PAID product and is gated. */}
      {showHome && active && (
        <ClientFarmRecords
          farmId={active.id}
          groups={groups}
          onGroupsChanged={() => loadFarm(activeId, isFull)}
          tier={tier}
          groupLimit={holdings?.groupLimit ?? 3}
        />
      )}

      {/* Store — what is on hand, and what is running low. Both rungs. */}
      {showHome && active && <FarmRemindersCard key={`store-${storeTick}`} farmId={active.id} clinicLinked={!!active.clinic} />}
      {/* The store has its own page (Store in the menu); it is no longer repeated down this one. */}

      {/* Feeding — the daily action, first. PAID (livestock:farms). */}
      {showHome && isFull && (
      <section>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
            <Sprout size={13} /> Today's feeding
          </h3>
          <button className="text-[10px] font-black uppercase tracking-widest cp-accent-text flex items-center gap-1" onClick={() => setPlanForm('NEW')}>
            <Plus size={12} /> New plan
          </button>
        </div>
        {plans.length === 0 ? (
          <div className="cp-card text-center px-5 py-6">
            <p className="text-sm font-bold text-slate-700">Feed on a routine?</p>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              Set what you feed, how much and when — once. Then one tap marks each feed done and takes it off your store.
            </p>
            <button className="cp-btn mt-3 inline-flex items-center gap-1.5" onClick={() => setPlanForm('NEW')}><Plus size={14} /> Make a feeding plan</button>
          </div>
        ) : (
          <div className="cp-card overflow-hidden divide-y divide-slate-100">
            {plans.map((p) => {
              const unitWord = p.baseUnit === 'KG' ? 'kg' : p.baseUnit === 'L' ? 'L' : p.baseUnit === 'PCS' ? 'pcs' : '';
              const target = p.farmAnimalName ?? p.animalGroupName ?? 'All animals';
              const ration = p.quantity != null
                ? `${p.quantity} ${p.unitLabel ?? unitWord}${p.rationBase != null && p.unit !== p.baseUnit ? ` (${Math.round(p.rationBase * 100) / 100} ${unitWord})` : ''}`
                : p.quantityKg != null ? `${p.quantityKg} kg` : null;
              const slots = p.today?.windows ?? [];
              return (
                <div key={p.id} className="p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">{p.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {[target, p.stockItemName ?? p.feedType, ration ? `${ration} a feed` : null].filter(Boolean).join(' · ')}
                      </p>
                      {p.daysLeft != null && (
                        <p className={`text-[10px] mt-0.5 font-semibold ${p.daysLeft <= 3 ? 'text-amber-600' : 'text-emerald-600'}`}>
                          Store lasts ~{p.daysLeft} {p.daysLeft === 1 ? 'day' : 'days'} on this plan
                        </p>
                      )}
                      {!p.ownerManaged && <p className="text-[10px] mt-0.5 text-slate-400">Set by your vet</p>}
                    </div>
                    {p.ownerManaged && (
                      <button className="shrink-0 p-1.5 text-slate-400 hover:text-emerald-600" onClick={() => setPlanForm(p)} aria-label={`Edit ${p.name}`}>
                        <Pencil size={14} />
                      </button>
                    )}
                  </div>
                  {/* One button per feeding time: done ✓, due now, or later. */}
                  {slots.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {slots.map((w) => {
                        const busy = feeding === `${p.id}:${w.key}`;
                        return (
                          <button key={w.key} type="button" disabled={w.fed || busy}
                            onClick={() => logFeed(p, w.key)}
                            className={`px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition-transform active:scale-95 ${
                              w.fed ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : w.due ? 'bg-amber-400 text-amber-950 border-amber-400 shadow-sm'
                                : 'bg-white text-slate-600 border-slate-200 dark:bg-transparent'}`}>
                            {busy ? <Loader2 size={12} className="animate-spin" /> : w.fed ? <Check size={12} /> : null}
                            {w.label} · {w.at}{w.fed ? '' : w.due ? ' — feed now' : ''}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <button onClick={() => logFeed(p)} disabled={feeding === p.id}
                      className="mt-2.5 px-3.5 py-2 rounded-xl bg-pine text-white text-[11px] font-bold flex items-center gap-1.5 disabled:opacity-50">
                      {feeding === p.id ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />} Fed
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}

      {/* Produce SCHEDULES are the paid product — the free tier records what
          actually came off the farm instead of what was expected. */}
      {showHome && isFull && (
      <section>
        <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-2 flex items-center gap-1.5">
          <CalendarClock size={13} /> Produce
        </h3>
        {schedules.length === 0 ? (
          <div className="cp-card text-center px-5 py-6 text-xs text-slate-400">No produce scheduled yet.</div>
        ) : (
          <div className="space-y-2">
            {schedules.map((s) => (
              <div key={s.id} className="cp-card p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800 truncate">{s.produce}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {[s.sourceName, s.expectedQty != null ? `expect ${s.expectedQty} ${s.unit}` : null]
                      .filter(Boolean).join(' · ')}
                  </p>
                  <p className={`text-[10px] mt-0.5 font-semibold flex items-center gap-1 ${isDue(s.nextDueOn) ? 'text-amber-600' : 'text-slate-500'}`}>
                    {isDue(s.nextDueOn) && <AlertTriangle size={10} />} Due {fmtDate(s.nextDueOn)}
                  </p>
                </div>
                <button
                  onClick={() => { setRecording(s); setQty(s.expectedQty != null ? String(s.expectedQty) : ''); }}
                  className="shrink-0 px-3.5 py-2.5 rounded-xl bg-pine text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5"
                >
                  <Plus size={12} /> Record
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      {/* Ask the vet out. PAID — the user's call (spec §3.4), and the one
          limit flagged as most likely worth reversing: it cuts against pulling
          farmers toward the clinics. */}
      {showVisits && isFull && (
      <section>
        <div className="flex items-center justify-between gap-2 mb-2">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
            <Siren size={13} /> Vet visits
          </h3>
          <button
            onClick={() => setRequesting(true)}
            className="px-3 py-1.5 rounded-lg bg-pine text-white text-[10px] font-black uppercase tracking-widest"
          >
            Request a visit
          </button>
        </div>
        {visitRequests.length === 0 ? (
          <div className="cp-card text-center px-5 py-6 text-xs text-slate-400">
            No visits requested. Ask your clinic to come out when something needs a vet.
          </div>
        ) : (
          <div className="space-y-2">
            {visitRequests.slice(0, 5).map((v) => (
              <div key={v.id} className="cp-card p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${
                    v.status === 'SCHEDULED' ? 'bg-indigo-100 text-indigo-700'
                    : v.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700'
                    : v.status === 'CANCELLED' ? 'bg-slate-100 text-slate-500'
                    : 'bg-sky-100 text-sky-700'
                  }`}>{v.status}</span>
                  <span className="text-[10px] text-slate-400">{fmtDate(v.createdAt)}</span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700 break-words">{v.reason}</p>
                {v.scheduledFor && (
                  <p className="mt-1 text-[11px] font-semibold text-indigo-600">
                    Vet coming {new Date(v.scheduledFor).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                )}
                {v.clinicNotes && <p className="mt-1 text-[11px] text-slate-500">{v.clinicNotes}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      {/* ⚠️ On the FREE tier this is NOT hidden — it is the shop window.
          (user, 2026-08-29: *"free acc wont have it, or have it and as selling
          point there make them want to buy it"*.)

          Hiding a feature teaches nobody it exists. A farmer who has just
          recorded a sick goat's dewormer is exactly the person who wants a vet
          on the farm, and that is the moment to say what it costs. What must
          never happen is the third option: a live-looking "Book a visit"
          button that 403s — that reads as a broken app, not a locked feature. */}
      {showVisits && !isFull && (
        <section>
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-2 flex items-center gap-1.5">
            <Siren size={13} /> Vet visits
          </h3>
          <div className="cp-card overflow-hidden">
            <div className="p-4 sm:p-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div>
                <p className="text-sm font-black text-slate-800 dark:text-zinc-100">
                  Get the vet to come to the farm
                </p>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed max-w-md">
                  Request a visit from your phone and your clinic confirms the time — no calling
                  round. Sick animals, routine checks, pregnancy diagnosis and vaccination rounds.
                </p>
                <ul className="mt-3 grid gap-1.5 sm:grid-cols-2 text-[11px] text-slate-600 dark:text-zinc-300">
                  {[
                    'Request a vet visit, tracked to done',
                    'Feeding plans with named times',
                    'Crops and produce schedules',
                    'Your full record history, not 90 days',
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-1.5">
                      <Check size={12} className="mt-0.5 shrink-0 text-emerald-600" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="sm:text-right shrink-0">
                {/* 288 — the price comes from the CATALOGUE. It was hardcoded
                    "KES 1,500" and went stale the moment plans were repriced,
                    quoting a farmer 100x what checkout would charge. Renders
                    nothing until it resolves: no price beats a wrong one. */}
                <p className="text-[10px] uppercase tracking-widest text-slate-400">
                  {farmerPlan?.name ?? 'Farmer'} plan
                </p>
                {farmerPlan && (
                  <p className="text-xl font-black text-slate-800 dark:text-zinc-100 leading-tight">
                    {farmerPlan.currency} {farmerPlan.price.toLocaleString()}
                    <span className="text-xs font-bold text-slate-400">/mo</span>
                  </p>
                )}
                <button className="cp-btn mt-2 w-full sm:w-auto" onClick={() => navigate('/client/plan')}>
                  See what you get
                </button>
                <p className="mt-1.5 text-[10px] text-slate-400">
                  Your records stay free either way.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ⚠️ "Herds & flocks" USED to live here as a read-mostly card with a
          head-count pencil. It is gone on purpose — `ClientFarmRecords` now
          renders the herd with its full composition and an editor, on both
          tiers, and two herd lists on one page is worse than either. */}

      {showHome && isFull && plots.length > 0 && (
        <section>
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-2 flex items-center gap-1.5">
            <Wheat size={13} /> Crop plots
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {plots.map((p) => (
              <div key={p.id} className="cp-card p-3.5">
                <p className="text-sm font-bold text-slate-800 truncate">{p.name}</p>
                <p className="text-[11px] text-slate-500">{p.crop}</p>
                <p className="text-[10px] text-slate-400 mt-1">Harvest {fmtDate(p.expectedHarvestOn)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {showHome && records.length > 0 && (
        <section>
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-2">Recent yield</h3>
          <div className="cp-card px-4 divide-y divide-slate-100 dark:divide-zinc-800">
            {records.slice(0, 8).map((r) => (
              <div key={r.id} className="py-2 flex items-center justify-between">
                <span className="text-xs text-slate-500">{fmtDate(r.recordedOn)}</span>
                <span className="text-sm font-bold text-slate-800">{r.quantity} <span className="text-[10px] font-normal text-slate-400">{r.unit}</span></span>
              </div>
            ))}
          </div>
        </section>
      )}

      {requesting && (
        <CpModal title="Request a vet visit" onClose={() => setRequesting(false)}>
          <div className="space-y-3">
            <div>
              <label className="field-label">What's the problem?</label>
              <textarea className="field-textarea" rows={3} autoFocus value={reqReason}
                onChange={(e) => setReqReason(e.target.value)}
                placeholder="e.g. Three cows off feed since yesterday, one with swollen udder" />
            </div>
            {groups.length > 0 && (
              <div>
                <label className="field-label">Which herd? (optional)</label>
                <select className="field-select" value={reqGroup} onChange={(e) => setReqGroup(e.target.value)}>
                  <option value="">Whole farm</option>
                  {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
            )}
            <div>
              <label className="field-label">How urgent?</label>
              <select className="field-select" value={reqUrgency} onChange={(e) => setReqUrgency(e.target.value)}>
                <option value="ROUTINE">Routine — next time you're nearby</option>
                <option value="SOON">Soon — within a few days</option>
                <option value="URGENT">Urgent — today if possible</option>
              </select>
            </div>
            <button onClick={submitVisitRequest} disabled={saving}
              className="w-full py-3 rounded-xl bg-pine text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50">
              {saving && <Loader2 size={13} className="animate-spin" />} Send request
            </button>
          </div>
        </CpModal>
      )}

      {editHead && (
        <CpModal title={`${editHead.name} — head count`} onClose={() => setEditHead(null)}>
          <div className="space-y-3">
            <div>
              <label className="field-label">How many animals now?</label>
              <input className="field-input" type="number" inputMode="numeric" min="0" autoFocus
                value={headVal} onChange={(e) => setHeadVal(e.target.value)} />
              <p className="mt-1 text-[10px] text-slate-400">
                Keep this current so your vet sees the right numbers.
              </p>
            </div>
            <button onClick={saveHeadCount} disabled={saving}
              className="w-full py-3 rounded-xl bg-pine text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50">
              {saving && <Loader2 size={13} className="animate-spin" />} Save
            </button>
          </div>
        </CpModal>
      )}

      {recording && (
        <CpModal title={`Record ${recording.produce}`} onClose={() => setRecording(null)}>
          <div className="space-y-3">
            <div>
              <label className="field-label">Quantity ({recording.unit})</label>
              <input
                className="field-input" type="number" inputMode="decimal" min="0" step="0.1"
                autoFocus value={qty} onChange={(e) => setQty(e.target.value)}
              />
            </div>
            <button
              onClick={submitProduce}
              disabled={saving}
              className="w-full py-3 rounded-xl bg-pine text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {saving && <Loader2 size={13} className="animate-spin" />} Record
            </button>
          </div>
        </CpModal>
      )}
    </div>
  );
};

export default ClientFarms;
