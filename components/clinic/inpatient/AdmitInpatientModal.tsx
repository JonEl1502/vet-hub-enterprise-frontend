import React, { useState, useMemo, useEffect } from 'react';
import { Stethoscope, Loader2, Search, Dog, ArrowLeft, CalendarClock, Calculator } from 'lucide-react';
import { Pet } from '../../../types';
import { inpatientAPI, visitsAPI, clientsAPI, toast } from '../../../services';
import { getMedicationsByAppointment } from '../../../services/modules/appointmentMedications.api';
import type { FoodProgram } from '../shared/FoodProgramFields';
import { VACCINES, hasVaccineRecorded } from '../../../constants/vaccines';
import AdmissionGate from '../shared/AdmissionGate';
import { useData } from '../../../contexts/DataContext';
import { ownerAbbrev } from '../shared/ownerAbbrev';
import PaymentChannelPicker from '../shared/PaymentChannelPicker';
import { PaymentChannel, channelById } from '../shared/paymentChannels';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  pets: Pet[];
  onAdmitted: () => void;
  initialPetId?: number;
  appointmentId?: string | number;
  // Clinic-wide default daily rate to pre-fill (overridable per stay).
  defaultRate?: number | null;
}

/**
 * Full-page inpatient admission — converted from the old full-screen modal so
 * admission is a real in-app page (sidebar + breadcrumb stay visible), same
 * pattern as the boarding/grooming gates. Callers render it IN PLACE of their
 * content while open. Same props + logic; the admission gate matches the
 * other gates: weight copy (<3 months), vaccination check with the
 * recommend-and-transfer escape, owner abbrev on the patient chip.
 */
