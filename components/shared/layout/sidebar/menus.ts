/**
 * Per-audience sidebar menu definitions.
 *
 * Each "audience" is a slice of the app menu — Super Admin sees VetHub-level
 * platform tools, Clinic sees the clinical day-to-day, etc. A real user logs
 * in and is locked to their own audience; SUPER_ADMIN can flip the audience
 * switcher to peek at any of them, or pick "All" to see every section as a
 * collapsible group.
 */
import {
  BookLock,
  HeartPulse,
  Sprout,
  Beef,
  Wheat,
  Milk,
  Warehouse,
  LayoutDashboard,
  CalendarClock,
  Users, Link2,
  Dog,
  Repeat,
  CircleDollarSign,
  Package,
  Boxes,
  ShoppingCart,
  Layers,
  ClipboardList,
  ClipboardCheck,
  ShieldCheck,
  Briefcase,
  Award,
  BadgeCheck,
  CreditCard,
  Building2,
  Settings2,
  Workflow,
  Receipt,
  ReceiptText,
  Truck,
  TrendingUp,
  Upload,
  BarChart3,
  Mail,
  LifeBuoy,
  Home,
  Stethoscope,
  Scissors,
  BellRing,
  Syringe,
  FlaskConical,
  ScanLine,
  Slice,
  Siren,
  Pill,
  ArrowRightLeft,
  type LucideIcon,
  MessageCircle, Gift, Footprints, Store,
} from 'lucide-react';

export type AudienceId = 'admin' | 'clinic' | 'supplier' | 'freelancer' | 'livestock' | 'solo';

export interface MenuSubItem {
  id: string;
  label: string;
  icon: LucideIcon;
  /** A permission token this entry needs, like a top-level item's (2026-11-24). */
  requiredPerm?: string;
  /**
   * Restrict this entry to specific roles. Absent = visible to everyone who can
   * see the audience at all, which is the normal case.
   *
   * Needed because the Admin nav is SHARED by SUPER_ADMIN and MERCHANT_ADMIN
   * (see the section comment below), while a few pages behind it are
   * SUPER_ADMIN-only on the server. Without this the junior role sees an entry
   * that answers 401 — nav promising something the API refuses.
   */
  roles?: string[];
  /**
   * Keep this entry in the nav even when the clinic's plan doesn't include it,
   * rendered locked (grey + lock icon) instead of being pruned. Clicking still
   * navigates to the view as normal — App.tsx's `planAllows` gate is what
   * actually shows the upgrade/purchase screen, so this is purely "let the
   * clinic see the feature exists" for entries worth advertising as an add-on.
   */
  showWhenLocked?: boolean;
  /** Computed at filter time in Sidebar.tsx — not set here. */
  locked?: boolean;
}

export interface MenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Optional permission gate; falsy = always visible to the audience. */
  requiredPerm?: string;
  subItems?: MenuSubItem[];
  /** Computed at filter time in Sidebar.tsx for a leaf the plan lacks. */
  locked?: boolean;
}

export interface Audience {
  id: AudienceId;
  label: string;
  /** Short hint shown under the section header in "All" mode. */
  hint: string;
  icon: LucideIcon;
  items: MenuItem[];
}

// ─── Admin (Super Admin + Merchant Admin merged) ────────────────────────────
// Single audience covering both VetHub platform tools and tenant
// management. Super Admin and Merchant Admin both land here; what each
// can actually open is gated by canAccess() / requiredPerm at render time.
// Grouped into collapsible sections so the platform surface reads as a few
// clear areas instead of one long scattered list. Internal view ids are
// unchanged — only grouping/labels differ, so deep links keep working.
/**
 * 288 — COMMUNITY IS FOR EVERYONE, AND IT SITS UNDER DASHBOARD.
 *
 * User, 2026-09-09: *"they are visible for all the users … let it be below
 * dashboard. So dashboard then community then, let's say, for this user, it
 * will be farms, and then etc etc."*
 *
 * ⭐ It is in EVERY audience deliberately, and it is NOT permission-gated.
 * READING the community is free to every signed-in user — the server gates
 * writes only. Hiding the entry from someone who hasn't bought Community
 * Access would hide the one page that explains what Community Access is, which
 * is the mistake the "sell the lock, never hide it" rule exists to prevent.
 * The page itself carries the upsell.
 */
