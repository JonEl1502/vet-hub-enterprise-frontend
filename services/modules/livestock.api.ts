/**
 * VetHubCore Livestock API — farms, herds/flocks, crop plots, feeding, produce.
 * Backed by migration 109; the whole module is gated on `livestock:farms`.
 */
import { get, post, put, patch, del } from '../api/client';
import { ApiResponse } from '../api/types';

export type FarmType = 'LIVESTOCK' | 'CROP' | 'MIXED';
export type Frequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';

export interface Farm {
  id: string;
  ownerClientId: string;
  ownerClientName: string | null;
  linkedClinicId: string | null;
  linkedClinicName: string | null;
  linkedVetUserId: string | null;
  linkedClinicAt?: string | null;
  ownerClientPhone?: string | null;
  name: string;
  farmType: FarmType;
  county: string | null;
  location: string | null;
  sizeAcres: number | null;
  notes: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  animalGroupCount?: number;
  cropPlotCount?: number;
  headCount?: number;
}

export interface AnimalGroup {
  id: string;
  farmId: string;
  farmName: string | null;
  name: string;
  species: string;
  breed: string | null;
  headCount: number;
  purpose: string | null;
  housing: string | null;
  notes: string | null;
  isActive: boolean;
}

export interface CropPlot {
  id: string;
  farmId: string;
  farmName: string | null;
  name: string;
  crop: string;
  sizeAcres: number | null;
  plantedOn: string | null;
  expectedHarvestOn: string | null;
  notes: string | null;
  isActive: boolean;
}

export interface FeedingPlan {
  id: string;
  farmId: string;
  farmName: string | null;
  animalGroupId: string | null;
  animalGroupName: string | null;
  name: string;
  feedType: string | null;
  quantityKg: number | null;
  frequency: Frequency;
  timesPerDay: number;
  startsOn: string | null;
  endsOn: string | null;
  notes: string | null;
  isActive: boolean;
  lastFedAt: string | null;
  /** Rations logged since local midnight — a DAILY plan owes `timesPerDay`. */
  fedToday: number;
  /**
   * Named feeding slots (migration 161), sorted by time. Empty on every plan
   * that never defined any — the card falls back to the ration count.
   * `timesPerDay` is derived from this server-side, so don't send both.
   */
  windows: FeedingWindow[];
  /** Today's per-slot state. Null when the plan has no windows. */
  today: FeedingDayStatus | null;
}

export interface FeedingWindow {
  key: string;
  label: string;
  /** "HH:MM", 24-hour. */
  at: string;
}

export interface FeedingWindowStatus extends FeedingWindow {
  fed: boolean;
  fedAt: string | null;
  /** Unfilled AND its time has passed — the only state worth a red badge. */
  due: boolean;
}

export interface FeedingDayStatus {
  windows: FeedingWindowStatus[];
  fedCount: number;
  /** Past-due, unfilled slots. Empty while rations are merely still to come. */
  dueWindows: FeedingWindowStatus[];
}

export interface FeedingLog {
  id: string;
  feedingPlanId: string;
  fedAt: string;
  /** Which slot this ration filled (161). Null = unattributed / no slots. */
  windowKey: string | null;
  quantityKg: number | null;
  fedByUserId: string | null;
  notes: string | null;
}

export interface ProduceSchedule {
  id: string;
  farmId: string;
  farmName: string | null;
  animalGroupId: string | null;
  animalGroupName: string | null;
  cropPlotId: string | null;
  cropPlotName: string | null;
  produce: string;
  unit: string;
  expectedQty: number | null;
  frequency: Frequency;
  nextDueOn: string | null;
  notes: string | null;
  isActive: boolean;
}

export interface ProduceRecord {
  id: string;
  produceScheduleId: string | null;
  farmId: string;
  recordedOn: string;
  quantity: number;
  unit: string;
  notes: string | null;
}


/** Candidate for a farm's linked vet — either clinic staff or an independent. */
export interface VetOfficer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  kind: 'CLINIC_VET' | 'INDEPENDENT';
  detail: string;
}


export type VisitUrgency = 'ROUTINE' | 'SOON' | 'URGENT';
export type VisitRequestStatus = 'REQUESTED' | 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';

/**
 * 299 — a farm VISIT: the attendance, not the call-out request above.
 *
 * ⚠️ `recordKind` is always 'FARM' and is meant to be RENDERED, not merely
 * carried. User, 2026-09-14: *"the record must still show its for farm not
 * clinic."* A vet with both lists open needs every row to say which one it is.
 */