const AdmitInpatientModal: React.FC<Props> = ({ isOpen, onClose, pets, onAdmitted, initialPetId, appointmentId, defaultRate }) => {
  const { clients } = useData();
  const ownerAbbrevOf = (pet: Pet) =>
    ownerAbbrev(clients.find(c => String(c.id) === String((pet as any).ownerId ?? (pet as any).owner?.id))?.name);

  const [petId, setPetId] = useState<number | null>(initialPetId ?? null);
  const [petSearch, setPetSearch] = useState('');
  const [inpatientNo, setInpatientNo] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  // Why is the patient being admitted — chips + free text; folded into the
  // admission notes so the chart carries the reason/observations.
  const [admitReason, setAdmitReason] = useState('');
  const ADMIT_REASON_CHIPS = ['Critical condition', 'Post-surgery care', 'Monitoring / observation', 'Client request'];
  const [cage, setCage] = useState('');
  const [dailyRate, setDailyRate] = useState('');
  const [expectedDischargeAt, setExpectedDischargeAt] = useState('');
  const [intakeWeight, setIntakeWeight] = useState('');
  const [foodProgram] = useState<FoodProgram>({ providedByClient: true });
  const [admissionNotes, setAdmissionNotes] = useState('');
  const [vaccines, setVaccines] = useState<Record<string, boolean>>({});
  // Gate escape when nothing is on record — rendered by AdmissionGate.
  const [recommended, setRecommended] = useState<Record<string, boolean>>({});
  const [clientAgreed, setClientAgreed] = useState(false);
  // 2026-08-04 — the client wants a certificate for what was verified at the
  // gate. Present on every OTHER gate; this modal never had it, because it was
  // rendering its own copy of the card rather than the shared component.
  const [claimCertificate, setClaimCertificate] = useState(false);
  const [feedingInstructions, setFeedingInstructions] = useState('');
  const [medicationInstructions, setMedicationInstructions] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Stay ESTIMATE (spec 7b, mirrors the boarding admit): (rate × expected
  // days) + clinic-provided food/day — pay NOW (banks as client credit that
  // discharge billing draws automatically) or pay at discharge.
  const [payChoice, setPayChoice] = useState<'discharge' | 'now'>('discharge');
  /**
   * Channel / reference / payer, same as the boarding gate and every other
   * money screen. The four flat method options this replaces recorded only the
   * enum, so an admission estimate could not be told from a Paybill afterwards
   * and carried neither the M-Pesa code nor the paying number.
   */
  const [payChannelId, setPayChannelId] = useState('CASH');
  const [payReference, setPayReference] = useState('');
  const [payPayer, setPayPayer] = useState('');
  const estDays = useMemo(() => {
    if (!expectedDischargeAt) return null;
    const toT = new Date(expectedDischargeAt).getTime();
    if (!(toT > Date.now())) return null;
    return Math.max(1, Math.ceil((toT - Date.now()) / 86_400_000));
  }, [expectedDischargeAt]);
  const estRate = Number(dailyRate) || 0;
  const estFoodPerDay = (!foodProgram?.providedByClient && foodProgram?.billable !== false)
    ? (Number(foodProgram?.ratePerMeal) || 0) * (Number(foodProgram?.mealsPerDay) || 0) : 0;
  const estTotal = estDays != null ? (estRate + estFoodPerDay) * estDays : null;

  // Treatment-plan carry (spec 7b): the visit's dispensed medications land on
  // the chart as its medication instructions — drug, qty and the Rx note
  // (dose · route · frequency · duration) travel with the patient.
  useEffect(() => {
    if (!isOpen || !appointmentId) return;
    getMedicationsByAppointment(appointmentId)
      .then(meds => {
        if (!meds?.length) return;
        /**
         * Procedure items do NOT belong on the ward chart.
         *
         * The carry-over took every medication on the visit, so admitting after
         * a surgery prefilled the instructions with the whole theatre tray —
         * ketamine, xylazine, meloxicam, suture, blade, gloves, drape. A blade
         * and a drape are not drugs to administer, and the anaesthetic was
         * given once on the table; none of it is a standing ward order
         * (user, 2026-09-02: "inpatient medicines are under the day
         * administered"). Inpatient dosing is logged per day on the chart, so
         * anything a recipe consumed is already accounted for on the visit.
         */
        const ward = meds.filter(m => !m.procedureApplicationId);
        if (!ward.length) return;
        const lines = ward.map(m =>
          `${m.inventoryItem?.name || 'Medication'} ×${m.quantity}${m.notes ? ` — ${String(m.notes).replace(/^Rx:\s*/i, '')}` : ''}`);
        setMedicationInstructions(prev => prev || lines.join('\n'));
      })
      .catch(() => { /* prefill only — the field stays editable either way */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, appointmentId]);

  // Pre-fill the daily rate from the clinic default when opening (unless typed).
  useEffect(() => {
    if (isOpen && defaultRate != null) setDailyRate(prev => prev === '' ? String(defaultRate) : prev);
  }, [isOpen, defaultRate]);

  // Seed the patient each time the page opens (component may stay mounted).
  useEffect(() => {
    if (isOpen) setPetId(initialPetId ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialPetId]);

  const selectedPet = useMemo(() => pets.find(p => String(p.id) === String(petId)) ?? null, [pets, petId]);

  const matches = useMemo(() => {
    const q = petSearch.trim().toLowerCase();
    if (!q) return [] as Pet[];
    return pets.filter(p => p.name?.toLowerCase().includes(q) || p.species?.toLowerCase().includes(q)).slice(0, 8);
  }, [pets, petSearch]);

  if (!isOpen) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!selectedPet) { setError('Select a patient to admit.'); return; }
    const clientId = (selectedPet as any).ownerId ?? (selectedPet as any).owner?.id;
    if (!clientId) { setError('This patient has no owner on record.'); return; }
    if (!intakeWeight || Number(intakeWeight) <= 0) { setError('Intake weight is required.'); return; }
    const recommendedList = VACCINES.filter(v => recommended[v.key]).map(v => v.label);
    if (!hasVaccineRecorded(vaccines) && recommendedList.length === 0) {
      setError('Record a vaccination — or recommend vaccines below to proceed.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await inpatientAPI.admit({
        petId: selectedPet.id, clientId, appointmentId,
        inpatientNo: inpatientNo || undefined, diagnosis: diagnosis || undefined,
        cage: cage || undefined,
        admissionNotes: [admitReason.trim() ? `Reason for admission: ${admitReason.trim()}` : '', admissionNotes].filter(Boolean).join('\n') || undefined,
        dailyRate: dailyRate ? Number(dailyRate) : undefined,
        intakeWeight: intakeWeight ? Number(intakeWeight) : undefined,
        vaccineChecklist: vaccines,
        foodProgram,
        feedingInstructions: feedingInstructions || undefined,
        medicationInstructions: medicationInstructions || undefined,
        emergencyContact: emergencyContact || undefined,
        expectedDischargeAt: expectedDischargeAt ? new Date(expectedDischargeAt).toISOString() : undefined,
      });
      if (res.success) {
        // Estimate prepayment — lands as client credit; the discharge
        // collection draws it before asking for cash (server `useCredit`).
        if (payChoice === 'now' && estTotal != null && estTotal > 0) {
          try {
            await clientsAPI.recordAdvance(clientId, {
              amount: estTotal,
              // Derived from the channel, never picked separately — the enum is
              // the ledger's truth and the channel is a label on it.
              paymentMethod: channelById(payChannelId)?.method ?? 'CASH',
              note: `Inpatient estimate prepayment — ${selectedPet.name}, ${estDays} day${estDays === 1 ? '' : 's'} (rate ${estRate}/day${estFoodPerDay ? ` + food ${estFoodPerDay}/day` : ''})`,
              channel: payChannelId,
              ...(payReference.trim() ? { reference: payReference.trim() } : {}),
              ...(payPayer.trim() ? { payer: payPayer.trim() } : {}),
            });
            toast.success('Estimate collected — banked as client credit; discharge billing draws it automatically');
          } catch {
            toast.error("Admitted, but the estimate payment failed — record it from the client's Payments tab.");
          }
        }
        // Journey log + (if agreed) vaccination work on the admission's visit —
        // same attribution as the grooming/boarding gates.
        const hosp: any = (res.data as any)?.hospitalization ?? res.data;
        const apptId = hosp?.appointmentId ?? hosp?.billing?.appointmentId ?? appointmentId;
        if (apptId && recommendedList.length > 0) {
          visitsAPI.addEvent(apptId, {
            label: `Vaccines recommended at inpatient gate: ${recommendedList.join(', ')} — ${clientAgreed ? 'client agreed; added to visit for vaccination' : 'awaiting client decision'}`,
            kind: 'action',
          }).catch(() => {});
          if (clientAgreed) {
            recommendedList.forEach(l => {
              visitsAPI.addTask(Number(apptId), { name: `${l} vaccination`, category: 'Vaccination', price: 0, status: 'PENDING' } as any).catch(() => {});
            });
          }
        }
        onAdmitted(); onClose();
      }
      else setError(res.message || 'Failed to admit');
    } catch (err: any) {
      setError(err?.message || 'Failed to admit. Please try again.');
    } finally { setSubmitting(false); }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <button onClick={onClose} disabled={submitting} className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-seafoam transition-all">
        <ArrowLeft size={13} /> Inpatient
      </button>

      {/* Header banner — red/rose theme matching the inpatient chart page */}
      <div className="bg-gradient-to-br from-pine to-seafoam text-white rounded-2xl p-5 flex flex-wrap items-center gap-4 shadow-lg">
        <div className="p-3 bg-white/15 rounded-2xl"><Stethoscope size={24} /></div>
        <div className="flex-1 min-w-0">
          <p className="text-white/60 text-[9px] font-black uppercase tracking-widest">Inpatient admission</p>
          <h1 className="text-xl font-black tracking-tight flex items-center gap-2 min-w-0">
            <Dog size={18} className="shrink-0" /> <span className="truncate">{selectedPet ? selectedPet.name : 'Admit to Hospitalization'}</span>
          </h1>
          <p className="text-[11px] text-white/70 truncate">
            {selectedPet ? `${selectedPet.breed ? `${selectedPet.breed} · ` : ''}${selectedPet.species ?? ''}` : 'Check a patient in for in-patient care'}
          </p>
        </div>
        <span className="shrink-0 px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest bg-white/15 flex items-center gap-1.5">
          <CalendarClock size={12} /> New admission
        </span>
      </div>

      <form onSubmit={submit} className="space-y-4">
        {error && <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-xl text-sm text-red-600 dark:text-red-400">{error}</div>}

        {/* Patient */}
        <section className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm">
          <label className="field-label">Patient *</label>
          {selectedPet ? (
            <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-seafoam/10 border border-seafoam/30 rounded-xl">
              <span className="flex items-center gap-2 text-sm font-bold text-pine dark:text-zinc-100 min-w-0">
                <Dog size={15} className="text-seafoam shrink-0" />
                <span className="truncate">{selectedPet.name} · {selectedPet.species} <span className="text-slate-400 font-semibold">{ownerAbbrevOf(selectedPet)}</span></span>
              </span>
              <button type="button" onClick={() => { setPetId(null); setPetSearch(''); }} className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-red-500">Change</button>
            </div>
          ) : (
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={petSearch} onChange={e => setPetSearch(e.target.value)} placeholder="Search patient by name…" className="field-input field-icon-left" />
              {matches.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-lg overflow-hidden">
                  {matches.map(p => (
                    <button key={p.id} type="button" onClick={() => { setPetId(p.id); setPetSearch(''); }} className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-zinc-800 flex items-center gap-2">
                      <Dog size={14} className="text-seafoam" /> <span className="font-bold text-pine dark:text-zinc-100">{p.name}</span> <span className="text-slate-400 text-xs">{p.species} · {p.breed}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Admission details */}
        <section className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div><label className="field-label">Inpatient no.</label><input className="field-input" value={inpatientNo} onChange={e => setInpatientNo(e.target.value)} placeholder="IP-001" /></div>
            <div><label className="field-label">Cage / Kennel</label><input className="field-input" value={cage} onChange={e => setCage(e.target.value)} placeholder="A1" /></div>
            <div><label className="field-label">Daily rate (KES)</label><input type="number" min="0" className="field-input" value={dailyRate} onChange={e => setDailyRate(e.target.value)} placeholder="3000" /></div>
            <div><label className="field-label">Expected discharge</label><input type="datetime-local" className="field-input" value={expectedDischargeAt} onChange={e => setExpectedDischargeAt(e.target.value)} /></div>
          </div>
          <div>
            <label className="field-label">Reason for admission / observations</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {ADMIT_REASON_CHIPS.map(c => (
                <button key={c} type="button" onClick={() => setAdmitReason(r => (r.trim() ? `${r.trim()} · ${c}` : c))}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 text-slate-500 hover:border-seafoam hover:text-seafoam transition-all">{c}</button>
              ))}
            </div>
            <textarea className="field-textarea" rows={2} value={admitReason} onChange={e => setAdmitReason(e.target.value)} placeholder="Why is this patient being admitted? Observations…" />
          </div>
          <div><label className="field-label">Diagnosis</label><input className="field-input" value={diagnosis} onChange={e => setDiagnosis(e.target.value)} placeholder="Parvoviral enteritis" /></div>
        </section>

        {/*
          THE shared admission gate (2026-08-25).

          This modal used to render its own copy of the card — the same chips,
          the same weight input, laid out by hand. That is exactly the drift the
          shared component exists to stop ("still not same... make same same"),
          and it had already cost this screen two things every other gate has:
          **vaccine prefill from the pet's administered records**, and the
          **certificate claim**. Boarding got them; inpatient silently did not.

          `required` — the gate is a hard stop here, same as the boarding admit:
          submit() below refuses without a weight and without either a recorded
          or a recommended vaccine.
        */}
        <AdmissionGate
          petId={petId}
          petWeight={(selectedPet as any)?.weight ?? null}
          petWeightAt={(selectedPet as any)?.updatedAt ?? null}
          required
          value={{
            intakeWeight,
            vaccines,
            recommended,
            clientAgreed,
            claimCertificate,
          }}
          onChange={patch => {
            if (patch.intakeWeight !== undefined) setIntakeWeight(patch.intakeWeight);
            if (patch.vaccines !== undefined) setVaccines(patch.vaccines);
            if (patch.recommended !== undefined) setRecommended(patch.recommended);
            if (patch.clientAgreed !== undefined) setClientAgreed(patch.clientAgreed);
            if (patch.claimCertificate !== undefined) setClaimCertificate(patch.claimCertificate);
          }}
        />

        {/* Food program: moved to the inpatient chart (user, 2026-12-11). */}
        <p className="text-[12px] text-slate-500 dark:text-zinc-400 px-1">
          <span className="font-semibold text-pine dark:text-zinc-200">Food:</span> set the feeding plan on the inpatient chart once the patient is in. It sits next to the daily feeding record there.
        </p>

        {/* Care instructions */}
        <section className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm space-y-3">
          <div><label className="field-label">Admission notes (clinical / surgical + Dr orders)</label><textarea className="field-textarea" rows={3} value={admissionNotes} onChange={e => setAdmissionNotes(e.target.value)} placeholder="Stabilise, IV fluids @ X ml/hr, anti-emetics…" /></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div><label className="field-label">Feeding instructions</label><textarea className="field-textarea" rows={2} value={feedingInstructions} onChange={e => setFeedingInstructions(e.target.value)} placeholder="NPO until stable, then A/D q6h" /></div>
            <div><label className="field-label">Medication instructions</label><textarea className="field-textarea" rows={2} value={medicationInstructions} onChange={e => setMedicationInstructions(e.target.value)} placeholder="Cerenia SID, antibiotics BID" /></div>
            <div><label className="field-label">Emergency contact</label><input className="field-input" value={emergencyContact} onChange={e => setEmergencyContact(e.target.value)} placeholder="Name + phone" /></div>
          </div>
        </section>

        {/* Stay estimate — mirrors the boarding admit (spec 7b): quoted from
            expected discharge + rate + clinic-provided food; pay now (banks
            as credit) or at discharge. */}
        {estDays != null && (estRate > 0 || estFoodPerDay > 0) && (
          <section className="bg-white dark:bg-zinc-900 border border-seafoam/30 rounded-2xl p-4 shadow-sm space-y-3">
            <p className="text-[11px] font-black uppercase tracking-widest text-seafoam flex items-center gap-1.5">
              <Calculator size={13} /> Stay estimate · {estDays} day{estDays === 1 ? '' : 's'}
            </p>
            <div className="space-y-1.5">
              {estRate > 0 && (
                <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-zinc-300">
                  <span>Inpatient care — {estRate.toLocaleString()} × {estDays} day{estDays === 1 ? '' : 's'}</span>
                  <span className="font-black font-mono text-pine dark:text-zinc-100">{(estRate * estDays).toLocaleString()}</span>
                </div>
              )}
              {estFoodPerDay > 0 && (
                <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-zinc-300">
                  <span>Food — {(Number(foodProgram?.ratePerMeal) || 0).toLocaleString()} × {Number(foodProgram?.mealsPerDay) || 0} meal{(Number(foodProgram?.mealsPerDay) || 0) === 1 ? '' : 's'}/day × {estDays} day{estDays === 1 ? '' : 's'}</span>
                  <span className="font-black font-mono text-pine dark:text-zinc-100">{(estFoodPerDay * estDays).toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between pt-1.5 border-t border-slate-100 dark:border-zinc-800 text-sm">
                <span className="font-black uppercase tracking-wide text-pine dark:text-zinc-100">Estimated total</span>
                <span className="font-black font-mono text-seafoam">{(estTotal ?? 0).toLocaleString()}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {([['discharge', 'Pay at discharge'], ['now', 'Collect estimate now']] as const).map(([v, l]) => (
                <button key={v} type="button" onClick={() => setPayChoice(v)}
                  className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                    payChoice === v ? 'bg-seafoam text-white border-seafoam' : 'bg-white dark:bg-zinc-950 text-slate-500 border-slate-200 dark:border-zinc-700 hover:border-seafoam'
                  }`}>
                  {l}
                </button>
              ))}
            </div>
            {/* Full width under the choice rather than inline beside it — it is
                a grid of grouped options and would wrap in the button row. */}
            {payChoice === 'now' && (
              <PaymentChannelPicker
                className="pt-1"
                value={payChannelId}
                onChange={(c: PaymentChannel) => setPayChannelId(c.id)}
                reference={payReference}
                onReferenceChange={setPayReference}
                payer={payPayer}
                onPayerChange={setPayPayer}
              />
            )}
            <p className="text-[10px] font-bold text-slate-400 leading-relaxed">
              {payChoice === 'now'
                ? 'Collected now and banked as client credit — the discharge bill draws it automatically; treatment charges settle then too.'
                : 'Nothing collected now — care accrues on the chart and the whole bill settles at discharge.'}
            </p>
          </section>
        )}

        {/* PINNED (user, 2026-08-04). The admit gate is a long form, so Cancel /
            Admit used to sit past everything — you filled it in, then scrolled
            back down hunting for the button. `sticky`, not `fixed`: it stays
            INSIDE the <form>, so the submit button keeps working without an
            onClick, and it can't cover another page's content.
            `-mx` + padding so the bar's background spans the full width, and
            safe-area padding so it clears a phone's home indicator. */}
        <div className="sticky bottom-0 z-20 flex sm:justify-end gap-3 pt-3 -mx-2 px-2 sm:-mx-4 sm:px-4 bg-white/95 dark:bg-zinc-950/95 backdrop-blur border-t border-slate-200 dark:border-zinc-800"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
          {/* Sized, not stretched (user, 2026-08-22). `flex-1` on both made two
              half-width slabs on a wide screen — a 900px ADMIT button reads as
              a banner, not a control, and gave Cancel the same visual weight as
              the destructive-looking primary action. Cancel now takes only the
              room it needs and the pair sits right.
              ⚠️ `flex-1 sm:flex-none` added 2026-08-26: sizing them down helped
              the wide screen but left a PHONE with two small buttons and a band
              of dead space. Full-width halves are right there. */}
          <button type="button" onClick={onClose} disabled={submitting} className="flex-1 sm:flex-none px-5 py-2.5 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-black text-xs uppercase tracking-wide hover:bg-slate-200 dark:hover:bg-zinc-700 disabled:opacity-50">Cancel</button>
          <button type="submit" disabled={submitting} className="flex-1 sm:flex-none px-8 py-2.5 bg-red-600 text-white rounded-xl font-black text-xs uppercase tracking-wide hover:bg-red-700 disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-red-600/20">
            {submitting ? <><Loader2 size={18} className="animate-spin" /> Admitting…</> : <><Stethoscope size={18} /> Admit</>}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdmitInpatientModal;