const COMMUNITY_ITEM: MenuItem = { id: 'community', label: 'Community', icon: MessageCircle };

const ADMIN_ITEMS: MenuItem[] = [
  { id: 'dashboard', label: 'Platform Dashboard', icon: LayoutDashboard },
  COMMUNITY_ITEM,
  {
    id: 'admin_tenants_menu', label: 'Tenants', icon: Building2,
    subItems: [
      { id: 'clinics',           label: 'Clinics',     icon: Building2 },
      { id: 'admin-suppliers',   label: 'Suppliers',   icon: Truck },
      { id: 'admin-freelancers', label: 'Freelancers', icon: Users },
    ],
  },
  {
    id: 'admin_people_menu', label: 'People', icon: Users,
    subItems: [
      { id: 'admin-users', label: 'Users',      icon: Users },
      { id: 'sales-reps',  label: 'Sales Reps', icon: Users },
    ],
  },
  {
    id: 'admin_trust_menu', label: 'Trust & Safety', icon: BadgeCheck,
    subItems: [
      { id: 'admin-verifications', label: 'Verification',   icon: BadgeCheck },
      // 250 — every sign-in attempt, with the address and country it came from.
      // SUPER_ADMIN only, matching requireRole on /admin/login-events. The
      // `outcome` column distinguishes "no such account" from "wrong password"
      // — precisely what the login response hides so it cannot be used to
      // enumerate accounts — so this is the tightest gate in the Admin nav.
      { id: 'admin-login-events',  label: 'Sign-in Activity', icon: ShieldCheck, roles: ['SUPER_ADMIN'] },
      { id: 'admin-clinic-transfers', label: 'Clinic Transfers', icon: ArrowRightLeft },
      { id: 'partner-types',       label: 'Partner Tiers',  icon: Award },
      { id: 'all-protection',      label: 'All Protection', icon: ShieldCheck },
    ],
  },
  {
    id: 'admin_billing_menu', label: 'Billing & Plans', icon: CreditCard,
    subItems: [
      { id: 'sub-packages',       label: 'Plans',                 icon: Layers },
      // 284 + 285 — entitlements that did not come from a plan.
      { id: 'grants-bundles',     label: 'Grants & Bundles',      icon: Gift },
      { id: 'sub-payments',       label: 'Subscription Payments', icon: CircleDollarSign },
      { id: 'payment-processing', label: 'Platform Billing',      icon: CreditCard },
    ],
  },
  {
    id: 'admin_platform_menu', label: 'Platform', icon: ShieldCheck,
    subItems: [
      { id: 'freelancer-categories', label: 'Freelancer Categories', icon: Layers },
      { id: 'support-tickets',       label: 'Support Tickets',       icon: LifeBuoy },
      { id: 'demo-requests',         label: 'Demo Requests',         icon: Mail },
      { id: 'demo-call-script',      label: 'Demo Call Script',      icon: ClipboardList },
      { id: 'platform-settings',     label: 'Platform Settings',     icon: ShieldCheck },
      { id: 'internal-manual',       label: 'Internal Manual',       icon: BookLock },
    ],
  },
];