export interface FarmVisit {
  id: string;
  recordKind: 'FARM';
  farmId: string;
  farmName: string | null;
  farmLocation: string | null;
  ownerName: string | null;
  ownerPhone: string | null;
  clinicId: string | null;
  visitRequestId: string | null;
  vetUserId: string | null;
  vetName: string | null;
  animalGroupId: string | null;
  animalGroupName: string | null;
  animalGroupSpecies: string | null;
  farmAnimalId: string | null;
  farmAnimalName: string | null;
  /** One line for the list: the animal, the herd, or "The whole farm". */
  subject: string;
  seenCount: number | null;
  /** SCHEDULED | IN_PROGRESS | COMPLETED | CANCELLED */
  status: string;
  /** ROUTINE | FOLLOW_UP | EMERGENCY | VACCINATION | AI | HERD_HEALTH | OTHER */
  kind: string;
  scheduledAt: string;
  startedAt: string | null;
  completedAt: string | null;
  reason: string | null;
  findings: string | null;
  diagnosis: string | null;
  plan: string | null;
  notes: string | null;
  totalCost: number;
  currency: string;
  isPaid: boolean;
  travelKm: number | null;
  treatmentCount: number;
  createdAt: string;
}

export interface FarmVisitDetail extends FarmVisit {
  treatments: Array<{
    id: string; kind: string; product: string; dose: string | null;
    route: string | null; treatedOn: string; treatedCount: number | null;
    withdrawalMilkDays: number | null; withdrawalMeatDays: number | null;
    milkSafeOn: string | null; meatSafeOn: string | null;
  }>;
}

export interface FarmVisitInput {
  farmId: string;
  scheduledAt?: string;
  kind?: string;
  reason?: string | null;
  status?: string;
  animalGroupId?: string | null;
  farmAnimalId?: string | null;
  visitRequestId?: string | null;
  seenCount?: number | null;
  vetUserId?: string | null;
  vetName?: string | null;
  findings?: string | null;
  diagnosis?: string | null;
  plan?: string | null;
  notes?: string | null;
  totalCost?: number;
  currency?: string;
  isPaid?: boolean;
  travelKm?: number | null;
}

export interface FarmVisitRequest {
  id: string;
  farmId: string;
  farmName: string | null;
  farmLocation: string | null;
  animalGroupName: string | null;
  animalGroupSpecies: string | null;
  headCount: number | null;
  reason: string;
  urgency: VisitUrgency;
  preferredDate: string | null;
  status: VisitRequestStatus;
  scheduledFor: string | null;
  clinicNotes: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface LivestockAlerts {
  feedingOverdue: Array<{
    id: string; name: string; farmId: string; farmName: string | null;
    animalGroupName: string | null; quantityKg: number | null;
    cadence: string;
    /** DAILY only — how many rations the plan owes per day. */
    timesPerDay: number | null;
    fedToday: number;
    remaining: number;
    /** Fed at least once today but still owed more. */
    partial: boolean;
    lastFedAt: string | null;
  }>;
  produceDue: ProduceSchedule[];
  total: number;
}

export interface LivestockDashboard {
  farms: number;
  animalGroups: number;
  totalHead: number;
  cropPlots: number;
  activeFeedingPlans: number;
  produceDue: ProduceSchedule[];
  recentProduce: ProduceRecord[];
}

const BASE = '/livestock';
const qs = (params: Record<string, any>) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.set(k, String(v)); });
  const s = p.toString();
  return s ? `?${s}` : '';
};

export interface ClinicFarmReminder {
  id: string; farmId: string; farmAnimalId: string | null; animalName: string | null;
  farmName: string | null; ownerName: string | null;
  kind: string; title: string; notes: string | null; dueOn: string; status: string; source: 'SYSTEM' | 'CLINIC';
}

