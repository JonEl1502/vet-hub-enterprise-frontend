/**
 * Pet-Owner Portal API Module
 *
 * Client-facing surface. Public discovery/auth endpoints plus ownership-scoped
 * /me/* data. The 'silent' option is used on polling/lookup calls so they don't
 * spam error toasts.
 */

import { get, post, put, patch, del } from '../api/client';
import { ENDPOINTS } from '../api/config';
import { RequestOptions, ApiResponse } from '../api/types';

export interface PortalClinic {
  id: string;
  name: string;
  logo: string | null;
  subdomain: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  slogan: string | null;
  currency: string | null;
  countryCode: string | null;
  region: string | null;
  rating: number;
  latitude: number | null;
  longitude: number | null;
  specialties: string[];
  distanceKm?: number;
}

export interface PortalPet {
  id: string;
  clinicId: string;
  ownerId: string;
  name: string;
  species: string;
  breed: string | null;
  gender: string | null;
  dob: string;
  weightValue: number | null;
  weightUnit: string;
  avatarUrl: string | null;
  color: string | null;
  isNeutered: boolean | null;
  isAlive: boolean;
  rfidChipNumber: string | null;
  clinic: { id: string; name: string; logo: string | null } | null;
}

export interface PortalAppointment {
  id: string;
  // True for portal BOOKINGS still awaiting the clinic (id 'booking-<n>').
  isBookingRequest?: boolean;
  clinicId: string;
  petId: string;
  clientId: string;
  scheduledAt: string;
  totalCost: number;
  isPaid: boolean;
  status: string;
  isHouseCall: boolean;
  pet: { id: string; name: string; species: string; avatarUrl: string | null } | null;
  clinic: { id: string; name: string; logo: string | null } | null;
  tasks: Array<{ name: string; category: string; price: number; status: string }>;
}

export interface PortalMessage {
  id: string;
  clientId: string;
  petId: string | null;
  fromOwner: boolean;
  subject: string | null;
  body: string;
  isRead: boolean;
  sentAt: string;
  channel: string;
  clinicId: string | null;
  clinicName: string | null;
}

export interface PortalInvoice {
  appointmentId: string;
  clinicId: string;
  clientId: string;
  petName: string | null;
  scheduledAt: string;
  amount: number;
  currency: string;
  isPaid: boolean;
  status: string;
  clinic: { id: string; name: string; logo: string | null } | null;
}

export interface PortalMyClinic {
  clientId: string;
  clinic: PortalClinic;
}

export interface PortalVisitDetail extends PortalAppointment {
  paymentMethod: string | null;
  isWalkIn: boolean;
  encounterType: string;
  visitType: string | null;
  currency: string;
  clinicPhone: string | null;
  attendingName: string | null;
  tasks: Array<{ id: string; name: string; category: string; price: number; status: string }>;
  events: Array<{ id: string; at: string; label: string; kind: string }>;
}

// A visit rating is write-once: once `rated` is true it is tallied and final.
export interface VisitRating {
  rated: boolean;
  facets: { vet?: number; staff?: number; service?: number; clinic?: number; overall?: number };
  comment: string | null;
  ratedAt: string | null;
}

export interface PortalReminder {
  id: string;
  clinicId: string;
  petId: string | null;
  serviceType: string;
  title: string | null;
  notes: string | null;
  dueAt: string;
  status: 'PENDING' | 'DONE' | 'DISMISSED';
  completedAt: string | null;
  pet: { id: string; name: string; species: string; avatarUrl: string | null } | null;
  clinicName: string | null;
  bookedAppointment: { id: string; scheduledAt: string; status: string } | null;
}

export interface PortalMemory {
  id: string;
  petId: string;
  kind: 'IMAGE' | 'VIDEO';
  url: string;
  caption: string | null;
  takenAt: string | null;
  createdAt: string;
}

export interface PortalPetTransfer {
  id: string;
  petId: string;
  fromClinicId: string;
  toClinicId: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED';
  recordShareStatus: 'NONE' | 'REQUESTED' | 'APPROVED' | 'DECLINED';
  note: string | null;
  createdAt: string;
  decidedAt: string | null;
  fromClinic?: { id: string; name: string };
  toClinic?: { id: string; name: string };
}

export interface PortalMemoriesResult {
  memories: PortalMemory[];
  limit: number;
  used: number;
  canAdd: boolean;
  storageReady: boolean;
}


// ---- livestock (VetHubCore Livestock) ----------------------------------
// One portal identity covers pets AND farms — see components/client/usePortalMode.

export interface PortalFarmVisitRequest {
  id: string; reason: string; urgency: 'ROUTINE' | 'SOON' | 'URGENT';
  status: 'REQUESTED' | 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  preferredDate: string | null; scheduledFor: string | null;
  clinicNotes: string | null; createdAt: string;
}

export interface PortalHoldings {
  petCount: number;
  farmCount: number;
  hasPets: boolean;
  hasFarms: boolean;
  /**
   * 231 — farm mode is the Farmer rung (tier 2+), so holding a farm is no
   * longer enough to enter it. `hasFarms` without this is an upgrade prompt;
   * this without `hasFarms` is an invitation to add one. Neither is an error.
   */
  canUseFarmMode: boolean;
  /**
   * 262 — farm mode is sold at TWO levels, and the UI needs to know which.
   *   'BASIC' — the FREE record book on the Free rung. Herds, money, produce.
   *   'FULL'  — the paid Farmer product. Feeding plans, crops, the vet link.
   *   'NONE'  — no farm anything.
   */
  farmTier: 'NONE' | 'BASIC' | 'FULL';
  /** They threw the "I keep livestock" switch — even if they have no farm yet. */
  optedIn: boolean;
  /** Farms this plan covers. 0 = unlimited. */
  farmLimit: number;
  /** Herds the plan covers. 0 = unlimited. 3 on the free tier. */
  groupLimit: number;
  planName: string | null;
  planTier: number | null;
  /**
   * 290 — THE TWO SIDES OF ONE ACCOUNT.
   *
   * `active` is what the account HAS (a side holding records is active whether
   * or not it was ever explicitly switched on); `optedIn` is what it CHOSE.
   * Settings needs both — it may only switch OFF a side that holds nothing, and
   * must not offer to "activate" one already in use.
   */
  sides?: {
    pets: { active: boolean; optedIn: boolean; count: number; available: boolean };
    farm: { active: boolean; optedIn: boolean; count: number; available: boolean };
  };
  /** Which side this account OPENS on — stored on the account, so it survives
   *  a new device and a fresh login. */
  defaultSide?: 'PETS' | 'FARM';
  /** True only when the answer isn't already settled: nothing chosen yet AND
   *  either both sides are live or neither is. One live side is not a question. */
  needsSideChoice?: boolean;
  suggestedMode: 'PETS' | 'FARM';
}

// ── 262: the FREE farm record book ─────────────────────────────────────────