// ─── Clinic: vet/staff/owner clinical day-to-day ───────────────────────────
const CLINIC_ITEMS: MenuItem[] = [
  { id: 'dashboard',    label: 'Dashboard',    icon: LayoutDashboard, requiredPerm: 'VIEW_DASHBOARD' },
  COMMUNITY_ITEM,
  // Patients & Clients sits directly under Dashboard: the records staff open
  // most often, ahead of the day's scheduling lists.
  {
    id: 'patients_menu',
    label: 'Patients & Clients',
    icon: Dog,
    subItems: [
      { id: 'patients', label: 'Patients', icon: Dog },
      { id: 'clients',  label: 'Clients',  icon: Users },
    ],
  },
  { id: 'reminders',    label: 'Reminders',    icon: BellRing },
  { id: 'appointment-bookings', label: 'Appointments', icon: CalendarClock },
  { id: 'appointments', label: 'Visits', icon: CalendarClock },
  { id: 'emergency',    label: 'Emergency',    icon: Siren },
  { id: 'inpatient',    label: 'Inpatient',    icon: Stethoscope },
  // Surgery, Laboratory and Imaging stand on their own, right after Inpatient
  // (user, 2026-11-24: "each one independent and after inpatient … without
  // the drop down"). The old Medical group is gone; view ids are unchanged.
  { id: 'surgery',      label: 'Surgery',      icon: Slice },
  { id: 'laboratory',   label: 'Laboratory',   icon: FlaskConical },
  { id: 'imaging',      label: 'Imaging',      icon: ScanLine },
  { id: 'boarding',     label: 'Boarding',     icon: Home },
  { id: 'grooming',     label: 'Grooming',     icon: Scissors },
  { id: 'petshop',      label: 'Petshop',      icon: ShoppingCart },
  { id: 'pharmacy',     label: 'Pharmacy',     icon: Pill },
  {
    id: 'inventory_menu',
    label: 'Inventory & Suppliers',
    icon: Package,
    subItems: [
      { id: 'inventory',        label: 'Inventory',        icon: Boxes },
      { id: 'products',         label: 'Products',         icon: Package },
      { id: 'procedures',       label: 'Procedures',       icon: ClipboardList },
      { id: 'clinic-billables', label: 'Billables',        icon: CircleDollarSign },
      { id: 'workflows',        label: 'Visit Workflows',  icon: Workflow },
      // Access removed on request (user, 2026-08-20). COMMENTED, not deleted:
      // the `vaccine-packages` route and `VaccinePackagesView` are untouched, so
      // existing deep links and the `vaccinations` record page — which lists
      // this as its sidebar parent (navParent.ts) — keep working. Restore by
      // uncommenting this line; nothing else has to change.
      // { id: 'vaccine-packages', label: 'Vaccine Packages', icon: Syringe },
      { id: 'service-bundles',  label: 'Service Bundles',  icon: Layers },
      { id: 'purchase-orders',  label: 'Purchase Orders',  icon: ShoppingCart },
      { id: 'payables',         label: 'Payables',         icon: CircleDollarSign },
      { id: 'suppliers',        label: 'Supplier Hub',     icon: Truck },
    ],
  },
  // ── Billable Items taxonomy (Billable Items wave M4) ──────────────────────
  // For prod_test clinics the inventory group above is REPLACED at render time
  // (applyBillableItemsLayout) by these two groups: the vet collaborator's
  // Products / Services / Procedures / Packages taxonomy plus a procurement
  // rump. Internal view ids stay stable — only labels/grouping change.
  /**
   * FARM — for a CLINIC that serves farm clients.
   *
   * Distinct from the LIVESTOCK audience below, which replaces the clinic nav
   * entirely for a farm ORG. This group is the clinic looking outward at the
   * farms among its own clients: who they are, and what they keep.
   *
   * Both entries used to sit on keys every clinic held from Basic up — 2026-09-16:
   * `livestock:farms`/`livestock:animal-groups` moved behind the "Farms" add-on
   * (package 10), same one that already covers the operational half (feeding,
   * crops, produce). `showWhenLocked` keeps this group visible-but-locked
   * instead of vanishing, so a clinic without the add-on still knows it exists.
   */
  {
    id: 'farm_menu',
    label: 'Farm',
    icon: Sprout,
    subItems: [
      // Phase D (user 2026-10-10): same words and icons as the farmer's side —
      // "Farms" (Sprout, their "My Farm"), "Animals" (Beef), Siren for call-outs.
      { id: 'farms',         label: 'Farms',          icon: Sprout,       showWhenLocked: true },
      { id: 'farm-clients',  label: 'Farm clients',   icon: Users,        showWhenLocked: true },
      { id: 'farm-connections', label: 'Connect requests', icon: Link2,   showWhenLocked: true },
      /**
       * The call-out queue. It was only in the FARM-org sidebar, so a general
       * clinic whose farmers send visit requests had nowhere to open them.
       */
      { id: 'farm-visits',   label: 'Call-outs',      icon: Siren,        showWhenLocked: true },
      /**
       * 299 — the clinic's FARM visit list, deliberately NOT the one under
       * Visits. User: *"let Farm have separate visits lists from clinic … the
       * record must still show its for farm not clinic."* A vet who does both
       * needs two lists, and a farm attendance has a herd where a pet visit has
       * a patient.
       */
      { id: 'farm-visit-records', label: 'Visits', icon: Stethoscope, showWhenLocked: true },
      /**
       * 313 — deliberately here too, not only under the Livestock AUDIENCE
       * sidebar. A marketplace buyer picks a clinic by its `specialties` tag
       * (any clinic can carry 'Livestock'/'Poultry'), not by whether that
       * clinic runs a FARM shell — a general small-animal clinic that just
       * happens to also see livestock needs somewhere to find a request it
       * was sent. `showWhenLocked` for the same reason as its siblings: no
       * Farms add-on required to receive one, the cost already sits on the
       * BUYER's `client:marketplace` plan.
       */
      { id: 'inspection-requests', label: 'Inspections', icon: ClipboardCheck, showWhenLocked: true },
    ],
  },
  {
    id: 'finance_menu',
    label: 'Finance',
    icon: CircleDollarSign,
    requiredPerm: 'VIEW_FINANCE',
    subItems: [
      // Financial Overview retired 2026-08-03 — Reports & Analytics replaced it
      // (the old view id still redirects there).
      { id: 'reports-analytics',  label: 'Reports & Analytics', icon: BarChart3 },
      { id: 'revenue-reports',    label: 'Revenue Reports',     icon: TrendingUp },
      { id: 'financial-health',   label: 'Financial Health',    icon: HeartPulse },
      // Revenue Desk — bills + invoices, tabbed by state. Replaces the `bills`
      // queue entry withdrawn 2026-07-27; that view is still routable.
      { id: 'revenue-desk',       label: 'Bills & Invoices',    icon: ReceiptText },
      { id: 'receivables',        label: 'Receivables',         icon: TrendingUp },
      { id: 'expenses',           label: 'Expenses',            icon: CircleDollarSign },
      { id: 'b2b-stats',          label: 'B2B Stats',           icon: Repeat },
      { id: 'transactions',       label: 'Transactions',        icon: Receipt },
      { id: 'financial-core',     label: 'Clinic Finance',      icon: CircleDollarSign },
    ],
  },
  /*
   * ⚠️ Community USED to sit here, directly above Clinic Management
   * (user, 2026-08-15). It moved to directly under Dashboard on 2026-09-10
   * ("dashboard then community then … farms") — and for a while it was in BOTH
   * places, because COMMUNITY_ITEM was added to every audience without checking
   * whether this list already had one. The clinic sidebar rendered Community
   * twice. Removed here, kept there; this note stays so the next move looks for
   * an existing entry first.
   */
  {
    id: 'clinic_mgmt',
    label: 'Clinic Management',
    icon: Building2,
    requiredPerm: 'VIEW_CLINIC_MGMT',
    subItems: [
      { id: 'settings',    label: 'Clinic Settings', icon: Settings2 },
      // Visit Workflows moved to Billable Items, beside Procedures (2026-07-27).
      { id: 'staff',       label: 'Staff Directory', icon: ShieldCheck },
      // HR sits directly under the directory (user, 2026-08-27). The directory
      // says who MAY ACT at this clinic; HR says who is EMPLOYED here — the
      // same people, and the next question anyone asks about them.
      { id: 'hr',          label: 'HR',              icon: Briefcase },
      { id: 'broadcasts',  label: 'Broadcasts',      icon: Mail },
      // Enquiries from WhatsApp numbers that aren't clients yet (254). Sits
      // beside Broadcasts because both are outward-facing communication.
      { id: 'wa-enquiries', label: 'WhatsApp Enquiries', icon: MessageCircle },
      { id: 'import-data', label: 'Import Data',     icon: Upload },
      // Moved in from the top level (user, 2026-11-24): the public shop page
      // (324) and Partners are set-up-once pages, not day-to-day ones.
      { id: 'shop-page',   label: 'Shop page',       icon: Store },
      { id: 'referrals',   label: 'Partners',        icon: Repeat, requiredPerm: 'VIEW_REFERRALS' },
    ],
  },
  // Billing is its own entry now (user, 2026-11-21: "move billing outside of
  // clinic management … let it be billing and pricing"). Same view, same
  // gating (ALWAYS_VIEWS — a locked clinic must still reach it to pay).
  { id: 'billing', label: 'Billing & pricing', icon: CreditCard, requiredPerm: 'VIEW_CLINIC_MGMT' },
];

