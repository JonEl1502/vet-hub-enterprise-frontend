import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft, ChevronRight, ChevronUp, Trash2, CheckCircle2, Clock, Receipt,
  PanelRightClose, PanelRightOpen, RefreshCw,
  ExternalLink, AlertTriangle, Loader2, Siren,
  Workflow, Lock,
} from 'lucide-react';
import { Visit, Pet, Client, Clinic } from '../../../../types';
import { consumablesAPI } from '../../../../services/modules/consumables.api';
import { STEP_DEFS } from './entryPoints';
import TemplateStep from './steps/TemplateStep';
import { workflowTemplatesAPI, procedureTemplatesAPI, ProcedureTemplate, toast } from '../../../../services';
import InlineConsumableSearch from '../InlineConsumableSearch';
import AddEncounterSelect from '../AddEncounterSelect';
import { StepProps, WizardStepId, StaffOpt } from './types';
// Inline add-service search on the Running Bill card (user, 2026-08-01) —
// same control the Diagnostics step uses; context provided by VisitDetailView.
import InlineServiceSearch from '../../shared/InlineServiceSearch';
import { useServiceInject } from '../../shared/ServiceInjectContext';
import VaccinationCertificate from '../VaccinationCertificate';
import { VisitWizardApi } from './useVisitWizard';
import { StepActionProvider, useStepActionSlot } from './StepActionContext';
import HistoryStep from './steps/HistoryStep';
import ExaminationStep from './steps/ExaminationStep';
import AssessmentStep from './steps/AssessmentStep';
import DiagnosticsStep from './steps/DiagnosticsStep';
import DiagnosisStep from './steps/DiagnosisStep';
import TreatmentStep from './steps/TreatmentStep';
import CommunicationStep from './steps/CommunicationStep';
import FollowUpStep from './steps/FollowUpStep';
import DewormingStep from './steps/DewormingStep';
import PriorPlanStep from './steps/PriorPlanStep';
import { GenericEntryStep, EmergencyEntryStep, GroomingCareStep, BoardingEntryStep, BoardingStayStep, AdmissionEntryStep, InpatientChartStep } from './steps/EntrySteps';

// The Dynamic Visit Workflow shell: entry-point-driven stepper + live
// Patient Journey sidebar + running-bill rail. UI-ONLY phase — every step
// writes to the localStorage draft via useVisitWizard.

interface Props {
  visit: Visit;
  pet: Pet;
  client?: Client;
  staff: StaffOpt[];
  activeClinic: Clinic;
  wiz: VisitWizardApi;
  // Visit is closed & billed → the whole workflow is view-only: no step
  // edits, no add-service / complete / reset actions. Navigation stays live
  // so past steps can still be read.
  locked?: boolean;
  /**
   * WHY it is locked, so the banner tells the truth (user, 2026-08-04). A
   * front-desk user seeing "Visit closed & billed" on an open visit would file
   * a bug — the visit is fine, they simply may not write clinical records.
   */
  lockReason?: 'billed' | 'permission';
  goServices?: () => void;
  goBilling?: () => void;
  onAddService?: () => void;
  onOpenModule?: (category: string) => void;
  // Module pages involved in this visit (distinct categories with a page) —
  // quick-nav chips at the top of the workflow (e.g. Boarding, Grooming, Lab).
  moduleLinks?: { category: string; label: string }[];
  onEscalate?: () => void; // escalate to emergency (moved from the page header)
  escalating?: boolean;
  // Escalate to inpatient/hospitalization — opens the full admit checklist.
  // Lives here (next to Escalate to Emergency), NOT at registration: a
  // consultation escalates to inpatient during the workflow.
  onHospitalize?: () => void;
  // Fires when a step is marked complete, with that step's data slice —
  // lets the parent sync wizard captures onto real records (e.g. boarding
  // assessment → the stay's vaccine checklist / feeding / belongings).
  onStepComplete?: (stepId: WizardStepId, data: any) => void;
  // Clinical work has begun: a step was completed, or the user navigated
  // the stepper with data already entered. The parent flips a SCHEDULED
  // visit to IN_PROGRESS.
  onWorkStarted?: () => void;
  // Delete a service line (diagnostic request etc.) — pre-payment only.
  onDeleteTask?: (taskId: number) => void;
  /** Inline qty/amount edit on the running bill rail. */
  onUpdateTask?: (taskId: number, patch: { price?: number; quantity?: number }) => void;
  /** Swap the CATALOG SERVICE behind a line — the rail could edit qty and price
   *  but not the thing being charged for (user, 2026-08-04). */
  onSwapTask?: (task: { id: number; name: string; category: string }) => void;
  // Transfer/extend the visit to another encounter type mid-workflow — its
  // entry service lands on THIS visit's bill so billing has it all.
  onAddEncounter?: (type: 'VET_VISIT' | 'VACCINATION' | 'GROOMING' | 'BOARDING' | 'HOSPITALIZATION') => void;
  // Remove a NON-PRIMARY encounter from the visit (deletes its services off
  // the bill after a confirmation) — the chip's little ✕.
  onDeleteEncounter?: (entryKey: string) => void;
  // Surgery procedure statuses — shown with the clinical steps so staff see
  // progress without leaving the workflow.
  surgeryProgress?: { id: string; name: string; status: string }[];
  onRefreshVisit?: () => void;
  onRequestUnlock?: () => void | Promise<void>;
  canUnlock?: boolean;
  billPaid?: boolean;
  onTriageStatusChange?: (rec: any) => void;
  onTriageDischarged?: () => void;
  // Fired when the last step's "Complete workflow" is pressed — the parent
  // moves on to the medical report summary, then invoice & receipt.
  onWorkflowComplete?: () => void;
  // Patient context cards rendered under the running bill in the right rail
  // (shared PatientRail from the parent).
  sideRail?: React.ReactNode;
}

// Entry-point key → category string fed to onOpenModule (which resolves the
// module page via CATEGORY_TO_MENU_ID). Workflows without a module page
// (standard consultation, follow-up review, house call) get no link.
const ENTRY_PAGE_CATEGORY: Record<string, string> = {
  grooming: 'grooming',
  // ⚠️ VACCINATION DELIBERATELY OMITTED (user, 2026-08-21: "I DONT want this
  // page accessed" — the standalone per-visit Vaccinations page, and "comment
  // this" on the button that opened it). The vaccination work is done in the
  // wizard's own steps; that page duplicated the same records behind a second
  // door. Commented rather than deleted — the page and its route still exist,
  // so restoring the entry point is one line.
  // vaccination: 'vaccination',
  boarding: 'boarding',
  admission: 'hospitalization',
  surgery: 'surgery',
};

const CORE_STEPS: Partial<Record<WizardStepId, React.FC<StepProps>>> = {
  dewormingAssessment: DewormingStep,
  priorPlan: PriorPlanStep,
  history: HistoryStep,
  examination: ExaminationStep,
  assessment: AssessmentStep,
  diagnostics: DiagnosticsStep,
  diagnosis: DiagnosisStep,
  treatment: TreatmentStep,
  communication: CommunicationStep,
  followUp: FollowUpStep,
};