export const livestockAPI = {
  /** Upcoming due / dry-off dates on farms linked to this clinic, and advice it has left. */
  listFarmReminders: (): Promise<ApiResponse<{ reminders: ClinicFarmReminder[] }>> =>
    get(`${BASE}/farm-reminders`, { cache: false, silent: true } as any),
  /** The vet records what they gave during a farm visit (lands on the farmer's Medical record too). */
  addVisitTreatment: (visitId: string, data: { product: string; kind?: string; dose?: string; route?: string; withdrawalMeatDays?: number | null; withdrawalMilkDays?: number | null; reason?: string }): Promise<ApiResponse<{ visit: FarmVisitDetail }>> =>
    post(`${BASE}/farm-visits/${visitId}/treatments`, data),
  /** Leave advice or a follow-up for the farmer. */
  addFarmReminder: (data: { farmId: string; farmAnimalId?: string; title: string; notes?: string; dueOn?: string }): Promise<ApiResponse<{ reminder: ClinicFarmReminder }>> =>
    post(`${BASE}/farm-reminders`, data),
  setFarmReminderStatus: (id: string, status: 'DONE' | 'DISMISSED'): Promise<ApiResponse<{ ok: boolean }>> =>
    patch(`${BASE}/farm-reminders/${id}`, { status }),

  dashboard: (): Promise<ApiResponse<LivestockDashboard>> =>
    get(`${BASE}/dashboard`, { cache: false }),

  /** Clinic vets + independent vets (county officers) for the farm linkage picker. */
  listVetOfficers: (): Promise<ApiResponse<{ officers: VetOfficer[] }>> =>
    get(`${BASE}/vet-officers`, { cache: false }),

  /** Derived feeding-overdue + produce-due — never a stored flag. */
  alerts: (): Promise<ApiResponse<LivestockAlerts>> =>
    get(`${BASE}/alerts`, { cache: false }),

  listVisitRequests: (status?: string): Promise<ApiResponse<{ requests: FarmVisitRequest[] }>> =>
    get(`${BASE}/visit-requests${qs({ status })}`, { cache: false }),
  updateVisitRequest: (id: string, data: { status?: VisitRequestStatus; scheduledFor?: string | null; clinicNotes?: string | null }): Promise<ApiResponse<{ request: FarmVisitRequest }>> =>
    put(`${BASE}/visit-requests/${id}`, data, { showError: true }),

  // ── Farms ────────────────────────────────────────────────────────────────
  // `clientId` narrows to one client's farms — the Farm tab on a client
  // profile. It narrows the clinic scope, never widens it.
  listFarms: (opts: { search?: string; includeInactive?: boolean; clientId?: string } = {}): Promise<ApiResponse<{ farms: Farm[] }>> =>
    get(`${BASE}/farms${qs(opts)}`, { cache: false }),
  listConnections: (): Promise<ApiResponse<{ farms: Farm[] }>> =>
    get(`${BASE}/farms/connections`, { cache: false }),
  getFarm: (id: string): Promise<ApiResponse<{ farm: Farm }>> =>
    get(`${BASE}/farms/${id}`, { cache: false }),
  createFarm: (data: Partial<Farm> & { name: string; ownerClientId: string }): Promise<ApiResponse<{ farm: Farm }>> =>
    post(`${BASE}/farms`, data, { showError: true }),
  updateFarm: (id: string, data: Partial<Farm>): Promise<ApiResponse<{ farm: Farm }>> =>
    put(`${BASE}/farms/${id}`, data, { showError: true }),
  deleteFarm: (id: string): Promise<ApiResponse<{ ok: boolean }>> =>
    del(`${BASE}/farms/${id}`, { showError: true }),

  // ── Herds & flocks ───────────────────────────────────────────────────────
  listAnimalGroups: (farmId?: string): Promise<ApiResponse<{ groups: AnimalGroup[] }>> =>
    get(`${BASE}/animal-groups${qs({ farmId })}`, { cache: false }),
  createAnimalGroup: (data: Partial<AnimalGroup> & { name: string; farmId: string }): Promise<ApiResponse<{ group: AnimalGroup }>> =>
    post(`${BASE}/animal-groups`, data, { showError: true }),
  updateAnimalGroup: (id: string, data: Partial<AnimalGroup>): Promise<ApiResponse<{ group: AnimalGroup }>> =>
    put(`${BASE}/animal-groups/${id}`, data, { showError: true }),
  deleteAnimalGroup: (id: string): Promise<ApiResponse<{ ok: boolean }>> =>
    del(`${BASE}/animal-groups/${id}`, { showError: true }),

  // ── Crop plots ───────────────────────────────────────────────────────────
  listCropPlots: (farmId?: string): Promise<ApiResponse<{ plots: CropPlot[] }>> =>
    get(`${BASE}/crop-plots${qs({ farmId })}`, { cache: false }),
  createCropPlot: (data: Partial<CropPlot> & { name: string; crop: string; farmId: string }): Promise<ApiResponse<{ plot: CropPlot }>> =>
    post(`${BASE}/crop-plots`, data, { showError: true }),
  updateCropPlot: (id: string, data: Partial<CropPlot>): Promise<ApiResponse<{ plot: CropPlot }>> =>
    put(`${BASE}/crop-plots/${id}`, data, { showError: true }),
  deleteCropPlot: (id: string): Promise<ApiResponse<{ ok: boolean }>> =>
    del(`${BASE}/crop-plots/${id}`, { showError: true }),

  // ── Feeding ──────────────────────────────────────────────────────────────
  listFeedingPlans: (farmId?: string): Promise<ApiResponse<{ plans: FeedingPlan[] }>> =>
    get(`${BASE}/feeding-plans${qs({ farmId })}`, { cache: false }),
  createFeedingPlan: (data: Partial<FeedingPlan> & { name: string; farmId: string }): Promise<ApiResponse<{ plan: FeedingPlan }>> =>
    post(`${BASE}/feeding-plans`, data, { showError: true }),
  updateFeedingPlan: (id: string, data: Partial<FeedingPlan>): Promise<ApiResponse<{ plan: FeedingPlan }>> =>
    put(`${BASE}/feeding-plans/${id}`, data, { showError: true }),
  deleteFeedingPlan: (id: string): Promise<ApiResponse<{ ok: boolean }>> =>
    del(`${BASE}/feeding-plans/${id}`, { showError: true }),
  listFeedingLogs: (planId: string): Promise<ApiResponse<{ logs: FeedingLog[] }>> =>
    get(`${BASE}/feeding-plans/${planId}/logs`, { cache: false }),
  /** Omit quantityKg to default to the plan's own ration — the one-tap case. */
  /**
   * `windowKey` is optional even on a plan WITH slots — the server resolves the
   * slot at write time (last past-due unfilled one), so one-tap logging keeps
   * working without a picker. Pass it to log a specific slot deliberately.
   */
  logFeeding: (planId: string, data: { quantityKg?: number; fedAt?: string; notes?: string; windowKey?: string } = {}): Promise<ApiResponse<{ log: FeedingLog }>> =>
    post(`${BASE}/feeding-plans/${planId}/logs`, data, { showError: true }),

  // ── Farm visits (299) ────────────────────────────────────────────────────
  listFarmVisits: (opts: { status?: string; farmId?: string; from?: string; to?: string; limit?: number } = {}): Promise<ApiResponse<{ visits: FarmVisit[] }>> =>
    get(`${BASE}/farm-visits${qs(opts)}`, { cache: false }),
  getFarmVisit: (id: string): Promise<ApiResponse<{ visit: FarmVisitDetail }>> =>
    get(`${BASE}/farm-visits/${id}`, { cache: false }),
  createFarmVisit: (data: FarmVisitInput): Promise<ApiResponse<{ visit: FarmVisit }>> =>
    post(`${BASE}/farm-visits`, data, { showError: true }),
  updateFarmVisit: (id: string, data: Partial<FarmVisitInput>): Promise<ApiResponse<{ visit: FarmVisit }>> =>
    put(`${BASE}/farm-visits/${id}`, data, { showError: true }),

  // ── Produce ──────────────────────────────────────────────────────────────
  listProduceSchedules: (farmId?: string): Promise<ApiResponse<{ schedules: ProduceSchedule[] }>> =>
    get(`${BASE}/produce-schedules${qs({ farmId })}`, { cache: false }),
  createProduceSchedule: (data: Partial<ProduceSchedule> & { produce: string; farmId: string }): Promise<ApiResponse<{ schedule: ProduceSchedule }>> =>
    post(`${BASE}/produce-schedules`, data, { showError: true }),
  updateProduceSchedule: (id: string, data: Partial<ProduceSchedule>): Promise<ApiResponse<{ schedule: ProduceSchedule }>> =>
    put(`${BASE}/produce-schedules/${id}`, data, { showError: true }),
  deleteProduceSchedule: (id: string): Promise<ApiResponse<{ ok: boolean }>> =>
    del(`${BASE}/produce-schedules/${id}`, { showError: true }),
  listProduceRecords: (opts: { farmId?: string; scheduleId?: string; limit?: number } = {}): Promise<ApiResponse<{ records: ProduceRecord[] }>> =>
    get(`${BASE}/produce-records${qs(opts)}`, { cache: false }),
  recordProduce: (data: { farmId: string; produceScheduleId?: string; quantity: number; unit?: string; recordedOn?: string; notes?: string }): Promise<ApiResponse<{ record: ProduceRecord }>> =>
    post(`${BASE}/produce-records`, data, { showError: true }),
};