// ─── Supplier: marketplace seller view ─────────────────────────────────────
// Analytics intentionally absent — the Dashboard already covers it (KPIs,
// charts, top buyers, revenue trends). Keeping a separate Analytics page
// would just be a second route to the same data.
const SUPPLIER_ITEMS: MenuItem[] = [
  { id: 'supplier-dashboard',  label: 'Dashboard',  icon: LayoutDashboard },
  COMMUNITY_ITEM,
  { id: 'supplier-products',   label: 'Products',   icon: Package },
  { id: 'supplier-inventory',  label: 'Inventory',  icon: ShoppingCart },
  { id: 'supplier-orders',     label: 'Orders',     icon: Receipt },
  { id: 'supplier-import',     label: 'Import Products', icon: Upload },
  {
    id: 'supplier_mgmt',
    label: 'Account',
    icon: Building2,
    subItems: [
      { id: 'supplier-management', label: 'Account', icon: Building2 },
      { id: 'supplier-billing',    label: 'Billing', icon: CreditCard },
    ],
  },
];

// ─── Freelancer: independent vet operating across clinics ───────────────────
// Freelancers reuse the clinic day-to-day surface for now (assignments,
// patients, finance) — pages live under the clinic IDs. Their dedicated
// admin page is `admin-freelancers`, which they don't manage themselves.
const FREELANCER_ITEMS: MenuItem[] = [
  { id: 'dashboard',    label: 'Dashboard',    icon: LayoutDashboard },
  COMMUNITY_ITEM,
  { id: 'appointments', label: 'My Schedule',  icon: CalendarClock },
  { id: 'patients',     label: 'Patients',     icon: Dog },
  { id: 'transactions', label: 'My Earnings',  icon: Receipt },
  { id: 'settings',     label: 'Profile',      icon: Settings2 },
];