export const LEDGER_CATEGORIES = {
  EXPENSE: [
    { key: 'FEED', label: 'Feed', unit: 'KG' },
    { key: 'MEDICATION', label: 'Medication', unit: 'DOSE' },
    { key: 'PEST_CONTROL', label: 'Pest control', unit: 'PC' },
    { key: 'LABOUR', label: 'Labour', unit: '' },
    { key: 'TRANSPORT', label: 'Transport', unit: '' },
    { key: 'OTHER_EXPENSE', label: 'Other cost', unit: '' },
    { key: 'LOSS', label: 'Loss', unit: 'HEAD' },
  ],
  INCOME: [
    { key: 'MILK_SALE', label: 'Milk sold', unit: 'L' },
    { key: 'EGG_SALE', label: 'Eggs sold', unit: 'TRAY' },
    { key: 'LIVESTOCK_SALE', label: 'Animals sold', unit: 'HEAD' },
    { key: 'PRODUCE_SALE', label: 'Other produce', unit: 'KG' },
    { key: 'OTHER_INCOME', label: 'Other income', unit: '' },
  ],
} as const;

/** Categories that take a vendor — the agrovet the farmer bought from. */
export const VENDOR_CATEGORIES = ['FEED', 'MEDICATION', 'PEST_CONTROL'];

export interface PortalLedgerEntry {
  id: string;
  farmId: string;
  animalGroupId: string | null;
  animalGroupName: string | null;
  farmAnimalId?: string | null;
  farmAnimalName?: string | null;
  entryDate: string;
  /** "HH:MM" wall-clock on the farm, or null when it was back-recorded (263). */
  entryTime: string | null;
  direction: 'INCOME' | 'EXPENSE';
  category: string;
  item: string;
  quantity: number | null;
  unit: string | null;
  amount: number;
  currency: string;
  vendorName: string | null;
  vendorSupplierId: string | null;
  vendorSupplierName: string | null;
  notes: string | null;
  createdAt: string;
}

/** A contact the farmer has ACTUALLY dealt with — not a directory listing. */
export interface FarmContact {
  kind: 'CLINIC' | 'AGROVET';
  id?: string;
  name: string;
  supplierId?: string | null;
  /** An agrovet VetHub knows. False means the farmer simply typed the name. */
  onVetHub?: boolean;
  phone: string | null;
  email: string | null;
  address: string | null;
  category?: string | null;
  /** Agrovets only: how many purchases, and what they came to. */
  times?: number;
  spent?: number;
  lastAt?: string | null;
  /** Clinics only. */
  linked?: boolean;
}

/** A treatment, recorded at the scope it actually happened (266). */
export interface FarmTreatment {
  id: string;
  farmId: string;
  scope: 'FARM' | 'GROUP' | 'ANIMAL';
  animalGroupId: string | null;
  animalGroupName: string | null;
  farmAnimalId: string | null;
  farmAnimalName: string | null;
  /** How many head this covered — 900 birds, or 1 cow. */
  treatedCount: number | null;
  treatedOn: string;
  treatedAt: string | null;
  kind: string;
  product: string;
  batchNo: string | null;
  dose: string | null;
  route: string | null;
  reason: string | null;
  administeredBy: string;
  administeredName: string | null;
  withdrawalMeatDays: number | null;
  withdrawalMilkDays: number | null;
  /** ⚠️ DERIVED server-side. Never sent from the client. */
  meatSafeOn: string | null;
  milkSafeOn: string | null;
  /** Precomputed so a list never disagrees with itself across midnight. */
  meatHeld: boolean;
  milkHeld: boolean;
  notes: string | null;
  amount: number | null;
}

export const TREATMENT_KINDS = [
  { key: 'TREATMENT', label: 'Treatment' },
  { key: 'VACCINATION', label: 'Vaccination' },
  { key: 'DEWORMING', label: 'Deworming' },
  { key: 'PEST_CONTROL', label: 'Spray / dip' },
  { key: 'SUPPLEMENT', label: 'Supplement' },
  { key: 'AI', label: 'Insemination' },
  { key: 'OTHER', label: 'Other' },
];

export const TREATMENT_ROUTES = [
  { key: 'ORAL', label: 'By mouth' },
  { key: 'INJECTION_IM', label: 'Injection — muscle' },
  { key: 'INJECTION_SC', label: 'Injection — under skin' },
  { key: 'INJECTION_IV', label: 'Injection — vein' },
  { key: 'INTRAMAMMARY', label: 'Into the udder' },
  { key: 'TOPICAL', label: 'On the skin' },
  { key: 'SPRAY', label: 'Spray' },
  { key: 'DIP', label: 'Dip' },
  { key: 'IN_WATER', label: 'In the water' },
  { key: 'IN_FEED', label: 'In the feed' },
  { key: 'OTHER', label: 'Other' },
];

export const ADMINISTERED_BY = [
  { key: 'OWNER', label: 'Myself' },
  { key: 'VET', label: 'A vet' },
  { key: 'PARAVET', label: 'A paravet' },
  { key: 'AGROVET', label: 'The agrovet' },
];


// ── Farm store (backend 316) ─────────────────────────────────────────────────
export type StockCategory = 'FEED' | 'FORAGE' | 'SALT' | 'MINERAL' | 'WATER' | 'CALF_MILK' | 'DRUG' | 'SUPPLY';
export type StockBaseUnit = 'KG' | 'L' | 'PCS';
/** A farmer's own unit for one item: `size` base units in one; offered for buying, feeding or both. */
export interface StockUnit { code: string; label: string; size: number; use: 'BUY' | 'DISPENSE' | 'BOTH' }
export interface FarmStockItem {
  id: string; farmId: string; name: string; category: StockCategory; baseUnit: StockBaseUnit;
  baleKg: number | null; units?: StockUnit[]; quantity: number; minThreshold: number; low: boolean; empty: boolean;
  /** Average cost of one base unit (per kg / L / piece); null until something priced was bought. */
  unitCost?: number | null;
  notes: string | null; updatedAt: string;
}
export interface FarmStockMovement {
  id: string; itemId: string; kind: 'PURCHASE' | 'USE' | 'ADJUST'; quantity: number;
  enteredQty: number | null; enteredUnit: string | null; farmAnimalId: string | null;
  animalGroupId: string | null; note: string | null; occurredAt: string;
  cost?: number | null;
}
/** One feeding, as the Feeding page lists it. */
export interface ProduceItem { id: string; name: string; kind: 'MILK' | 'EGGS' | 'OTHER'; unit: string; unitPrice: number; quantity: number; value: number }
export interface ProduceMove { id: string; itemId: string; itemName: string; unit: string; kind: 'PRODUCED' | 'SOLD' | 'LOST' | 'ADJUST'; quantity: number; unitPrice: number; amount: number; date: string; time: string | null; buyer: string | null; notes: string | null }

export interface PortalFeeding extends FarmStockMovement {
  itemName: string; category: string; baseUnit: string; whoName: string; who: 'ALL' | 'GROUP' | 'ANIMAL';
}

