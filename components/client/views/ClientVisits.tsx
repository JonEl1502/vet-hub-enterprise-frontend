import React, { useMemo, useState } from 'react';
import CpBand from '../CpBand';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Loader2, CalendarDays, Bell, ChevronRight, CalendarCheck, Search, X } from 'lucide-react';
import DateRangePicker, { DateRange } from '../../shared/common/DateRangePicker';
import { format, isFuture, differenceInCalendarDays } from 'date-fns';
import { useClientPortal } from '../../../contexts/ClientPortalContext';
import { PortalAppointment, PortalReminder } from '../../../services';
import CpModal from '../CpModal';
import LoadingSpinner from '../../shared/common/LoadingSpinner';
import { speciesEmoji, reminderMeta } from '../cpUtils';

const statusTone: Record<string, string> = {
  REQUESTED: '#d98c2b',
  CONFIRMED: 'var(--cp-seafoam)',
  RESCHEDULED: '#7c6bd6',
  SCHEDULED: 'var(--cp-seafoam)',
  IN_PROGRESS: '#d98c2b',
  PENDING_PAYMENT: '#c0392b',
  COMPLETED: '#3a7d5d',
  CANCELLED: '#8a8077',
};

const Row: React.FC<{ a: PortalAppointment; onOpen: (id: string) => void }> = ({ a, onOpen }) => (
  <button
    className={`cp-card p-4 flex items-center gap-3 w-full text-left transition-transform ${a.isBookingRequest ? 'cursor-default' : 'hover:scale-[1.005]'}`}
    onClick={() => { if (!a.isBookingRequest) onOpen(a.id); }}
  >
    <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl shrink-0" style={{ background: 'var(--cp-accent-soft)' }}>
      {speciesEmoji(a.pet?.species || '')}
    </div>
    <div className="flex-1 min-w-0">
      <div className="font-bold truncate" style={{ color: 'var(--cp-ink)' }}>{a.pet?.name} · {a.clinic?.name}</div>
      <div className="text-sm cp-muted">{format(new Date(a.scheduledAt), 'EEE d MMM yyyy, h:mm a')}</div>
      {a.tasks?.[0] && <div className="text-xs cp-muted truncate">{a.tasks.map((t) => t.name).join(', ')}</div>}
      {a.isBookingRequest && a.status === 'REQUESTED' && (
        <div className="text-[11px] font-bold" style={{ color: '#d98c2b' }}>Awaiting clinic confirmation</div>
      )}
    </div>
    <span className="text-[10px] font-black uppercase tracking-wide px-2 py-1 rounded-lg"
          style={{ color: '#fff', background: statusTone[a.status] || 'var(--cp-muted)' }}>
      {a.status.replace('_', ' ')}
    </span>
    <ChevronRight className="w-4 h-4 cp-muted shrink-0" />
  </button>
);

/**
 * The same rows as a table, from md up. Booking requests stay non-clickable
 * here too — they have no visit page until the clinic starts them.
 */