// ─── Solo: a walker or groomer running their own business (320) ─────────────
// The org is theirs (shell WALKING / GROOMING), so this is a business nav, not
// the locum's list above. Short on purpose — the entry plan is "a simple
// sheet" (user, 2026-10-28). What a plan does not include still SHOWS, locked
// with its price (feedback: sell the lock, never hide it); the shell only
// decides which few things are worth listing at all.
const SOLO_ITEMS: MenuItem[] = [
  { id: 'dashboard',            label: 'Today',       icon: LayoutDashboard },
  COMMUNITY_ITEM,
  { id: 'appointment-bookings', label: 'Bookings',    icon: CalendarClock },
  { id: 'appointments',         label: 'Jobs',        icon: Footprints },
  { id: 'clients',              label: 'Clients',     icon: Users },
  { id: 'patients',             label: 'Pets',        icon: Dog },
  { id: 'reminders',            label: 'Reminders',   icon: BellRing },
  { id: 'grooming',             label: 'Grooming',    icon: Scissors },
  { id: 'boarding',             label: 'Pet sitting', icon: Home },
  { id: 'revenue-desk',         label: 'Invoices',    icon: ReceiptText },
  { id: 'transactions',         label: 'Payments',    icon: Receipt },
  { id: 'reports-analytics',    label: 'Earnings',    icon: BarChart3 },
  {
    id: 'solo_mgmt',
    label: 'My Business',
    icon: Briefcase,
    subItems: [
      { id: 'settings', label: 'Business Settings', icon: Settings2 },
      { id: 'staff',    label: 'Helpers',           icon: ShieldCheck },
      { id: 'billing',  label: 'Plan & Billing',    icon: CreditCard },
    ],
  },
];

// Billable Items taxonomy groups (M4) — swapped in for `inventory_menu` on
// prod_test clinics by applyBillableItemsLayout below.
export const BILLABLE_ITEMS_MENU: MenuItem = {
  id: 'billable_menu',
  label: 'Inventory & Billables',
  icon: CircleDollarSign,
  subItems: [
    // Two entries, one component: `inventory` is the ERP control centre
    // (dashboard, reports, expiry, transfers, counts), `products` is the stock
    // list. They were one page until 2026-08-05.
    { id: 'inventory',        label: 'Inventory',  icon: Boxes },
    { id: 'products',         label: 'Products',   icon: Package },
    { id: 'services-catalog', label: 'Services',   icon: Stethoscope },
    // Bills — hidden at the user's request (2026-07-27). The view still
    // exists and is still routable; only the nav entry is withdrawn.
    // { id: 'bills',         label: 'Bills',      icon: Receipt },
    { id: 'procedures',       label: 'Procedures', icon: ClipboardList },
    // Both of these sit here rather than under Clinic Management: a vet looks
    // for anything that becomes a charge, or that shapes what gets charged,
    // in one place. `clinic-billables` opens Clinic Settings straight on its
    // Billables tab (daily rates + emergency billables).
    { id: 'clinic-billables', label: 'Billables',       icon: CircleDollarSign },
    { id: 'workflows',        label: 'Visit Workflows', icon: Workflow },
    { id: 'packages',         label: 'Packages',   icon: Layers },
  ],
};