export interface FarmReminder {
  id: string; farmId: string; farmAnimalId: string | null; animalName: string | null;
  kind: 'DUE_SOON' | 'DRY_OFF' | 'LOW_STOCK' | 'ADVICE' | string;
  title: string; notes: string | null; dueOn: string; status: string;
  source: 'SYSTEM' | 'CLINIC'; fromClinic?: string | null;
}

export interface FarmMedical {
  tier: 'NONE' | 'BASIC' | 'FULL';
  linkedClinicId: string | null;
  treatments: PortalLedgerEntry[];
  /** The clinical records (266) — distinct from the money lines above. */
  clinical: FarmTreatment[];
  /** Still under withholding right now. Surfaced first: the vehicle is waiting. */
  withholding: FarmTreatment[];
  spentOnHealth: number;
  contacts: FarmContact[];
}

/** ⚠️ A farm animal is NOT a pet and must never be called one (user, 2026-08-29). */
export interface AnimalRepro {
  gestationDays: number | null;
  /** Days before calving a milking animal is dried off (null = not milked as a rule). */
  dryOffDays: number | null;
  pregnantSince: string | null; daysPregnant: number | null;
  dueOn: string | null; dueIsEstimate: boolean; daysToDue: number | null;
  /** When to stop milking, and when milking starts again (at calving). */
  dryOffOn: string | null; dryOffInDays: number | null; nextMilkingOn: string | null;
  daysInMilk: number | null; lactatingSince: string | null; driedOffOn: string | null;
  breedingMethod: 'NATURAL' | 'AI' | 'UNKNOWN' | null;
}
export interface AnimalSeries { qty30d: number; value30d: number; series: { d: string; v: number }[] }
export interface AnimalSummary {
  money?: {
    spent30d: number; earned30d: number; net30d: number; feedCost30d: number;
    milk: AnimalSeries; eggs: AnimalSeries; other: AnimalSeries; feedSeries: { d: string; v: number }[];
  };
  feed: { kg30d: number; byItem: { name: string; kg: number }[] };
  milk: { litres30d: number; litres7d: number; perDay7d: number };
}

export interface FarmAnimal {
  id: string;
  farmId: string;
  animalGroupId: string | null;
  animalGroupName: string | null;
  name: string;
  species: string;
  breed: string | null;
  sex: 'MALE' | 'FEMALE' | null;
  /** Null = nobody knows. `dobIsApprox` marks one derived from a stated age. */
  dob: string | null;
  dobIsApprox: boolean;
  /** LAYER · BROILER · INDIGENOUS · DAIRY · MEAT · WOOL · HIDE · … (265) */
  purpose: string | null;
  /** Poultry's answer to "pregnant" — point of lay (265). */
  layingSince: string | null;
  tagNumber: string | null;
  rfidNumber: string | null;
  color: string | null;
  markings: string | null;
  weightValue: number | null;
  weightUnit: string;
  weighedOn: string | null;
  isPregnant: boolean;
  isLactating: boolean;
  expectedDueOn: string | null;
  /** Derived server-side from the service date + species (317). */
  repro?: AnimalRepro;
  photos?: { id: string; url: string; caption: string | null; createdAt: string }[];
  status: 'ACTIVE' | 'SOLD' | 'DIED' | 'CULLED' | 'LOST';
  exitedOn: string | null;
  exitNote: string | null;
  acquiredOn: string | null;
  acquiredFrom: string | null;
  avatarUrl: string | null;
  notes: string | null;
  weights: FarmAnimalWeight[];
}

export interface FarmAnimalWeight {
  id: string; weighedOn: string; weightValue: number; weightUnit: string; notes?: string | null;
}

/** Daily per-animal input (264) — a single feeding entry, no recurring plan behind it. */
export interface AnimalFeedingLog {
  id: string; fedAt: string; quantityKg: number | null; notes: string | null;
}

/** Daily per-animal output (264) — milk, eggs, wool, one animal at a time. */
export interface AnimalProduceRecord {
  id: string; produce: string | null; recordedOn: string; quantity: number; unit: string; notes: string | null;
}

/** The species a Kenyan farm actually keeps, in rough order of likelihood. */
export const FARM_SPECIES = [
  'Cattle', 'Goat', 'Sheep', 'Poultry', 'Pig', 'Camel', 'Donkey', 'Rabbit', 'Fish', 'Bees',
];

export interface PortalFarmSummary {
  windowFrom: string | null;
  /** Null on the paid tier — no window at all. */
  windowDays: number | null;
  income: number;
  expense: number;
  /**
   * Money in minus money out over the window. Called `net`, NOT profit — it
   * carries no stock on hand, no depreciation and no unsold produce.
   */
  net: number;
  currency: string;
  byCategory: Array<{
    direction: 'INCOME' | 'EXPENSE';
    category: string;
    amount: number;
    quantity: number | null;
    count: number;
  }>;
  herd: {
    groups: number; headCount: number; females: number;
    males: number; pregnant: number; lactating: number;
  };
  produceQuantity: number;
}

export interface PortalVendor {
  id: string; name: string; category: string | null;
  address: string | null; phone: string | null;
}

/** 231 — a rung on the client ladder. Free (tier 0) is real but not buyable. */
export interface PortalPlan {
  id: string;
  name: string;
  tier: number;
  price: number;
  currency: string;
  billingCycle: string;
  features: string[];
  featureKeys: string[];
  maxFarms: number;
  /** 233 — a FARMER rung (grants `livestock:farms`), not a pet-owner rung. */
  farmPlan: boolean;
  purchasable: boolean;
  billingOptions: Array<{ id: string; cycle: string; price: number; discountPct: number }>;
}

/** The Community Access add-on offered as a tick beside the ladder — never
 *  mixed into `plans`, same split the clinic's BillingView keeps. */
export interface PortalCommunityAddOn {
  id: string;
  name: string;
  price: number;
  currency: string;
  featureKeys: string[];
  billingOptions: Array<{ id: string; cycle: string; price: number; discountPct: number }>;
}

/** 233 — the ladder, plus which half of it this account is being shown. */
export interface PortalPlanList {
  plans: PortalPlan[];
  /** True when the FARMER rungs are included above. */
  farmAccount: boolean;
  /**
   * Whether the client may flip that themselves. False when an admin decided
   * it, when the platform decided it for everyone, or when they already own
   * farms — the portal hides its switch rather than showing a dead one.
   */
  canChooseFarmPlans: boolean;
  /** null when no Community Access package is configured for this audience. */
  communityAddOn: PortalCommunityAddOn | null;
}

/** What the account is on right now. Never null — no plan means Free. */
export interface PortalPlanState {
  state: 'FREE' | 'ACTIVE';
  featureKeys: string[];
  packageName: string | null;
  tier: number | null;
  expiresAt: string | null;
  maxFarms: number;
  clientId: string | null;
}

export interface PortalFarm {
  id: string;
  name: string;
  farmType: string;
  county: string | null;
  location: string | null;
  sizeAcres: number | null;
  clinic: { id: string; name: string; logo?: string | null } | null;
  headCount: number;
  animalGroupCount: number;
  cropPlotCount: number;
}

