
import { friendlyAvatar, newAvatar } from '../../../utils/avatar';
import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import SpeciesWarning from '../../shared/common/SpeciesWarning';
import LoadingSpinner from '../../shared/common/LoadingSpinner';
import { Search, PawPrint, Calendar, Clock, ArrowRight, Check, X, Users, Ghost, Home, Plus, Trash2, Tag, Scale, Heart, User as UserIcon, Link2, Info, ChevronRight, ChevronDown, Pill, AlertCircle, UserPlus, Phone, Mail } from 'lucide-react';
import { Client, Pet, TaskStatus, Visit, EncounterType, VisitType, ENCOUNTER_TYPES, VISIT_TYPES } from '../../../types';
import SearchableDropdown from '../../shared/common/SearchableDropdown';
import { useReferenceData } from '../../../contexts/ReferenceDataContext';
import { useStaff } from '../../../contexts/StaffContext';
import { useClinic } from '../../../contexts/ClinicContext';
import { computeAfterHours, WorkingHours } from '../shared/workingHours';
import { inventoryAPI, InventoryItem, clientsAPI, petsAPI, dialog, toast, vaccinePackagesAPI, VaccinePackage, workflowTemplatesAPI, procedureTemplatesAPI } from '../../../services';
import PhoneInput from '../../shared/common/PhoneInput';
import StepIndicator from '../../shared/common/StepIndicator';
import DateTimePicker from '../../shared/common/DateTimePicker';
import { GateCheckForm } from './wizard/steps/EntrySteps';
import { mergeGatePatch } from './wizard/gatePatch';
import { loadVisitFees, entryFeeFor, loadVisitFeeMeta, HOUSE_CALL_DISTANCE_KEY, VISIT_FEE_CATEGORY } from '../shared/visitFees';
import PetAvatar from '../shared/PetAvatar';
import { useAuth } from '../../../contexts/AuthContext';
import { MONEY_DESK_ROLES } from '../../../constants/roles';

interface TaskMedication {
  id: string;
  inventoryItemId: string;
  inventoryItem: InventoryItem;
  quantity: number;
  notes?: string;
}

interface SelectedService {
  id: string;
  name: string;
  price: number;
  weightValue?: string;
  weightUnit?: string;
  isNotApplicable?: boolean;
  assignedStaffId?: number;
  medications?: TaskMedication[];
}

interface SelectedCategory {
  categoryId: string;
  services: SelectedService[];
}

interface Props {
  clients: Client[];
  pets: Pet[];
  appointments?: Visit[];
  onSave: (data: any) => void;
  onCancel: () => void;
  initialClientId?: number;
  initialPetId?: number;
  initialReferralId?: number;
  initialParentApptId?: number;
  initialCategoryId?: string;
  initialEncounterType?: EncounterType;
  // Categories/services staged on an Appointment booking, pre-selected on "Start visit".
  initialStagedItems?: { categoryId?: string; serviceId?: string; name: string; price?: number }[];
}

const UNIT_OPTIONS = ['kg', 'lb', 'g', 'tons'];