// Procurement rump — keeps the `inventory_menu` id so group open-state and
// category gating keyed on it keep working.
export const INVENTORY_PROCUREMENT_MENU: MenuItem = {
  id: 'inventory_menu',
  label: 'Suppliers & Orders',
  icon: Truck,
  subItems: [
    { id: 'purchase-orders', label: 'Purchase Orders', icon: ShoppingCart },
    { id: 'payables',        label: 'Payables',        icon: CircleDollarSign },
    { id: 'suppliers',       label: 'Supplier Hub',    icon: Truck },
  ],
};

/** prod_test clinics get the Billable Items taxonomy; everyone else keeps the classic group. */
export const applyBillableItemsLayout = (items: MenuItem[], prodTest: boolean): MenuItem[] =>
  prodTest
    ? items.flatMap(i => (i.id === 'inventory_menu' ? [BILLABLE_ITEMS_MENU, INVENTORY_PROCUREMENT_MENU] : [i]))
    : items;

// ─── Livestock: VetHubCore Livestock (farm feeding + produce scheduling) ───
// A farm customer is a `clients` row flagged is_livestock — no pets, so the
// pet-owner portal is replaced by this audience. A farm may attach to a
// clinic, to an independent vet officer (county vet), or to neither.
const LIVESTOCK_ITEMS: MenuItem[] = [
  { id: 'livestock-dashboard', label: 'Dashboard',       icon: LayoutDashboard },
  COMMUNITY_ITEM,
  { id: 'farms',               label: 'Farms',           icon: Sprout },
  { id: 'farm-clients',        label: 'Farm clients',    icon: Users },
  { id: 'farm-connections',    label: 'Connect requests', icon: Link2 },
  { id: 'crop-plots',          label: 'Crop Plots',      icon: Wheat },
  { id: 'feeding',             label: 'Feeding',         icon: Sprout },
  { id: 'produce-schedule',    label: 'Produce',         icon: CalendarClock },
  { id: 'farm-visits',         label: 'Call-outs',       icon: Siren },
  { id: 'farm-visit-records',  label: 'Visits',          icon: Stethoscope },
  { id: 'inspection-requests', label: 'Inspections',     icon: ClipboardCheck },
  {
    id: 'livestock_mgmt',
    label: 'Account',
    icon: Building2,
    subItems: [
      { id: 'livestock-settings', label: 'Farm Settings', icon: Settings2 },
      { id: 'billing',            label: 'Billing',       icon: CreditCard },
    ],
  },
];

export const AUDIENCES: Audience[] = [
  { id: 'admin',       label: 'Admin',       hint: 'Platform & tenants',  icon: ShieldCheck, items: ADMIN_ITEMS },
  { id: 'clinic',      label: 'Clinic',      hint: 'Day-to-day clinical', icon: LayoutDashboard, items: CLINIC_ITEMS },
  { id: 'supplier',    label: 'Supplier',    hint: 'Marketplace seller',  icon: Truck,       items: SUPPLIER_ITEMS },
  { id: 'freelancer',  label: 'Freelancer',  hint: 'Independent vet',     icon: Users,       items: FREELANCER_ITEMS },
  { id: 'livestock',   label: 'Livestock',   hint: 'Farms & produce',     icon: Sprout,      items: LIVESTOCK_ITEMS },
  { id: 'solo',        label: 'My Business', hint: 'Walker / groomer',    icon: Footprints,  items: SOLO_ITEMS },
];

export const getAudience = (id: AudienceId): Audience =>
  AUDIENCES.find(a => a.id === id) ?? AUDIENCES[2]; // default to clinic

/**
 * What kind of ORG the signed-in user belongs to. A farm business and a vet
 * clinic are the same org row (`clinics.is_livestock`, migration 160) and both
 * sign in as CLINIC_OWNER / STAFF — so the role alone can no longer answer
 * "which app is this?". Pass the org through and it can.
 */