const VisitTable: React.FC<{ rows: PortalAppointment[]; onOpen: (id: string) => void }> = ({ rows, onOpen }) => (
  <div className="cp-card overflow-hidden">
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left" style={{ background: 'var(--cp-accent-soft)' }}>
          {['Date', 'Pet', 'Clinic', 'Services', 'Status', 'Bill', ''].map((h) => (
            <th key={h} className="px-3 py-2 text-[10px] font-black uppercase tracking-wide cp-muted">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((a) => (
          <tr
            key={a.id}
            onClick={() => { if (!a.isBookingRequest) onOpen(a.id); }}
            className={`border-t ${a.isBookingRequest ? '' : 'cursor-pointer hover:bg-black/[0.03]'}`}
            style={{ borderColor: 'var(--cp-line, #eee)' }}
          >
            <td className="px-3 py-2.5 whitespace-nowrap font-bold" style={{ color: 'var(--cp-ink)' }}>{format(new Date(a.scheduledAt), 'd MMM yyyy, h:mm a')}</td>
            <td className="px-3 py-2.5 whitespace-nowrap">
              <span className="mr-1.5">{speciesEmoji(a.pet?.species || '')}</span>
              <span className="font-bold" style={{ color: 'var(--cp-ink)' }}>{a.pet?.name ?? '—'}</span>
            </td>
            <td className="px-3 py-2.5 cp-muted max-w-[12rem] truncate">{a.clinic?.name ?? '—'}</td>
            <td className="px-3 py-2.5 cp-muted max-w-[16rem] truncate">{a.tasks?.length ? a.tasks.map((t) => t.name).join(', ') : (a.isBookingRequest ? 'Awaiting confirmation' : '—')}</td>
            <td className="px-3 py-2.5">
              <span className="text-[10px] font-black uppercase tracking-wide px-2 py-1 rounded-lg whitespace-nowrap"
                    style={{ color: '#fff', background: statusTone[a.status] || 'var(--cp-muted)' }}>
                {a.status.replace('_', ' ')}
              </span>
            </td>
            <td className="px-3 py-2.5 whitespace-nowrap text-xs font-bold">
              {a.isBookingRequest ? '—' : a.isPaid ? <span style={{ color: '#3a7d5d' }}>Paid</span> : a.totalCost > 0 ? <span style={{ color: '#c0392b' }}>{a.totalCost.toLocaleString()} due</span> : '—'}
            </td>
            <td className="px-2 py-2.5">{!a.isBookingRequest && <ChevronRight className="w-4 h-4 cp-muted" />}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

/** Cards on phones, the table from md up — one list, two layouts. */
const VisitList: React.FC<{ rows: PortalAppointment[]; onOpen: (id: string) => void; dim?: boolean }> = ({ rows, onOpen, dim }) => (
  <div className={dim ? 'opacity-80' : ''}>
    <div className="space-y-2 md:hidden">{rows.map((a) => <Row key={a.id} a={a} onOpen={onOpen} />)}</div>
    <div className="hidden md:block"><VisitTable rows={rows} onOpen={onOpen} /></div>
  </div>
);

const VISIT_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'unpaid', label: 'Unpaid' },
  { key: 'cancelled', label: 'Cancelled' },
] as const;
type VisitFilter = typeof VISIT_FILTERS[number]['key'];

const ReminderRow: React.FC<{ r: PortalReminder; onOpenVisit: (id: string) => void }> = ({ r, onOpenVisit }) => {
  const meta = reminderMeta(r.serviceType);
  const days = differenceInCalendarDays(new Date(r.dueAt), new Date());
  const tone = r.status !== 'PENDING'
    ? { text: r.status === 'DONE' ? 'done' : 'dismissed', style: { background: '#eaf5ef', color: '#3a7d5d' } }
    : days < 0
    ? { text: `${Math.abs(days)}d overdue`, style: { background: '#fdecea', color: '#c0392b' } }
    : days === 0
    ? { text: 'today', style: { background: '#fdf1d6', color: '#a86a12' } }
    : { text: `in ${days}d`, style: { background: '#eaf5ef', color: '#1C7A5B' } };

  return (
    <div className="cp-card p-4">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-lg shrink-0" style={{ background: 'var(--cp-accent-soft)' }}>
          {meta.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-sm truncate" style={{ color: 'var(--cp-ink)' }}>
            {r.title || meta.label}{r.pet ? ` · ${r.pet.name}` : ''}
          </div>
          <div className="text-xs cp-muted">
            due {format(new Date(r.dueAt), 'd MMM yyyy')}{r.clinicName ? ` · ${r.clinicName}` : ''}
          </div>
          {r.notes && <div className="text-xs cp-muted truncate">{r.notes}</div>}
        </div>
        <span className="text-[10px] font-black px-2 py-1 rounded-lg shrink-0" style={tone.style}>{tone.text}</span>
      </div>
      {r.bookedAppointment && (
        <button
          className="mt-3 w-full cp-card-soft p-2.5 flex items-center gap-2 text-left hover:opacity-80"
          onClick={() => onOpenVisit(r.bookedAppointment!.id)}
        >
          <CalendarCheck className="w-4 h-4" style={{ color: 'var(--cp-seafoam)' }} />
          <span className="text-xs font-bold flex-1" style={{ color: 'var(--cp-ink)' }}>
            Booked → visit on {format(new Date(r.bookedAppointment.scheduledAt), 'd MMM yyyy, h:mm a')}
          </span>
          <span className="cp-chip">{r.bookedAppointment.status.replace('_', ' ').toLowerCase()}</span>
        </button>
      )}
    </div>
  );
};

const ClientVisits: React.FC = () => {
  const { appointments, reminders, loading } = useClientPortal();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab');
  const tab = rawTab === 'reminders' ? 'reminders' : rawTab === 'appointments' ? 'appointments' : 'visits';
  const [booking, setBooking] = useState(false);

  /**
   * Search + date range + filters (2026-12-13, the farm record pages' toolbar
   * brought to the pet side). The range defaults to ALL dates: a backwards
   * preset would hide the upcoming visits this page exists to show. Search and
   * range apply to every tab — reminders by their due date.
   */
  const [q, setQ] = useState('');
  const [range, setRange] = useState<DateRange | null>(null);
  const [filter, setFilter] = useState<VisitFilter>('all');
  const needle = q.trim().toLowerCase();
  const inRange = (iso: string) => {
    if (!range?.start && !range?.end) return true;
    const t = +new Date(iso);
    return (!range?.start || t >= +range.start) && (!range?.end || t <= +range.end);
  };
  const matchesAppt = (a: PortalAppointment) => inRange(a.scheduledAt) && (!needle
    || `${a.pet?.name ?? ''} ${a.clinic?.name ?? ''} ${(a.tasks || []).map((t) => t.name).join(' ')} ${a.status}`.toLowerCase().includes(needle));
  const matchesReminder = (r: PortalReminder) => inRange(r.dueAt) && (!needle
    || `${r.title ?? ''} ${reminderMeta(r.serviceType).label} ${r.pet?.name ?? ''} ${r.clinicName ?? ''} ${r.notes ?? ''}`.toLowerCase().includes(needle));

  // Appointment REQUESTS (client-created, clinic confirms) vs actual visits.
  const allRequests = appointments.filter((a) => a.isBookingRequest);
  const allVisits = appointments.filter((a) => !a.isBookingRequest);
  const requests = allRequests.filter(matchesAppt);
  const visits = useMemo(() => allVisits.filter(matchesAppt).filter((a) => {
    const fut = isFuture(new Date(a.scheduledAt));
    if (filter === 'upcoming') return fut && a.status !== 'CANCELLED';
    if (filter === 'completed') return a.status === 'COMPLETED';
    if (filter === 'cancelled') return a.status === 'CANCELLED';
    if (filter === 'unpaid') return !a.isPaid && a.totalCost > 0 && a.status !== 'CANCELLED';
    return true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [appointments, needle, range, filter]);
  const upcoming = visits.filter((a) => isFuture(new Date(a.scheduledAt)) && a.status !== 'CANCELLED')
    .sort((a, b) => +new Date(a.scheduledAt) - +new Date(b.scheduledAt));
  const past = visits.filter((a) => !isFuture(new Date(a.scheduledAt)) || a.status === 'CANCELLED')
    .sort((a, b) => +new Date(b.scheduledAt) - +new Date(a.scheduledAt));
  const openVisit = (id: string) => navigate(`/client/appointments/${id}`);

  const allPending = reminders.filter((r) => r.status === 'PENDING');
  const pending = allPending.filter(matchesReminder);
  const resolved = reminders.filter((r) => r.status !== 'PENDING').filter(matchesReminder);
  const narrowed = !!needle || !!range?.start || !!range?.end || (tab === 'visits' && filter !== 'all');
  const clearAll = () => { setQ(''); setRange(null); setFilter('all'); };
  const noMatch = (
    <div className="cp-card p-6 text-center">
      <p className="font-bold text-sm" style={{ color: 'var(--cp-ink)' }}>Nothing matches</p>
      <p className="text-xs cp-muted mt-1">Try another search or date range.</p>
      <button className="cp-btn mx-auto mt-3" onClick={clearAll}>Clear filters</button>
    </div>
  );

  return (
    <div className="space-y-5 fade-in">
      <CpBand
        icon={CalendarDays}
        title="Appointments & visits"
        subtitle="Reminders from your clinic, what you've booked, and every visit so far."
        actions={<button className="cp-btn" onClick={() => setBooking(true)}><Plus className="w-4 h-4" /> Book an appointment</button>}
      />

      <div className="cp-pill-tabs">
        <button className={`cp-pill-tab ${tab === 'reminders' ? 'cp-pill-active' : ''}`} onClick={() => setParams({ tab: 'reminders' })}>
          <Bell className="w-3.5 h-3.5 inline mr-1 -mt-0.5" /> Reminders{allPending.length > 0 ? ` (${allPending.length})` : ''}
        </button>
        <button className={`cp-pill-tab ${tab === 'appointments' ? 'cp-pill-active' : ''}`} onClick={() => setParams({ tab: 'appointments' })}>
          <CalendarCheck className="w-3.5 h-3.5 inline mr-1 -mt-0.5" /> Appointments{allRequests.length > 0 ? ` (${allRequests.length})` : ''}
        </button>
        <button className={`cp-pill-tab ${tab === 'visits' ? 'cp-pill-active' : ''}`} onClick={() => setParams({})}>
          <CalendarDays className="w-3.5 h-3.5 inline mr-1 -mt-0.5" /> Visits
        </button>
      </div>

      {/* Search · date range · filters */}
      <div className="cp-card p-3 space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tab === 'reminders' ? 'Search reminders, pets, clinics…' : 'Search pets, clinics, services…'}
              className="cp-input w-full !pl-9 !pr-9"
              inputMode="search"
              autoComplete="off"
            />
            {q && <button type="button" aria-label="Clear search" onClick={() => setQ('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"><X className="w-4 h-4" /></button>}
          </div>
          <DateRangePicker value={range} onChange={setRange} buttonClassName="w-full sm:w-auto" />
        </div>
        {tab === 'visits' && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {VISIT_FILTERS.map((f) => (
              <button key={f.key} type="button" onClick={() => setFilter(f.key)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap ${filter === f.key ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`}>
                {f.label}
              </button>
            ))}
          </div>
        )}
        {narrowed && (
          <button type="button" onClick={clearAll} className="text-[11px] font-bold cp-accent-text">Clear search &amp; filters</button>
        )}
      </div>

      {loading ? (
        <div className="py-12"><LoadingSpinner message="Loading..." /></div>
      ) : tab === 'appointments' ? (
        requests.length === 0 && allRequests.length > 0 ? noMatch : requests.length === 0 ? (
          <div className="cp-card p-8 text-center">
            <CalendarCheck className="w-8 h-8 cp-accent-text mx-auto mb-2" />
            <h3 className="font-black" style={{ color: 'var(--cp-ink)' }}>No appointment requests</h3>
            <p className="text-sm cp-muted mb-4">Book an appointment — your clinic confirms the time, and once you're seen it becomes a visit.</p>
            <button className="cp-btn mx-auto" onClick={() => setBooking(true)}><Plus className="w-4 h-4" /> Book an appointment</button>
          </div>
        ) : (
          <section>
            <h2 className="cp-label">Your requests</h2>
            <VisitList rows={requests} onOpen={openVisit} />
            <p className="text-xs cp-muted mt-3">Confirmed appointments turn into visits when the clinic starts them — see the Visits tab.</p>
          </section>
        )
      ) : tab === 'visits' ? (
        visits.length === 0 && allVisits.length > 0 ? noMatch : visits.length === 0 ? (
          <div className="cp-card p-8 text-center">
            <CalendarDays className="w-8 h-8 cp-accent-text mx-auto mb-2" />
            <h3 className="font-black" style={{ color: 'var(--cp-ink)' }}>No visits yet</h3>
            <p className="text-sm cp-muted mb-4">Book an appointment and your clinic will confirm the time.</p>
            <button className="cp-btn mx-auto" onClick={() => setBooking(true)}><Plus className="w-4 h-4" /> Book an appointment</button>
          </div>
        ) : (
          <>
            {upcoming.length > 0 && (
              <section>
                <h2 className="cp-label">Upcoming</h2>
                <VisitList rows={upcoming} onOpen={openVisit} />
              </section>
            )}
            {past.length > 0 && (
              <section>
                <h2 className="cp-label">Past</h2>
                <VisitList rows={past} onOpen={openVisit} dim />
              </section>
            )}
          </>
        )
      ) : (
        reminders.length > 0 && pending.length === 0 && resolved.length === 0 ? noMatch : reminders.length === 0 ? (
          <div className="cp-card p-8 text-center">
            <Bell className="w-8 h-8 cp-accent-text mx-auto mb-2" />
            <h3 className="font-black" style={{ color: 'var(--cp-ink)' }}>No reminders</h3>
            <p className="text-sm cp-muted">Your clinic's care reminders (vaccinations, check-ups, deworming…) will appear here.</p>
          </div>
        ) : (
          <>
            {pending.length > 0 && (
              <section>
                <h2 className="cp-label">Due</h2>
                <div className="space-y-2">{pending.map((r) => <ReminderRow key={r.id} r={r} onOpenVisit={openVisit} />)}</div>
              </section>
            )}
            {resolved.length > 0 && (
              <section>
                <h2 className="cp-label">Handled</h2>
                <div className="space-y-2 opacity-80">{resolved.map((r) => <ReminderRow key={r.id} r={r} onOpenVisit={openVisit} />)}</div>
              </section>
            )}
          </>
        )
      )}

      {booking && <BookModal onClose={() => setBooking(false)} onBooked={() => { setBooking(false); setParams({ tab: 'appointments' }); }} />}
    </div>
  );
};

const BookModal: React.FC<{ onClose: () => void; onBooked?: () => void }> = ({ onClose, onBooked }) => {
  const { pets, book } = useClientPortal();
  const [petId, setPetId] = useState(pets[0]?.id || '');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [isHouseCall, setIsHouseCall] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petId || !date || !time) return;
    setBusy(true);
    const scheduledAt = new Date(`${date}T${time}`).toISOString();
    const ok = await book({ petId, scheduledAt, reason: reason.trim() || undefined, isHouseCall });
    setBusy(false);
    if (ok) (onBooked || onClose)();
  };

  return (
    <CpModal title="Request an appointment" onClose={onClose}>
      {pets.length === 0 ? (
        <p className="text-sm cp-muted">Connect a clinic and add a pet first, then you can book a visit.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="cp-label">Pet</label>
            <select className="cp-input" value={petId} onChange={(e) => setPetId(e.target.value)} required>
              {pets.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.clinic?.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="cp-label">Date</label>
              <input className="cp-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div>
              <label className="cp-label">Time</label>
              <input className="cp-input" type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
            </div>
          </div>
          <div>
            <label className="cp-label">Reason for visit</label>
            <textarea className="cp-input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
                      placeholder="e.g. annual check-up, limping on left leg…" />
          </div>
          <label className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--cp-ink)' }}>
            <input type="checkbox" checked={isHouseCall} onChange={(e) => setIsHouseCall(e.target.checked)} />
            Request a home visit
          </label>
          <p className="text-xs cp-muted">This sends a request to your clinic — they'll confirm the final time.</p>
          <button type="submit" className="cp-btn w-full" disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send request'}
          </button>
        </form>
      )}
    </CpModal>
  );
};

export default ClientVisits;