const useElapsed = (fromIso: string) => {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick(n => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);
  const mins = Math.max(0, Math.floor((Date.now() - new Date(fromIso).getTime()) / 60_000));
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
};

/** Renders whatever action the current step registered. */
const StepActionSlot: React.FC = () => {
  const a = useStepActionSlot();
  if (!a) return null;
  return (
    <span className="flex items-center gap-2 mr-2">
      {a.note && <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">{a.note}</span>}
      <button type="button" onClick={a.onClick} disabled={a.busy || a.disabled}
        className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest bg-seafoam text-white hover:bg-pine disabled:opacity-50 transition-all">
        {a.busy ? 'Saving…' : a.label}
      </button>
    </span>
  );
};

const VisitWizardInner: React.FC<Props> = ({ visit, pet, client, staff, activeClinic, wiz, locked, lockReason = 'billed', goServices, goBilling, onAddService, onOpenModule, moduleLinks, onEscalate, escalating, onHospitalize, onStepComplete, onWorkStarted, onDeleteTask, onUpdateTask, onSwapTask, onRefreshVisit, onRequestUnlock, canUnlock, billPaid, onTriageStatusChange, onTriageDischarged, onWorkflowComplete, sideRail, onAddEncounter, onDeleteEncounter, surgeryProgress }) => {
  const { entry, steps, currentStep, goTo, prev, next, completeStep, isComplete, setStepData, emit, progress, state, resetWizard, availableEntries, switchEntry, templateStages, templateFields, template, setVisitTemplate } = wiz;
  // Phones: the bottom bar is only Previous · More · Next; everything else lives in a panel that opens upwards.
  const [moreOpen, setMoreOpen] = useState(false);
  const stepAction = useStepActionSlot();
  const [billOpen, setBillOpen] = useState(true);
  /**
   * Consumables logged with NO parent task — gloves, syringes, a vial used
   * outside a service. The running-bill rail listed only `visit.tasks`, so
   * logging one left the rail reading "No services yet · KES 0" while the bill
   * charged for it anyway (user, 2026-08-04).
   *
   * The filter matches the server's `snapshotLines` exactly: `billable` and no
   * `taskId`. A consumable attached to a task already has its cost folded into
   * that task's price, so listing it separately would read as a double charge.
   */
  const standaloneMeds = useMemo(
    () => ((visit as any).medications ?? []).filter((m: any) => m && m.billable !== false && m.taskId == null),
    [(visit as any).medications],
  );
  /**
   * What the bill will actually come to.
   *
   * ⚠️ `visit.totalCost` is recalculated server-side from TASKS ONLY
   * (`appointmentMedication.service` sums `appointment_tasks.price`), so a
   * standalone consumable never reaches it — the rail read KES 0 while the
   * bill, which is built by `snapshotLines`, charged for the gloves. Adding
   * them here makes the rail agree with the bill rather than with a column that
   * doesn't count them.
   */
  const railTotal = useMemo(
    () => Number(visit.totalCost || 0)
      + standaloneMeds.reduce((sum: number, m: any) =>
        sum + Number(m.lineTotal ?? (Number(m.unitPrice) || 0) * (Number(m.quantity) || 0)), 0),
    [visit.totalCost, standaloneMeds],
  );
  // Inline add-service search on the Running Bill card (user, 2026-08-01).
  // Three-way inline adder on the running bill: service | consumable | procedure.
  const [addMode, setAddMode] = useState<'service' | 'consumable' | 'procedure' | null>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [procList, setProcList] = useState<ProcedureTemplate[]>([]);
  const { injectService, addedNames } = useServiceInject();
  // Mobile ⚠ menu holding the Hospitalize / Escalate-to-Emergency actions.
  const [escMenuOpen, setEscMenuOpen] = useState(false);
  const elapsed = useElapsed(state.startedAt);
  // The footer floats FIXED at the viewport bottom on every screen size.
  // Sticky broke on desktop (an ancestor's overflow makes it inert), so we
  // measure the card and pin the bar to its exact left/width; on mobile it
  // spans edge-to-edge instead.
  const rootRef = useRef<HTMLDivElement>(null);
  const [barRect, setBarRect] = useState<{ left: number; width: number } | null>(null);
  useEffect(() => {
    const measure = () => {
      const r = rootRef.current?.getBoundingClientRect();
      setBarRect(r && window.innerWidth >= 640 ? { left: r.left, width: r.width } : null);
    };
    measure();
    window.addEventListener('resize', measure);
    const ro = typeof ResizeObserver !== 'undefined' && rootRef.current ? new ResizeObserver(measure) : null;
    if (ro && rootRef.current) ro.observe(rootRef.current);
    return () => { window.removeEventListener('resize', measure); ro?.disconnect(); };
  }, []);
  /**
   * Land at the top of the step you just moved to.
   *
   * There was never any scroll code here. Moving on from a long step LOOKED
   * like it jumped to the top, but that was just the browser clamping
   * `scrollTop` when tall content was replaced by shorter content — so it only
   * happened when the next step happened to be shorter, and otherwise dropped
   * you into the middle of a form you had not seen the top of
   * (user, 2026-09-01).
   *
   * Keyed on `currentStep`, so Back and clicking a number in the stepper behave
   * the same way as Done → Next.
   */
  const stepScrollArmed = useRef(false);
  useEffect(() => {
    // Not on first render — opening a visit must not yank the page around.
    if (!stepScrollArmed.current) { stepScrollArmed.current = true; return; }
    // One frame so the new step has laid out and the card has its real height.
    const id = requestAnimationFrame(() => {
      rootRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
    return () => cancelAnimationFrame(id);
  }, [currentStep]);

  // Workflows this clinic can switch the visit onto. Loaded once; a failure
  // just leaves the picker empty rather than blocking the consultation.
  const [pickableWorkflows, setPickableWorkflows] = useState<{ id: string; name: string; ownerType: string }[]>([]);
  useEffect(() => {
    let live = true;
    workflowTemplatesAPI.list()
      .then(r => { if (live && r.success && r.data?.templates) setPickableWorkflows(r.data.templates.map(t => ({ id: t.id, name: t.name, ownerType: t.ownerType }))); })
      .catch(() => { /* picker stays empty */ });
    return () => { live = false; };
  }, []);

  const idx = steps.indexOf(currentStep);
  const isLast = idx === steps.length - 1;
  // A clinic-built stage has no STEP_DEFS entry — synthesise one from its
  // template so the header and stepper render the clinic's own wording.
  const stageDef = (id: string) => {
    const st = templateStages?.[id];
    return STEP_DEFS[id] ?? (st
      ? { id, label: st.label, short: st.short || st.label, tone: st.tone === 'red' ? 'red' as const : undefined }
      : { id, label: String(id), short: String(id) });
  };
  const def = stageDef(currentStep);

  // Follow-up data split (§0f #3): the professional judgments are PER
  // ENCOUNTER KIND — the vet visit's outcome and the groom's outcome used to
  // share one `data.followUp` slot and stamp each other. Judgments live under
  // `followUp:<ENCOUNTER_TYPE>`; reminders STAY shared at visit level (one
  // animal, one owner — duplicating reminders would double-message clients).
  // Read fallback to the legacy shared slot is MANDATORY (069-style drift):
  // an old record must not look wiped.
  const FOLLOWUP_PRO_FIELDS = ['currentOutcome', 'closeOutcome', 'outcomeNotes', 'carePlan', 'monitoring'];
  const selEncType = ((wiz.encounters || []).find((e: any) => String(e.id) === String(wiz.selectedEncounterId))?.encounterType
    ?? (visit as any).encounterType ?? 'VET_VISIT') as string;
  const fuNsKey = `followUp:${selEncType}` as WizardStepId;

  const stepProps: StepProps = useMemo(() => ({
    visit, pet, client, staff,
    currency: activeClinic.currency,
    data: currentStep === 'followUp'
      ? { ...(state.data['followUp'] || {}), ...((state.data as any)[fuNsKey] || {}) }
      : state.data[currentStep],
    setData: (patch: any) => {
      if (currentStep !== 'followUp') return setStepData(currentStep, patch);
      const pro: any = {}; const shared: any = {};
      for (const [k, v] of Object.entries(patch)) (FOLLOWUP_PRO_FIELDS.includes(k) ? pro : shared)[k] = v;
      if (Object.keys(pro).length) setStepData(fuNsKey, pro);
      if (Object.keys(shared).length) setStepData('followUp', shared);
    },
    /**
     * The most recent sibling intake on this visit, if any. Keys are checked
     * in "most complete first" order; the CURRENT step is excluded so a form
     * never seeds from itself.
     */
    gateSeed: (() => {
      const keys = ['admission', 'boardingAssessment', 'groomingAssessment'].filter(k => k !== currentStep);
      for (const k of keys) {
        const intake = (state.data as any)?.[k]?.intake;
        const gate = intake?.gate;
        // Only worth seeding from if somebody actually filled something in.
        if (gate && (String(gate.intakeWeight ?? '').trim() !== ''
          || Object.keys(gate.vaccines || {}).length
          || Object.keys(gate.recommended || {}).length)) return intake;
      }
      return undefined;
    })(),
    vitalsSeed: (() => {
      const D: any = state.data || {};
      const pick = (...vals: any[]) => {
        for (const v of vals) { const t = String(v ?? '').trim(); if (t !== '' && Number(t) > 0) return t; }
        return undefined;
      };
      const vac = D.vaccinationAssessment || {}, vc = D.vetCheck || {};
      const gates = ['admission', 'boardingAssessment', 'groomingAssessment'].map(k => D?.[k]?.intake?.gate?.intakeWeight);
      // The admission form keeps its gate flat (data.admission.intakeWeight).
      gates.push(D?.admission?.intakeWeight);
      return {
        temperature: pick(vac.temperature, vc.temperature),
        weight: pick(vac.intakeWeight, vac.weight, vc.weight, ...gates),
      };
    })(),
    emit,
    goServices,
    addService: onAddService,
    openModule: onOpenModule,
    onHospitalize,
    deleteTask: onDeleteTask,
    refreshVisit: onRefreshVisit,
    onRequestUnlock,
    canUnlock,
    billPaid,
    onTriageStatusChange,
    onTriageDischarged,
    // Weight captured THIS visit wins over the patient record — it is the
    // fresher measurement, and on a patient never weighed before it is the
    // only one. See StepProps.patientWeightKg for why this is lifted here.
    patientWeightKg: (() => {
      const typed = Number((state.data as any)?.examination?.weight);
      if (Number.isFinite(typed) && typed > 0) return typed;
      // Weighed at the vaccination gate but Examination not opened yet.
      const atEntry = Number((state.data as any)?.vaccinationAssessment?.intakeWeight ?? (state.data as any)?.vaccinationAssessment?.weight);
      if (Number.isFinite(atEntry) && atEntry > 0) return atEntry;
      const onRecord = Number((pet as any)?.weightValue ?? (pet as any)?.weight);
      return Number.isFinite(onRecord) && onRecord > 0 ? onRecord : null;
    })(),
  }), [visit, pet, client, staff, activeClinic.currency, state.data, currentStep, fuNsKey, setStepData, emit, goServices, onAddService, onOpenModule, onHospitalize, onDeleteTask, onRefreshVisit, onRequestUnlock, canUnlock, billPaid, onTriageStatusChange, onTriageDischarged]);

  const renderStep = () => {
    const stage = templateStages?.[currentStep];
    // A stage holding nothing but ONE built-in block IS that block — every
    // shipped entry stage is seeded exactly that way. Delegating keeps the real
    // triage panel, grooming report card and gate-check forms working under a
    // template instead of degrading them to a placeholder.
    const onlyField = stage && stage.sections?.length === 1 && stage.sections[0].fields?.length === 1
      ? stage.sections[0].fields[0] : null;
    const isLoneNative = !!onlyField && templateFields?.[onlyField.fieldKey]?.fieldType === 'native';

    if (currentStep === 'emergencyTriage') return <EmergencyEntryStep {...stepProps} />;
    if (currentStep === 'groomingCare') return <GroomingCareStep {...stepProps} />;
    // Boarding / admission steps carry the REAL module page embedded below
    // their gate-check (user, 2026-08-03) — same records the module pages
    // read, so either surface works on the same stay/chart.
    if (currentStep === 'boardingAssessment') return <BoardingEntryStep {...stepProps} />;
    if (currentStep === 'boardingStay') return <BoardingStayStep {...stepProps} />;
    if (currentStep === 'admission') return <AdmissionEntryStep {...stepProps} />;
    if (currentStep === 'inpatientChart') return <InpatientChartStep {...stepProps} />;
    // The vaccination visit's last step: the certificate for every dose given.
    if (currentStep === 'certificate') {
      return (
        <VaccinationCertificate
          visitId={visit.id}
          pet={pet}
          client={client}
          clinic={activeClinic as any}
          staff={staff}
        />
      );
    }

    const Core = CORE_STEPS[currentStep];

    // A BUILT-IN stage the clinic has extended: render the real step — keeping
    // its medication table, reminder rows and diagnostic pickers — and append
    // only the questions the clinic added. That is what stops a `native` field
    // in a mixed stage degrading to a placeholder.
    //
    // But the built-in step must also HONOUR DELETIONS. Until this, a template
    // was purely additive over a built-in: a clinic could add to Examination
    // yet never remove the Systemic Examination card, because the whole
    // hardcoded component rendered regardless. We hand the step the set of
    // field suffixes the template kept, and it renders only those.
    if (Core && stage) {
      const kept = new Set<string>();
      for (const sec of stage.sections || []) {
        for (const f of sec.fields || []) {
          const k = f.fieldKey;
          kept.add(k.startsWith(`${stage.key}.`) ? k.slice(stage.key.length + 1) : k);
        }
      }
      return (
        <div className="space-y-4">
          <Core {...stepProps} visibleFields={kept} />
          <TemplateStep {...stepProps} stage={stage} fields={templateFields || {}} only="custom" />
        </div>
      );
    }
    if (Core) return <Core {...stepProps} />;

    // A stage that is nothing but one built-in block IS that block.
    if (stage && isLoneNative) return <GenericEntryStep {...stepProps} formKey={currentStep} />;
    if (stage) return <TemplateStep {...stepProps} stage={stage} fields={templateFields || {}} />;
    return <GenericEntryStep {...stepProps} formKey={currentStep} />;
  };

  // Navigating with data already entered counts as "work has started" —
  // used by the stepper/prev/next so a SCHEDULED visit flips IN_PROGRESS.
  const maybeWorkStarted = () => {
    if (!onWorkStarted) return;
    const hasData = Object.values(state.data || {}).some((sl: any) => sl && Object.keys(sl).length > 0);
    const hasDone = Object.keys(state.completed || {}).length > 0;
    if (hasData || hasDone) onWorkStarted();
  };

  const completeAndNext = () => {
    const wasComplete = isComplete(currentStep);
    completeStep(currentStep);
    // Completing a step IS clinical work — start the visit.
    onWorkStarted?.();
    // Let the parent sync this step's captures onto real records (boarding
    // stay intake etc.) — fires on re-completes too so edits propagate.
    onStepComplete?.(currentStep, state.data[currentStep]);
    if (!isLast) { next(); return; }
    // Log workflow completion exactly once — re-clicks on the last step
    // must not spam the journey.
    if (!wasComplete) emit('Clinical workflow completed', 'milestone', true);
    // Hand over: medical report summary → invoice & receipt.
    onWorkflowComplete?.();
  };

  return (
    <div ref={rootRef} className="scroll-mt-20 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-sm">
      {/* ── Wizard header: entry point, current position, elapsed, bill ── */}
      <div className={`rounded-t-2xl px-4 py-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-b ${entry.key === 'emergency' ? 'bg-red-50/60 dark:bg-red-950/20 border-red-200 dark:border-red-900' : 'bg-slate-50 dark:bg-zinc-950 border-slate-200 dark:border-zinc-800'}`}>
        <span className={`flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest ${entry.key === 'emergency' ? 'text-red-600 dark:text-red-400' : 'text-pine dark:text-zinc-100'}`}>
          {entry.icon} {entry.label}
        </span>
        {/* The clinic's own workflow used to sit HERE as a read-only badge,
            styled unlike anything around it and with no way to drop it. It now
            renders as a chip in the Workflow row with the encounters, ✕ and all
            (user, 2026-08-20: "custom workflow to appear as other and be
            deletable … bring it here"). */}
        {/* HIDDEN at the user's request (2026-07-29): the mid-visit workflow
            picker. The workflow is already chosen at REGISTRATION and resolved
            from the entry point, so offering a switch here let staff re-point a
            consultation that was half filled in — and it listed every preset,
            including ones for entirely different encounter types.
            Kept rather than deleted: `setVisitTemplate` is still wired and the
            resolution logic is unchanged, so restoring it is uncommenting this
            block. Do NOT remove `pickableWorkflows` — it is still what tells the
            "Custom · <name>" chip above whether a clinic workflow is in use.
        {pickableWorkflows.length > 0 && (
          <select
            title="Which form this visit uses. Automatic picks by visit type; choosing one pins it to this visit only."
            className="text-[9px] font-black uppercase tracking-widest bg-transparent border border-slate-200 dark:border-zinc-700 rounded-lg px-1.5 py-0.5 text-slate-500 dark:text-zinc-400 cursor-pointer"
            value={template?.id ?? ''}
            onChange={e => setVisitTemplate(e.target.value || null)}
          >
            <option value="">Automatic</option>
            {pickableWorkflows.map(w => (
              <option key={w.id} value={w.id}>
                {w.ownerType === 'CLINIC' ? '★ ' : ''}{w.name}
              </option>
            ))}
          </select>
        )}
        */}
        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">
          Current step · <span className="text-seafoam">{def.short}</span>
        </span>
        <span className="flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-slate-400">
          <Clock size={10} /> Elapsed {elapsed}
        </span>
        <span className="flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-slate-400">
          <Receipt size={10} /> {activeClinic.currency} {railTotal.toLocaleString()}
        </span>
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          {/* Who's working this visit — the lead/assigned staffer's name
              sits right next to the progress bar. */}
          {visit.leadStaff?.name && (
            <span className="text-[9px] font-black uppercase tracking-widest text-seafoam whitespace-nowrap">🩺 {visit.leadStaff.name}</span>
          )}
          <div className="w-24 h-1.5 bg-slate-200 dark:bg-zinc-800 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-seafoam to-emerald-500 transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
          <span className="text-[9px] font-black text-slate-500 dark:text-zinc-400">{progress}%</span>
        </div>
      </div>

      {/* ── Closed banner — visit is billed & done, workflow is view-only ── */}
      {locked && (
        lockReason === 'permission' ? (
          <div className="px-4 py-2 border-b border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/20 flex items-center gap-2">
            <Lock size={13} className="text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-700 dark:text-amber-400">
              Read-only — clinical records
            </span>
            <span className="text-[9px] font-bold text-amber-600/70 dark:text-amber-500/70 hidden sm:block">
              Navigate the steps to review. Ask your clinic owner for permission to write.
            </span>
          </div>
        ) : (
          <div className="px-4 py-2 border-b border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/20 flex items-center gap-2">
            <CheckCircle2 size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
              Visit closed &amp; billed — view only
            </span>
            <span className="text-[9px] font-bold text-emerald-600/70 dark:text-emerald-500/70 hidden sm:block">
              Navigate the steps to review; editing is locked.
            </span>
          </div>
        )
      )}

      {/* ── Encounter toolbar: workflow chips · transfer · escalations.
             Reserved for ENCOUNTER-level controls only — diagnostic requests
             (dental X-ray, lab, imaging…) live in the Diagnostics wizard tab
             (each request links to its module page there) and services sit
             under their category headers on Categories & Services. ── */}
      {(onEscalate || onHospitalize || onAddEncounter || availableEntries.length > 1) && (
        <div className="px-4 py-2 border-b border-slate-200 dark:border-zinc-800 flex flex-wrap items-center gap-2">
          {/* Workflow switcher — a multi-encounter visit can run several
              flows; the Vet Visit clinical flow is always offered. Emergency
              locks the flow until stabilized/discharged. */}
          {/* Chips show from ONE entry up (user, 2026-08-02) — a single
              encounter still needs its chip visible to be seen and deleted. */}
          {availableEntries.length > 0 && entry.key !== 'emergency' && !locked && (
            <div className="inline-flex items-center gap-1.5 flex-wrap">
              <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Workflow</span>
              {availableEntries.map((e, ei) => {
                const active = e.key === entry.key;
                // The FIRST entry is the visit's primary encounter — it can't
                // be removed; added encounters get a ✕ (confirmed upstream).
                // Exception: a service-less deworming workflow (visitType-driven,
                // no bill line) IS removable even as primary, so it isn't orphaned.
                // ALL chips are deletable (user, 2026-08-02) — the visit can be
                // emptied and re-picked via Transfer/Add. Row-primary deletion is
                // still refused server-side and surfaces as a toast.
                /**
                 * ⚠️ A VISIT'S ONLY WORKFLOW CANNOT BE REMOVED.
                 *
                 * `resolveEntryPoint` falls back to `standard` — "Vet Visit —
                 * clinical" is the BASE flow, always resolved so the wizard has
                 * steps to render. It is not derived from bill lines, so
                 * removing every vet-visit service does not clear it: the ✕ took
                 * the services away, the toast promised the chip would follow,
                 * and it never did (user, 2026-08-20: "i still cant remove vet
                 * visit … why?").
                 *
                 * Offering a ✕ that cannot work is the bug. With one chip left
                 * there is nothing to fall back to, so it says so instead.
                 */
                const isOnlyWorkflow = availableEntries.length === 1;
                const removable = !!onDeleteEncounter && !isOnlyWorkflow;
                return (
                  <button
                    key={e.key}
                    type="button"
                    onClick={() => { if (!active) switchEntry(e.key); }}
                    title={isOnlyWorkflow
                      // ⚠️ Name WHERE, not just what. The first version said
                      // "add another encounter to switch" and pointed at nothing
                      // — the picker was moved out of this row to the payment bar
                      // on 2026-08-02, so the advice was unfollowable from here
                      // (user, 2026-08-21: "where do i add and encounter?").
                      ? "This visit's base workflow. Every visit runs one, so it cannot be removed — add a second one with ＋ Visit type beside this chip."
                      : active ? 'Active workflow' : 'Switch the active workflow — steps you completed in the other flow are kept'}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[9px] font-black uppercase tracking-widest transition-all ${
                      active
                        ? 'bg-seafoam !text-white border-seafoam shadow-sm cursor-default'
                        : 'border-seafoam/30 bg-seafoam/5 text-seafoam hover:bg-seafoam hover:text-white'
                    }`}
                  >
                    {/* Every vet-visit variant (house call, follow-up…) IS the
                        vet-visit encounter — one consistent chip label. */}
                    {['standard', 'houseCall', 'followUp', 'routineCheck', 'surgery', 'admission'].includes(e.key) ? '🩺 Vet Visit — clinical' : `${e.icon} ${e.label}`}
                    {removable && (
                      <span
                        role="button"
                        title={`Remove ${e.label} from this visit`}
                        onClick={(ev) => { ev.stopPropagation(); onDeleteEncounter!(e.key); }}
                        className={`ml-0.5 -mr-1 px-1 rounded transition-all ${active ? 'text-white/60 hover:text-white hover:bg-white/20' : 'text-seafoam/50 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40'}`}
                      >×</span>
                    )}
                  </button>
                );
              })}
              {/* The clinic's own version of the form. Removing it does NOT drop
                  an encounter — it clears the per-visit template override, so
                  the visit falls back to the VetHubCore default for its entry
                  point. Worded that way in the tooltip so ✕ here is not mistaken
                  for ✕ on an encounter chip beside it. */}
              {template && template.ownerType === 'CLINIC' && (
                <span
                  title={`Custom form: your clinic's "${template.name}", not the VetHubCore default. Remove it to use the default for this visit.`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-300 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 text-[9px] font-black uppercase tracking-widest"
                >
                  <Workflow size={10} /> Custom · {template.name}
                  <span
                    role="button"
                    title={`Use the default form instead of "${template.name}" on this visit`}
                    onClick={() => setVisitTemplate(null)}
                    className="ml-0.5 -mr-1 px-1 rounded text-indigo-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer"
                  >×</span>
                </span>
              )}
              {/**
               * ＋ Encounter, IN THE WORKFLOW ROW.
               *
               * It was moved OUT of here to the finalize/payment bar on
               * 2026-08-02 — mid-flow it read as a mode switch, at the end as a
               * hand-off. That reasoning still holds, and the bar keeps its full
               * copy. What it missed: the bar renders ONLY on the Bill and
               * Follow-up tabs, so on CLINICAL WORKFLOW there was no way to add
               * an encounter at all, at any width — while the base chip beside
               * it tells you to add one (user, 2026-08-21: "add it to mobile too
               * everywhere").
               *
               * Compact, and NOT worded as a transfer here, so it reads as "add
               * a second workflow" rather than "switch this one".
               */}
              {onAddEncounter && !locked && (
                <AddEncounterSelect
                  visit={visit}
                  availableEntries={availableEntries}
                  onAdd={onAddEncounter}
                  compact
                />
              )}
            </div>
          )}
          {/* The FULL "＋ Transfer / add encounter…" picker also sits in the
              finalize/payment bar (user, 2026-08-02) — see `AddEncounterSelect`.
              This row carries the compact twin because that bar only renders on
              the Bill and Follow-up tabs. */}
          <div className="flex-1" />
          {/* Desktop: full escalation buttons */}
          {/* HOSPITALIZE / IN-PATIENT — hidden from the workflow header at the
              user's request (2026-08-04). Commented out rather than deleted:
              `onHospitalize` is still wired end-to-end (props, the mobile ⚠
              menu, the admit flow), so this is a one-line restore if the entry
              point is wanted back here.
              Admission is still reachable from the mobile ⚠ menu and the
              inpatient module — it has NOT been removed from the app. */}
          {/* {onHospitalize && (
            <button type="button" onClick={onHospitalize}
              title="Escalate this vet visit to inpatient — runs the full admit checklist and links a hospitalization chart"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-[9px] font-black uppercase tracking-widest hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all">
              🏥 Hospitalize / In-Patient
            </button>
          )} */}
          {onEscalate && (
            <button type="button" onClick={onEscalate} disabled={escalating}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 text-[9px] font-black uppercase tracking-widest hover:bg-red-50 dark:hover:bg-red-900/20 transition-all disabled:opacity-50">
              {escalating ? <Loader2 size={10} className="animate-spin" /> : <AlertTriangle size={10} />} Escalate to Emergency
            </button>
          )}
          {/* Mobile: both escalations behind one 🚨 icon button */}
          {(onHospitalize || onEscalate) && (
            <div className="relative sm:hidden">
              <button type="button" onClick={() => setEscMenuOpen(o => !o)} title="Escalation options"
                className={`p-1.5 rounded-lg border transition-all ${escMenuOpen ? 'bg-red-600 text-white border-red-600' : 'border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20'}`}>
                <Siren size={14} />
              </button>
              {escMenuOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setEscMenuOpen(false)} />
                  <div className="absolute right-0 mt-1 w-56 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl shadow-xl overflow-hidden z-30 animate-in fade-in zoom-in-95 duration-100">
                    {onHospitalize && (
                      <button type="button" onClick={() => { setEscMenuOpen(false); onHospitalize(); }}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors">
                        🏥 Hospitalize / In-Patient
                      </button>
                    )}
                    {onEscalate && (
                      <button type="button" onClick={() => { setEscMenuOpen(false); onEscalate(); }} disabled={escalating}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 border-t border-slate-100 dark:border-zinc-800 transition-colors disabled:opacity-50">
                        {escalating ? <Loader2 size={11} className="animate-spin" /> : <AlertTriangle size={11} />} Escalate to Emergency
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Stepper strip ── */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-zinc-800 overflow-x-auto custom-scrollbar">
        <div className="flex items-center gap-1 min-w-max">
          {steps.map((s, i) => {
            const sd = stageDef(s);
            const done = isComplete(s);
            const active = s === currentStep;
            const red = sd.tone === 'red';
            return (
              <React.Fragment key={s}>
                {i > 0 && <div className={`w-6 h-px ${done ? 'bg-seafoam' : 'bg-slate-200 dark:bg-zinc-800'}`} />}
                <button type="button" onClick={() => { maybeWorkStarted(); goTo(s); }} title={sd.label}
                  className="flex flex-col items-center gap-1 group px-1">
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black border-2 transition-all
                    ${done ? 'bg-emerald-500 border-emerald-500 text-white'
                      : active ? (red ? 'bg-red-500 border-red-500 text-white' : 'bg-seafoam border-seafoam text-white')
                      : (red ? 'border-red-300 dark:border-red-800 text-red-500 group-hover:border-red-500' : 'border-slate-300 dark:border-zinc-700 text-slate-400 group-hover:border-seafoam')}`}>
                    {done ? <CheckCircle2 size={13} /> : i + 1}
                  </span>
                  <span className={`text-[8px] font-black uppercase tracking-wider whitespace-nowrap ${active ? (red ? 'text-red-600 dark:text-red-400' : 'text-seafoam') : 'text-slate-400 dark:text-zinc-500'}`}>
                    {sd.short}
                  </span>
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Surgery procedure progress — rides with the clinical steps. */}
      {surgeryProgress && surgeryProgress.length > 0 && (
        <div className="px-4 py-1.5 border-b border-slate-200 dark:border-zinc-800 flex flex-wrap items-center gap-1.5 bg-slate-50/50 dark:bg-zinc-950/40">
          <span className="text-[8px] font-black uppercase tracking-widest text-rose-500 dark:text-rose-400">🔪 Surgery</span>
          {surgeryProgress.map(r => (
            <button key={r.id} type="button" onClick={() => onOpenModule?.('surgery')} title="Open the Surgery page for this visit"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-[10px] font-bold text-pine dark:text-zinc-100 hover:border-rose-400 transition-all">
              {r.name}
              <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${r.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400' : r.status === 'IN_PROGRESS' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400'}`}>{r.status.replace('_', ' ').toLowerCase()}</span>
            </button>
          ))}
        </div>
      )}

      {/* ── Body: step content · patient/bill rail (journey lives in the 🧭
             drawer on the tab bar). ── */}
      <div className="flex items-stretch">
        {/* Step content */}
        <div className="flex-1 min-w-0 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            {/* The follow-up step's own section headers already say it; the
                duplicate page title is redundant there, so hide it. */}
            {currentStep === 'followUp' ? <span /> : (
              <h3 className={`text-sm font-black uppercase tracking-tight ${def.tone === 'red' ? 'text-red-600 dark:text-red-400' : 'text-pine dark:text-zinc-100'}`}>
                {def.label}
              </h3>
            )}
            {/* Each workflow links to its module's full page (grooming report
                card, vaccination certificate, boarding chart, …). */}
            {onOpenModule && ENTRY_PAGE_CATEGORY[entry.key] && (
              <button type="button" onClick={() => onOpenModule(ENTRY_PAGE_CATEGORY[entry.key])}
                title={`Open the ${entry.label} page for this visit`}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-seafoam/30 bg-seafoam/5 text-seafoam text-[9px] font-black uppercase tracking-widest hover:bg-seafoam hover:text-white transition-all">
                <ExternalLink size={10} /> Open {entry.label} page
              </button>
            )}
          </div>
          {/* Locked → step forms render but can't be interacted with. */}
          <div className={locked ? 'pointer-events-none' : ''} aria-disabled={locked || undefined}>
            {renderStep()}
          </div>
        </div>

        {/* Right rail — 30%: running bill + the shared patient context cards
            (collapsible; the whole rail also collapses to a strip). */}
        <aside className={`hidden lg:block shrink-0 border-l border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950 transition-all ${billOpen ? 'w-[30%] min-w-[240px]' : 'w-8'}`}>
          <button type="button" onClick={() => setBillOpen(o => !o)}
            className={`w-full flex items-center gap-1.5 px-2.5 py-2 text-[8px] font-black uppercase tracking-widest transition-all ${billOpen ? 'justify-start text-slate-400 hover:text-seafoam' : 'justify-center bg-seafoam text-white hover:bg-pine rounded-b-lg'}`}
            title={billOpen ? 'Collapse panel' : 'Expand panel'}>
            {billOpen ? <PanelRightClose size={12} /> : <PanelRightOpen size={13} />}
            {billOpen && <><Receipt size={11} className="text-seafoam" /> Bill &amp; Patient</>}
          </button>
          {billOpen && (
            <div className="px-2.5 pb-3 space-y-3 overflow-y-auto custom-scrollbar max-h-[72vh]">
              {/* Running bill — real line-items from the visit. */}
              <div className="bg-gradient-to-b from-seafoam/15 to-seafoam/5 dark:from-seafoam/20 dark:to-zinc-900 border border-seafoam/40 rounded-xl p-3 space-y-2">
                {/* Header row — the rail is a SUMMARY; the full document lives
                    on the Bill & Invoice tab, so give it a way through instead
                    of making people hunt for the tab (user, 2026-08-04). */}
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5"><Receipt size={11} className="text-seafoam" /> Running Bill</p>
                  {goBilling && (
                    <button type="button" onClick={goBilling}
                      title="Open the Bill & Invoice tab"
                      className="shrink-0 flex items-center gap-1 text-[8px] font-black uppercase tracking-widest text-seafoam hover:text-pine dark:hover:text-zinc-100 transition-colors">
                      Bill &amp; Invoice <ChevronRight size={10} />
                    </button>
                  )}
                </div>
                <div className="space-y-1 max-h-[26vh] overflow-y-auto custom-scrollbar">
                  {(visit.tasks || []).length === 0 && standaloneMeds.length === 0 && <p className="text-[10px] text-slate-400 py-2">No services yet.</p>}
                  {/* Qty + amount are editable right here (user, 2026-08-03) —
                      the Bill tab already allowed it and the rail did not, so a
                      wrong price meant leaving the workflow to fix it. Saves on
                      blur / Enter; locked once the visit is billed. */}
                  {(visit.tasks || []).map(t => (
                    <div key={t.id} className="flex items-center justify-between gap-1.5">
                      {!locked && onSwapTask ? (
                        <button type="button"
                          onClick={() => onSwapTask({ id: Number(t.id), name: t.name, category: t.category || '' })}
                          title={`Change "${t.name}" to another service`}
                          className="text-[10px] font-bold text-slate-600 dark:text-zinc-300 truncate flex-1 min-w-0 text-left hover:text-seafoam hover:underline decoration-dotted underline-offset-2 transition-colors">
                          {t.name}
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-600 dark:text-zinc-300 truncate flex-1 min-w-0">{t.name}</span>
                      )}
                      {locked || !onUpdateTask ? (
                        <span className="text-[10px] font-black text-pine dark:text-zinc-100 font-mono shrink-0">{t.price?.toLocaleString()}</span>
                      ) : (
                        <>
                          <input
                            type="number" min={0} step="any" defaultValue={(t as any).quantity ?? 1}
                            key={`q-${t.id}-${(t as any).quantity ?? 1}`}
                            title="Quantity (decimals allowed)"
                            onBlur={e => {
                              const q = Number(e.target.value);
                              const oldQ = Number((t as any).quantity ?? 1) || 1;
                              // The stored price is the LINE total, so a new quantity reprices the line at the same unit price.
                              if (q > 0 && q !== oldQ) onUpdateTask(Number(t.id), { quantity: q, price: Math.round((Number(t.price ?? 0) / oldQ) * q * 100) / 100 });
                            }}
                            onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                            className="w-9 shrink-0 px-1 py-0.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded text-[9px] font-black font-mono text-center text-pine dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-seafoam"
                          />
                          <input
                            type="number" min={0} step="any" defaultValue={t.price ?? 0}
                            key={`p-${t.id}-${t.price}`}
                            title="Amount"
                            onBlur={e => {
                              const v = Number(e.target.value);
                              if (!Number.isNaN(v) && v !== (t.price ?? 0)) onUpdateTask(Number(t.id), { price: v });
                            }}
                            onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                            className="w-16 shrink-0 px-1 py-0.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded text-[10px] font-black font-mono text-right text-pine dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-seafoam"
                          />
                        </>
                      )}
                      {!locked && onDeleteTask && (
                        <button type="button" onClick={() => { if (window.confirm(`Remove "${t.name}" from the bill?`)) onDeleteTask(Number(t.id)); }}
                          aria-label={`Remove ${t.name}`} title="Remove" className="shrink-0 p-0.5 text-slate-300 hover:text-rose-500"><Trash2 size={11} /></button>
                      )}
                    </div>
                  ))}

                  {/* STANDALONE consumables — logged items with no parent task.
                      The rail listed only `tasks`, so logging gloves left it
                      reading "No services yet · KES 0" while the bill charged
                      for them anyway (user, 2026-08-04). The server's
                      `snapshotLines` has always included these; the rail simply
                      never showed them.
                      Matches the server's filter exactly: billable, and no
                      taskId — one attached to a task already has its cost folded
                      into that task's price, and listing it again would read as
                      a double charge. */}
                  {standaloneMeds.map((m: any) => (
                    <div key={`med-${m.id}`} className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-bold text-slate-600 dark:text-zinc-300 truncate flex-1 min-w-0">
                        {m.inventoryItem?.name || m.name || 'Item'}
                        {Number(m.quantity) > 1 && <span className="text-slate-400"> × {Number(m.quantity)}</span>}
                      </span>
                      {!locked && (
                        <input type="number" min={0} step="any" defaultValue={Number(m.quantity) || 1} key={`mq-${m.id}-${m.quantity}`} title="Quantity (decimals allowed)"
                          onBlur={async e => { const q = Number(e.target.value); if (q > 0 && q !== Number(m.quantity)) { const r = await consumablesAPI.update(m.id, { quantity: q }); if (r.success) onRefreshVisit?.(); } }}
                          onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                          className="w-11 shrink-0 px-1 py-0.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded text-[9px] font-black font-mono text-center text-pine dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-seafoam" />
                      )}
                      <span className="text-[10px] font-black text-pine dark:text-zinc-100 font-mono shrink-0">
                        {Number(m.lineTotal ?? (Number(m.unitPrice) || 0) * (Number(m.quantity) || 0)).toLocaleString()}
                      </span>
                      {!locked && (
                        <button type="button" aria-label="Remove item" title="Remove" className="shrink-0 p-0.5 text-slate-300 hover:text-rose-500"
                          onClick={async () => { if (!window.confirm(`Remove "${m.inventoryItem?.name || m.name || 'this item'}" from the bill?`)) return; const r = await consumablesAPI.remove(m.id); if (r.success) onRefreshVisit?.(); }}><Trash2 size={11} /></button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="border-t border-slate-200 dark:border-zinc-800 pt-2 flex items-baseline justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Total</span>
                  <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono">{activeClinic.currency} {railTotal.toLocaleString()}</span>
                </div>
                <span className={`inline-block px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${visit.isPaid ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'}`}>
                  {visit.isPaid ? `Paid · ${visit.paymentMethod}` : 'Unbilled'}
                </span>
                {/* One tap to the Bill & Invoice tab to raise and settle the bill. */}
                {goBilling && (
                  <button type="button" onClick={goBilling}
                    className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-pine text-white text-[10px] font-black uppercase tracking-widest hover:bg-pine/90 transition-all">
                    <Receipt size={12} /> {visit.isPaid ? 'View bill' : 'Bill now'}
                  </button>
                )}
                {/* Inline add — the search opens right above the buttons (user,
                    2026-08-01), same control as the Diagnostics step. Falls
                    back to the Add Services panel when no inject context. */}
                {/* Three-way inline adder (user, 2026-08-03) — service,
                    consumable or procedure, all in the space the single
                    "Add services" search used to occupy. */}
                {addMode && !locked && (
                  <div className="pt-1">
                    {addMode === 'consumable' ? (
                      <InlineConsumableSearch
                        visitId={visit.id}
                        currency={activeClinic.currency}
                        onAdded={() => { onRefreshVisit?.(); setAddMode(null); }}
                      />
                    ) : (
                      <InlineServiceSearch
                        onAdd={(svc, categoryName) => { injectService?.(svc, categoryName); setAddMode(null); }}
                        addedNames={addedNames}
                        currency={activeClinic.currency}
                        placeholder={addMode === 'procedure' ? 'Search a procedure to apply…' : 'Search a service to add…'}
                        procedures={addMode === 'procedure' ? procList.map(t => ({ id: t.id, name: t.name, type: (t as any).type, estimatedTotal: t.estimatedTotal })) : undefined}
                        onAddProcedure={addMode === 'procedure' ? (pr => {
                          procedureTemplatesAPI.apply(pr.id, { appointmentId: visit.id })
                            .then(r => { if (r.success) { emit(`Procedure applied — ${pr.name}`, 'billing', true); onRefreshVisit?.(); } })
                            .catch((e: any) => toast.error(e?.message || 'Failed to apply the procedure'))
                            .finally(() => setAddMode(null));
                        }) : undefined}
                      />
                    )}
                  </div>
                )}
                <div className="flex gap-1.5 pt-1 relative">
                  {!locked && (
                    <>
                      <button type="button"
                        onClick={() => setAddMenuOpen(o => !o)}
                        className={`flex-1 px-2 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${
                          addMode || addMenuOpen ? 'bg-seafoam text-white' : 'bg-seafoam/10 text-seafoam hover:bg-seafoam hover:text-white'
                        }`}>
                        {addMode ? 'Close' : '＋ Add'}
                      </button>
                      {addMenuOpen && (
                        <>
                          <div className="fixed inset-0 z-20" onClick={() => setAddMenuOpen(false)} />
                          <div className="absolute bottom-full mb-1 left-0 right-0 z-30 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl shadow-xl overflow-hidden">
                            {([
                              ['service', 'Service'],
                              ['consumable', 'Consumable'],
                              ['procedure', 'Procedure'],
                            ] as const).map(([m, label]) => (
                              <button key={m} type="button"
                                onClick={() => {
                                  setAddMenuOpen(false);
                                  setAddMode(prev => (prev === m ? null : m));
                                  if (m === 'procedure' && procList.length === 0) {
                                    procedureTemplatesAPI.list()
                                      .then(r => { if (r.success && r.data?.templates) setProcList(r.data.templates.filter(t => t.isActive !== false)); })
                                      .catch(() => {});
                                  }
                                }}
                                className="w-full px-3 py-2 text-left text-[10px] font-black uppercase tracking-widest text-pine dark:text-zinc-100 hover:bg-seafoam/10 transition-colors">
                                {label}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
              {/* Shared patient context cards (Bill & Balance · Patient &
                  Owner · Behaviour · Clinical Snapshot). */}
              {sideRail}
            </div>
          )}
        </aside>
      </div>

      {/* ── Footer nav — always fixed to the viewport bottom; the spacer keeps
          the last step content clear. Desktop pins to the card's column. ── */}
      <div className="h-16" aria-hidden />
      <div
        style={barRect ? { left: barRect.left, width: barRect.width, right: 'auto' } : undefined}
        className="fixed bottom-0 inset-x-0 z-40 px-3 sm:px-4 py-2 sm:py-3 border-t border-slate-200 dark:border-zinc-800 bg-slate-50/95 dark:bg-zinc-950/95 backdrop-blur-sm shadow-[0_-4px_16px_rgba(0,0,0,0.10)] hidden sm:flex items-center gap-2">
        <button type="button" onClick={() => { maybeWorkStarted(); prev(); }} disabled={idx === 0} title={idx > 0 ? stageDef(steps[idx - 1]).short : undefined}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest border border-slate-200 dark:border-zinc-800 text-slate-500 hover:text-pine dark:hover:text-zinc-100 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
          <ChevronLeft size={12} /> Previous
        </button>
        {!locked && (
          <button type="button" onClick={resetWizard} title="Clear this visit's wizard draft (design phase only)"
            className="flex items-center gap-1 px-2 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest text-slate-300 dark:text-zinc-700 hover:text-red-400 transition-all">
            <RefreshCw size={11} /> Reset draft
          </button>
        )}
        <div className="flex-1" />
        {/* A step can put its own action here (e.g. the grooming report's
            Save) so the screen has ONE action bar, not two. */}
        <StepActionSlot />
        {locked ? (
          <>
            {isLast ? (
              <button type="button" onClick={() => onWorkflowComplete?.()}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-white bg-pine hover:bg-pine/90 transition-all">
                View medical report <CheckCircle2 size={12} />
              </button>
            ) : (
              <button type="button" onClick={next} title={stageDef(steps[idx + 1]).short}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest border border-slate-200 dark:border-zinc-800 text-slate-500 hover:text-pine dark:hover:text-zinc-100 transition-all">
                Next <ChevronRight size={12} />
              </button>
            )}
          </>
        ) : (
          <>
            <span className="text-[9px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest hidden sm:block">Draft auto-saves locally</span>
            <button type="button" onClick={completeAndNext} title={isLast ? undefined : stageDef(steps[idx + 1]).short}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-white transition-all ${isLast ? 'bg-pine hover:bg-pine/90' : 'bg-seafoam hover:bg-pine'}`}>
              {isLast
                ? <>Complete workflow · Medical report <CheckCircle2 size={12} /></>
                : <>Next <ChevronRight size={12} /></>}
            </button>
          </>
        )}
      </div>

      {/* ── Phones: Previous · More · Next. Step names and the extra actions sit in a panel that opens upwards. ── */}
      {moreOpen && <div className="sm:hidden fixed inset-0 z-40 bg-black/30" onClick={() => setMoreOpen(false)} aria-hidden="true" />}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-50">
        <div className={`overflow-hidden transition-all duration-200 bg-white dark:bg-zinc-900 border-t border-slate-200 dark:border-zinc-800 rounded-t-2xl shadow-[0_-8px_24px_rgba(0,0,0,0.15)] ${moreOpen ? 'max-h-[60vh] opacity-100' : 'max-h-0 opacity-0 border-t-0'}`}>
          <div className="p-3.5 space-y-3 overflow-y-auto max-h-[60vh]">
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Go to step</p>
              <div className="flex flex-wrap gap-1.5">
                {steps.map((sid, n) => (
                  <button key={sid} type="button" onClick={() => { maybeWorkStarted(); goTo(sid); setMoreOpen(false); }}
                    className={`px-3 py-2 rounded-full text-[10px] font-black uppercase tracking-wider border ${n === idx ? 'bg-seafoam text-white border-seafoam' : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300'}`}>
                    {stageDef(sid).short}
                  </button>
                ))}
              </div>
            </div>
            {(stepAction || !locked) && (
              <div>
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Actions</p>
                <div className="flex flex-wrap gap-1.5">
                  {stepAction && (
                    <button type="button" disabled={stepAction.busy || stepAction.disabled} onClick={() => { stepAction.onClick(); setMoreOpen(false); }}
                      className="px-3 py-2 rounded-full text-[10px] font-black uppercase tracking-wider bg-seafoam text-white disabled:opacity-50">
                      {stepAction.busy ? 'Saving…' : stepAction.label}
                    </button>
                  )}
                  {!locked && (
                    <button type="button" onClick={() => { resetWizard(); setMoreOpen(false); }}
                      className="px-3 py-2 rounded-full text-[10px] font-black uppercase tracking-wider border border-slate-200 dark:border-zinc-700 text-slate-500 flex items-center gap-1"><RefreshCw size={11} /> Reset draft</button>
                  )}
                </div>
                {stepAction?.note && <p className="mt-1.5 text-[9px] font-black uppercase tracking-widest text-emerald-600">{stepAction.note}</p>}
                {!locked && <p className="mt-1.5 text-[9px] font-bold uppercase tracking-widest text-slate-400">Draft auto-saves locally</p>}
              </div>
            )}
          </div>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2 border-t border-slate-200 dark:border-zinc-800 bg-slate-50/95 dark:bg-zinc-950/95 backdrop-blur-sm pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => { maybeWorkStarted(); prev(); }} disabled={idx === 0}
            className="justify-self-start flex items-center gap-1 px-3.5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 disabled:opacity-40">
            <ChevronLeft size={14} /> Previous
          </button>
          <button type="button" onClick={() => setMoreOpen((o) => !o)} aria-expanded={moreOpen} aria-label="More"
            className="w-11 h-11 rounded-full grid place-items-center bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 shadow text-slate-600 dark:text-zinc-200">
            <ChevronUp size={20} className={`transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
          </button>
          {locked ? (
            isLast ? (
              <button type="button" onClick={() => onWorkflowComplete?.()} className="justify-self-end flex items-center gap-1 px-3.5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider text-white bg-pine">Report <CheckCircle2 size={14} /></button>
            ) : (
              <button type="button" onClick={next} className="justify-self-end flex items-center gap-1 px-3.5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider border border-slate-200 dark:border-zinc-800 text-slate-600">Next <ChevronRight size={14} /></button>
            )
          ) : (
            <button type="button" onClick={completeAndNext}
              className={`justify-self-end flex items-center gap-1 px-3.5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider text-white ${isLast ? 'bg-pine' : 'bg-seafoam'}`}>
              {isLast ? <>Finish <CheckCircle2 size={14} /></> : <>Next <ChevronRight size={14} /></>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const VisitWizard: React.FC<Props> = (props) => (
  <StepActionProvider><VisitWizardInner {...props} /></StepActionProvider>
);

export default VisitWizard;