export interface OrgContext {
  isLivestock?: boolean;
  /**
   * 283 — the SHELL, which supersedes the boolean above:
   * `CLINIC | FARM | BOARDING | COUNTER`.
   *
   * ⚠️ BOARDING and COUNTER deliberately resolve to the CLINIC nav for now.
   * Their own navigations are phase D; routing them somewhere that does not
   * exist yet would render an empty sidebar. No org can hold either shell until
   * that phase adds their signup paths, so this is unreachable today — it is
   * here so the mapping is stated rather than assumed.
   */
  shell?: 'CLINIC' | 'FARM' | 'BOARDING' | 'COUNTER' | 'WALKING' | 'GROOMING';
}

/** The org's shell, tolerating a payload cached before 283 (no shell field). */
function shellOf(org?: OrgContext): 'CLINIC' | 'FARM' | 'BOARDING' | 'COUNTER' | 'WALKING' | 'GROOMING' {
  if (org?.shell) return org.shell;
  return org?.isLivestock ? 'FARM' : 'CLINIC';
}

/**
 * Returns the audiences a given user role is allowed to view.
 * SUPER_ADMIN gets all of them (and gains the audience switcher).
 * Everyone else is locked to their natural audience — which for a FARM org is
 * livestock, not clinic. `org` is optional so every existing caller keeps its
 * current behaviour.
 */
export function audiencesForRole(role: string, org?: OrgContext): AudienceId[] {
  // A farm org has no clinical side at all — no patients, no consultations —
  // so it gets the livestock nav INSTEAD of the clinic one, not alongside it.
  if (shellOf(org) === 'FARM' && !isPlatformRole(role)) return ['livestock'];
  // 320 — a walker/groomer's own business gets the solo nav instead of the clinic one.
  if (isSoloShell(org) && !isPlatformRole(role)) return ['solo'];
  switch (role) {
    case 'SUPER_ADMIN':    return ['admin', 'clinic', 'supplier', 'freelancer', 'livestock', 'solo'];
    case 'MERCHANT_ADMIN': return ['admin', 'clinic', 'supplier', 'freelancer', 'livestock', 'solo'];
    case 'CLINIC_OWNER':
    case 'VET':
    case 'STAFF':          return ['clinic'];
    case 'SUPPLIER':       return ['supplier'];
    case 'FREELANCER':     return ['freelancer'];
    default:               return ['clinic'];
  }
}

/** 320 — the shells of a freelancer's own business. */
function isSoloShell(org?: OrgContext): boolean {
  const s = shellOf(org);
  return s === 'WALKING' || s === 'GROOMING';
}

/** Platform staff keep every audience and the switcher, whatever org they view. */
function isPlatformRole(role: string): boolean {
  return role === 'SUPER_ADMIN' || role === 'MERCHANT_ADMIN';
}

/**
 * Default audience to land on when a user logs in.
 * SUPER_ADMIN lands on Super Admin (their primary lens); a FARM org lands on
 * livestock. `org` is optional — omitting it is the pre-160 behaviour.
 */
export function defaultAudienceForRole(role: string, org?: OrgContext): AudienceId {
  if (shellOf(org) === 'FARM' && !isPlatformRole(role)) return 'livestock';
  if (isSoloShell(org) && !isPlatformRole(role)) return 'solo';
  switch (role) {
    case 'SUPER_ADMIN':    return 'admin';
    case 'MERCHANT_ADMIN': return 'admin';
    case 'SUPPLIER':       return 'supplier';
    case 'FREELANCER':     return 'freelancer';
    default:               return 'clinic';
  }
}

/**
 * Every page id the clinic menu can open (leaves, incl. sub-items and the
 * billable / procurement groups). App.canAccess uses it to apply a role's
 * sidebar allow-list to deep links too (2026-11-23).
 */
export const CLINIC_MENU_PAGE_IDS: Set<string> = (() => {
  const out = new Set<string>();
  const walk = (items: MenuItem[]) => items.forEach(i => (i.subItems?.length ? walk(i.subItems) : out.add(i.id)));
  walk(CLINIC_ITEMS); walk([BILLABLE_ITEMS_MENU, INVENTORY_PROCUREMENT_MENU]);
  return out;
})();