// Module-level on purpose: defined inside the view it would get a new
// component identity on every keystroke, remounting the input and dropping
// focus after each character.
const WeightInput = ({ value, unit, onChange, onUnitChange }: { value: string, unit: string, onChange: (v: string) => void, onUnitChange: (u: string) => void }) => {
    const [isUnitOpen, setIsUnitOpen] = useState(false);
    return (
      <div className="flex items-center gap-2 group">
        <div className="flex-1 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 flex items-center shadow-inner">
          <input
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={value}
            onChange={e => onChange(e.target.value)}
            className="bg-transparent border-none outline-none font-mono font-bold text-pine dark:text-zinc-100 w-full text-sm"
          />
          <div className="relative" onMouseEnter={() => setIsUnitOpen(true)} onMouseLeave={() => setIsUnitOpen(false)}>
            <button type="button" className="flex items-center gap-1 px-2 py-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg text-[10px] font-bold text-seafoam">
              {unit} <ChevronDown size={10}/>
            </button>
            {isUnitOpen && (
              <div className="absolute top-full right-0 mt-1 w-20 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xl z-50 p-1">
                 {UNIT_OPTIONS.map(opt => (
                   <button key={opt} onClick={() => { onUnitChange(opt); setIsUnitOpen(false); }} className={`w-full text-left px-2 py-1 rounded-lg text-[10px] font-bold ${unit === opt ? 'bg-seafoam text-white' : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-zinc-800'}`}>
                     {opt}
                   </button>
                 ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

/**
 * LOCAL `YYYY-MM-DD`. `toISOString().split('T')[0]` is UTC, so east of Greenwich
 * a date built from a local wall-clock moment can land on the previous day —
 * in Nairobi (UTC+3) anything before 03:00 does. That was survivable while the
 * calendar only went forwards; it stops being survivable once a visit can be
 * RECORDED for a past day, which is exactly when someone types an early-morning
 * time ("seen at 2am yesterday").
 */
const localDay = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** How far back a visit may be RECORDED — see DateTimePicker#allowPastDays. */
const MAX_BACKDATE_DAYS = 90;

const NewVisitView: React.FC<Props> = ({ clients, pets, appointments = [], onSave, onCancel, initialClientId, initialPetId, initialReferralId, initialParentApptId, initialCategoryId, initialEncounterType, initialStagedItems }) => {
  const { categories: apiCategories, getServicesByCategory, species: apiSpecies, getBreedsBySpecies } = useReferenceData();
  const { staff } = useStaff();
  const { selectedClinics } = useClinic();
  // Who is creating this visit — used to default the lead clinician to them.
  const { user: currentUser } = useAuth();
  // Active clinic's currency (defaults to KES only if none set).
  const currency = selectedClinics[0]?.currency || 'KES';
  const [activeTab, setActiveTab] = useState<'internal' | 'walking'>(initialParentApptId ? 'internal' : 'internal');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<number | null>(initialClientId || null);
  const [selectedPetId, setSelectedPetId] = useState<number | null>(initialPetId || null);
  // The visit this one follows up on. Seeded from nav, also pickable in-form.
  const [parentApptId, setParentApptId] = useState<number | null>(initialParentApptId || null);
  // "Book & Start" vs "Book only" — one button + a switch, remembered per browser.
  const [startNowPref, setStartNowPref] = useState<boolean>(() => {
    try { return localStorage.getItem('vethub.bookStartNow.v1') !== '0'; } catch { return true; }
  });
  const [isHouseCall, setIsHouseCall] = useState(false);
  // The time is "confirmed" once the user clicks Now (user, 2026-11-22). Until
  // then the Now control and the scheduled time pulse; picking a different
  // time un-confirms it and the pulse returns.
  const [timeConfirmed, setTimeConfirmed] = useState(false);

  // Get parent appointment information if this is a follow-up
  const parentAppointment = useMemo(() => {
    if (!parentApptId || !appointments) return null;
    return appointments.find(a => a.id === parentApptId);
  }, [parentApptId, appointments]);

  // Previous visits for the selected patient — used to attach a follow-up.
  const patientPriorVisits = useMemo(() => {
    if (!selectedPetId || !appointments) return [];
    return appointments
      .filter(a => a.petId === selectedPetId && a.status !== 'CANCELLED')
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 8);
  }, [selectedPetId, appointments]);

  // Pre-fill categories/services from an appointment booking's staged items.
  const buildStagedCategories = (): SelectedCategory[] => {
    if (!initialStagedItems?.length) return [];
    const byCat: Record<string, SelectedService[]> = {};
    for (const it of initialStagedItems) {
      const cid = String(it.categoryId ?? '');
      if (!cid) continue;
      (byCat[cid] ||= []).push({ id: String(it.serviceId ?? it.name), name: it.name, price: Number(it.price) || 0 });
    }
    return Object.entries(byCat).map(([categoryId, services]) => ({ categoryId, services }));
  };
  const [selectedCategories, setSelectedCategories] = useState<SelectedCategory[]>(buildStagedCategories());
  const [showCustomModal, setShowCustomModal] = useState<{ catId: string } | null>(null);
  const [customEntry, setCustomEntry] = useState({ name: '', price: 0 });

  // Medication modal state
  const [showMedicationModal, setShowMedicationModal] = useState<{ catId: string; svcId: string } | null>(null);
  const [availableMedications, setAvailableMedications] = useState<InventoryItem[]>([]);
  const [loadingMedications, setLoadingMedications] = useState(false);
  const [selectedMedicationId, setSelectedMedicationId] = useState<string>('');
  const [medicationQuantity, setMedicationQuantity] = useState<number>(1);
  const [medicationNotes, setMedicationNotes] = useState<string>('');
  const [medicationSearchQuery, setMedicationSearchQuery] = useState<string>('');
  const [medicationError, setMedicationError] = useState<string>('');

  // Walk-in client modal state
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [walkInClientData, setWalkInClientData] = useState({
    firstName: '',
    secondName: '',
    surname: '',
    phone: '',
    dialCode: '+254',
    countryCode: 'KE',
    email: '',
    address: ''
  });
  const [walkInPetData, setWalkInPetData] = useState({
    name: '',
    species: 'Dog',
    breed: '',
    gender: 'Male' as 'Male' | 'Female',
    dob: ''
  });

  // Real species/breed dropdowns (same reference data as Register Patient).
  const walkInSpeciesOptions = useMemo(() => (apiSpecies.length ? apiSpecies.map(s => s.name) : ['Dog', 'Cat']), [apiSpecies]);
  const walkInBreedOptions = useMemo(() => {
    const sp = apiSpecies.find(s => s.name === walkInPetData.species);
    if (!sp) return ['Mixed Breed'];
    const names = getBreedsBySpecies(sp.id).map(b => b.name);
    return names.length ? names : ['Mixed Breed'];
  }, [apiSpecies, walkInPetData.species, getBreedsBySpecies]);
  const [isCreatingWalkIn, setIsCreatingWalkIn] = useState(false);

  // API fallback search state
  const [apiClientResults, setApiClientResults] = useState<Client[]>([]);
  const [apiPetResults, setApiPetResults] = useState<Pet[]>([]);
  const [isSearchingApi, setIsSearchingApi] = useState(false);
  const [isLoadingPets, setIsLoadingPets] = useState(false);

  // Filter staff to only VETs, STAFF, and CLINIC_OWNER
  const availableStaff = useMemo(() => {
    return staff.filter(s => s.role === 'VET' || s.role === 'STAFF' || s.role === 'CLINIC_OWNER');
  }, [staff]);

  // Convert API categories to display format with icons
  const categoryIcons: Record<string, string> = {
    'Consultation': '🩺',
    'Vaccination': '💉',
    'Surgery': '🔪',
    'Diagnostics': '🔬',
    'Grooming': '✂️',
    'Dental': '🦷',
    'Emergency': '🚨',
    'Boarding': '🏠',
    'Nutrition': '🍖',
    'Pharmacy': '💊',
  };

  const categoriesWithIcons = useMemo(() => {
    return apiCategories.map(cat => ({
      id: cat.id.toString(),
      name: cat.name,
      icon: categoryIcons[cat.name] || '📋',
    }));
  }, [apiCategories]);

  // Encounter typing (migration 041 / 077 restructure): exactly three
  // top-level encounters; vaccination arrives as a legacy nav param and maps
  // to VET_VISIT + visitType VACCINATION.
  const [encounterType, setEncounterType] = useState<EncounterType>(
    initialEncounterType === 'GROOMING' || initialEncounterType === 'BOARDING' ? initialEncounterType : 'VET_VISIT'
  );
  const [visitType, setVisitType] = useState<VisitType | null>(
    initialParentApptId ? 'FOLLOW_UP'
    : initialEncounterType === 'VACCINATION' ? 'VACCINATION'
    : 'CONSULTATION'
  );
  // Onboard this appointment to the in-patient program (creates a linked
  // hospitalization so the bill, cert and receipt track together).
  // Leaving Follow-up unlinks the previous visit — the banner goes and nothing
  // is sent (2026-11-22). It used to stay linked behind a Consultation.
  useEffect(() => {
    if (!(encounterType === 'VET_VISIT' && visitType === 'FOLLOW_UP')) setParentApptId(null);
  }, [encounterType, visitType]);
  const [onboardInpatient, setOnboardInpatient] = useState(false);
  // Walk-in = unscheduled arrival. A standalone visit-level toggle (next to
  // Timing) available for every encounter type.
  const [isWalkIn, setIsWalkIn] = useState(false);
  // Group visit (077): register one visit per selected animal; the siblings
  // share a groupVisitId for the per-animal progress panel and consolidated
  // invoicing. Animals may belong to DIFFERENT clients — each visit bills its
  // own owner, and every owner gets a consolidated invoice covering only
  // their animals (so the vet focuses on the medicine, reception on money).
  // Available for Vet Visit, Grooming and Boarding — excluded on house calls.
  const [isGroupVisit, setIsGroupVisit] = useState(false);
  const [groupMembers, setGroupMembers] = useState<{ petId: number; clientId: number; petName: string; clientName: string }[]>([]);
  // After-hours arrival — adds the configured after-hours surcharge.
  // Auto-derived from the clinic's working hours (Clinic Management) whenever the
  // visit date/time changes; `afterHoursAuto` tracks whether the current value
  // came from that auto-detect (vs a manual override) so we can label it.
  const [isAfterHours, setIsAfterHours] = useState(false);
  const [afterHoursAuto, setAfterHoursAuto] = useState(false);
  // House-call trip distance (in the clinic's configured unit) → charged at the
  // per-distance rate on top of the call-out fee.
  const [houseCallDistance, setHouseCallDistance] = useState('');
  // House-call location — prefilled from the client's address; feeds the
  // wizard's Visit Details step. When both the clinic and the client have
  // coordinates, the trip distance auto-fills (straight-line estimate,
  // overridable); otherwise staff type it now or later on the visit.
  const [houseCallLocation, setHouseCallLocation] = useState('');
  const [distanceAuto, setDistanceAuto] = useState(false);
  useEffect(() => {
    if (!isHouseCall || !selectedClientId) return;
    const c: any = clients.find(x => x.id === selectedClientId) ?? apiClientResults.find(x => x.id === selectedClientId);
    if (!c) return;
    if (!houseCallLocation && c.address) setHouseCallLocation(c.address);
    // Straight-line distance clinic → client when both are geo-tagged.
    const clinic: any = selectedClinics[0];
    if (!houseCallDistance && clinic?.latitude != null && clinic?.longitude != null && c.lat != null && c.lng != null) {
      const toR = (d: number) => d * Math.PI / 180;
      const dLat = toR(c.lat - clinic.latitude), dLng = toR(c.lng - clinic.longitude);
      const s = Math.sin(dLat / 2) ** 2 + Math.cos(toR(clinic.latitude)) * Math.cos(toR(c.lat)) * Math.sin(dLng / 2) ** 2;
      let dist = 2 * 6371 * Math.asin(Math.sqrt(s)); // km
      if ((loadVisitFeeMeta().distanceUnit || 'km') === 'mile') dist *= 0.621371;
      if (dist > 0) { setHouseCallDistance(String(Math.round(dist * 10) / 10)); setDistanceAuto(true); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHouseCall, selectedClientId]);
  // Gate check — intake assessment at registration for service-driven
  // encounters (grooming/boarding) and hospital admissions. Replaces the
  // services picker for those; sent as `gateCheck` (backend column pending).
  const [gateData, setGateData] = useState<any>({});
  // Reception can skip the gate check at registration (collapses the card);
  // the wizard's entry step still runs it — mandatory there.
  const [gateSkipped, setGateSkipped] = useState(false);

  // Which service categories belong to each encounter type, so the Visit
  // Workflow only offers relevant work and stays in step with the chosen type.
  // VET_VISIT = all clinical (everything except grooming/boarding/retail).
  const NON_CLINICAL_CATS = ['Grooming', 'Boarding'];
  const ENCOUNTER_CATS: Record<EncounterType, string[]> = {
    VET_VISIT: [],
    VACCINATION: ['Vaccination'],
    GROOMING: ['Grooming'],
    BOARDING: ['Boarding'],
    RETAIL: ['Pharmacy', 'Retail'],
  };
  const catsForEncounter = (et: EncounterType, vt?: VisitType | null) => {
    // Vaccination visit type (077): scope to the Vaccination category so the
    // vaccine picker mirrors the old top-level vaccination encounter.
    const allowed = (et === 'VET_VISIT' && vt === 'VACCINATION') ? ['Vaccination'] : (ENCOUNTER_CATS[et] || []);
    const filtered = allowed.length === 0
      ? categoriesWithIcons.filter(c => !NON_CLINICAL_CATS.includes(c.name) && c.name !== 'Retail')
      : categoriesWithIcons.filter(c => allowed.map(a => a.toLowerCase()).includes(c.name.toLowerCase()));
    // Never leave the workflow empty (catalog may lack the exact category).
    return filtered.length > 0 ? filtered : categoriesWithIcons;
  };
  // The categories shown in the Visit Workflow for the current encounter type.
  const workflowCategories = useMemo(() => catsForEncounter(encounterType, visitType), [categoriesWithIcons, encounterType, visitType]);

  // Switching encounter type realigns the workflow: drop now-irrelevant
  // categories and auto-select the primary one for the new type.
  const handleEncounterType = (et: EncounterType) => {
    setEncounterType(et);
    const cats = catsForEncounter(et);
    const allowedIds = new Set(cats.map(c => c.id));
    setSelectedCategories(prev => {
      const kept = prev.filter(c => allowedIds.has(c.categoryId));
      if (kept.length > 0) return kept;
      // Auto-select only for single-purpose encounters; a general vet visit
      // starts empty so the user picks (no forced Consultation).
      return et !== 'VET_VISIT' && cats[0] ? [{ categoryId: cats[0].id, services: [] }] : [];
    });
  };

  // Exactly THREE top-level encounter types (077 restructure): Vet Visit,
  // Grooming, Boarding. Vaccination is a Vet Visit visit-type now; House Call
  // and Walk-in are standalone visit-level toggles (next to Timing, all
  // encounters); Hospitalization is the inpatient escalation toggle within
  // the Vet Visit flow (a consultation can escalate to inpatient).
  /**
   * FOUR top-level choices (clinic spec, user approved 2026-11-21): Vet visit ·
   * Vaccination · Boarding · Grooming. Vaccination is still STORED as a vet
   * visit with visitType VACCINATION (the 077 data model, which every report,
   * wizard route and plan gate reads) — it is only promoted to a tile here, so
   * reception picks it in one tap instead of finding it under Vet visit.
   */
  const UI_ENCOUNTERS: { value: string; label: string; icon: string }[] = [
    { value: 'VET_VISIT', label: 'Vet visit', icon: '🩺' },
    { value: 'BOARDING', label: 'Boarding', icon: '🏠' },
    { value: 'GROOMING', label: 'Grooming', icon: '✂️' },
  ];
  const [encounterChip, setEncounterChip] = useState<string>(
    // Legacy nav params may still pass the retired pseudo/encounter chips.
    initialEncounterType === 'GROOMING' || initialEncounterType === 'BOARDING' ? initialEncounterType
      : 'VET_VISIT'
  );
  // Additional encounters stacked on the SAME visit (UI-only): each adds its
  // entry service/fee at creation; the visit's primary encounter still drives
  // the workflow entry point. Per-encounter gate checks run in the workflow.
  const [extraChips, setExtraChips] = useState<string[]>([]);
  const ADDITIVE_ENCOUNTERS = ['VET_VISIT', 'GROOMING', 'BOARDING'];
  // A vaccination visit IS a vet visit, so "also add Vet visit" would be the same thing twice.
  const extraCandidates = ADDITIVE_ENCOUNTERS.filter(c => c !== encounterChip && !(encounterChip === 'VACCINATION' && c === 'VET_VISIT'));
  const toggleExtra = (chip: string) => setExtraChips(prev => prev.includes(chip) ? prev.filter(c => c !== chip) : [...prev, chip]);

  const handleEncounterChip = (chip: string) => {
    setEncounterChip(chip);
    const isVacc = chip === 'VACCINATION';
    // Drop any extra that collides with the new primary so the rows never duplicate.
    setExtraChips(prev => prev.filter(c => c !== chip && !(isVacc && c === 'VET_VISIT')));
    handleEncounterType((isVacc ? 'VET_VISIT' : chip) as EncounterType);
    setGateData({}); setGateSkipped(false); // gate check is per-encounter — clear on switch
    // Inpatient is a vet-visit escalation; a vaccination, a groom or a stay is not admitted.
    if (chip !== 'VET_VISIT') setOnboardInpatient(false);
    if (isVacc) setVisitType('VACCINATION');
    else if (visitType === 'INPATIENT' || visitType === 'VACCINATION') setVisitType('CONSULTATION');
  };

  /**
   * WHERE the visit happens — one choice instead of a House Call toggle plus an
   * admission switch that reception could never reach (user approved
   * 2026-11-21). Inpatient opens the admission gate below and links a
   * hospitalization on create (`onboardInpatient`); house call keeps its
   * call-out fee and location. Inpatient is a vet-visit escalation only.
   */
  type Where = 'CLINIC' | 'INPATIENT' | 'HOUSE_CALL';
  const where: Where = isHouseCall ? 'HOUSE_CALL' : onboardInpatient ? 'INPATIENT' : 'CLINIC';
  const setWhere = (w: Where) => {
    if (w === 'HOUSE_CALL') {
      setIsHouseCall(true); setOnboardInpatient(false);
      // House call excludes walk-in AND group visit (one animal, one trip).
      setIsWalkIn(false); setIsGroupVisit(false); setGroupMembers([]);
    } else {
      if (isHouseCall) setHouseCallDistance('');
      setIsHouseCall(false);
      setOnboardInpatient(w === 'INPATIENT');
    }
    setGateData({}); setGateSkipped(false);
  };

  // Which gate-check form (if any) this encounter shows above Date & Time.
  // The inpatient escalation toggle brings up the admission intake.
  const gateFormKey =
    encounterType === 'VET_VISIT' && onboardInpatient ? 'admission'
    : encounterType === 'GROOMING' ? 'groomingAssessment'
    : encounterType === 'BOARDING' ? 'boardingAssessment'
    : null;

  // Vaccination visit type (077) behaves like the old top-level vaccination
  // encounter at registration: the vaccine picker stages services.
  // ── Procedure chosen at registration (ADDITION 2) ───────────────────────
  // A recipe stages its fees, products and diagnostics onto the visit in one
  // go. Applied AFTER creation via the existing apply endpoint, which is the
  // same path auto-apply uses — so stock, billing and the deferred-deduction
  // rules behave identically to picking the trigger service by hand.
  // Submit guard. The button was disabled only by !isFormValid, so a second
  // click before the create resolved raised a SECOND visit — duplicate
  // clinical records for one patient, each with its own bill. The ref is what
  // actually blocks it: state updates are async, so two clicks in the same
  // tick would both pass a state check.
  const submittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  // The recipe list + its species/category filtering went with the picker
  // (user, 2026-07-29). Removed rather than left dangling: it was a network
  // call on every visit-registration mount whose only consumer was that select.

  // ── Workflow chosen at registration (ADDITION 2) ────────────────────────
  // The clinic's own workflows for this kind of visit. Picking one here pins
  // the visit to it, so the wizard opens on THAT workflow's stages instead of
  // whatever automatic resolution would have chosen.
  const [pickedTemplateId, setPickedTemplateId] = useState<string | null>(null);
  const [workflowOptions, setWorkflowOptions] = useState<{ id: string; name: string; ownerType: string; encounterType: string | null; visitType: string | null }[]>([]);
  useEffect(() => {
    let live = true;
    workflowTemplatesAPI.list()
      .then(r => {
        if (!live || !r.success || !r.data?.templates) return;
        setWorkflowOptions(r.data.templates.map(t => ({
          id: t.id, name: t.name, ownerType: t.ownerType,
          encounterType: t.encounterType, visitType: t.visitType,
        })));
      })
      .catch(() => { /* picker just doesn't appear */ });
    return () => { live = false; };
  }, []);

  // Only workflows that could actually run this visit: one claiming this
  // encounter/visit type, or a general one. Same rule the server resolves by,
  // so the list can't offer something that would then be ignored.
  const relevantWorkflows = useMemo(() => workflowOptions.filter(w => {
    if (w.encounterType && w.encounterType !== encounterType) return false;
    if (w.visitType && w.visitType !== (encounterType === 'VET_VISIT' ? visitType : null)) return false;
    return true;
  }), [workflowOptions, encounterType, visitType]);

  // A workflow pinned for one visit type must not survive switching to another.
  useEffect(() => {
    if (pickedTemplateId && !relevantWorkflows.some(w => w.id === pickedTemplateId)) setPickedTemplateId(null);
  }, [relevantWorkflows, pickedTemplateId]);

  const isVaccinationVisit = encounterType === 'VET_VISIT' && visitType === 'VACCINATION';
  useEffect(() => {
    if (!isVaccinationVisit) return;
    const cats = catsForEncounter('VET_VISIT', 'VACCINATION');
    if (cats[0]) setSelectedCategories(prev => prev.some(c => c.categoryId === cats[0].id) ? prev : [{ categoryId: cats[0].id, services: [] }]);
  }, [isVaccinationVisit, categoriesWithIcons]);

  // Vaccine packages surface as one-tap chips (name + item count) on
  // vaccination visits. Loaded once, on first need.
  const [vaccinePackages, setVaccinePackages] = useState<VaccinePackage[]>([]);
  useEffect(() => {
    if (!isVaccinationVisit || vaccinePackages.length > 0) return;
    vaccinePackagesAPI.list({ silent: true } as any)
      .then(r => { if (r.success && r.data?.packages) setVaccinePackages(r.data.packages.filter(p => p.isActive !== false)); })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVaccinationVisit]);

  /**
   * VACCINATION PROCEDURE RECIPES at registration.
   *
   * ⚠️ The general "Procedure / recipe (optional)" picker was REMOVED here on
   * 2026-07-29 because registration should capture who is being seen and why,
   * not stage a protocol before anyone has looked at the patient. This is
   * deliberately NOT a reinstatement of that: it is scoped to VACCINATION
   * visits only, where the protocol IS the reason for the visit — you know a
   * rabies shot is being given before the patient is examined. It sits beside
   * the vaccine and package chips that already stage services here.
   *
   * Loaded only for vaccination visits, so no network call is added to a normal
   * registration mount (the reason the old list was deleted rather than left).
   */
  const [vaccineRecipeList, setVaccineRecipeList] = useState<any[]>([]);
  const [pickedRecipeId, setPickedRecipeId] = useState<string | null>(null);
  // WHICH animals in a group roster get the picked protocol. Empty = all, the
  // same convention staged services use for `petIds` (user: "i can state for
  // each patient or all taking one vaccination").
  const [recipePetIds, setRecipePetIds] = useState<(number | string)[]>([]);
  useEffect(() => {
    if (!isVaccinationVisit || vaccineRecipeList.length > 0) return;
    procedureTemplatesAPI.list(false, { silent: true } as any)
      .then(r => { if (r.success && r.data?.templates) setVaccineRecipeList(r.data.templates); })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVaccinationVisit]);

  // Auto-populate client when pet is selected (checks local + API pets).
  // NOT in group mode — the roster spans owners and the registrar browses
  // freely between clients; snapping back to the first member's owner made
  // the client card flip while multi-selecting.
  useEffect(() => {
    if (isGroupVisit) return;
    if (selectedPetId && !initialClientId) {
      const selectedPet = [...pets, ...apiPetResults].find(p => p.id === selectedPetId);
      if (selectedPet && selectedPet.ownerId && selectedPet.ownerId !== selectedClientId) {
        setSelectedClientId(selectedPet.ownerId);
      }
    }
  }, [selectedPetId, pets, apiPetResults, initialClientId, isGroupVisit]);

  useEffect(() => {
    if (selectedCategories.length === 0 && categoriesWithIcons.length > 0) {
      const defaultCategories: SelectedCategory[] = [];

      // Pre-select by explicit category if requested (match by id or name)…
      if (initialCategoryId) {
        const targetCat = categoriesWithIcons.find(
          c => c.id === initialCategoryId || c.name.toLowerCase() === initialCategoryId.toLowerCase()
        );
        if (targetCat) defaultCategories.push({ categoryId: targetCat.id, services: [] });
      } else if (encounterType !== 'VET_VISIT') {
        // …else auto-select the primary category for single-purpose encounters
        // (grooming/boarding/vaccination/retail). A general vet visit starts
        // with NOTHING pre-selected — the user picks (no forced Consultation).
        const cats = catsForEncounter(encounterType);
        if (cats[0]) defaultCategories.push({ categoryId: cats[0].id, services: [] });
      }

      if (defaultCategories.length > 0) setSelectedCategories(defaultCategories);
    }
  }, [initialCategoryId, categoriesWithIcons, encounterType]);

  // Default lead staff — THE PERSON LOGGED IN, when they are on the clinical
  // staff list (user, 2026-08-04). Until now this picked "the first VET in the
  // clinic", so a second vet creating a visit silently attributed it to their
  // colleague, and every staff tally inherited that. Falls back to the old
  // order (first VET → owner → anyone) for a user who isn't clinical staff,
  // e.g. the front desk booking on someone's behalf — they still pick manually.
  // Front office / billing (2026-11-23): they never lead a visit — nothing is
  // pre-picked, and the doctor must be chosen before the visit is created.
  const isDeskUser = MONEY_DESK_ROLES.has(String(currentUser?.role));
  const defaultLeadStaffId = useMemo(() => {
    if (isDeskUser) return null;
    const me = availableStaff.find(s => String(s.id) === String(currentUser?.id));
    if (me) return me.id;
    const vet = availableStaff.find(s => s.role === 'VET');
    if (vet) return vet.id;
    const owner = availableStaff.find(s => s.role === 'CLINIC_OWNER');
    if (owner) return owner.id;
    return availableStaff[0]?.id ?? null;
  }, [availableStaff, currentUser?.id, isDeskUser]);

  const [formData, setFormData] = useState({
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    petName: '',
    petSpecies: 'Dog',
    petBreed: 'Mixed Breed',
    petAge: 1,
    apptDate: localDay(new Date()),
    apptTime: (() => {
      const now = new Date();
      const m = now.getMinutes();
      const roundedMin = m < 30 ? 30 : 0;
      const roundedHr = m < 30 ? now.getHours() : (now.getHours() + 1) % 24;
      return `${String(roundedHr).padStart(2, '0')}:${String(roundedMin).padStart(2, '0')}`;
    })(),
    leadStaffId: null as number | null,
  });

  // Sync defaultLeadStaffId into formData once staff loads
  useEffect(() => {
    if (defaultLeadStaffId && !formData.leadStaffId) {
      setFormData(prev => ({ ...prev, leadStaffId: defaultLeadStaffId }));
    }
  }, [defaultLeadStaffId]);

  // Auto after-hours detection — re-derive the After-hours flag from the
  // visit's date/time whenever either changes. Resets any manual override on
  // a date/time change (per spec: auto but overridable). Clinics with no
  // configured hours fall back to the system default 8am–6pm (inside
  // computeAfterHours), so detection works out of the box.
  const clinicWorkingHours = selectedClinics[0]?.workingHours as WorkingHours | null | undefined;
  /**
   * ⚠️ THE SURCHARGE FOLLOWS WHEN THE WORK HAPPENS, NOT WHEN IT WAS BOOKED.
   *
   * Deriving from the SCHEDULED slot is already right for an ordinary booking:
   * reception taking a call at 19:00 for tomorrow at 10:00 must not add an
   * after-hours fee (user, 2026-09-10: *"if after working hrs auto is on make
   * sure to check against schedule time to not charge wrongly"*).
   *
   * But "Start now" breaks that equivalence. It opens the workflow immediately,
   * so the visit BEGINS now while the slot may say something else — and the
   * mismatch runs both ways: an 09:00 slot started at 21:00 would skip a
   * surcharge that is owed, and a 22:00 slot started at 14:00 would add one
   * that is not. So when the visit starts now, `now` is the moment to judge.
   */
  const afterHoursMoment = React.useMemo(() => {
    if (startNowPref) return new Date();
    if (!formData.apptDate || !formData.apptTime) return null;
    const when = new Date(`${formData.apptDate}T${formData.apptTime}`);
    return isNaN(when.getTime()) ? null : when;
  }, [startNowPref, formData.apptDate, formData.apptTime]);

  useEffect(() => {
    if (!afterHoursMoment) return;
    const derived = computeAfterHours(clinicWorkingHours, afterHoursMoment);
    if (derived == null) return;
    setIsAfterHours(derived);
    setAfterHoursAuto(true);
  }, [afterHoursMoment, clinicWorkingHours]);

  /**
   * Say so when the two diverge. Silently swapping the basis of a CHARGE is
   * worse than the wrong charge — the number moves and nothing explains it.
   */
  const afterHoursBasisDiffers = React.useMemo(() => {
    if (!startNowPref || !formData.apptDate || !formData.apptTime) return false;
    const scheduled = new Date(`${formData.apptDate}T${formData.apptTime}`);
    if (isNaN(scheduled.getTime())) return false;
    const scheduledCall = computeAfterHours(clinicWorkingHours, scheduled);
    const nowCall = computeAfterHours(clinicWorkingHours, new Date());
    return scheduledCall != null && nowCall != null && scheduledCall !== nowCall;
  }, [startNowPref, formData.apptDate, formData.apptTime, clinicWorkingHours]);

  const filteredClients = useMemo(() => {
    if (searchQuery.length < 2) return [];
    return clients.filter(c =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.phone.includes(searchQuery) ||
      c.id.toString().includes(searchQuery)
    ).slice(0, 10);
  }, [clients, searchQuery]);

  // Direct patient search — match loaded pets by name (pick → sets pet + owner).
  const filteredPets = useMemo(() => {
    if (searchQuery.length < 2) return [];
    const q = searchQuery.toLowerCase();
    return pets.filter(p => (p.name || '').toLowerCase().includes(q)).slice(0, 8);
  }, [pets, searchQuery]);

  // When local search returns nothing, call the API (debounced 400ms)
  useEffect(() => {
    if (searchQuery.length < 2 || filteredClients.length > 0) {
      setApiClientResults([]);
      setIsSearchingApi(false);
      return;
    }
    setIsSearchingApi(true);
    const timer = setTimeout(async () => {
      try {
        const res = await clientsAPI.getAll({ page: 1, limit: 10, search: searchQuery }, { cache: false });
        if (res.success && res.data?.clients) {
          setApiClientResults(res.data.clients.map((c: any) => ({
            ...c,
            id: parseInt(c.id),
            avatar: friendlyAvatar(String(c.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${c.name}`)),
          } as unknown as Client)));
        } else {
          setApiClientResults([]);
        }
      } catch {
        setApiClientResults([]);
      } finally {
        setIsSearchingApi(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery, filteredClients.length]);

  // When a client is selected but their pets aren't in the local cache, fetch from API
  useEffect(() => {
    if (!selectedClientId) { setApiPetResults([]); setIsLoadingPets(false); return; }
    if (pets.some(p => p.ownerId === selectedClientId)) { setApiPetResults([]); setIsLoadingPets(false); return; }
    let cancelled = false;
    setIsLoadingPets(true);
    clientsAPI.getById(selectedClientId).then((res: any) => {
      if (cancelled) return;
      if (res.success && res.data?.client?.pets) {
        setApiPetResults(res.data.client.pets.map((p: any) => ({
          id: parseInt(p.id),
          clinicId: 0,
          ownerId: selectedClientId,
          name: String(p.name || ''),
          species: String(p.species || ''),
          breed: String(p.breed || ''),
          gender: (String(p.gender || 'Male')) as 'Male' | 'Female',
          age: 0,
          dob: p.dob || '',
          weight: '',
          avatar: String(p.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${p.name}`),
          isActive: p.isActive !== false,
          isAlive: p.isAlive !== false,
          dateOfDeath: p.dateOfDeath ?? null,
          medicalHistory: [],
          vaccinations: [],
          rfidChipNumber: '',
        } as Pet)));
      }
      setIsLoadingPets(false);
    }).catch(() => { if (!cancelled) setIsLoadingPets(false); });
    return () => { cancelled = true; };
  }, [selectedClientId, pets]);

  // Pets created inline this session — kept separately so a client switch (which
  // refetches apiPetResults, and can hit a stale server cache) can't drop them.
  const [locallyAddedPets, setLocallyAddedPets] = useState<Pet[]>([]);

  const clientPets = useMemo(() => {
    const fromContext = pets.filter(p => p.ownerId === selectedClientId);
    const base = fromContext.length > 0 ? fromContext : apiPetResults;
    // Always fold in pets added inline this session (a refetch on client switch
    // can miss them if the server cache is stale), deduped by id.
    const added = locallyAddedPets.filter(p => p.ownerId === selectedClientId && !base.some(b => b.id === p.id));
    return [...added, ...base];
  }, [pets, selectedClientId, apiPetResults, locallyAddedPets]);

  const totalCost = useMemo(() => {
    return selectedCategories.reduce((sum, cat) => 
      sum + cat.services.reduce((sSum, svc) => sSum + (svc.isNotApplicable ? 0 : svc.price), 0)
    , 0);
  }, [selectedCategories]);

  const handleAddCategory = (catId: string) => {
    if (selectedCategories.some(c => c.categoryId === catId)) return;
    setSelectedCategories([...selectedCategories, { categoryId: catId, services: [] }]);
  };

  const handleRemoveCategory = (catId: string) => {
    setSelectedCategories(selectedCategories.filter(c => c.categoryId !== catId));
  };

  // Auto-assign staff to a service based on priority
  // Auto-pick the assignee for a staged service: staff whose role matches
  // the service's category (groomer→grooming, lab tech→lab…), else the lead,
  // else VET > CLINIC_OWNER > anyone. Real permission gating refines this in
  // the API phase.
  const autoAssignStaff = (categoryName?: string): number | undefined => {
    const lc = (categoryName || '').toLowerCase();
    const byRole = (pred: (r: string) => boolean) => availableStaff.find(st => pred(String(st.role || '').toLowerCase()));
    if (lc) {
      const match = byRole(r =>
        (lc.includes('groom') && r.includes('groom')) ||
        ((lc.includes('lab') || lc.includes('patholog')) && r.includes('lab')) ||
        ((lc.includes('imag') || lc.includes('radiolog') || lc.includes('dental')) && (r.includes('radio') || r.includes('imag'))) ||
        ((lc.includes('board') || lc.includes('inpatient')) && r.includes('nurse')) ||
        (lc.includes('surg') && r.includes('surg'))
      );
      if (match) return match.id;
    }
    return formData.leadStaffId
      ?? byRole(r => r === 'vet')?.id
      ?? byRole(r => r === 'clinic_owner')?.id
      ?? availableStaff[0]?.id;
  };

  const handleAddService = (catId: string, svcName: string, price: number) => {
    const assignedStaffId = autoAssignStaff(categoriesWithIcons.find(c => c.id === catId)?.name);

    setSelectedCategories(selectedCategories.map(cat => {
      if (cat.categoryId === catId) {
        return {
          ...cat,
          services: [...cat.services, {
            id: Math.random().toString(36).substr(2, 9),
            name: svcName,
            price,
            assignedStaffId
          }]
        };
      }
      return cat;
    }));
  };

  const updateWeightTask = (catId: string, svcId: string, data: Partial<SelectedService>) => {
    setSelectedCategories(selectedCategories.map(cat => {
      if (cat.categoryId === catId) {
        return {
          ...cat,
          services: cat.services.map(s => s.id === svcId ? { ...s, ...data } : s)
        };
      }
      return cat;
    }));
  };

  const handleRemoveService = (catId: string, svcId: string) => {
    setSelectedCategories(selectedCategories.map(cat => {
      if (cat.categoryId === catId) {
        return {
          ...cat,
          services: cat.services.filter(s => s.id !== svcId)
        };
      }
      return cat;
    }));
  };

  const handlePriceUpdate = (catId: string, svcId: string, price: number) => {
    setSelectedCategories(selectedCategories.map(cat => {
      if (cat.categoryId === catId) {
        return { ...cat, services: cat.services.map(s => s.id === svcId ? { ...s, price } : s) };
      }
      return cat;
    }));
  };

  // Staff assignment handlers
  const handleStaffAssignment = (catId: string, svcId: string, staffId: number) => {
    setSelectedCategories(selectedCategories.map(cat => {
      if (cat.categoryId === catId) {
        return {
          ...cat,
          services: cat.services.map(s => s.id === svcId ? { ...s, assignedStaffId: staffId } : s)
        };
      }
      return cat;
    }));
  };

  // Medication handlers
  const handleOpenMedicationModal = async (catId: string, svcId: string) => {
    setShowMedicationModal({ catId, svcId });
    setLoadingMedications(true);
    try {
      const response = await inventoryAPI.getAll({ limit: 100 });
      // Backend returns paginated response: { data: { data: [...], meta: {...} } }
      const items = response.data.data || [];
      // Filter to only medications, vaccines, and pharmacy items
      const meds = items.filter(item =>
        ['Medications', 'Vaccines', 'Pharmacy', 'Drugs'].some(cat =>
          item.category.toLowerCase().includes(cat.toLowerCase())
        ) && item.status !== 'OUT_OF_STOCK'
      );
      setAvailableMedications(meds);
    } catch (error) {
      console.error('Failed to load medications:', error);
      setAvailableMedications([]);
    } finally {
      setLoadingMedications(false);
    }
  };

  const handleCloseMedicationModal = () => {
    setShowMedicationModal(null);
    setSelectedMedicationId('');
    setMedicationQuantity(1);
    setMedicationNotes('');
    setMedicationSearchQuery('');
    setMedicationError('');
  };

  const handleAddMedication = async () => {
    if (!showMedicationModal || !selectedMedicationId) {
      setMedicationError('Please select a medication');
      return;
    }

    const medication = availableMedications.find(m => m.id === selectedMedicationId);
    if (!medication) {
      setMedicationError('Selected medication not found');
      return;
    }

    // Validate quantity
    if (medicationQuantity <= 0) {
      setMedicationError('Quantity must be greater than 0');
      return;
    }

    if (medicationQuantity > medication.quantity) {
      setMedicationError(`Insufficient stock. Only ${medication.quantity} ${medication.unit} available`);
      return;
    }

    // Check if medication is expired
    if (medication.expiryDate && new Date(medication.expiryDate) < new Date()) {
      setMedicationError('This medication has expired and cannot be used');
      return;
    }

    // Check if medication is low stock
    if (medication.status === 'LOW_STOCK' && medicationQuantity > medication.quantity / 2) {
      const confirmUse = await dialog.confirm({
        title: 'Low stock warning',
        message: `Only ${medication.quantity} ${medication.unit} of this medication remain.\nYou are requesting ${medicationQuantity} ${medication.unit}. Continue?`,
        confirmLabel: 'Continue',
        variant: 'warning',
      });
      if (!confirmUse) return;
    }

    const { catId, svcId } = showMedicationModal;

    setSelectedCategories(selectedCategories.map(cat => {
      if (cat.categoryId === catId) {
        return {
          ...cat,
          services: cat.services.map(svc => {
            if (svc.id === svcId) {
              const medications = svc.medications || [];
              return {
                ...svc,
                medications: [
                  ...medications,
                  {
                    id: Math.random().toString(36).substr(2, 9),
                    inventoryItemId: medication.id,
                    inventoryItem: medication,
                    quantity: medicationQuantity,
                    notes: medicationNotes
                  }
                ]
              };
            }
            return svc;
          })
        };
      }
      return cat;
    }));

    handleCloseMedicationModal();
  };

  const handleRemoveMedication = (catId: string, svcId: string, medId: string) => {
    setSelectedCategories(selectedCategories.map(cat => {
      if (cat.categoryId === catId) {
        return {
          ...cat,
          services: cat.services.map(svc => {
            if (svc.id === svcId) {
              return {
                ...svc,
                medications: (svc.medications || []).filter(m => m.id !== medId)
              };
            }
            return svc;
          })
        };
      }
      return cat;
    }));
  };

  // Walk-in client handlers
  const handleCreateWalkInClient = async () => {
    try {
      setIsCreatingWalkIn(true);

      // Validate required fields
      if (!walkInClientData.firstName.trim() || !walkInClientData.surname.trim() || !walkInClientData.phone) {
        toast.warning('First name, surname and phone are required');
        return;
      }

      if (!walkInPetData.name || !walkInPetData.breed) {
        toast.warning('Pet name and breed are required');
        return;
      }

      // Create client — backend requires firstName/surname (not a single name).
      const clientResponse = await clientsAPI.create({
        firstName: walkInClientData.firstName.trim(),
        secondName: walkInClientData.secondName.trim() || undefined,
        surname: walkInClientData.surname.trim(),
        phone: walkInClientData.phone ? `${walkInClientData.dialCode} ${walkInClientData.phone}`.trim() : walkInClientData.phone,
        email: walkInClientData.email || undefined,
        address: walkInClientData.address || undefined,
      } as any);

      if (!clientResponse.success || !clientResponse.data?.client) {
        throw new Error('Failed to create client');
      }

      const newClient = clientResponse.data.client;

      // Create pet for the client
      const petResponse = await petsAPI.create({
        ownerId: newClient.id,
        name: walkInPetData.name,
        species: walkInPetData.species,
        breed: walkInPetData.breed,
        gender: walkInPetData.gender,
        dob: walkInPetData.dob || undefined,
      });

      if (!petResponse.success || !petResponse.data?.pet) {
        throw new Error('Failed to create pet');
      }

      const newPet = petResponse.data.pet;

      // Make the new client+pet visible to the picker (number ids, matching the
      // local lists) so the selection displays without waiting for a full refresh.
      const clientId = Number(newClient.id);
      const petId = Number(newPet.id);
      setApiClientResults(prev => [{ ...(newClient as any), id: clientId, ownerId: clientId }, ...prev.filter(c => c.id !== clientId)]);
      setApiPetResults(prev => [{ ...(newPet as any), id: petId, ownerId: clientId }, ...prev.filter((p: any) => p.id !== petId)]);

      // Auto-select the new client and pet
      setSelectedClientId(clientId);
      setSelectedPetId(petId);

      // Reset form and close modal
      setWalkInClientData({ firstName: '', secondName: '', surname: '', phone: '', dialCode: '+254', countryCode: 'KE', email: '', address: '' });
      setWalkInPetData({ name: '', species: 'Dog', breed: '', gender: 'Male', dob: '' });
      setShowWalkInModal(false);

      // Notify parent to refresh data
      toast.success('Client and pet created successfully!');
    } catch (error) {
      console.error('Error creating walk-in client:', error);
      toast.error('Failed to create walk-in client. Please try again.');
    } finally {
      setIsCreatingWalkIn(false);
    }
  };

  // ── Case 1: inline add-patient when a selected client has no pets yet ──────
  // Reuses the walk-in pet fields/species+breed dropdowns, but creates the pet
  // directly under the already-selected client and auto-selects it — no leaving
  // the page, no separate Register Patient round-trip.
  const [showInlineAddPet, setShowInlineAddPet] = useState(false);
  const [isAddingPet, setIsAddingPet] = useState(false);

  const handleAddPetForClient = async () => {
    if (!selectedClientId) return;
    if (!walkInPetData.name.trim() || !walkInPetData.breed.trim()) {
      toast.warning('Patient name and breed are required');
      return;
    }
    setIsAddingPet(true);
    try {
      const res = await petsAPI.create({
        ownerId: selectedClientId,
        name: walkInPetData.name.trim(),
        species: walkInPetData.species,
        breed: walkInPetData.breed,
        gender: walkInPetData.gender,
        dob: walkInPetData.dob || undefined,
      });
      if (!res.success || !res.data?.pet) throw new Error('Failed to add patient');
      const newPet = res.data.pet;
      const petId = Number(newPet.id);
      const petObj = { ...(newPet as any), id: petId, ownerId: selectedClientId } as Pet;
      // Surface immediately in the picker without waiting for a parent refresh,
      // and keep a durable copy so switching clients and back never loses it.
      setApiPetResults(prev => [petObj, ...prev.filter((p: any) => p.id !== petId)]);
      setLocallyAddedPets(prev => [petObj, ...prev.filter(p => p.id !== petId)]);
      setSelectedPetId(petId);
      setWalkInPetData({ name: '', species: 'Dog', breed: '', gender: 'Male', dob: '' });
      setShowInlineAddPet(false);
      toast.success('Patient added');
    } catch (e: any) {
      toast.error(e?.message || 'Failed to add patient');
    } finally {
      setIsAddingPet(false);
    }
  };

  // ── Case 2: reassign when the picked patient's owner is missing/deactivated ─
  const [reassignQuery, setReassignQuery] = useState('');
  const [reassignResults, setReassignResults] = useState<{ id: number; name: string; phone?: string }[]>([]);
  const [reassigning, setReassigning] = useState(false);

  // The patient currently selected, across local + API search results.
  const selectedPet = useMemo(() => {
    if (!selectedPetId) return null;
    return pets.find(p => p.id === selectedPetId) ?? apiPetResults.find(p => p.id === selectedPetId) ?? null;
  }, [selectedPetId, pets, apiPetResults]);

  /**
   * The recipes actually offerable for THIS patient.
   *
   * Filtered on the STABLE category key, never the display name — a clinic can
   * rename "Vaccination" and a name match would silently stop finding anything
   * (project_category_stable_keys). Species is matched too, so a cat visit is
   * not offered the dog protocol; an empty `species` on a recipe means "any".
   *
   * ⚠️ A vaccination recipe with NO category is invisible here by design.
   * Guessing from the name would reintroduce exactly the fragile matching the
   * stable-key rule exists to prevent. On prod today that is "Rabbits
   * vaccination" (template 3) — a data gap to fix by categorising it, not code.
   */
  const vaccineRecipes = useMemo(() => {
    if (!isVaccinationVisit) return [];
    const sp = (selectedPet?.species || '').toString().trim().toLowerCase();
    return vaccineRecipeList.filter((t: any) => {
      if (t.isActive === false) return false;
      if ((t.categoryKey || '').toUpperCase() !== 'VACCINATION') return false;
      const list: string[] = Array.isArray(t.species) ? t.species : [];
      if (!list.length || !sp) return true;
      return list.some(x => String(x).trim().toLowerCase() === sp);
    });
  }, [isVaccinationVisit, vaccineRecipeList, selectedPet]);

  // Owner record for the selected client (when resolvable).
  const selectedOwner = useMemo(() => {
    if (!selectedClientId) return null;
    return clients.find(c => c.id === selectedClientId) ?? apiClientResults.find(c => c.id === selectedClientId) ?? null;
  }, [selectedClientId, clients, apiClientResults]);

  // A patient is "orphaned" here when it's picked but its owner can't be
  // resolved (deleted) or is deactivated — block the visit, offer reassign.
  const ownerOrphaned = !!selectedPet && (!selectedOwner || (selectedOwner as any).isActive === false);

  // Short owner tag for a pet card — 1–2 given-name initials + surname (e.g.
  // "LN Mwangi") so you can tell whose animal you're picking at a glance.
  const ownerTag = useCallback((ownerId?: number): string => {
    const o: any = clients.find(c => c.id === ownerId) ?? apiClientResults.find(c => c.id === ownerId) ?? (ownerId === selectedClientId ? selectedOwner : null);
    if (!o) return '';
    let inits = [o.firstName, o.secondName].filter(Boolean).map((s: string) => s.trim()[0]?.toUpperCase()).filter(Boolean);
    let surname: string = o.surname || '';
    if (!surname || !inits.length) {
      const toks = String(o.name || '').replace(/^(mr|mrs|ms|dr|prof|miss)\.?\s+/i, '').trim().split(/\s+/).filter(Boolean);
      if (!surname && toks.length) surname = toks[toks.length - 1];
      if (!inits.length) inits = toks.slice(0, -1).map(t => t[0]?.toUpperCase()).filter(Boolean);
    }
    return [inits.slice(0, 2).join(''), surname].filter(Boolean).join(' ');
  }, [clients, apiClientResults, selectedClientId, selectedOwner]);

  useEffect(() => {
    let cancelled = false;
    if (!ownerOrphaned || reassignQuery.trim().length < 2) { setReassignResults([]); return; }
    const t = setTimeout(async () => {
      try {
        const res = await clientsAPI.getAll({ page: 1, limit: 8, search: reassignQuery.trim() } as any, { cache: false });
        if (!cancelled) {
          setReassignResults(((res.data?.clients as any[]) || []).map(c => ({ id: Number(c.id), name: c.name, phone: c.phone })));
        }
      } catch { if (!cancelled) setReassignResults([]); }
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [reassignQuery, ownerOrphaned]);

  const reassignOwnerForSelectedPet = async (clientId: number) => {
    if (!selectedPet) return;
    setReassigning(true);
    try {
      const res = await petsAPI.reassign(selectedPet.id, clientId);
      if (res.success) {
        const picked = reassignResults.find(c => c.id === clientId);
        if (picked) setApiClientResults(prev => [{ ...(picked as any), id: clientId, ownerId: clientId, isActive: true }, ...prev.filter(c => c.id !== clientId)]);
        setApiPetResults(prev => prev.map((p: any) => p.id === selectedPet.id ? { ...p, ownerId: clientId } : p));
        setSelectedClientId(clientId);
        setReassignQuery(''); setReassignResults([]);
        toast.success('Owner reassigned');
      }
    } catch (e: any) {
      toast.error(e?.message || 'Failed to reassign');
    } finally {
      setReassigning(false);
    }
  };

  const filteredMedications = useMemo(() => {
    if (!medicationSearchQuery) return availableMedications;
    const query = medicationSearchQuery.toLowerCase();
    return availableMedications.filter(m =>
      m.name.toLowerCase().includes(query) ||
      m.sku.toLowerCase().includes(query) ||
      m.category.toLowerCase().includes(query)
    );
  }, [availableMedications, medicationSearchQuery]);

  // Vet visits no longer stage a workflow at registration — the clinical
  // wizard on the visit drives that. The visit is seeded with its entry-point
  // fee: the clinic-configured Encounter & Visit-Type fee (Clinic Management
  // → Billables) wins; else the catalog service's price; else 0.
  const visitFees = useMemo(() => loadVisitFees(), []);
  const distanceUnit = useMemo(() => loadVisitFeeMeta().distanceUnit || 'km', []);
  const afterHoursFee = visitFees['AFTER_HOURS'] ?? 0;
  const houseCallDistanceCharge = useMemo(() => {
    const rate = visitFees[HOUSE_CALL_DISTANCE_KEY] ?? 0;
    const dist = Number(houseCallDistance) || 0;
    return Math.round(rate * dist);
  }, [visitFees, houseCallDistance]);
  // The catalog id for a picked service, or undefined.
  //
  // Only ever send a NUMERIC id: staged items fall back to using the service
  // NAME as their local id (see the initialStagedItems mapping above), and a
  // name in `serviceId` would be a bad FK. Without the id the backend can only
  // match a procedure recipe's trigger service BY NAME, so renaming a service
  // silently stops auto-apply — that fallback is why only 7 of 234 prod tasks
  // carried a service_id.
  const catalogServiceId = (id: any): string | undefined =>
    id != null && /^\d+$/.test(String(id)) ? String(id) : undefined;

  // Entry-fee seed for a vet visit registered with NOTHING picked.
  //
  // This used to fall back to a catalog service — `services.find(name includes
  // 'consultation') || services[0]` — which billed a service nobody chose: on
  // prod that resolved to "Behavioural Consultation" at KES 2,500 simply
  // because it sorts first in the Consultation category. Picking no service now
  // means exactly that. The ONLY thing that can seed a line is the clinic's own
  // configured entry fee, and like the house-call/walk-in extras below it is a
  // configured fee rather than a catalog service, so it carries no service FK.
  const vetVisitSeed = () => {
    const configured = entryFeeFor(visitFees, 'VET_VISIT', visitType);
    if (configured == null) return null;
    const want = visitType === 'EMERGENCY' ? 'emergency' : 'consultation';
    const cat = categoriesWithIcons.find(c => c.name.toLowerCase().includes(want))
      || categoriesWithIcons.find(c => c.name.toLowerCase().includes('consultation'));
    return {
      name: visitType === 'EMERGENCY' ? 'Emergency Fee' : 'Consultation',
      category: cat?.name || 'Consultation',
      price: configured,
      serviceId: undefined,
    };
  };

  // Entry-service seed for an ADDED (non-primary) encounter chip — mirrors the
  // primary seed logic so stacked encounters land their service on the bill.
  const entrySeedForChip = (chip: string): { name: string; category: string; price: number } | null => {
    if (chip === 'VET_VISIT') return vetVisitSeed();
    if (chip === 'GROOMING' || chip === 'BOARDING') {
      const want = chip === 'GROOMING' ? 'groom' : 'board';
      const cat = categoriesWithIcons.find(c => c.name.toLowerCase().includes(want));
      const services = cat ? getServicesByCategory(parseInt(cat.id)) : [];
      const svc = services[0];
      const configured = entryFeeFor(visitFees, chip);
      return {
        name: svc?.name || (chip === 'GROOMING' ? 'Grooming' : 'Boarding stay'),
        category: cat?.name || (chip === 'GROOMING' ? 'Grooming' : 'Boarding'),
        price: configured ?? svc?.defaultPrice ?? 0,
      };
    }
    return null;
  };

  const handleFinalize = (startNow = false) => {
    if (submittingRef.current) return;
    // A follow-up must pair with the visit it follows — otherwise the chain
    // (reminders, parent linkage, history) has nothing to hang off.
    // The front office books FOR a doctor — the queue and the alert need one.
    if (isDeskUser && !formData.leadStaffId) {
      toast.error('Pick the doctor this visit is for (Lead Staff) — they get it in their queue.');
      return;
    }
    if (encounterType === 'VET_VISIT' && visitType === 'FOLLOW_UP' && !parentApptId) {
      toast.error('Pick the visit this follow-up pairs with (see "Follow-up to which visit?")');
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    // Released only on a validation bail-out below. On a real submit the view
    // unmounts (the parent navigates away), so it must NOT be cleared in a
    // finally — that would re-arm the button for the moment before unmount.
    const releaseSubmit = () => { submittingRef.current = false; setSubmitting(false); };
    // Explicitly typed: `petIds` is optional (only staged services carry it),
    // and inference would otherwise make it required for the later pushes.
    const tasks: Array<Record<string, any>> = selectedCategories.flatMap(cat => {
      const catName = categoriesWithIcons.find(c => c.id === cat.categoryId)?.name || 'General';
      return cat.services.map(svc => ({
        id: Math.floor(Math.random() * 1000000),
        // Catalog FK — lets the backend auto-apply a procedure recipe by ID
        // instead of falling back to a fragile name comparison.
        serviceId: catalogServiceId((svc as any).id),
        name: svc.weightValue ? `Take Weight (${svc.weightValue} ${svc.weightUnit})` : svc.name,
        category: catName,
        status: svc.isNotApplicable ? TaskStatus.COMPLETED : TaskStatus.PENDING,
        price: svc.isNotApplicable ? 0 : svc.price,
        notes: svc.isNotApplicable ? 'Not applicable' : '',
        assignedStaffId: svc.assignedStaffId || autoAssignStaff(catName),
        // Which animals in a group roster this line is for. Empty/absent = all.
        petIds: (svc as any).petIds,
      }));
    });

    // Seed the entry-point service when registered service-less: a vet visit
    // seeds ONLY its configured consultation/emergency fee (never a guessed
    // catalog service — see vetVisitSeed); grooming/boarding are gate-check
    // encounters with no picker at all, so they still fall back to their
    // category's primary catalog service or nothing would ever bill.
    // Vaccination visit types stage their vaccines manually — no seed.
    let seedCost = 0;
    if (tasks.length === 0 && !isVaccinationVisit && encounterType !== 'VACCINATION' && encounterType !== 'RETAIL') {
      releaseSubmit();
      let seed;
      if (encounterType === 'GROOMING' || encounterType === 'BOARDING') {
        const want = encounterType === 'GROOMING' ? 'groom' : 'board';
        const cat = categoriesWithIcons.find(c => c.name.toLowerCase().includes(want));
        const services = cat ? getServicesByCategory(parseInt(cat.id)) : [];
        const svc = services[0];
        const configured = entryFeeFor(visitFees, encounterType);
        seed = {
          name: svc?.name || (encounterType === 'GROOMING' ? 'Grooming' : 'Boarding stay'),
          category: cat?.name || (encounterType === 'GROOMING' ? 'Grooming' : 'Boarding'),
          price: configured ?? svc?.defaultPrice ?? 0,
          serviceId: catalogServiceId(svc?.id),
        };
      } else {
        seed = vetVisitSeed();
      }
      // No configured entry fee ⇒ no seed ⇒ the visit is registered with zero
      // services, which the API now accepts. Services get added during the visit.
      if (seed) {
        seedCost = seed.price;
        tasks.push({
          id: Math.floor(Math.random() * 1000000),
          name: seed.name,
          category: seed.category,
          serviceId: (seed as any).serviceId,
          status: TaskStatus.PENDING,
          price: seed.price,
          notes: '',
          // Grooming/boarding auto-pick the right staffer (role ↔ category
          // match: groomers for grooming, nurses/boarding staff for boarding);
          // lead staff is only the fallback.
          assignedStaffId: autoAssignStaff(seed.category) || formData.leadStaffId || undefined,
        });
      }
    }

    // Stacked (non-primary) encounters: each adds its entry service so the
    // combined visit carries every chosen encounter on one bill. Skip any whose
    // service task is already present (e.g. picked via the category picker).
    for (const chip of extraChips) {
      const seed = entrySeedForChip(chip);
      if (!seed) continue;
      if (tasks.some(t => (t.category || '').toLowerCase() === seed.category.toLowerCase())) continue;
      seedCost += seed.price;
      tasks.push({
        id: Math.floor(Math.random() * 1000000),
        name: seed.name,
        category: seed.category,
        serviceId: (seed as any).serviceId,
        status: TaskStatus.PENDING,
        price: seed.price,
        notes: '',
        assignedStaffId: autoAssignStaff(seed.category) || formData.leadStaffId || undefined,
      });
    }

    // Configured extras apply on top regardless of staged services:
    // house-call call-out fee + walk-in surcharge (0/blank = skipped).
    const extras: { key: string; name: string }[] = [];
    if (isHouseCall) extras.push({ key: 'HOUSE_CALL', name: 'House call — call-out fee' });
    if (isWalkIn) extras.push({ key: 'WALK_IN', name: 'Walk-in surcharge' });
    if (isAfterHours) extras.push({ key: 'AFTER_HOURS', name: 'After-hours surcharge' });
    // Visit-level fees get their OWN category (see VISIT_FEE_CATEGORY). They
    // used to borrow the encounter's — 'Consultation' stapled a "Vet Visit —
    // clinical" chip onto a boarding visit (user, 2026-08-02), and 'Grooming'
    // made the backend auto-create a grooming RECORD for the surcharge, so it
    // showed up as a service card with a difficulty slider and photo strips
    // (user, 2026-08-11). A fee is neither clinical work nor a module record;
    // it is a line on the bill.
    const extrasCategory = VISIT_FEE_CATEGORY;
    for (const ex of extras) {
      const fee = visitFees[ex.key];
      if (fee && fee > 0) {
        seedCost += fee;
        tasks.push({
          id: Math.floor(Math.random() * 1000000),
          // A configured fee, not a catalog service — no FK to carry.
          serviceId: undefined,
          name: ex.name,
          category: extrasCategory,
          status: TaskStatus.PENDING,
          price: fee,
          notes: '',
          assignedStaffId: formData.leadStaffId || undefined,
        });
      }
    }
    // House-call trip distance → distance × per-unit rate as its own line.
    if (isHouseCall && houseCallDistanceCharge > 0) {
      seedCost += houseCallDistanceCharge;
      tasks.push({
        id: Math.floor(Math.random() * 1000000),
        serviceId: undefined,
        name: `House call travel (${Number(houseCallDistance)} ${distanceUnit})`,
        category: VISIT_FEE_CATEGORY,
        status: TaskStatus.PENDING,
        price: houseCallDistanceCharge,
        notes: '',
        assignedStaffId: formData.leadStaffId || undefined,
      });
    }

    // Group visit: one visit per selected animal, sharing a group ref. The
    // caller (App) creates them sequentially — animal 1, then 2, then 3…
    // Members may belong to DIFFERENT clients: each visit bills its own owner.
    const members = isGroupVisit ? groupMembers.filter(m => m.petId && m.clientId) : [];
    const isRealGroup = members.length > 1;

    onSave({
      ...formData,
      clientId: isRealGroup ? members[0].clientId : selectedClientId,
      petId: isRealGroup ? members[0].petId : selectedPetId,
      // Multi-animal registration (077): the caller loops these, one create
      // per member with THAT member's owner as the billed client.
      groupMembers: isRealGroup
        ? members.map(m => ({
            petId: m.petId,
            clientId: m.clientId,
            // Only the tasks staged FOR this animal (or for everyone). A
            // vaccination picked for one patient should not appear on the
            // other two visits (user, 2026-08-04).
            tasks: tasks.filter(t => {
              const only = (t as any).petIds as (number | string)[] | undefined;
              return !only || only.length === 0 || only.map(String).includes(String(m.petId));
            }),
            // The protocol follows the same rule as a staged service: applied
            // only to the animals it was picked for.
            procedureTemplateId: isVaccinationVisit && pickedRecipeId
              && (recipePetIds.length === 0 || recipePetIds.map(String).includes(String(m.petId)))
              ? pickedRecipeId : null,
          }))
        : undefined,
      groupVisitId: isRealGroup
        ? `grp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
        : undefined,
      isHouseCall,
      // Arrival mode toggle — persists on the visit.
      isWalkIn,
      // Gate-check intake (grooming/boarding/admission). Vet-visit house
      // calls carry their location as the Visit Details prefill instead.
      gateCheck: gateFormKey && !gateSkipped && Object.keys(gateData).length > 0
        ? { form: gateFormKey, data: gateData }
        : (isHouseCall && houseCallLocation.trim()
            ? { form: 'visitDetails', data: { location: houseCallLocation.trim() } }
            : undefined),
      // Book & Start: the caller opens the new visit's workflow right away.
      startNow,
      tasks,
      totalCost: totalCost + seedCost,
      leadStaffId: formData.leadStaffId,
      // For the front office's "sent to Dr X's queue" confirmation.
      leadStaffName: availableStaff.find(st => String(st.id) === String(formData.leadStaffId))?.name ?? null,
      originReferralId: initialReferralId,
      // Only a FOLLOW-UP is linked to an earlier visit (2026-11-22): picking
      // Follow-up, choosing the previous visit, then switching to Consultation
      // used to still send the link, so the "new" visit was saved as a
      // follow-up to the old one.
      parentAppointmentId: encounterType === 'VET_VISIT' && visitType === 'FOLLOW_UP' ? parentApptId : null,
      encounterType,
      // visitType only applies to vet visits; null for grooming/boarding/etc.
      visitType: encounterType === 'VET_VISIT' ? visitType : null,
      // Carried to the visit so the wizard opens on the workflow chosen here
      // rather than re-resolving one. Consumed by App -> VisitDetailView.
      workflowTemplateId: pickedTemplateId,
      // A VACCINATION visit may stage one vaccination-category recipe (see the
      // picker above). Everything else still sends null — the 2026-07-29 removal
      // stands for general visits. App's create handler applies this after the
      // visit exists, via the same endpoint auto-apply uses, so stock, billing
      // and deferred deduction behave identically to picking the trigger
      // service by hand.
      procedureTemplateId: isVaccinationVisit ? pickedRecipeId : null,
      // …and which animals it is for. Empty/absent = every visit created here.
      procedureTemplatePetIds: isVaccinationVisit && pickedRecipeId ? recipePetIds : undefined,
      // Escalate to in-patient (vet visits only) — links a hospitalization.
      onboardInpatient: encounterType === 'VET_VISIT' && onboardInpatient,
    });
  };

  const isFormValid = useMemo(() => {
    // A group visit is valid from its roster (members carry their own owners);
    // a normal visit needs the selected client + patient.
    const hasContext = isGroupVisit ? groupMembers.length > 0 : (selectedClientId && !!selectedPetId);
    const hasDateTime = formData.apptDate && formData.apptTime;
    // Only retail still REQUIRES staged services at registration (an item sale
    // with no items is nothing). Vaccination keeps its vaccine/package/procedure
    // picker but staging is optional (user, 2026-07-30) — the vaccine can be
    // added later in the visit workflow. Vet visits, grooming, boarding and
    // admissions are seeded automatically.
    const categoriesValid = encounterType === 'RETAIL'
      ? selectedCategories.some(c => c.services.length > 0)
      : true;
    return hasContext && hasDateTime && categoriesValid;
  }, [selectedClientId, selectedPetId, isGroupVisit, groupMembers, formData, selectedCategories, encounterType]);

  // Pin the action bar FIXED to the viewport bottom (so it never scrolls away).
  // `sticky` is inert here because an ancestor has overflow (same reason the
  // visit wizard measures its footer) — so we measure the page column and pin
  // the bar to its exact left/width on desktop; edge-to-edge on mobile.
  const rootRef = useRef<HTMLDivElement>(null);
  const [barRect, setBarRect] = useState<{ left: number; width: number } | null>(null);
  useEffect(() => {
    const measure = () => {
      const el = rootRef.current;
      const r = el?.getBoundingClientRect();
      if (!el || !r || window.innerWidth < 640) { setBarRect(null); return; }
      // Align to the column's CONTENT box (inside its own px padding) so the
      // bar's left/right edges sit flush with the cards, not 8px outside them.
      const cs = getComputedStyle(el);
      const padL = parseFloat(cs.paddingLeft) || 0;
      const padR = parseFloat(cs.paddingRight) || 0;
      setBarRect({ left: r.left + padL, width: r.width - padL - padR });
    };
    measure();
    window.addEventListener('resize', measure);
    const ro = typeof ResizeObserver !== 'undefined' && rootRef.current ? new ResizeObserver(measure) : null;
    if (ro && rootRef.current) ro.observe(rootRef.current);
    return () => { window.removeEventListener('resize', measure); ro?.disconnect(); };
  }, []);

  // Shared Book controls — reused by the top-of-scheduling button and the
  // sticky bottom action bar so the primary action is never missed.
  const startNowToggle = (
    <label className={`flex items-center gap-2 cursor-pointer select-none shrink-0 px-2 py-1 -mx-2 -my-1 ${timeConfirmed ? '' : 'time-flash'}`}>
      <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-zinc-400">Start now</span>
      <button type="button" role="switch" aria-checked={startNowPref}
        onClick={() => { setTimeConfirmed(true); setStartNowPref(v => { const n = !v; try { localStorage.setItem('vethub.bookStartNow.v1', n ? '1' : '0'); } catch { /* private mode */ } return n; }); }}
        className={`w-9 h-5 rounded-full transition-all relative shrink-0 ${startNowPref ? 'bg-pine dark:bg-emerald-500' : 'bg-slate-200 dark:bg-zinc-700'}`}>
        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${startNowPref ? 'left-[18px]' : 'left-0.5'}`} />
      </button>
    </label>
  );
  const renderBookButton = (extraCls = '') => (
    <button onClick={() => handleFinalize(startNowPref)} disabled={!isFormValid || submitting}
      className={`bg-pine dark:bg-zinc-100 text-white dark:text-pine py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg active:scale-95 transition-all disabled:opacity-30 flex items-center justify-center gap-1.5 ${extraCls}`}>
      {submitting ? 'Creating…' : (startNowPref ? '▶ Book & Start Visit' : 'Book only')}
    </button>
  );

  return (
    <div ref={rootRef} className="animate-in fade-in duration-200 max-w-screen-2xl mx-auto py-3 px-1 sm:px-2">
      <header className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-sm text-seafoam"><Calendar size={17}/></div>
          <div>
            {/* "New Visit" matches the breadcrumb and the nav item — the old
                title said Register Visit while the subtitle said New Visit. */}
            <h1 className="text-base font-black text-pine dark:text-zinc-100 uppercase leading-none">New Visit</h1>
            <p className="text-seafoam dark:text-zinc-500 font-bold text-[9px] uppercase tracking-widest mt-1">Book a patient in</p>
          </div>
        </div>
        <button onClick={onCancel} className="p-2 text-slate-400 hover:text-pine transition-all active:scale-95"><X size={20}/></button>
      </header>

      {/* Step Indicator */}
      <div className="mb-4">
        <StepIndicator
          steps={gateFormKey ? [
            // Gate-check encounters: intake assessment instead of services.
            { id: 'client-pet', label: 'Client & Pet' },
            { id: 'gate-check', label: 'Gate Check' },
            { id: 'schedule', label: 'Schedule' },
          ] : (encounterType === 'VET_VISIT' && !isVaccinationVisit) ? [
            // Vet visits: no service staging at registration — the clinical
            // wizard owns the workflow once the visit opens.
            { id: 'client-pet', label: 'Client & Pet' },
            { id: 'schedule', label: 'Schedule' },
          ] : [
            // Vaccination visit types (and retail) stage services at
            // registration — picking the vaccines/items.
            { id: 'client-pet', label: 'Client & Pet' },
            { id: 'services', label: 'Services' },
            { id: 'schedule', label: 'Schedule' },
          ]}
          currentStep={
            !selectedClientId || !selectedPetId ? 0 :
            gateFormKey ? (Object.keys(gateData).length === 0 ? 1 : 2) :
            (encounterType === 'VET_VISIT' && !isVaccinationVisit) ? 1 :
            selectedCategories.length === 0 ? 1 :
            2
          }
        />
      </div>

      {/* Follow-up Indicator */}
      {parentAppointment && (
        <div className="mb-4 bg-indigo-50 dark:bg-indigo-950/20 border-2 border-indigo-200 dark:border-indigo-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-indigo-500/10 rounded-lg">
              <Link2 className="text-indigo-600 dark:text-indigo-400" size={20} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-sm font-black uppercase text-indigo-900 dark:text-indigo-100">Follow-up Visit</h3>
                <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                  Linked Visit
                </span>
              </div>
              <p className="text-xs text-indigo-700 dark:text-indigo-300 font-medium">
                This appointment is a follow-up to <span className="font-bold">Visit #{parentAppointment.id}</span> on{' '}
                <span className="font-bold">{new Date(parentAppointment.date).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                })}</span>
              </p>
              {parentAppointment.tasks && parentAppointment.tasks.length > 0 && (
                <p className="text-[10px] text-indigo-600 dark:text-indigo-400 mt-1 font-medium">
                  Previous visit included: {parentAppointment.tasks.slice(0, 3).map(t => t.category).filter((v, i, a) => a.indexOf(v) === i).join(', ')}
                  {parentAppointment.tasks.length > 3 && ' and more'}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Encounter type — frames the whole appointment; decides the workflow */}
      <div data-tour="appointment-encounter-type" className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm mb-3">
        <p className="text-[9px] font-black text-seafoam uppercase tracking-widest mb-2">Visit type</p>
        <div className="grid grid-cols-3 gap-2 w-full">
          {UI_ENCOUNTERS.map(et => (
            <button
              key={et.value}
              type="button"
              onClick={() => handleEncounterChip(et.value)}
              className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-[12px] sm:text-[13px] font-black uppercase tracking-wide transition-all border text-center active:scale-[0.98] ${
                encounterChip === et.value
                  ? 'bg-pine text-white border-pine dark:bg-zinc-100 dark:text-pine'
                  : 'bg-slate-50 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 border-slate-200 dark:border-zinc-700 hover:border-seafoam'
              }`}
            >
              <span className="shrink-0 text-[18px] leading-none">{et.icon}</span> <span className="truncate">{et.label}</span>
            </button>
          ))}
        </div>

        {/* Stack more clinical encounters onto this one visit (one bill). The
            primary above starts the workflow; these add their service. Gate
            checks for each run in the workflow. */}
        {extraCandidates.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mr-1">＋ Also add</span>
            {extraCandidates.map(chip => {
              const meta = UI_ENCOUNTERS.find(e => e.value === chip);
              const on = extraChips.includes(chip);
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => toggleExtra(chip)}
                  className={`flex items-center justify-center gap-1.5 px-5 py-1.5 min-w-[140px] rounded-lg text-[10px] font-black uppercase tracking-wide transition-all border ${
                    on
                      ? 'bg-seafoam text-white border-seafoam'
                      : 'bg-slate-50 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 border-dashed border-slate-300 dark:border-zinc-700 hover:border-seafoam'
                  }`}
                >
                  <span>{meta?.icon}</span> {meta?.label}
                </button>
              );
            })}
            {extraChips.length > 0 && (
              <span className="text-[9px] font-bold text-slate-400 dark:text-zinc-500">— added to this visit's bill; gate checks run in the workflow</span>
            )}
          </div>
        )}

        {encounterType === 'VET_VISIT' ? (
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-2">
            {/* The three ways a vet visit is booked, as big tabs (user,
                2026-11-22: "under consultation … normal / vacc / deworming").
                Each runs its own workflow: Normal the full consult, Vaccination
                the vaccine flow ending in the certificate, Deworming the
                weigh–dose–next-due flow. Emergency and Follow-up are the rarer
                kinds, kept as small chips under them. */}
            <div className="flex flex-wrap items-center gap-2">
            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mr-1">Consult type</span>
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-700 overflow-hidden">
              {([
                { value: 'CONSULTATION', label: 'Normal', icon: '🩺' },
                { value: 'VACCINATION', label: 'Vaccination', icon: '💉' },
                { value: 'DEWORMING', label: 'Deworming', icon: '🪱' },
              ] as const).map(t => {
                const on = visitType === t.value || (t.value === 'CONSULTATION' && (visitType === 'EMERGENCY' || visitType === 'FOLLOW_UP' || !visitType));
                const exact = visitType === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setVisitType(t.value as VisitType)}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wide border-l first:border-l-0 border-slate-200 dark:border-zinc-700 transition-all whitespace-nowrap ${
                      exact ? 'bg-seafoam text-white'
                      : on ? 'bg-seafoam/10 text-seafoam'
                      : 'bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:text-seafoam'
                    }`}
                  >
                    <span>{t.icon}</span> {t.label}
                  </button>
                );
              })}
            </div>
            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">or</span>
            {VISIT_TYPES.filter(vt => vt.value === 'EMERGENCY' || vt.value === 'FOLLOW_UP').map(vt => (
              <button key={vt.value} type="button" onClick={() => setVisitType(vt.value)}
                className={`px-3.5 py-1.5 rounded-lg border text-[10px] font-black uppercase tracking-wide transition-all whitespace-nowrap ${visitType === vt.value
                  ? (vt.value === 'EMERGENCY' ? 'bg-rose-600 text-white border-rose-600' : 'bg-indigo-600 text-white border-indigo-600')
                  : (vt.value === 'EMERGENCY' ? 'bg-rose-50 text-rose-700 border-rose-200 hover:border-rose-400 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/30' : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:border-indigo-400 dark:bg-indigo-500/10 dark:text-indigo-300 dark:border-indigo-500/30')}`}>
                {vt.icon} {vt.label}
              </button>
            ))}
            </div>
            {visitType === 'VACCINATION' && (
              <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-medium">
                Health check (weight, temperature, temperament) → the vaccine and its batch → next due date → other billables → the vaccination certificate.
              </p>
            )}
            {visitType === 'DEWORMING' && (
              <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-medium">
                Weigh → the dewormer and dose → next due date → advice for the owner.
              </p>
            )}
            <div className="hidden">
            {/* Hospitalization is NOT a visit type and is NOT offered at
                registration — a consultation escalates to inpatient from the
                visit workflow toolbar (next to Escalate to Emergency). */}
            {/* Which form the vet will fill in. Only offered when the clinic
                has built something for this kind of visit — with nothing to
                choose between, a picker is just noise. */}
            {/* HIDDEN 2026-07-29 at the user's request (S5 asked, user confirmed
                "hide it"). This is S4's ADDITION 2 — the workflow chosen at
                registration. It is COMMENTED OUT, not deleted, because the state
                it drives is still live: `pickedTemplateId` stays wired into
                submission below, so a visit keeps resolving its workflow
                automatically exactly as it did before this picker existed.
                Restoring it is uncommenting this block — nothing else to redo.
                S4: yours to remove properly if it is not coming back. */}
            {/*
            {relevantWorkflows.length > 1 && (
              <div className="mt-3">
                <label className="field-label">Workflow</label>
                <select
                  className="field-select"
                  value={pickedTemplateId ?? ''}
                  onChange={e => setPickedTemplateId(e.target.value || null)}
                >
                  <option value="">Automatic — pick the best match</option>
                  {relevantWorkflows.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.ownerType === 'CLINIC' ? '★ ' : ''}{w.name}
                    </option>
                  ))}
                </select>
                <p className="text-[9px] font-bold text-slate-400 mt-1">
                  {pickedTemplateId
                    ? 'This visit will open on the workflow you picked.'
                    : 'Leave on Automatic and the visit opens on whichever workflow fits — your own comes first.'}
                </p>
              </div>
            )}
            */}

            {/* The "Procedure / recipe (optional)" picker was REMOVED here by the
                user, 2026-07-29: registration should capture who is being seen
                and why, not stage a protocol before anyone has looked at the
                patient. Recipes are still applied from the visit itself (the
                applied-procedure panel on the Bill tab), and the backend still
                auto-applies one whose trigger service is added by name — so
                nothing is lost, it just happens after the clinical decision
                rather than before it. */
            }
            </div>
          </div>

        ) : (
          <p className="text-[10px] text-slate-400 dark:text-zinc-500 mt-2 font-medium">
            {encounterType === 'BOARDING' ? 'Boarding stay — complete the gate check below (incl. belongings + feeding schedule); a vet check runs in the workflow.'
              : 'Grooming visit — complete the gate check below; a vet check runs in the workflow before grooming care.'}
          </p>
        )}

        {/* Where — in clinic, admitted, or at the client's. */}
        <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
          <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mr-1">Where</span>
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-700 overflow-hidden" role="radiogroup" aria-label="Where the visit happens">
            {([
              { id: 'CLINIC', label: '🏥 In clinic', title: 'Outpatient — seen at the clinic and sent home' },
              { id: 'INPATIENT', label: '🛏️ Inpatient', title: encounterChip === 'VET_VISIT' ? 'Admit the patient — opens the admission form below' : 'Only a vet visit can be admitted' },
              { id: 'HOUSE_CALL', label: '🚗 House call', title: 'The clinic travels out to the client — adds the configured call-out fee (+ trip distance)' },
            ] as const).map(o => {
              const disabled = o.id === 'INPATIENT' && encounterChip !== 'VET_VISIT';
              const on = where === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={disabled}
                  title={o.title}
                  onClick={() => setWhere(o.id)}
                  className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-wide transition-all border-l first:border-l-0 border-slate-200 dark:border-zinc-700 whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
                    on ? 'bg-pine text-white dark:bg-zinc-100 dark:text-pine' : 'bg-slate-50 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-seafoam'
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
          {where === 'INPATIENT' && (
            <span className="text-[9px] font-bold text-slate-400 dark:text-zinc-500">Admission form below · a hospital record opens with the visit</span>
          )}
        </div>

        {/* Timing + visit-level toggles — apply to every encounter type.
            House Call & Walk-in sit side by side next to the working-hours
            control; Group Visit (vet visits) registers one visit per animal. */}
        <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
          <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mr-1">Timing</span>
          {/* Status pill, NOT a button — auto-detected from clinic hours.
              Sits far right, slightly faded, so it reads as info not input. */}
          {isAfterHours && afterHoursFee > 0 && (
            <span className="order-last text-[9px] font-bold text-indigo-400 opacity-70">+{currency} {afterHoursFee.toLocaleString()} surcharge</span>
          )}
          <span
            title="Auto-detected from the clinic's working hours"
            className={`order-last ml-auto opacity-60 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wide border whitespace-nowrap ${
              isAfterHours ? 'bg-indigo-500 !text-white border-indigo-600' : 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-800 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700'
            }`}>
            {isAfterHours ? '🌙 After-hours' : '☀️ Working hours'} · auto
          </span>
          {/* The charge is being judged on a different moment than the slot
              shows — say which, and why. */}
          {afterHoursBasisDiffers && (
            <span className="order-last w-full text-[10px] font-semibold text-amber-600 dark:text-amber-400 leading-snug">
              Judged on <strong>now</strong>, not the {formData.apptTime} slot — this visit starts
              immediately, so the after-hours fee follows when the work actually happens.
              Turn off “Start now” to bill against the booked time instead.
            </span>
          )}
          <button
            type="button"
            disabled={isHouseCall}
            onClick={() => setIsWalkIn(w => !w)}
            title={isHouseCall ? 'Not available on a house call — the clinic travels out, nobody walks in' : 'Unscheduled arrival — combines with any visit type'}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wide transition-all border whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
              isWalkIn ? 'bg-amber-500 !text-white border-amber-600 shadow-sm' : 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700 hover:border-amber-500'
            }`}
          >
            🚶 Walk-in
          </button>
          {/* Group Visit works for Vet Visit, Grooming AND Boarding — but not
              on a house call (one animal, one trip). */}
          <button
            type="button"
            disabled={isHouseCall}
            onClick={() => setIsGroupVisit(g => {
              const next = !g;
              // Seed the multi-select with the already-picked patient + owner.
              if (next && selectedPetId && selectedClientId) {
                const p = [...clientPets, ...pets].find(x => x.id === selectedPetId);
                setGroupMembers([{ petId: selectedPetId, clientId: selectedClientId, petName: p?.name || `#${selectedPetId}`, clientName: selectedOwner?.name || '' }]);
              } else setGroupMembers([]);
              return next;
            })}
            title={isHouseCall ? 'Not available on a house call — register the animals as separate visits' : 'Register several animals in one go — even for different owners. One visit per animal; each owner is billed separately with a consolidated invoice for their animals.'}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wide transition-all border whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
              isGroupVisit ? 'bg-violet-600 !text-white border-violet-700 shadow-sm' : 'bg-violet-100 dark:bg-violet-900/40 text-violet-800 dark:text-violet-300 border-violet-300 dark:border-violet-700 hover:border-violet-500'
            }`}
          >
            🐾 Group Visit{isGroupVisit && groupMembers.length > 0 ? ` · ${groupMembers.length}` : ''}
          </button>
          {isHouseCall && (
            <div className="flex items-center gap-1.5 ml-auto flex-wrap">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Location</span>
              <input
                type="text"
                placeholder="Client address / location…"
                value={houseCallLocation}
                onChange={e => setHouseCallLocation(e.target.value)}
                title="Where the clinic travels to — lands on the visit's Visit Details step"
                className="w-48 field-input !py-1"
              />
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Trip distance</span>
              <input type="number" min={0} placeholder="0" value={houseCallDistance} onChange={e => { setHouseCallDistance(e.target.value); setDistanceAuto(false); }}
                title={distanceAuto ? 'Estimated from the client’s saved location — adjust if needed, or leave and update later' : 'Enter now or later on the visit'}
                className="w-20 field-input !py-1 text-right" />
              <span className="text-[9px] font-black text-slate-400 uppercase">{distanceUnit}{distanceAuto ? ' · auto' : ''}</span>
              {houseCallDistanceCharge > 0 && (
                <span className="text-[9px] font-bold text-emerald-600">= {currency} {houseCallDistanceCharge.toLocaleString()}</span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-9 space-y-3">
           <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 shadow-sm space-y-2">
              <div className="space-y-2">
                {/* Tell the user what this box is for — search finds an existing
                    client + their pets; New Client adds one on the spot. */}
                <div className="px-0.5">
                  <p className="text-[11px] font-black text-pine dark:text-zinc-100 uppercase tracking-wide">Search &amp; Select client and patient for this visit</p>
                  <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-medium leading-tight">Search by name, phone or ID, pick the client, then choose their patient below. New here? Tap “New Client”.</p>
                </div>
                <div data-tour="appointment-client" className="flex flex-col sm:flex-row gap-2">
                  {/* Search is the primary action here — make it dominate the
                      New Client button: seafoam tint, bold border, suffix icon. */}
                  <div className="relative flex-1">
                    <input
                      type="text"
                      disabled={!!initialParentApptId}
                      placeholder="Search client: name, phone, ID (2+)…"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full bg-sky-50 dark:bg-sky-500/10 border-2 border-sky-300 dark:border-sky-500/50 focus:border-sky-500 rounded-2xl pl-4 pr-12 py-3.5 text-pine dark:text-zinc-100 placeholder:text-sky-600/70 dark:placeholder:text-sky-300/70 placeholder:font-bold focus:ring-2 focus:ring-sky-200 dark:focus:ring-sky-500/30 outline-none font-bold text-[15px] transition-all disabled:opacity-50"
                    />
                    {searchQuery && !initialParentApptId ? (
                      <button type="button" onClick={() => setSearchQuery('')} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-pine dark:hover:text-zinc-100 transition-colors">
                        <X size={16} />
                      </button>
                    ) : (
                      <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-sky-500 pointer-events-none" size={18}/>
                    )}
                  </div>
                  {/* New Client: quick-create a client + patient inline.
                      Restored to its original seafoam→cyan gradient (was flattened
                      to an outline in 07ef53a0) — the user asked for that colour
                      back, and it now reads against the blue search field rather
                      than competing with a seafoam one. */}
                  {!initialParentApptId && (
                    <button
                      type="button"
                      onClick={() => setShowWalkInModal(true)}
                      className="ring-glow-white flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-seafoam to-cyan-600 text-white rounded-2xl font-bold text-xs uppercase tracking-wide hover:brightness-110 transition-all active:scale-95 whitespace-nowrap shrink-0"
                    >
                      <UserPlus size={16} />
                      New Client
                    </button>
                  )}
                </div>
                
                {!initialParentApptId && searchQuery.length >= 2 && (() => {
                  const displayClients = filteredClients.length > 0 ? filteredClients : apiClientResults;
                  const fromApi = filteredClients.length === 0;
                  return (
                    <div className="space-y-2">
                      {fromApi && !isSearchingApi && displayClients.length === 0 && (
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest px-1">No clients found</p>
                      )}
                      {fromApi && !isSearchingApi && displayClients.length > 0 && (
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest px-1">Results from server</p>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 max-h-48 overflow-y-auto custom-scrollbar">
                        {fromApi && isSearchingApi && [0, 1, 2, 3].map(i => (
                          <div key={i} className="flex items-center gap-3 p-3 rounded-xl border-2 border-slate-100 dark:border-zinc-800">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-zinc-800 shrink-0 flex items-center justify-center">
                              <svg className="w-4 h-4 animate-spin text-seafoam" viewBox="0 0 24 24" fill="none">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/>
                              </svg>
                            </div>
                            <div className="space-y-1.5 flex-1">
                              <div className="h-2 rounded bg-slate-100 dark:bg-zinc-800 w-3/4 animate-pulse"/>
                              <div className="h-1.5 rounded bg-slate-100 dark:bg-zinc-800 w-1/2 animate-pulse"/>
                            </div>
                          </div>
                        ))}
                        {displayClients.map(c => (
                          <button key={c.id} onClick={() => { setSelectedClientId(c.id); setSelectedPetId(null); setSearchQuery(''); }} className={`flex items-center justify-between p-3 rounded-xl border-2 transition-all ${selectedClientId === c.id ? 'border-seafoam bg-seafoam/5' : 'border-slate-100 dark:border-zinc-800 hover:border-slate-200'}`}>
                            <div className="flex items-center gap-3 min-w-0">
                              <img src={(c as any).avatar} className="w-8 h-8 rounded-lg" alt="" />
                              <div className="text-left min-w-0">
                                <p className="text-pine dark:text-zinc-100 font-bold text-xs truncate uppercase">{c.name}</p>
                                <p className="text-slate-400 text-[8px] font-bold uppercase">{c.phone}</p>
                              </div>
                            </div>
                            {selectedClientId === c.id && <Check size={14} className="text-seafoam"/>}
                          </button>
                        ))}
                      </div>
                      {/* Direct patient matches — pick a patient and its owner is set too. */}
                      {filteredPets.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest px-1">Patients</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 max-h-40 overflow-y-auto custom-scrollbar">
                            {filteredPets.map(p => (
                              <button key={`pet-${p.id}`} onClick={() => { setSelectedPetId(p.id); if (p.ownerId) setSelectedClientId(p.ownerId); setSearchQuery(''); }} className={`flex items-center justify-between p-3 rounded-xl border-2 transition-all ${selectedPetId === p.id ? 'border-cyan bg-cyan/5' : 'border-slate-100 dark:border-zinc-800 hover:border-slate-200'}`}>
                                <div className="flex items-center gap-3 min-w-0">
                                  <PetAvatar pet={p} size={32} rounded="rounded-lg" />
                                  <div className="text-left min-w-0">
                                    <p className="text-pine dark:text-zinc-100 font-bold text-xs truncate uppercase">{p.name}</p>
                                    <p className="text-slate-400 text-[8px] font-bold uppercase">{p.species}{p.breed ? ` · ${p.breed}` : ''}</p>
                                  </div>
                                </div>
                                {selectedPetId === p.id && <Check size={14} className="text-cyan"/>}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Selected Client Info Display */}
              {selectedClientId && (() => {
                const selectedClient = clients.find(c => c.id === selectedClientId) ?? apiClientResults.find(c => c.id === selectedClientId);
                if (!selectedClient) return null;

                return (
                  <div className="bg-gradient-to-br from-seafoam/10 to-cyan/10 dark:from-seafoam/5 dark:to-cyan/5 border border-seafoam/30 dark:border-seafoam/20 rounded-xl px-3 py-2">
                    <div className="flex items-center gap-2.5">
                      <UserIcon size={16} className="text-seafoam shrink-0" />
                      <div className="flex-1 min-w-0 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                        <h3 className="text-[12px] font-black text-pine dark:text-zinc-100 uppercase tracking-tight truncate">{selectedClient.name}</h3>
                        <span className="text-[10px] text-slate-600 dark:text-zinc-400 font-bold">{selectedClient.phone}</span>
                        {selectedClient.email && <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-bold truncate max-w-[200px]">{selectedClient.email}</span>}
                      </div>
                      <button
                        onClick={() => { setSelectedClientId(null); setSelectedPetId(null); setApiClientResults([]); setApiPetResults([]); }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 transition-all shrink-0"
                        title="Clear selection"
                      >
                        <X size={13} />
                      </button>
                    </div>
                    {/* Group visit spanning several owners: show EVERY client
                        involved so whoever registers knows exactly who's in.
                        Tap a chip to view/add that owner's animals. */}
                    {isGroupVisit && (() => {
                      const owners = [...new Map(groupMembers.map(m => [m.clientId, m])).values()];
                      if (owners.length < 2 && !(owners.length === 1 && owners[0].clientId !== selectedClientId)) return null;
                      return (
                        <div className="flex flex-wrap items-center gap-1.5 mt-2 pt-2 border-t border-seafoam/20">
                          <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Owners in this group</span>
                          {owners.map(o => {
                            const count = groupMembers.filter(m => m.clientId === o.clientId).length;
                            const active = o.clientId === selectedClientId;
                            return (
                              <button
                                key={o.clientId}
                                type="button"
                                onClick={() => { if (!active) { setSelectedClientId(o.clientId); setSelectedPetId(groupMembers.find(m => m.clientId === o.clientId)?.petId ?? null); } }}
                                title={active ? 'Currently viewing this owner’s animals' : 'View / add this owner’s animals'}
                                className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wide border transition-all ${
                                  active ? 'bg-seafoam text-white border-seafoam' : 'bg-white dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 border-slate-200 dark:border-zinc-700 hover:border-seafoam'
                                }`}
                              >
                                👤 {o.clientName || `Client #${o.clientId}`} · {count}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                );
              })()}

              {/* Case 2: picked patient whose owner is missing/deactivated — reassign inline. */}
              {ownerOrphaned && (
                <div className="bg-amber-50 dark:bg-amber-900/10 border-2 border-amber-300 dark:border-amber-700/40 rounded-xl p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                      <AlertCircle size={18} className="text-amber-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-black text-amber-800 dark:text-amber-300 uppercase tracking-wide">Owner unavailable</p>
                      <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                        <span className="font-bold uppercase">{selectedPet?.name}</span>'s owner is missing or deactivated. Reassign this patient to an active client before starting a visit.
                      </p>
                    </div>
                  </div>
                  <div>
                    <input
                      value={reassignQuery}
                      onChange={e => setReassignQuery(e.target.value)}
                      placeholder="Search a client to reassign…"
                      className="field-input"
                    />
                    {reassignResults.length > 0 && (
                      <div className="mt-2 rounded-xl border border-amber-200 dark:border-amber-700/40 bg-white dark:bg-zinc-900 overflow-hidden divide-y divide-slate-100 dark:divide-zinc-800">
                        {reassignResults.map(c => (
                          <button key={c.id} disabled={reassigning} onClick={() => reassignOwnerForSelectedPet(c.id)} className="w-full text-left px-3 py-2 hover:bg-amber-50 dark:hover:bg-amber-900/10 disabled:opacity-50 flex items-center justify-between gap-2">
                            <span className="min-w-0">
                              <span className="block text-xs font-bold text-pine dark:text-zinc-100 uppercase truncate">{c.name}</span>
                              {c.phone && <span className="block text-[9px] text-slate-400 font-bold">{c.phone}</span>}
                            </span>
                            <ArrowRight size={14} className="text-amber-500 shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {!ownerOrphaned && (selectedClientId || initialParentApptId) && (
                <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-2">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest px-1">
                    {isGroupVisit ? <>Linked Patients <span className="text-violet-500">— group visit: tap every animal to include ({groupMembers.length} selected) · search another client above to add their animals too</span></> : 'Linked Patient'}
                  </p>
                  <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
                    {isLoadingPets && [0, 1, 2].map(i => (
                      <div key={i} className="flex flex-col items-center gap-2 p-3 rounded-2xl border-2 border-slate-100 dark:border-zinc-800">
                        <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center">
                          <svg className="w-4 h-4 animate-spin text-seafoam" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/>
                          </svg>
                        </div>
                        <div className="h-1.5 rounded bg-slate-100 dark:bg-zinc-800 w-10 animate-pulse"/>
                        <div className="h-1.5 rounded bg-slate-100 dark:bg-zinc-800 w-8 animate-pulse"/>
                      </div>
                    ))}
                    {!isLoadingPets && clientPets.map(p => {
                      const petDeceased = p.isAlive === false;
                      const disabled = (!!initialParentApptId && p.id !== initialPetId) || petDeceased;
                      const inGroup = groupMembers.some(m => m.petId === p.id);
                      const isActive = isGroupVisit ? inGroup : selectedPetId === p.id;
                      return (
                      <button
                        key={p.id}
                        disabled={disabled}
                        onClick={() => {
                          if (isGroupVisit) {
                            // Multi-select ACROSS clients: each member carries its
                            // own owner, so every owner bills separately. The
                            // first selected animal doubles as the single-pet
                            // fallback for the rest of the form.
                            setGroupMembers(prev => {
                              const removing = prev.some(m => m.petId === p.id);
                              const next = removing
                                ? prev.filter(m => m.petId !== p.id)
                                : [...prev, { petId: p.id, clientId: (p.ownerId || selectedClientId)!, petName: p.name, clientName: selectedOwner?.name || '' }];
                              // Keep the fallback pet on the CURRENT client so
                              // the view doesn't snap back to the first owner.
                              setSelectedPetId(removing
                                ? (next.find(m => m.clientId === selectedClientId)?.petId ?? next[0]?.petId ?? null)
                                : p.id);
                              return next;
                            });
                          } else {
                            setSelectedPetId(p.id);
                          }
                        }}
                        title={petDeceased ? 'Patient deceased — no new appointments' : undefined}
                        className={`flex items-center gap-2 p-2 rounded-xl border transition-all text-left ${
                          isActive ? (isGroupVisit ? 'border-violet-500 bg-violet-500/5' : 'border-cyan bg-cyan/5') : 'border-slate-100 dark:border-zinc-800 hover:border-cyan/40'
                        } ${petDeceased ? 'opacity-50 cursor-not-allowed grayscale' : ''}`}
                      >
                        {/* Avatar left, details stacked to its right. Centre-stacked
                            made a tall card whose name, species and owner each had
                            their own line — a lot of height to say "Rex, dog". */}
                        <PetAvatar pet={p} size={30} rounded="rounded-lg" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-pine dark:text-zinc-100 font-bold uppercase text-[8px] truncate">{p.name}</span>
                          {/* Name · gender · breed · species (user, 2026-08-20).
                              Species alone did not distinguish three cats from
                              the same owner, which is the case this picker is
                              for. Blanks are dropped rather than left as gaps. */}
                          <span className={`block uppercase text-[7px] font-bold truncate ${petDeceased ? 'text-red-500' : 'text-slate-400'}`}>
                            {petDeceased ? 'Deceased' : [(p as any).gender, p.breed, p.species].filter(Boolean).join(' · ')}
                          </span>
                          {(() => { const tag = ownerTag(p.ownerId); return tag ? <span className="block normal-case text-[7px] font-semibold text-seafoam/80 truncate">{tag}</span> : null; })()}
                        </span>
                      </button>
                      );
                    })}
                  </div>

                  {/* BELOW the list, not inside it (user, 2026-08-20: "add
                      patient button to go below the horizontal list"). As a
                      tile it competed with the patients for the eye and moved
                      position every time the client's pet count changed. */}
                  {!isLoadingPets && selectedClientId && selectedOwner && !initialParentApptId && (
                    <button
                      type="button"
                      onClick={() => setShowInlineAddPet(v => !v)}
                      className={`w-full sm:w-auto flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed transition-all ${showInlineAddPet ? 'border-cyan bg-cyan/5' : 'border-slate-200 dark:border-zinc-700 hover:border-cyan/60 hover:bg-cyan/5'}`}
                    >
                      <UserPlus size={15} className="text-cyan shrink-0" />
                      <p className="text-cyan font-bold uppercase text-[9px]">Add patient</p>
                    </button>
                  )}

                  {!isLoadingPets && clientPets.length === 0 && selectedOwner && !showInlineAddPet && (
                    <p className="text-[10px] text-slate-400 px-1">This client has no patients yet — add one to start a visit.</p>
                  )}

                  {/* Group roster — every animal in the group with its OWNER,
                      grouped per client (each owner bills separately). */}
                  {isGroupVisit && groupMembers.length > 0 && (() => {
                    const byClient = new Map<number, typeof groupMembers>();
                    for (const m of groupMembers) {
                      if (!byClient.has(m.clientId)) byClient.set(m.clientId, []);
                      byClient.get(m.clientId)!.push(m);
                    }
                    return (
                      <div className="rounded-xl border border-violet-300/60 dark:border-violet-800/60 bg-violet-500/5 p-3 space-y-2">
                        <p className="text-[9px] font-black text-violet-600 dark:text-violet-400 uppercase tracking-widest">
                          Group visit roster — {groupMembers.length} animal{groupMembers.length === 1 ? '' : 's'} · {byClient.size} owner{byClient.size === 1 ? '' : 's'}
                        </p>
                        {[...byClient.entries()].map(([cid, ms]) => (
                          <div key={cid}>
                            <p className="text-[9px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wide">
                              {ms[0].clientName || `Client #${cid}`} <span className="text-violet-500">— billed separately ({ms.length})</span>
                            </p>
                            <div className="flex flex-wrap gap-1.5 mt-1">
                              {ms.map(m => (
                                <span key={m.petId} className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-lg bg-white dark:bg-zinc-900 border border-violet-300/50 dark:border-violet-800/50 text-[10px] font-bold text-pine dark:text-zinc-100">
                                  🐾 {m.petName}
                                  <button
                                    type="button"
                                    onClick={() => setGroupMembers(prev => {
                                      const next = prev.filter(x => x.petId !== m.petId);
                                      setSelectedPetId(next[0]?.petId ?? null);
                                      return next;
                                    })}
                                    className="p-0.5 rounded text-slate-400 hover:text-red-500"
                                  ><X size={10} /></button>
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                        {byClient.size > 1 && (
                          <p className="text-[9px] text-slate-400 dark:text-zinc-500">Each owner gets their own invoices + a consolidated group invoice for just their animals.</p>
                        )}
                      </div>
                    );
                  })()}

                  {/* Inline add-patient form (reuses the walk-in pet fields). */}
                  {showInlineAddPet && selectedClientId && selectedOwner && (
                    <div className="rounded-2xl border-2 border-cyan/30 bg-cyan/5 dark:bg-cyan/5 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-[9px] font-black text-cyan uppercase tracking-widest">New patient for {selectedOwner.name}</p>
                        <button type="button" onClick={() => setShowInlineAddPet(false)} className="p-1 rounded-lg text-slate-400 hover:text-red-500"><X size={14} /></button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Name <span className="text-red-500">*</span></label>
                          <input type="text" placeholder="Max" value={walkInPetData.name} onChange={e => setWalkInPetData({ ...walkInPetData, name: e.target.value })} className="field-input" />
                        </div>
                        <div>
                          <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Species <span className="text-red-500">*</span></label>
                          <select value={walkInPetData.species} onChange={e => setWalkInPetData({ ...walkInPetData, species: e.target.value, breed: '' })} className="field-select">
                            {walkInSpeciesOptions.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Breed <span className="text-red-500">*</span></label>
                          <select value={walkInPetData.breed} onChange={e => setWalkInPetData({ ...walkInPetData, breed: e.target.value })} className="field-select">
                            <option value="">Select breed…</option>
                            {walkInBreedOptions.map(b => <option key={b} value={b}>{b}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Gender <span className="text-red-500">*</span></label>
                          <select value={walkInPetData.gender} onChange={e => setWalkInPetData({ ...walkInPetData, gender: e.target.value as 'Male' | 'Female' })} className="field-select">
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                          </select>
                        </div>
                        <div className="md:col-span-2">
                          <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Date of Birth (Optional)</label>
                          <input type="date" value={walkInPetData.dob} onChange={e => setWalkInPetData({ ...walkInPetData, dob: e.target.value })} className="field-input" />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setShowInlineAddPet(false)} disabled={isAddingPet} className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-xl font-bold text-[10px] uppercase tracking-widest disabled:opacity-50">Cancel</button>
                        <button type="button" onClick={handleAddPetForClient} disabled={isAddingPet || !walkInPetData.name.trim() || !walkInPetData.breed} className="px-4 py-2 bg-cyan text-white rounded-xl font-bold text-[10px] uppercase tracking-widest disabled:opacity-50 flex items-center gap-1.5">
                          {isAddingPet ? 'Adding…' : <><Plus size={12} /> Add patient</>}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Follow-up: attach this visit to one of the patient's prior visits. */}
              {visitType === 'FOLLOW_UP' && selectedPetId && (
                <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 space-y-2">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest px-1">Follow-up to which visit?</p>
                  {patientPriorVisits.length === 0 ? (
                    <p className="text-[10px] text-slate-400 px-1">No previous visits for this patient.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
                      {patientPriorVisits.map(v => (
                        <button key={v.id} type="button" onClick={() => setParentApptId(parentApptId === v.id ? null : v.id)} className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-xl border-2 transition-all text-left ${parentApptId === v.id ? 'border-seafoam bg-seafoam/5' : 'border-slate-100 dark:border-zinc-800 hover:border-slate-200'}`}>
                          <span className="min-w-0">
                            <span className="block text-[11px] font-bold text-pine dark:text-zinc-100 truncate">{new Date(v.date).toLocaleDateString()} · {v.encounterType ? v.encounterType.replace('_', ' ') : 'Visit'}</span>
                            <span className="block text-[9px] text-slate-400 truncate">{(v.tasks?.length ?? 0)} service{(v.tasks?.length ?? 0) === 1 ? '' : 's'}{v.status ? ` · ${v.status.replace('_', ' ')}` : ''}</span>
                          </span>
                          {parentApptId === v.id && <Check size={14} className="text-seafoam shrink-0" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
           </div>

           {/* Services — only vaccination/retail still pick services at
               registration; everything else is seeded automatically. The card
               also appears when services were pre-staged (module-page /
               booking flows). Grooming/boarding/admission run a gate check
               instead (below). */}
           {/* Vaccination no longer picks vaccines here (user, 2026-11-19: "in
               vaccination remove this part, let it be added in the treatment
               part in the wizard"). The vaccine is chosen and billed on the
               visit wizard's Treatment → Vaccinations tab. The card still
               shows if services were pre-staged elsewhere. */}
           {(encounterType === 'RETAIL' || selectedCategories.some(c => c.services.length > 0)) && (
           <div data-tour="appointment-services" className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-2">
                 <h2 className="text-sm font-black text-pine dark:text-zinc-100 uppercase tracking-tight">{encounterType === 'GROOMING' ? 'Grooming Services' : encounterType === 'BOARDING' ? 'Boarding Services' : encounterType === 'RETAIL' ? 'Items' : encounterType === 'VET_VISIT' ? 'Staged Services' : 'Visit Workflow'}</h2>
                 {/* Staging is optional for vaccination (user, 2026-07-30) —
                     the vaccine can be picked later in the visit workflow. */}
                 {isVaccinationVisit && (
                   <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 dark:text-zinc-500">Optional — can be added in the visit</span>
                 )}
              </div>
              {(encounterType !== 'VET_VISIT' || isVaccinationVisit) && (
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                   {workflowCategories.map(cat => {
                     const isSelected = selectedCategories.some(sc => sc.categoryId === cat.id);
                     return (
                       <button key={cat.id} onClick={() => isSelected ? handleRemoveCategory(cat.id) : handleAddCategory(cat.id)} className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all ${isSelected ? 'bg-seafoam border-seafoam text-white shadow-sm' : 'bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800 text-slate-400 hover:border-seafoam/50'}`}>
                          <span className="text-base">{cat.icon}</span>
                          <span className="text-[8px] font-black uppercase whitespace-nowrap tracking-widest">{cat.name}</span>
                       </button>
                     );
                   })}
                </div>
              )}
              <div className="space-y-4">
                 {selectedCategories.map(sc => {
                   const catInfo = categoriesWithIcons.find(c => c.id === sc.categoryId);
                   if (!catInfo) return null;

                   // Get services for this category from API
                   const categoryServices = getServicesByCategory(parseInt(sc.categoryId));

                   return (
                     <div key={sc.categoryId} className="bg-slate-50 dark:bg-zinc-950 rounded-2xl border border-slate-200 dark:border-zinc-800 p-4">
                        <div className="flex items-center justify-between mb-3 px-1">
                           <div className="flex items-center gap-2">
                              <span className="text-lg">{catInfo.icon}</span>
                              <h3 className="text-[10px] font-black text-pine dark:text-zinc-100 uppercase tracking-widest">{catInfo.name}</h3>
                           </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                           {sc.services.map(svc => {
                             const assignedStaff = availableStaff.find(s => s.id === svc.assignedStaffId);
                             return (
                             <div key={svc.id} className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-xl shadow-xs overflow-hidden">
                                <div className="p-2.5 space-y-1.5">
                                  {/* Service Name Row */}
                                  <div className="flex items-center justify-between gap-2">
                                     <p className="text-[11px] font-black text-pine dark:text-zinc-100 truncate uppercase flex-1">{svc.name}</p>
                                     <div className="flex items-center gap-2 shrink-0">
                                       {svc.name === 'Take Weight' && (
                                         <label className="flex items-center gap-1.5 cursor-pointer">
                                            <input type="checkbox" checked={svc.isNotApplicable} onChange={e => updateWeightTask(sc.categoryId, svc.id, { isNotApplicable: e.target.checked })} className="w-3 h-3 rounded border-slate-300 text-seafoam" />
                                            <span className="text-[8px] font-bold uppercase text-slate-400">N/A</span>
                                         </label>
                                       )}
                                       {svc.name !== 'Take Weight' && <button onClick={() => handleRemoveService(sc.categoryId, svc.id)} className="p-1 text-slate-300 hover:text-red-500 transition-colors"><Trash2 size={12}/></button>}
                                     </div>
                                  </div>

                                  {svc.name === 'Take Weight' && !svc.isNotApplicable && (
                                    <WeightInput value={svc.weightValue || '0.00'} unit={svc.weightUnit || 'kg'} onChange={v => updateWeightTask(sc.categoryId, svc.id, { weightValue: v })} onUnitChange={u => updateWeightTask(sc.categoryId, svc.id, { weightUnit: u })} />
                                  )}

                                  {/* Price Row */}
                                  {!svc.isNotApplicable && (
                                    <div className="flex items-center gap-2">
                                      <Tag size={11} className="text-emerald-500 shrink-0" />
                                      <div className="flex items-center gap-1 flex-1">
                                        <span className="text-[9px] font-black text-slate-400 uppercase">{currency}</span>
                                        <input
                                          type="number"
                                          min={0}
                                          value={svc.price}
                                          onChange={(e) => handlePriceUpdate(sc.categoryId, svc.id, parseFloat(e.target.value) || 0)}
                                          className="w-24 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700 rounded-lg px-2 py-1 text-[11px] font-black text-emerald-700 dark:text-emerald-300 outline-none focus:ring-2 focus:ring-emerald-400/30"
                                        />
                                      </div>
                                    </div>
                                  )}

                                  {/* WHICH ANIMALS this line is for. Only a real
                                      group roster can differ; a single-patient
                                      visit has nothing to choose. */}
                                  {isGroupVisit && groupMembers.filter(m => m.petId).length > 1 && (
                                    <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                      <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 mr-0.5">For</span>
                                      {(() => {
                                        const only = ((svc as any).petIds ?? []) as (number | string)[];
                                        const all = only.length === 0;
                                        const setOnly = (next: (number | string)[]) =>
                                          setSelectedCategories(prev => prev.map(c => c.categoryId !== sc.categoryId ? c : ({
                                            ...c,
                                            services: c.services.map(x => x.id === svc.id ? ({ ...x, petIds: next } as any) : x),
                                          })));
                                        return (
                                          <>
                                            <button type="button" onClick={() => setOnly([])}
                                              className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider border transition-all ${
                                                all ? 'bg-seafoam text-white border-seafoam' : 'bg-white dark:bg-zinc-900 text-slate-400 border-slate-200 dark:border-zinc-800 hover:border-seafoam'
                                              }`}>All</button>
                                            {groupMembers.filter(m => m.petId).map(m => {
                                              const on = only.map(String).includes(String(m.petId));
                                              return (
                                                <button key={m.petId} type="button"
                                                  onClick={() => setOnly(on ? only.filter(x => String(x) !== String(m.petId)) : [...only, m.petId!])}
                                                  className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider border transition-all ${
                                                    on ? 'bg-seafoam text-white border-seafoam' : 'bg-white dark:bg-zinc-900 text-slate-400 border-slate-200 dark:border-zinc-800 hover:border-seafoam'
                                                  }`}>
                                                  {m.petName || `#${m.petId}`}
                                                </button>
                                              );
                                            })}
                                          </>
                                        );
                                      })()}
                                    </div>
                                  )}

                                  {/* Staff Assignment */}
                                  <div className="space-y-1.5">
                                     <div className="flex items-center gap-2">
                                        <Users size={11} className="text-slate-400 shrink-0" />
                                        <select
                                          value={svc.assignedStaffId || ''}
                                          onChange={(e) => handleStaffAssignment(sc.categoryId, svc.id, parseInt(e.target.value))}
                                          className="flex-1 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg px-2 py-1.5 text-[9px] font-bold text-pine dark:text-zinc-300 outline-none cursor-pointer"
                                        >
                                          <option value="">Assign Staff...</option>
                                          {availableStaff.map(s => (
                                            <option key={s.id} value={s.id}>{s.name} ({s.role})</option>
                                          ))}
                                        </select>
                                     </div>
                                     {/* Assignee shows in the select — no extra badge row. */}
                                  </div>

                                     {/* Medications List */}
                                     {svc.medications && svc.medications.length > 0 && (
                                       <div className="mt-3 space-y-1.5">
                                         <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Medications:</p>
                                         {svc.medications.map(med => (
                                           <div key={med.id} className="flex items-center justify-between p-2 bg-slate-50 dark:bg-zinc-950 rounded-lg border border-slate-200 dark:border-zinc-800">
                                             <div className="flex items-center gap-2 flex-1 min-w-0">
                                               <Pill size={12} className="text-purple-500 shrink-0" />
                                               <div className="min-w-0">
                                                 <p className="text-[10px] font-bold text-pine dark:text-zinc-100 truncate">{med.inventoryItem.name}</p>
                                                 <p className="text-[8px] text-slate-400">
                                                   Qty: {med.quantity} {med.inventoryItem.unit} • Available: {med.inventoryItem.quantity} {med.inventoryItem.unit}
                                                 </p>
                                               </div>
                                             </div>
                                             <button
                                               onClick={() => handleRemoveMedication(sc.categoryId, svc.id, med.id)}
                                               className="p-1 text-slate-300 hover:text-red-500 shrink-0"
                                             >
                                               <X size={12} />
                                             </button>
                                           </div>
                                         ))}
                                       </div>
                                     )}
                                  </div>
                                </div>
                           );
                           })}
                           {isVaccinationVisit ? (
                             /* Vaccination staging: big choice chips (toggle to
                                stage/unstage) + any vaccine PACKAGES with their
                                item counts — no dropdown hunting. */
                             /* One continuous wrap: packages lead, single
                                vaccines flow on in the same rows. */
                             <div className="pt-1.5 flex flex-wrap items-center gap-1.5">
                               {vaccinePackages.map(pkg => {
                                 const staged = sc.services.find(x => x.name === `${pkg.name} (package · ${pkg.items.length} items)`);
                                 return (
                                   <button key={`pkg-${pkg.id}`} type="button"
                                     onClick={() => staged ? handleRemoveService(sc.categoryId, staged.id) : handleAddService(sc.categoryId, `${pkg.name} (package · ${pkg.items.length} items)`, pkg.pricing.sellAfterDiscount)}
                                     className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-bold transition-all ${staged ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300' : 'border-violet-200 dark:border-violet-900/50 bg-white dark:bg-zinc-900 text-violet-700 dark:text-violet-300 hover:border-violet-400'}`}>
                                     {staged ? '✓ ' : ''}📦 {pkg.name} · {pkg.items.length} vac · {currency} {pkg.pricing.sellAfterDiscount.toLocaleString()}
                                   </button>
                                 );
                               })}
                               {categoryServices.map(s => {
                                 const staged = sc.services.find(x => x.name === s.name);
                                 return (
                                   <button key={s.id} type="button"
                                     onClick={() => staged ? handleRemoveService(sc.categoryId, staged.id) : handleAddService(sc.categoryId, s.name, s.defaultPrice || 0)}
                                     className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-bold transition-all ${staged ? 'border-seafoam bg-seafoam/10 text-pine dark:text-zinc-100' : 'border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 hover:border-seafoam'}`}>
                                     {staged ? '✓ ' : ''}💉 {s.name}{s.defaultPrice ? ` · ${currency} ${s.defaultPrice.toLocaleString()}` : ''}
                                   </button>
                                 );
                               })}

                               {/* Vaccination PROTOCOL recipes — one whole
                                   protocol (fees, products, diagnostics) rather
                                   than a single vaccine line. Single-select:
                                   two protocols on one visit would double the
                                   shared fees, and the visit can always apply
                                   another from its own applied-procedure panel.
                                   Filtered to this patient's species. */}
                               {vaccineRecipes.map((t: any) => {
                                 const picked = pickedRecipeId === String(t.id);
                                 return (
                                   <button key={`rec-${t.id}`} type="button"
                                     title={picked ? 'Staged — click to unstage' : 'Applies the whole protocol when the visit is created'}
                                     onClick={() => { setPickedRecipeId(picked ? null : String(t.id)); setRecipePetIds([]); }}
                                     className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-bold transition-all ${picked
                                       ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300'
                                       : 'border-indigo-200 dark:border-indigo-900/50 bg-white dark:bg-zinc-900 text-indigo-700 dark:text-indigo-300 hover:border-indigo-400'}`}>
                                     {picked ? '✓ ' : ''}📋 {t.name}
                                     {t.estimatedTotal ? ` · ${currency} ${Number(t.estimatedTotal).toLocaleString()}` : ''}
                                   </button>
                                 );
                               })}

                               {/* WHICH animals get the protocol — same "All /
                                   per-pet" control staged services carry. A
                                   roster where only two of four are due their
                                   booster used to bill the protocol to all of
                                   them (user, 2026-08-04). */}
                               {pickedRecipeId && isGroupVisit && groupMembers.filter(m => m.petId).length > 1 && (
                                 <div className="w-full flex flex-wrap items-center gap-1 pt-1">
                                   <span className="text-[8px] font-black uppercase tracking-widest text-indigo-400 mr-0.5">Protocol for</span>
                                   <button type="button" onClick={() => setRecipePetIds([])}
                                     className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider border transition-all ${
                                       recipePetIds.length === 0 ? 'bg-indigo-500 text-white border-indigo-500' : 'bg-white dark:bg-zinc-900 text-slate-400 border-slate-200 dark:border-zinc-800 hover:border-indigo-400'
                                     }`}>All</button>
                                   {groupMembers.filter(m => m.petId).map(m => {
                                     const on = recipePetIds.map(String).includes(String(m.petId));
                                     return (
                                       <button key={`rp-${m.petId}`} type="button"
                                         onClick={() => setRecipePetIds(on ? recipePetIds.filter(x => String(x) !== String(m.petId)) : [...recipePetIds, m.petId!])}
                                         className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider border transition-all ${
                                           on ? 'bg-indigo-500 text-white border-indigo-500' : 'bg-white dark:bg-zinc-900 text-slate-400 border-slate-200 dark:border-zinc-800 hover:border-indigo-400'
                                         }`}>
                                         {m.petName || `#${m.petId}`}
                                       </button>
                                     );
                                   })}
                                 </div>
                               )}
                             </div>
                           ) : (
                           <div className="pt-1.5">
                              <select className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg px-2.5 py-2.5 text-[9px] font-black text-pine dark:text-zinc-300 appearance-none outline-none shadow-xs cursor-pointer" onChange={(e) => {
                                const selectedService = categoryServices.find(s => s.id.toString() === e.target.value);
                                if (selectedService) handleAddService(sc.categoryId, selectedService.name, selectedService.defaultPrice || 0);
                                e.target.value = "";
                              }}>
                                 <option value="">+ ADD SERVICE...</option>
                                 {categoryServices.map(s => <option key={s.id} value={s.id}>{s.name} {s.defaultPrice ? `(${currency} ${s.defaultPrice})` : ''}</option>)}
                              </select>
                           </div>
                           )}
                        </div>
                     </div>
                   );
                 })}
              </div>
           </div>
           )}

           {/* Gate check — intake assessment for grooming / boarding /
               hospital admission, in place of the old services picker. */}
           {gateFormKey && (
             <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm space-y-4">
                <div className={`flex items-center justify-between gap-2 ${gateSkipped ? '' : 'border-b border-slate-100 dark:border-zinc-800 pb-2'}`}>
                   <h2 className="text-sm font-black text-pine dark:text-zinc-100 uppercase tracking-tight">🛂 Gate Check</h2>
                   <div className="flex items-center gap-2">
                     {!gateSkipped && <span className="hidden sm:inline text-[9px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest">Services are added during the visit</span>}
                     <button type="button" onClick={() => setGateSkipped(s => !s)}
                       className="shrink-0 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-zinc-700 text-[9px] font-black uppercase tracking-widest text-slate-400 hover:border-seafoam hover:text-seafoam transition-all">
                       {gateSkipped ? 'Do gate check' : 'Skip for now'}
                     </button>
                   </div>
                </div>
                {gateSkipped ? (
                  <p className="text-[10px] font-bold text-slate-400 dark:text-zinc-500">
                    Skipped at registration — the gate check still runs as the first step of the visit workflow (mandatory there).
                  </p>
                ) : (
                  <GateCheckForm flat formKey={gateFormKey} data={gateData} setData={patch => setGateData((d: any) => mergeGatePatch(d, patch))} petId={selectedPetId} pet={pets.find((p: any) => String(p.id) === String(selectedPetId))} />
                )}
             </div>
           )}

           {/* Date & Time — moved into the main column (was the right rail);
               replaces the old workflow card for vet visits. */}
           <div data-tour="appointment-scheduling" className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-zinc-800 pb-2">
                 <h2 className="text-sm font-black text-pine dark:text-zinc-100 uppercase tracking-tight shrink-0">Date &amp; Time</h2>
                 {/* The selection lives HERE — centred in the header — instead of
                     in a card of its own under the picker. It was the same date
                     and time shown twice on one screen. */}
                 {formData.apptDate && (
                   <p className={`flex-1 text-center text-[12px] font-black text-pine dark:text-zinc-100 truncate px-2 py-0.5 ${timeConfirmed ? '' : 'time-flash'}`}>
                     {new Date(formData.apptDate + 'T' + (formData.apptTime || '00:00')).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                     {formData.apptTime && <span className="text-seafoam"> · {formData.apptTime}</span>}
                   </p>
                 )}
                 <div className="flex items-center gap-2 shrink-0">
                   {/* A back-dated visit files its revenue on the earlier day, so
                       it says so. Without this the only difference between
                       "today" and "three weeks ago" is one small number in the
                       middle of the header. */}
                   {(() => {
                     if (!formData.apptDate) return null;
                     const today = localDay(new Date());
                     if (formData.apptDate >= today) return null;
                     const days = Math.round((new Date(today).getTime() - new Date(formData.apptDate).getTime()) / 86400000);
                     return (
                       <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 text-[9px] font-black uppercase tracking-widest">
                         ⏪ Back-dated — {days} day{days === 1 ? '' : 's'} ago
                       </span>
                     );
                   })()}
                   {isWalkIn && <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 text-[9px] font-black uppercase tracking-widest">🚶 Walk-in — arriving now</span>}
                   <button type="button"
                     onClick={() => { const n = new Date(); setFormData({ ...formData, apptDate: localDay(n), apptTime: n.toTimeString().slice(0, 5) }); setTimeConfirmed(true); }}
                     title="Set to today, right now"
                     className={`px-2.5 py-1 rounded-lg border border-seafoam/40 text-seafoam text-[9px] font-black uppercase tracking-widest hover:bg-seafoam hover:text-white transition-all ${timeConfirmed ? '' : 'time-flash'}`}>
                     ⏱ Now
                   </button>
                 </div>
              </div>
              <DateTimePicker
                layout="sideBySide"
                selectedDate={formData.apptDate ? new Date(formData.apptDate + 'T' + formData.apptTime) : new Date()}
                selectedTime={formData.apptTime}
                onDateTimeChange={(date) => {
                  const dateStr = localDay(date);
                  const timeStr = date.toTimeString().slice(0, 5);
                  // A different slot from the one shown un-confirms the time.
                  if (dateStr !== formData.apptDate || timeStr !== formData.apptTime) setTimeConfirmed(false);
                  setFormData({...formData, apptDate: dateStr, apptTime: timeStr});
                }}
                existingAppointments={appointments || []}
                staffMembers={availableStaff}
                // Recording a visit that already happened (Westlands Vets,
                // 2026-08-28). The DEFAULT is untouched — the form still opens
                // on today at the next half-hour — this only stops the calendar
                // refusing yesterday.
                allowPastDays={MAX_BACKDATE_DAYS}
              />
           </div>
        </div>

        <div className="lg:col-span-3 space-y-3">
           {/* Primary action, also at the TOP of the column — users kept missing
               the button buried below the estimate. */}
           {renderBookButton('w-full')}
           <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 shadow-sm space-y-3 sticky top-4">
              <div className="flex justify-between items-center">
                 <h2 className="text-sm font-black text-pine dark:text-zinc-100 uppercase">Scheduling</h2>
              </div>
              <div className="space-y-4">
                 {/* Lead Staff */}
                 <div className="space-y-1.5">
                   <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest px-1 flex items-center gap-2">
                     <UserIcon size={12} /> Lead Staff
                   </label>
                   {/* Just the picker. The chosen lead used to be echoed in a
                       card right below it AND again in the Team block — the
                       same person three times in one column. The select shows
                       the name and role; Team carries the LEAD badge. */}
                   <select
                     value={formData.leadStaffId ?? ''}
                     onChange={e => setFormData({ ...formData, leadStaffId: e.target.value ? Number(e.target.value) : null })}
                     className="w-full bg-white dark:bg-zinc-900 border-2 border-slate-200 dark:border-zinc-700 rounded-xl px-3 py-2.5 text-[11px] font-black text-pine dark:text-zinc-100 appearance-none outline-none focus:border-seafoam transition-colors"
                   >
                     <option value="">— Unassigned —</option>
                     {availableStaff.map(s => (
                       <option key={s.id} value={s.id}>{s.name} ({s.role})</option>
                     ))}
                   </select>
                 </div>
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 space-y-3">
                 {/* Date + Time summary */}
                 <div className="flex items-center gap-3 bg-slate-50 dark:bg-zinc-950 p-3 rounded-xl border border-slate-100 dark:border-zinc-800">
                    <div className="p-2 bg-seafoam/10 rounded-lg"><Calendar size={14} className="text-seafoam" /></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Scheduled</p>
                      <p className={`text-[11px] font-black text-pine dark:text-zinc-100 inline-block px-1.5 -mx-1.5 ${timeConfirmed ? '' : 'time-flash'}`}>{formData.apptDate} <span className="text-seafoam">@ {formData.apptTime}</span></p>
                    </div>
                 </div>
                 {/* Staff summary: lead + assigned */}
                 {(() => {
                   const leadStaff = availableStaff.find(s => s.id === formData.leadStaffId);
                   const allAssigned = selectedCategories.flatMap(sc =>
                     sc.services.flatMap(svc => {
                       const s = availableStaff.find(st => st.id === svc.assignedStaffId);
                       return s ? [s] : [];
                     })
                   );
                   const uniqueAssigned = allAssigned.filter((v, i, a) => a.findIndex(x => x.id === v.id) === i);
                   if (!leadStaff && uniqueAssigned.length === 0) return null;
                   return (
                     <div className="bg-slate-50 dark:bg-zinc-950 p-3 rounded-xl border border-slate-100 dark:border-zinc-800 space-y-2">
                       <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Team</p>
                       {leadStaff && (
                         <div className="flex items-center gap-2">
                           <div className="w-5 h-5 rounded-full bg-seafoam text-white flex items-center justify-center text-[8px] font-black shrink-0">{leadStaff.name.charAt(0)}</div>
                           <p className="text-[10px] font-black text-pine dark:text-zinc-100 flex-1 truncate">{leadStaff.name}</p>
                           <span className="text-[7px] font-black px-1.5 py-0.5 bg-seafoam text-white rounded uppercase shrink-0">Lead</span>
                         </div>
                       )}
                       {uniqueAssigned.filter(s => s.id !== formData.leadStaffId).map(s => (
                         <div key={s.id} className="flex items-center gap-2">
                           <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-zinc-700 text-slate-600 dark:text-zinc-300 flex items-center justify-center text-[8px] font-black shrink-0">{s.name.charAt(0)}</div>
                           <p className="text-[10px] font-black text-pine dark:text-zinc-100 flex-1 truncate">{s.name}</p>
                           <span className="text-[7px] font-black px-1.5 py-0.5 bg-seafoam/10 text-seafoam rounded uppercase shrink-0">{s.role}</span>
                         </div>
                       ))}
                     </div>
                   );
                 })()}
                 <div data-tour="appointment-estimate" className="flex justify-between items-center bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-xl border border-emerald-100 dark:border-emerald-800/30">
                    <div>
                       <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1">Estimated Bill</p>
                       <h3 className="text-xl font-black font-mono text-emerald-600 tracking-tighter">{currency} {totalCost.toLocaleString()}</h3>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      </div>

      {/* Fixed action bar — mirrors the wizard footer: "Start now" switch on
          the left, a compact solid Book button on the right. Pinned to the
          viewport bottom on every breakpoint (never scrolls away). The spacer
          keeps the last content clear of the bar. */}
      <div className="h-16" aria-hidden />
      <div
        style={barRect ? { left: barRect.left, width: barRect.width, right: 'auto' } : undefined}
        className="fixed bottom-0 inset-x-0 z-40 px-4 sm:px-6 py-2 sm:py-3 border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-[0_-4px_16px_rgba(0,0,0,0.10)]">
        <div className="flex items-center gap-2">
          {startNowToggle}
          <div className="flex-1" />
          <span className="text-[9px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest hidden sm:block">Estimate {currency} {totalCost.toLocaleString()}</span>
          <button data-tour="appointment-submit" onClick={() => handleFinalize(startNowPref)} disabled={!isFormValid || submitting}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest text-white bg-pine hover:bg-pine/90 disabled:opacity-30 transition-all active:scale-95">
            {submitting ? 'Creating…' : (startNowPref ? '▶ Book & Start Visit' : 'Book only')}
          </button>
        </div>
      </div>

      {/* Medication Selection Modal */}
      {showMedicationModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-zinc-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-950/30 rounded-xl">
                  <Pill className="text-purple-600 dark:text-purple-400" size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-black text-pine dark:text-zinc-100 uppercase">Add Medication</h2>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Select from inventory</p>
                </div>
              </div>
              <button
                onClick={handleCloseMedicationModal}
                className="p-2 text-slate-400 hover:text-pine transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-seafoam" size={16} />
                <input
                  type="text"
                  placeholder="Search medications..."
                  value={medicationSearchQuery}
                  onChange={(e) => setMedicationSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl pl-12 pr-6 py-3 text-pine dark:text-zinc-100 focus:ring-2 focus:ring-seafoam/10 outline-none font-bold text-sm shadow-inner"
                />
              </div>

              {/* Loading State */}
              {loadingMedications && (
                <div className="flex items-center justify-center py-12">
                  <LoadingSpinner message="Loading medications..." />
                </div>
              )}

              {/* Medications List */}
              {!loadingMedications && (
                <div className="space-y-2 max-h-96 overflow-y-auto custom-scrollbar">
                  {filteredMedications.length === 0 ? (
                    <div className="text-center py-12">
                      <AlertCircle className="mx-auto mb-4 text-slate-400" size={48} />
                      <p className="font-bold text-slate-400">No medications found</p>
                    </div>
                  ) : (
                    filteredMedications.map((med) => (
                      <button
                        key={med.id}
                        onClick={() => setSelectedMedicationId(med.id)}
                        className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                          selectedMedicationId === med.id
                            ? 'border-purple-500 bg-purple-50 dark:bg-purple-950/20'
                            : 'border-slate-200 dark:border-zinc-800 hover:border-purple-300 dark:hover:border-purple-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-pine dark:text-zinc-100 mb-1">{med.name}</p>
                            {/* Warn, never gate — shown on the row so a mismatch is
                                seen before picking, not discovered afterwards. */}
                            <SpeciesWarning
                              itemSpecies={(med as any).species}
                              petSpecies={selectedPet?.species}
                              itemName={med.name}
                              className="mb-1"
                            />
                            <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-zinc-400">
                              <span className="font-mono">{med.sku}</span>
                              <span className="px-2 py-0.5 bg-slate-100 dark:bg-zinc-800 rounded text-[10px] font-bold">
                                {med.category}
                              </span>
                              {/* Stock Status Badge */}
                              {med.status === 'LOW_STOCK' && (
                                <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 rounded text-[10px] font-bold uppercase">
                                  Low Stock
                                </span>
                              )}
                              {med.expiryDate && new Date(med.expiryDate) < new Date() && (
                                <span className="px-2 py-0.5 bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-400 rounded text-[10px] font-bold uppercase">
                                  Expired
                                </span>
                              )}
                              {med.expiryDate && new Date(med.expiryDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) && new Date(med.expiryDate) >= new Date() && (
                                <span className="px-2 py-0.5 bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-400 rounded text-[10px] font-bold uppercase">
                                  Expiring Soon
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p className={`text-sm font-bold ${med.status === 'LOW_STOCK' ? 'text-amber-600 dark:text-amber-400' : 'text-pine dark:text-zinc-100'}`}>
                              {med.quantity} {med.unit}
                            </p>
                            <p className="text-[10px] text-slate-400">Available</p>
                            {med.expiryDate && (
                              <p className="text-[9px] text-slate-400 mt-1">
                                Exp: {new Date(med.expiryDate).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                        </div>
                        {selectedMedicationId === med.id && (
                          <div className="mt-3 pt-3 border-t border-purple-200 dark:border-purple-800">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                                  Quantity
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  max={med.quantity}
                                  value={medicationQuantity}
                                  onChange={(e) => setMedicationQuantity(parseInt(e.target.value) || 1)}
                                  onClick={(e) => e.stopPropagation()}
                                  className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-sm font-bold text-pine dark:text-zinc-100 outline-none"
                                />
                              </div>
                              <div>
                                <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                                  Unit
                                </label>
                                <div className="bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm font-bold text-pine dark:text-zinc-100">
                                  {med.unit}
                                </div>
                              </div>
                            </div>
                            <div className="mt-3">
                              <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                                Notes (Optional)
                              </label>
                              <input
                                type="text"
                                placeholder="e.g., Administer after meal"
                                value={medicationNotes}
                                onChange={(e) => setMedicationNotes(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                                className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-sm text-pine dark:text-zinc-100 outline-none"
                              />
                            </div>
                          </div>
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-slate-200 dark:border-zinc-800 space-y-3">
              {/* Error Message */}
              {medicationError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-xl">
                  <AlertCircle className="text-red-600 dark:text-red-400 shrink-0" size={16} />
                  <p className="text-sm font-bold text-red-700 dark:text-red-400">{medicationError}</p>
                </div>
              )}

              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={handleCloseMedicationModal}
                className="px-6 py-2.5 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddMedication}
                disabled={!selectedMedicationId}
                className="px-6 py-2.5 bg-purple-600 text-white rounded-xl font-bold text-[10px] uppercase tracking-widest shadow-lg hover:bg-purple-700 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Add Medication
              </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Walk-in Client Modal */}
      {showWalkInModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-gradient-to-r from-seafoam to-cyan p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-xl">
                    <UserPlus className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-white uppercase">New Client</h2>
                    <p className="text-white/80 text-xs font-bold uppercase tracking-widest mt-1">Quick Registration</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowWalkInModal(false)}
                  className="p-2 text-white/80 hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Client Information */}
              <div className="space-y-4">
                <h3 className="text-sm font-black text-pine dark:text-zinc-100 uppercase tracking-tight flex items-center gap-2">
                  <UserIcon size={16} className="text-seafoam" />
                  Client Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                      First Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="John"
                      value={walkInClientData.firstName}
                      onChange={(e) => setWalkInClientData({ ...walkInClientData, firstName: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-sm font-bold text-pine dark:text-zinc-100 outline-none focus:ring-2 focus:ring-seafoam/20"
                    />
                  </div>
                  <div>
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                      Surname <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Doe"
                      value={walkInClientData.surname}
                      onChange={(e) => setWalkInClientData({ ...walkInClientData, surname: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-sm font-bold text-pine dark:text-zinc-100 outline-none focus:ring-2 focus:ring-seafoam/20"
                    />
                  </div>
                  <div>
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                      Second Name (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="Middle name"
                      value={walkInClientData.secondName}
                      onChange={(e) => setWalkInClientData({ ...walkInClientData, secondName: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-sm text-pine dark:text-zinc-100 outline-none focus:ring-2 focus:ring-seafoam/20"
                    />
                  </div>
                  <div>
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                      Phone Number <span className="text-red-500">*</span>
                    </label>
                    <PhoneInput
                      countryCode={walkInClientData.countryCode}
                      dialCode={walkInClientData.dialCode}
                      phone={walkInClientData.phone}
                      onChange={(v) => setWalkInClientData({ ...walkInClientData, countryCode: v.countryCode, dialCode: v.dialCode, phone: v.phone })}
                    />
                  </div>
                  <div>
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                      Email (Optional)
                    </label>
                    <input
                      type="email"
                      placeholder="john@example.com"
                      value={walkInClientData.email}
                      onChange={(e) => setWalkInClientData({ ...walkInClientData, email: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-sm text-pine dark:text-zinc-100 outline-none focus:ring-2 focus:ring-seafoam/20"
                    />
                  </div>
                  <div>
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                      Address (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="123 Main St"
                      value={walkInClientData.address}
                      onChange={(e) => setWalkInClientData({ ...walkInClientData, address: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-sm text-pine dark:text-zinc-100 outline-none focus:ring-2 focus:ring-seafoam/20"
                    />
                  </div>
                </div>
              </div>

              {/* Pet Information */}
              <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-zinc-800">
                <h3 className="text-sm font-black text-pine dark:text-zinc-100 uppercase tracking-tight flex items-center gap-2">
                  <PawPrint size={16} className="text-cyan" />
                  Pet Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                      Pet Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Max"
                      value={walkInPetData.name}
                      onChange={(e) => setWalkInPetData({ ...walkInPetData, name: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-sm font-bold text-pine dark:text-zinc-100 outline-none focus:ring-2 focus:ring-cyan/20"
                    />
                  </div>
                  <div>
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                      Species <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={walkInPetData.species}
                      onChange={(e) => setWalkInPetData({ ...walkInPetData, species: e.target.value, breed: '' })}
                      className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-sm font-bold text-pine dark:text-zinc-100 outline-none focus:ring-2 focus:ring-cyan/20 cursor-pointer"
                    >
                      {walkInSpeciesOptions.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                      Breed <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={walkInPetData.breed}
                      onChange={(e) => setWalkInPetData({ ...walkInPetData, breed: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-sm font-bold text-pine dark:text-zinc-100 outline-none focus:ring-2 focus:ring-cyan/20 cursor-pointer"
                    >
                      <option value="">Select breed…</option>
                      {walkInBreedOptions.map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                      Gender <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={walkInPetData.gender}
                      onChange={(e) => setWalkInPetData({ ...walkInPetData, gender: e.target.value as 'Male' | 'Female' })}
                      className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-sm font-bold text-pine dark:text-zinc-100 outline-none focus:ring-2 focus:ring-cyan/20 cursor-pointer"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                      Date of Birth (Optional)
                    </label>
                    <input
                      type="date"
                      value={walkInPetData.dob}
                      onChange={(e) => setWalkInPetData({ ...walkInPetData, dob: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-sm text-pine dark:text-zinc-100 outline-none focus:ring-2 focus:ring-cyan/20"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowWalkInModal(false)}
                disabled={isCreatingWalkIn}
                className="px-6 py-3 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateWalkInClient}
                disabled={isCreatingWalkIn || !walkInClientData.firstName || !walkInClientData.surname || !walkInClientData.phone || !walkInPetData.name || !walkInPetData.breed}
                className="px-6 py-3 bg-gradient-to-r from-seafoam to-cyan text-white rounded-xl font-bold text-[10px] uppercase tracking-widest shadow-lg hover:shadow-xl active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isCreatingWalkIn ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Check size={16} />
                    Create & Continue
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NewVisitView;