export interface PortalAnimalGroup {
  id: string; name: string; species: string; breed: string | null;
  headCount: number; purpose: string | null; housing: string | null;
  /**
   * 262 — herd composition, a SNAPSHOT. Deliberately not reconciled against
   * `headCount`: a farmer who said 7 head and 2 male + 5 female disagrees with
   * themselves the week a calf is born. The UI hints; it never refuses.
   */
  males: number; females: number; adults: number;
  young: number; pregnant: number; lactating: number;
  /** FREE-tier breakdown: {"LAYER":200,"BROILER":900}. Zero counts are dropped. */
  purposeCounts: Record<string, number>;
}

export interface PortalCropPlot {
  id: string; name: string; crop: string; sizeAcres: number | null;
  plantedOn: string | null; expectedHarvestOn: string | null;
}

export interface FeedingWindow { key?: string; label: string; at: string }
export interface PortalFeedingPlan {
  id: string; name: string; animalGroupName: string | null; feedType: string | null;
  quantityKg: number | null; frequency: string; timesPerDay: number; lastFedAt: string | null;
  // Owner-made, store-fed plans (2026-11-22)
  animalGroupId?: string | null; farmAnimalId?: string | null; farmAnimalName?: string | null;
  ownerManaged?: boolean; stockItemId?: string | null; stockItemName?: string | null;
  quantity?: number | null; unit?: string | null; unitLabel?: string | null; baseUnit?: string | null;
  rationBase?: number | null; perDayBase?: number | null; storeOnHand?: number | null; daysLeft?: number | null;
  startsOn?: string | null; endsOn?: string | null; notes?: string | null;
  windows?: FeedingWindow[];
  today?: { windows: Array<FeedingWindow & { key: string; fed: boolean; due: boolean; fedAt: string | null }>; fedCount: number } | null;
}
export interface FeedingPlanInput {
  name: string; stockItemId: string; quantity: number; unit: string; windows: FeedingWindow[];
  animalGroupId?: string | null; farmAnimalId?: string | null; startsOn?: string | null; notes?: string | null;
}

export interface PortalProduceSchedule {
  id: string; produce: string; unit: string; expectedQty: number | null;
  frequency: string; nextDueOn: string | null; sourceName: string | null;
}

export interface PortalProduceRecord {
  id: string; recordedOn: string; quantity: number; unit: string; notes: string | null;
}

export const clientPortalAPI = {
  // ---- public: discovery ---------------------------------------------
  searchClinics: (q: string, specialty?: string, options?: RequestOptions): Promise<ApiResponse<{ clinics: PortalClinic[] }>> =>
    get(ENDPOINTS.PORTAL.CLINIC_SEARCH, { params: { q, specialty }, silent: true, ...options }),

  nearestClinics: (lat: number, lng: number, options?: RequestOptions): Promise<ApiResponse<{ clinics: PortalClinic[] }>> =>
    get(ENDPOINTS.PORTAL.CLINIC_NEAREST, { params: { lat, lng }, silent: true, ...options }),

  // ---- public: auth --------------------------------------------------
  signup: (
    data: { email: string; password: string; firstName: string; surname: string; secondName?: string; title?: string; phone?: string },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ user: any; tokens: { accessToken: string; refreshToken: string } }>> =>
    post(ENDPOINTS.PORTAL.SIGNUP, data, { showError: true, ...options }),

  /** Google sign-in (2026-12-01): the button's client id, or null when Google is not set up. */
  googleConfig: (options?: RequestOptions): Promise<ApiResponse<{ clientId: string | null }>> =>
    get('/portal/google/config', { showError: false, ...options }),
  googleSignIn: (credential: string, options?: RequestOptions): Promise<ApiResponse<{ user: any; tokens: any; needsPhone: boolean; created: boolean }>> =>
    post('/portal/google', { credential }, { showError: false, ...options }),
  setMyPhone: (phone: string, options?: RequestOptions): Promise<ApiResponse<{ phone: string }>> =>
    put('/portal/me/phone', { phone }, { showError: false, ...options }),

  acceptInvite: (
    data: { token: string; password?: string; firstName?: string; surname?: string; phone?: string },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ user: any; tokens: { accessToken: string; refreshToken: string } }>> =>
    post(ENDPOINTS.PORTAL.ACCEPT_INVITE, data, { showError: true, ...options }),

  // ---- authenticated CLIENT ------------------------------------------
  myClinics: (options?: RequestOptions): Promise<ApiResponse<{ clinics: PortalMyClinic[] }>> =>
    get(ENDPOINTS.PORTAL.MY_CLINICS, { ...options }),

  joinClinic: (clinicId: string | number, options?: RequestOptions): Promise<ApiResponse<{ clientId: string; linked: boolean; created: boolean }>> =>
    post(ENDPOINTS.PORTAL.JOIN_CLINIC(clinicId), undefined, { showError: true, ...options }),

  pets: (options?: RequestOptions): Promise<ApiResponse<{ pets: PortalPet[] }>> =>
    get(ENDPOINTS.PORTAL.PETS, { ...options }),

  // Global breed catalog (public staff endpoint) — powers the Add-pet breed
  // dropdown, filtered client-side by species name.
  breeds: (options?: RequestOptions): Promise<ApiResponse<{ breeds: Array<{ id: string; name: string; speciesName: string }> }>> =>
    get('/breeds', { silent: true, ...options }),

  createPet: (
    data: { clinicId?: string | number; name: string; species: string; breed?: string; gender?: string; dob: string; weightValue?: number; color?: string; isNeutered?: boolean },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ pet: PortalPet }>> =>
    post(ENDPOINTS.PORTAL.PETS, data, { showError: true, ...options }),

  petRecords: (petId: string | number, options?: RequestOptions): Promise<ApiResponse<{ medical: any[]; vaccinations: any[]; surgeries?: any[] }>> =>
    get(ENDPOINTS.PORTAL.PET_RECORDS(petId), { ...options }),

  appointments: (options?: RequestOptions): Promise<ApiResponse<{ appointments: PortalAppointment[] }>> =>
    get(ENDPOINTS.PORTAL.APPOINTMENTS, { ...options }),

  bookAppointment: (
    data: { petId: string | number; scheduledAt: string; reason?: string; isHouseCall?: boolean },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ appointment: any }>> =>
    post(ENDPOINTS.PORTAL.APPOINTMENTS, data, { showError: true, ...options }),

  messages: (options?: RequestOptions): Promise<ApiResponse<{ messages: PortalMessage[] }>> =>
    get(ENDPOINTS.PORTAL.MESSAGES, { ...options }),

  sendMessage: (
    data: { clinicId: string | number; petId?: string | number; subject?: string; body: string },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ message: { id: string; sentAt: string } }>> =>
    post(ENDPOINTS.PORTAL.MESSAGES, data, { showError: true, ...options }),

  invoices: (options?: RequestOptions): Promise<ApiResponse<{ invoices: PortalInvoice[] }>> =>
    get(ENDPOINTS.PORTAL.INVOICES, { ...options }),

  payInvoice: (
    appointmentId: string | number,
    data: { provider: 'STRIPE' | 'MPESA' | 'PAYSTACK'; phone?: string },
    options?: RequestOptions,
  ): Promise<ApiResponse<any>> =>
    post(ENDPOINTS.PORTAL.INVOICE_PAY(appointmentId), data, { showError: true, ...options }),

  invoiceStatus: (appointmentId: string | number, options?: RequestOptions): Promise<ApiResponse<{ isPaid: boolean; transactionStatus: string | null; method: string | null; settledAt: string | null }>> =>
    get(ENDPOINTS.PORTAL.INVOICE_STATUS(appointmentId), { silent: true, ...options }),

  appointmentDetail: (appointmentId: string | number, options?: RequestOptions): Promise<ApiResponse<{ appointment: PortalVisitDetail }>> =>
    get(ENDPOINTS.PORTAL.APPOINTMENT_DETAIL(appointmentId), { ...options }),

  cancelAppointment: (appointmentId: string | number, options?: RequestOptions): Promise<ApiResponse<{ cancelled: boolean }>> =>
    post(ENDPOINTS.PORTAL.APPOINTMENT_CANCEL(appointmentId), undefined, { showError: true, ...options }),

  requestReschedule: (
    appointmentId: string | number,
    data: { proposedAt?: string; note?: string },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ requested: boolean }>> =>
    post(ENDPOINTS.PORTAL.APPOINTMENT_RESCHEDULE(appointmentId), data, { showError: true, ...options }),

  visitRating: (appointmentId: string | number, options?: RequestOptions): Promise<ApiResponse<{ rating: VisitRating }>> =>
    get(ENDPOINTS.PORTAL.APPOINTMENT_RATING(appointmentId), { silent: true, ...options }),

  // Submit once — the API rejects a second submit for the same visit.
  rateVisit: (
    appointmentId: string | number,
    data: { vet?: number; staff?: number; service?: number; clinic?: number; overall?: number; comment?: string },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ rating: VisitRating }>> =>
    post(ENDPOINTS.PORTAL.APPOINTMENT_RATING(appointmentId), data, { showError: true, ...options }),

  reminders: (options?: RequestOptions): Promise<ApiResponse<{ reminders: PortalReminder[] }>> =>
    get(ENDPOINTS.PORTAL.REMINDERS, { ...options }),

  markMessagesRead: (clinicId?: string | number, options?: RequestOptions): Promise<ApiResponse<{ updated: number }>> =>
    post(ENDPOINTS.PORTAL.MESSAGES_READ, clinicId ? { clinicId } : {}, { silent: true, ...options }),

  requestPetTransfer: (
    petId: string | number,
    data: { clinicId: string | number; note?: string },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ transfer: PortalPetTransfer }>> =>
    post(`/portal/me/pets/${petId}/transfer`, data, { showError: true, ...options }),

  petTransferStatus: (petId: string | number, options?: RequestOptions): Promise<ApiResponse<{ transfer: PortalPetTransfer | null }>> =>
    get(`/portal/me/pets/${petId}/transfer`, { silent: true, cache: false, ...options }),

  cancelPetTransfer: (transferId: string | number, options?: RequestOptions): Promise<ApiResponse<{ cancelled: boolean }>> =>
    post(`/portal/me/transfers/${transferId}/cancel`, undefined, { showError: true, ...options }),

  petMemories: (petId: string | number, options?: RequestOptions): Promise<ApiResponse<PortalMemoriesResult>> =>
    get(ENDPOINTS.PORTAL.PET_MEMORIES(petId), { ...options }),

  /**
   * The client's own profile photo. Two steps like every other upload here:
   * ask for a signed URL, PUT the bytes to storage, then save the public URL.
   */
  avatarUploadUrl: (
    data: { contentType: string; filename?: string; sizeBytes?: number },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ uploadUrl: string; publicUrl: string; key: string }>> =>
    post(ENDPOINTS.PORTAL.AVATAR_UPLOAD_URL, data, { showError: true, ...options }),

  /** Applies to every clinic this account is registered at — one person, one face. */
  updateMyAvatar: (
    avatarUrl: string | null,
    options?: RequestOptions,
  ): Promise<ApiResponse<{ avatarUrl: string | null; updated: number }>> =>
    put(ENDPOINTS.PORTAL.AVATAR, { avatarUrl }, { showError: true, ...options }),

  memoryUploadUrl: (
    petId: string | number,
    data: { contentType: string; filename?: string; sizeBytes?: number },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ uploadUrl: string; publicUrl: string; key: string; kind: 'IMAGE' | 'VIDEO' }>> =>
    post(ENDPOINTS.PORTAL.PET_MEMORY_UPLOAD_URL(petId), data, { showError: true, ...options }),

  addMemory: (
    petId: string | number,
    data: { url: string; key?: string; kind?: 'IMAGE' | 'VIDEO'; caption?: string; takenAt?: string },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ memory: PortalMemory }>> =>
    post(ENDPOINTS.PORTAL.PET_MEMORIES(petId), data, { showError: true, ...options }),

  deleteMemory: (memoryId: string | number, options?: RequestOptions): Promise<ApiResponse<{ deleted: boolean }>> =>
    del(ENDPOINTS.PORTAL.MEMORY(memoryId), { showError: true, ...options }),

  // ---- livestock -------------------------------------------------------
  getHoldings: (options?: RequestOptions): Promise<ApiResponse<PortalHoldings>> =>
    get('/portal/me/holdings', { cache: false, silent: true, ...options }),

  getMyFarms: (options?: RequestOptions): Promise<ApiResponse<{ farms: PortalFarm[] }>> =>
    get('/portal/me/farms', { cache: false, ...options }),

  getFarmDetail: (farmId: string, options?: RequestOptions): Promise<ApiResponse<{ animalGroups: PortalAnimalGroup[]; cropPlots: PortalCropPlot[] }>> =>
    get(`/portal/me/farms/${farmId}`, { cache: false, ...options }),

  getFarmFeeding: (farmId: string, options?: RequestOptions): Promise<ApiResponse<{ plans: PortalFeedingPlan[] }>> =>
    get(`/portal/me/farms/${farmId}/feeding`, { cache: false, ...options }),

  /** Omit quantityKg to log the plan's own ration — one tap in a field. */
  logFeeding: (planId: string, data: { quantityKg?: number; notes?: string; windowKey?: string } = {}, options?: RequestOptions): Promise<ApiResponse<{ log: { id: string; fedAt: string; quantityKg: number | null; ranShort?: boolean; storeLeft?: number; storeUnit?: string } }>> =>
    post(`/portal/me/feeding-plans/${planId}/logs`, data, { showError: true, ...options }),
  createFeedingPlan: (farmId: string, data: FeedingPlanInput, options?: RequestOptions): Promise<ApiResponse<{ id: string }>> =>
    post(`/portal/me/farms/${farmId}/feeding-plans`, data, { showError: true, ...options }),
  updateFeedingPlan: (planId: string, data: FeedingPlanInput, options?: RequestOptions): Promise<ApiResponse<{ id: string }>> =>
    patch(`/portal/me/feeding-plans/${planId}`, data, { showError: true, ...options }),
  stopFeedingPlan: (planId: string, options?: RequestOptions): Promise<ApiResponse<{ id: string }>> =>
    post(`/portal/me/feeding-plans/${planId}/stop`, {}, { showError: true, ...options }),

  getFarmProduce: (farmId: string, options?: RequestOptions): Promise<ApiResponse<{ schedules: PortalProduceSchedule[]; records: PortalProduceRecord[] }>> =>
    get(`/portal/me/farms/${farmId}/produce`, { cache: false, ...options }),

  listVisitRequests: (farmId: string, options?: RequestOptions): Promise<ApiResponse<{ requests: PortalFarmVisitRequest[] }>> =>
    get(`/portal/me/farms/${farmId}/visit-requests`, { cache: false, ...options }),

  requestFarmVisit: (farmId: string, data: { reason: string; urgency?: string; preferredDate?: string; animalGroupId?: string }, options?: RequestOptions): Promise<ApiResponse<{ request: PortalFarmVisitRequest }>> =>
    post(`/portal/me/farms/${farmId}/visit-requests`, data, { showError: true, ...options }),

  /** Owners maintain head count — animals are born, sold and lost between visits. */
  updateHeadCount: (groupId: string, headCount: number, options?: RequestOptions): Promise<ApiResponse<{ group: { id: string; headCount: number } }>> =>
    patch(`/portal/me/animal-groups/${groupId}/head-count`, { headCount }, { showError: true, ...options }),

  recordProduce: (farmId: string, data: { produceScheduleId?: string; quantity: number; unit?: string; recordedOn?: string; notes?: string }, options?: RequestOptions): Promise<ApiResponse<{ record: PortalProduceRecord }>> =>
    post(`/portal/me/farms/${farmId}/produce`, data, { showError: true, ...options }),

  // ── 262: the FREE farm record book ──────────────────────────────────────

  /** The owner declares a herd. Until 262 only a CLINIC could create one. */
  createAnimalGroup: (
    farmId: string,
    data: {
      name: string; species: string; breed?: string; purpose?: string; housing?: string;
      headCount?: number; males?: number; females?: number;
      adults?: number; young?: number; pregnant?: number; lactating?: number;
    },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ group: PortalAnimalGroup }>> =>
    post(`/portal/me/farms/${farmId}/animal-groups`, data, { showError: true, ...options }),

  /** Counts and composition. Breed/housing/purpose stay clinic-maintained. */
  updateAnimalGroup: (
    groupId: string,
    data: Partial<Record<'headCount' | 'males' | 'females' | 'adults' | 'young' | 'pregnant' | 'lactating', number>>
      & { purposeCounts?: Record<string, number> },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ group: PortalAnimalGroup }>> =>
    patch(`/portal/me/animal-groups/${groupId}`, data, { showError: true, ...options }),

  getFarmLedger: (
    farmId: string,
    params: { from?: string; to?: string; direction?: string; animalGroupId?: string; limit?: number } = {},
    options?: RequestOptions,
  ): Promise<ApiResponse<{ entries: PortalLedgerEntry[]; windowFrom: string | null; windowDays: number | null }>> => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '') as [string, string][],
    ).toString();
    return get(`/portal/me/farms/${farmId}/ledger${qs ? `?${qs}` : ''}`, { cache: false, ...options });
  },

  /**
   * Record one line — the free tier's entire money model.
   * ⚠️ Do NOT send `direction`; the server derives it from `category`.
   */
  createLedgerEntry: (
    farmId: string,
    data: {
      category: string; item: string; amount: number;
      quantity?: number | null; unit?: string; entryDate?: string; entryTime?: string | null;
      animalGroupId?: string; farmAnimalId?: string; vendorName?: string; vendorSupplierId?: string; notes?: string;
    },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ entry: PortalLedgerEntry }>> =>
    post(`/portal/me/farms/${farmId}/ledger`, data, { showError: true, ...options }),

  updateLedgerEntry: (
    entryId: string,
    data: Partial<{ item: string; amount: number; quantity: number | null; unit: string; entryDate: string; entryTime: string | null; vendorName: string; notes: string }>,
    options?: RequestOptions,
  ): Promise<ApiResponse<{ entry: PortalLedgerEntry }>> =>
    patch(`/portal/me/farm-ledger/${entryId}`, data, { showError: true, ...options }),

  deleteLedgerEntry: (entryId: string, options?: RequestOptions): Promise<ApiResponse<{ deleted: boolean }>> =>
    del(`/portal/me/farm-ledger/${entryId}`, { showError: true, ...options }),

  getFarmSummary: (farmId: string, params: { from?: string; to?: string } = {}, options?: RequestOptions): Promise<ApiResponse<PortalFarmSummary & { inventoryValue?: number }>> => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
    const qs = q ? `?${q}` : '';
    return get(`/portal/me/farms/${farmId}/summary${qs}`, { cache: false, ...options });
  },

  /**
   * Type-to-search the agrovet list. READ-ONLY — a name that matches nothing
   * creates no supplier; it is simply kept as text on the record.
   */
  searchFarmVendors: (q: string, options?: RequestOptions): Promise<ApiResponse<{ vendors: PortalVendor[] }>> =>
    get(`/portal/me/farm-vendors?q=${encodeURIComponent(q)}`, { cache: false, silent: true, ...options }),

  /**
   * Clinics a farm may be connected to — ONLY those holding the Farms add-on.
   * `filtered` counts the ones that matched the search but cannot take farms,
   * so the UI can say so rather than let a farmer conclude their vet is absent.
   */
  farmClinicOptions: (q: string, farmId?: string, options?: RequestOptions): Promise<ApiResponse<{ clinics: PortalClinic[]; unavailable: PortalClinic[]; invitedClinicIds: string[]; filtered: number }>> =>
    get(`/portal/me/farm-clinics?q=${encodeURIComponent(q)}${farmId ? `&farmId=${farmId}` : ''}`, { cache: false, silent: true, ...options }),


  // ── Farm reminders (318) ──
  listFarmReminders: (farmId: string, options?: RequestOptions): Promise<ApiResponse<{ reminders: FarmReminder[] }>> =>
    get(`/portal/me/farms/${farmId}/reminders`, { cache: false, silent: true, ...options }),
  setFarmReminderStatus: (id: string, status: 'DONE' | 'DISMISSED', options?: RequestOptions): Promise<ApiResponse<{ ok: boolean }>> =>
    patch(`/portal/me/farm-reminders/${id}`, { status }, { showError: true, ...options }),

  // ── Animal page extras (317) ──
  animalPhotoUploadUrl: (animalId: string, data: { contentType: string; filename?: string; sizeBytes?: number }, options?: RequestOptions): Promise<ApiResponse<{ uploadUrl: string; publicUrl: string; key: string }>> =>
    post(`/portal/me/farm-animals/${animalId}/photos/upload-url`, data, { showError: true, ...options }),
  addAnimalPhoto: (animalId: string, data: { url: string; caption?: string }, options?: RequestOptions): Promise<ApiResponse<{ photo: { id: string; url: string; caption: string | null; createdAt: string } }>> =>
    post(`/portal/me/farm-animals/${animalId}/photos`, data, { showError: true, ...options }),
  setAnimalPhotoCover: (photoId: string, options?: RequestOptions): Promise<ApiResponse<{ ok: boolean }>> =>
    post(`/portal/me/farm-animal-photos/${photoId}/cover`, {}, { showError: true, ...options }),
  deleteAnimalPhoto: (photoId: string, options?: RequestOptions): Promise<ApiResponse<{ ok: boolean }>> =>
    del(`/portal/me/farm-animal-photos/${photoId}`, { showError: true, ...options }),
  recordAnimalCalving: (animalId: string, data: { date?: string }, options?: RequestOptions): Promise<ApiResponse<{ ok: boolean; calvedOn: string }>> =>
    post(`/portal/me/farm-animals/${animalId}/calved`, data, { showError: true, ...options }),
  animalSummary: (animalId: string, options?: RequestOptions): Promise<ApiResponse<AnimalSummary>> =>
    get(`/portal/me/farm-animals/${animalId}/summary`, { cache: false, silent: true, ...options }),

  // ── Farm store (316) ──
  listFarmStock: (farmId: string, options?: RequestOptions): Promise<ApiResponse<{ items: FarmStockItem[]; lowCount: number }>> =>
    get(`/portal/me/farms/${farmId}/stock`, { cache: false, silent: true, ...options }),
  createFarmStockItem: (farmId: string, data: { name: string; category: StockCategory; baseUnit?: StockBaseUnit; baleKg?: number | null; minThreshold?: number | null; units?: Partial<StockUnit>[] }, options?: RequestOptions): Promise<ApiResponse<{ item: FarmStockItem }>> =>
    post(`/portal/me/farms/${farmId}/stock/items`, data, { showError: true, ...options }),
  updateFarmStockItem: (itemId: string, data: { name?: string; baleKg?: number | null; minThreshold?: number; isActive?: boolean; units?: Partial<StockUnit>[] }, options?: RequestOptions): Promise<ApiResponse<{ item: FarmStockItem }>> =>
    patch(`/portal/me/farm-stock/${itemId}`, data, { showError: true, ...options }),
  purchaseFarmStock: (itemId: string, data: { quantity: number; unit: string; amount?: number | null; vendorName?: string; date?: string }, options?: RequestOptions): Promise<ApiResponse<{ item: FarmStockItem }>> =>
    post(`/portal/me/farm-stock/${itemId}/purchase`, data, { showError: true, ...options }),
  adjustFarmStock: (itemId: string, data: { quantity: number; unit: string }, options?: RequestOptions): Promise<ApiResponse<{ item: FarmStockItem }>> =>
    post(`/portal/me/farm-stock/${itemId}/adjust`, data, { showError: true, ...options }),
  useFarmStock: (farmId: string, data: { itemId: string; quantity: number; unit: string; animalGroupId?: string; farmAnimalId?: string; fedAt?: string; notes?: string }, options?: RequestOptions): Promise<ApiResponse<{ item: FarmStockItem; ranShort: boolean; shortBy: number }>> =>
    post(`/portal/me/farms/${farmId}/stock/use`, data, { showError: true, ...options }),
  // ── Produce inventory ──
  getProduceStock: (farmId: string, options?: RequestOptions): Promise<ApiResponse<{ items: ProduceItem[]; inventoryValue: number }>> =>
    get(`/portal/me/farms/${farmId}/produce-stock`, { cache: false, silent: true, ...options }),
  saveProduceItem: (farmId: string, data: Partial<ProduceItem>, itemId?: string, options?: RequestOptions): Promise<ApiResponse<{ item: ProduceItem }>> =>
    itemId ? patch(`/portal/me/farms/${farmId}/produce-stock/${itemId}`, data, { showError: true, ...options }) : post(`/portal/me/farms/${farmId}/produce-stock`, data, { showError: true, ...options }),
  getProduceMoves: (farmId: string, params: { from?: string; to?: string; kind?: string } = {}, options?: RequestOptions): Promise<ApiResponse<{ moves: ProduceMove[] }>> => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
    return get(`/portal/me/farms/${farmId}/produce-moves${q ? `?${q}` : ''}`, { cache: false, silent: true, ...options });
  },
  recordProduceMove: (farmId: string, data: { itemId: string; kind: string; quantity: number; unitPrice?: number; amount?: number; date?: string; time?: string; buyer?: string; notes?: string }, options?: RequestOptions): Promise<ApiResponse<{ move: ProduceMove }>> =>
    post(`/portal/me/farms/${farmId}/produce-moves`, data, { showError: true, ...options }),
  deleteProduceMove: (farmId: string, moveId: string, options?: RequestOptions): Promise<ApiResponse<{ ok: boolean }>> =>
    del(`/portal/me/farms/${farmId}/produce-moves/${moveId}`, { showError: true, ...options }),

  /** Every feeding in a window (YYYY-MM-DD, inclusive): what, to whom, what it cost. */
  feedingHistory: (farmId: string, from: string, to: string, options?: RequestOptions): Promise<ApiResponse<{ feedings: PortalFeeding[] }>> =>
    get(`/portal/me/farms/${farmId}/feeding-history?from=${from}&to=${to}`, { cache: false, silent: true, ...options }),

  farmStockMovements: (itemId: string, options?: RequestOptions): Promise<ApiResponse<{ movements: FarmStockMovement[] }>> =>
    get(`/portal/me/farm-stock/${itemId}/movements`, { cache: false, silent: true, ...options }),

  /** Ask a clinic that is not on Farms yet to join and connect. Idempotent. */
  inviteClinicToFarms: (farmId: string, clinicId: string, options?: RequestOptions): Promise<ApiResponse<{ clinicId: string; clinicName: string; status: string; alreadyAsked: boolean }>> =>
    post(`/portal/me/farms/${farmId}/clinic-invites`, { clinicId }, { showError: true, ...options }),

  /** Clinics this farm has asked and that have not joined yet. */
  listFarmClinicInvites: (farmId: string, options?: RequestOptions): Promise<ApiResponse<{ invites: { id: string; clinicId: string; clinicName: string; askedAt: string }[] }>> =>
    get(`/portal/me/farms/${farmId}/clinic-invites`, { cache: false, silent: true, ...options }),

  /** Connect a farm to a clinic, or pass null to disconnect. */
  setFarmClinic: (farmId: string, clinicId: string | null, options?: RequestOptions): Promise<ApiResponse<{ linkedClinicId: string | null; clinic: { id: string; name: string; logo: string | null } | null }>> =>
    patch(`/portal/me/farms/${farmId}/clinic`, { clinicId }, { showError: true, ...options }),

  createFarmTreatment: (
    farmId: string,
    data: {
      scope: 'FARM' | 'GROUP' | 'ANIMAL'; product: string; kind?: string;
      animalGroupId?: string; farmAnimalId?: string; treatedCount?: number | null;
      treatedOn?: string; treatedAt?: string | null; dose?: string; route?: string;
      batchNo?: string; reason?: string; administeredBy?: string; administeredName?: string;
      withdrawalMeatDays?: number | null; withdrawalMilkDays?: number | null;
      amount?: number | null; vendorName?: string; notes?: string;
    },
    options?: RequestOptions,
  ): Promise<ApiResponse<{ treatment: FarmTreatment }>> =>
    post(`/portal/me/farms/${farmId}/treatments`, data, { showError: true, ...options }),

  deleteFarmTreatment: (treatmentId: string, options?: RequestOptions): Promise<ApiResponse<{ deleted: boolean }>> =>
    del(`/portal/me/farm-treatments/${treatmentId}`, { showError: true, ...options }),

  /** Treatments bought, and everyone this farm has actually dealt with. */
  farmMedical: (farmId: string, options?: RequestOptions): Promise<ApiResponse<FarmMedical>> =>
    get(`/portal/me/farms/${farmId}/medical`, { cache: false, showError: false, ...options }),

  // ── 264: INDIVIDUAL animals (paid) ──────────────────────────────────────

  listFarmAnimals: (farmId: string, params: { animalGroupId?: string; q?: string; includeExited?: string } = {}, options?: RequestOptions): Promise<ApiResponse<{ animals: FarmAnimal[] }>> => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
    return get(`/portal/me/farms/${farmId}/animals${qs ? `?${qs}` : ''}`, { cache: false, showError: false, ...options });
  },

  getFarmAnimal: (animalId: string, options?: RequestOptions): Promise<ApiResponse<{ animal: FarmAnimal }>> =>
    get(`/portal/me/farm-animals/${animalId}`, { cache: false, ...options }),

  createFarmAnimal: (farmId: string, data: Partial<FarmAnimal> & { name: string; species: string; ageMonths?: number; weightValue?: number }, options?: RequestOptions): Promise<ApiResponse<{ animal: FarmAnimal }>> =>
    post(`/portal/me/farms/${farmId}/animals`, data, { showError: true, ...options }),

  updateFarmAnimal: (animalId: string, data: Partial<FarmAnimal> & { ageMonths?: number }, options?: RequestOptions): Promise<ApiResponse<{ animal: FarmAnimal }>> =>
    patch(`/portal/me/farm-animals/${animalId}`, data, { showError: true, ...options }),

  recordAnimalWeight: (animalId: string, data: { weightValue: number; weightUnit?: string; weighedOn?: string; notes?: string }, options?: RequestOptions): Promise<ApiResponse<{ weight: FarmAnimalWeight }>> =>
    post(`/portal/me/farm-animals/${animalId}/weights`, data, { showError: true, ...options }),

  farmAnimalSummary: (farmId: string, options?: RequestOptions): Promise<ApiResponse<{ named: number; byGroup: Record<string, number> }>> =>
    get(`/portal/me/farms/${farmId}/animal-summary`, { cache: false, silent: true, ...options }),

  listAnimalFeedingLogs: (animalId: string, options?: RequestOptions): Promise<ApiResponse<{ logs: AnimalFeedingLog[] }>> =>
    get(`/portal/me/farm-animals/${animalId}/feeding-logs`, { cache: false, ...options }),

  recordAnimalFeeding: (animalId: string, data: { quantityKg?: number; fedAt?: string; notes?: string }, options?: RequestOptions): Promise<ApiResponse<{ log: AnimalFeedingLog }>> =>
    post(`/portal/me/farm-animals/${animalId}/feeding-logs`, data, { showError: true, ...options }),

  listAnimalProduceRecords: (animalId: string, options?: RequestOptions): Promise<ApiResponse<{ records: AnimalProduceRecord[] }>> =>
    get(`/portal/me/farm-animals/${animalId}/produce-records`, { cache: false, ...options }),

  recordAnimalProduce: (animalId: string, data: { produce: string; quantity: number; unit?: string; recordedOn?: string; notes?: string }, options?: RequestOptions): Promise<ApiResponse<{ record: AnimalProduceRecord }>> =>
    post(`/portal/me/farm-animals/${animalId}/produce-records`, data, { showError: true, ...options }),

  /** A farmer adds their own farm — what makes the ladder's farm counts real. */
  createMyFarm: (data: { name: string; farmType?: string; county?: string; location?: string; sizeAcres?: number; notes?: string }, options?: RequestOptions): Promise<ApiResponse<{ farm: PortalFarm }>> =>
    post('/portal/me/farms', data, { showError: true, ...options }),

  // ── the client's own plan (231) ──────────────────────────────────────────
  getMyPlan: (options?: RequestOptions): Promise<ApiResponse<PortalPlanState>> =>
    get('/portal/me/plan', { cache: false, ...options }),

  listPlans: (options?: RequestOptions): Promise<ApiResponse<PortalPlanList>> =>
    get('/portal/me/plans', { cache: false, ...options }),

  /**
   * 233 — declare that this account keeps livestock, revealing the FARMER
   * rungs. Free and reversible; the rungs themselves are what is paid for.
   */
  /**
   * 290 — activate a side, move the account to one, or pick which one opens.
   *  · ACTIVATE — turn a side on, keeping the other.
   *  · MOVE     — this account was created on the wrong side. Refused by the
   *               server if the side being left still holds records.
   *  · DEFAULT  — which side to land on. Activates it too, so answering the
   *               first-run question can't point at a side the nav won't show.
   */
  setPortalSide: (
    side: 'PETS' | 'FARM',
    action: 'ACTIVATE' | 'MOVE' | 'DEFAULT' | 'DEACTIVATE' = 'DEFAULT',
    options?: RequestOptions,
  ): Promise<ApiResponse<PortalHoldings>> =>
    post('/portal/me/portal-side', { side, action }, { showError: true, ...options }),

  setFarmAccount: (isFarmer: boolean, options?: RequestOptions): Promise<ApiResponse<PortalPlanList>> =>
    post('/portal/me/farm-account', { isFarmer }, { showError: true, ...options }),

  initiatePlanPayment: (data: { packageId: string; billingOptionId?: string; cycle?: string; phone?: string; addOnPackageIds?: string[] }, options?: RequestOptions): Promise<ApiResponse<{ attemptId: string; reference: string; authorizationUrl: string }>> =>
    post('/portal/me/plan/initiate', data, { showError: true, ...options }),

  planPaymentStatus: (reference: string, options?: RequestOptions): Promise<ApiResponse<{ status: string; reference: string; resultDesc: string | null }>> =>
    get(`/portal/me/plan/status/${reference}`, { cache: false, silent: true, ...options }),

  cancelMyPlan: (options?: RequestOptions): Promise<ApiResponse<PortalPlanState>> =>
    post('/portal/me/plan/cancel', {}, { showError: true, ...options }),
};

export default clientPortalAPI;