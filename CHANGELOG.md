# Changelog

Product changelog for the VetHub Enterprise **frontend**. Every notable change —
pages, components, and data-shape expectations — gets an entry.

The frontend almost never touches database rows directly, so most entries are
🟢 None on **record impact**. The thing that *does* bite here is the other
direction: a page that reads or writes a field which **doesn't exist in the
backend DB yet**. So every entry also carries a **Data dependency** line — the
backend schema/migration that must already be live for the change to work.

This is documentation only — no runtime/UI component. Read it before you deploy
a page that touches new fields. The companion backend changelog (with the full
schema migration history) lives at
`vet-hub-enterprise-backend/CHANGELOG.md`.

---

## How record impact is rated

Shared scale with the backend changelog. For the frontend it usually answers:
_when this page reads/writes data, does it change rows that already exist?_

| Badge | Meaning (frontend) | Example |
|-------|--------------------|---------|
| 🟢 **None** | UI only, or reads/writes brand-new optional fields | New page, restyle, a new optional input that defaults empty. Existing records untouched. |
| 🔵 **Low** | Writes a value into a field on records users edit | Editing a client now also sets a previously-empty column. Only rows the user actively saves change. |
| 🟡 **Medium** | Bulk/derived writes across many existing rows | An import, a "recompute all", or a save path that rewrites linked records. |
| 🔴 **High** | Triggers destructive backend behaviour | A page that deletes/merges records or drops data. |

And the frontend-specific axis:

| Data dependency | Meaning | Risk if ignored |
|-----------------|---------|-----------------|
| **None** | Uses only columns that already exist | Safe to deploy anytime. |
| **Requires migration NNN** | Reads/writes a column added by a backend migration | If the page ships **before** the migration is applied, requests 404 / throw Prisma `P2022` (column does not exist). **Apply the migration first.** |
| **Graceful fallback** | Tolerates the column being absent (renders `null`/`[]`) | Safe to ship ahead of the migration; the feature just stays dark until the column lands. |

---

## Adding an entry

Prepend under `[Unreleased]`. Template:

```md
### <area>: <short title>  —  <YYYY-MM-DD>
- **What changed:** one or two lines.
- **Record impact:** 🟢/🔵/🟡/🔴 — what (if anything) it does to existing rows.
- **Data dependency:** None / Requires migration NNN / Graceful fallback.
- **Rollback:** revert the commit and rebuild (note anything extra).
- ⚠️ **Watch out:** sharp edges (omit if none).
```

Areas: `page` (a view/route), `component` (shared UI), `flow` (multi-step
journey), `data-shape` (a change in the API response the UI consumes), `config`
(build/env, e.g. `VITE_API_URL`).

---

## [Unreleased]

### page: plain landing hero for clinics and agrovets — 2026-12-02
- **What changed:** the hero reads "Run your clinic(s) or agrovet(s) from one app." with a clinic on a laptop, an agrovet's till on a tablet and a visit on a phone (real staging demo screens, `public/landing/hero-*.webp`). It replaces the rotating photos and the slot-reel headline of 2026-11-12. Pet shop till: an emoji clinic logo shows as the emoji, not a broken image.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### fix: supplier dashboard counts till sales; Products shows live stock — 2026-11-12
- Dashboard revenue (total, this month, sparkline) now includes completed till sales from every branch, cut by the date range. Shops with a till get a "Today" card; "Completed sales" counts till sales.
- Products page re-reads stock every time it opens (it showed a 30-minute saved copy), and a till sale clears saved product/stock lists.

### page: till payment screen, sales table, Shift hidden — 2026-11-12
- Payment: "Amount due" hero, Cash / M-Pesa / Card cards, a received/change panel ("Change to give" in green, "Still to pay" in red), note buttons, "Complete sale · KES …".
- Sales: a table on a desk (time, receipt, items, paid by, customer, cashier, status, total) under Takings / Sales / Average, with search; cards on a phone.
- Shift tab hidden. The header shows who is signed in, and the role only to the owner.
- Branches follow the plan: without Supplier Pro the till sells from the main branch and shows the others as "+N branch · Pro" (backend refuses other branch ids).

### page: supplier till (POS) sell screen redesigned — 2026-11-12
- Product cards carry a colour block by category (or the shop's photo), the stock left, a large price "per bag/bottle", and an add button.
- Categories are counted cards in their shelf colour; Best sellers / Low stock / Sold out / Never sold carry counts.
- Header: shop logo, today's takings, online and scanner state, clock, who is on the till.
- Cart lines show the product swatch, "price × qty", a stepper whose minus becomes a bin at one; one big Charge button with the total.
- Fixed: an empty shop showed "Loading the catalogue…" forever; it now shows skeletons while loading and "Your shelf is empty" with an Add products link.
- Fixed: the search text ran under the search icon ("Scan" read as "Sean").

### page: supplier Add Product is quick-add first, with "!" notes  —  2026-11-12
- **What changed:** "The basics" card holds name (typing searches the medicines catalogue in place; the separate Medical Products picker is gone), category, "You sell it by the…", "Price per <unit>", "How many <units> do you have?" and "Show it to clinics?". Everything else (cost and profit, packs, minimum order, low-stock alert, Medicine/Consumable + sub-groups, SKU, maker, country, photo, description) sits under a collapsed "More details (optional)", open by default when editing. Every field has a plain-words heading and an amber "!" note. A blank SKU is generated (`NAME-XXXX`). Catalogue units are matched to the unit list ("Tablets" → `tablet`); "each" reads as "item". Preview prices format as money.
- **Record impact:** 🟢 None. Same payload; SKU is filled in when left blank.
- **Data dependency:** None (`@@unique([supplierId, sku])` already live).
- **Rollback:** revert the commits and rebuild.

### component: supplier dashboard redesign  —  2026-11-12
- **What changed:** for suppliers, the Overview/Wallet tabs, the plan banner and the listings-used strip are gone. The page opens on the date range; a Wallet button sits at the far right and shows only to the supplier's OWNER (no `supplierRole` counts as owner). Money cards are full-colour gradients (pine, ocean, gold, violet) with a 6-month sparkline; count tiles are tinted per colour and click through; panels get coloured icon chips, illustrated empty states, a gradient revenue line, a donut with the order total in the middle, gradient bars for top clinics and multi-colour category bars. Admins keep their Charts / Suppliers / Wallet tabs.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### page: homepage hero says what VetHubCore does  —  2026-11-12
- **What changed:** the hero headline now reads "Everything your [Vet Clinic / Agrovet / Pet Boarding] runs on. All in one place." in place of "The operating system for veterinary practice." The business type drops in like a slot reel every 3 seconds (`SlotWord`; no movement under reduced motion). Under it, one line each for vets, pet and farm owners, and suppliers. The "Welcome to VetHubCore" line and logo lockup are gone, the "Run with confidence" section is hidden, and the modules section is retitled "Every room in the clinic. One system." Title, share tags, `utils/seo.ts` and the `index.html` fallback say "Vet clinic software for bookings, records and billing". No M-Pesa in the headline, title or previews, because VetHubCore sells beyond Kenya; it stays in the payments FAQ and feature list.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commits and rebuild.

### component: front desk sidebar shows only patient and client work  —  2026-11-07
- **What changed:** Front Office and Receptionist no longer see Farm, Inventory & Billables, or Suppliers & Orders (Suppliers & Orders returns with the Suppliers grant). Their role preset drops page access to products, services, procedures, workflows and packages, and `canAccess` blocks purchase orders for them. Emergency, boarding, grooming, petshop, pharmacy, medical, inpatient, bills and taking payment are unchanged.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** a desk person whose role is set to Manager still sees everything; change their role. `clinic-billables` still opens by direct link, because the `billables` grant also owns the `bills` queue.

### config: homepage readable by crawlers — real HTML in #root, shorter meta description  —  2026-10-28
- **What changed:** `index.html` fallback moved out of `<noscript>` into a plain `#seo-home` block (H1/H2s, feature list, nav + footer linking About, Contact, the country pages, signup/login). Seobility read the apex as 0 words / no H1 / no internal links. Meta description cut to 148 chars. An inline head script hides the block on any path but `/`.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** this is the home page's crawlable copy — keep it in step with the landing page's claims.

### flow: walkers and groomers sign up as their own business  —  2026-10-28
- **What changed:** Sign-up offers "Dog walker" and "Freelance groomer" (shells `WALKING` / `GROOMING`); those orgs get a short "My Business" sidebar (Today, Bookings, Jobs, Clients, Pets, Invoices, Payments, Earnings, settings/helpers/billing) instead of the clinic nav. Admin Freelancers shows each one's kind (own business vs locum) and Add can create either.
- **Record impact:** 🟢 None.
- **Data dependency:** Requires backend migration 320 and commit c929155 (`/users/freelancers/business`, `kind` on the list). Older backend: business freelancers simply don't appear.
- **Rollback:** revert the commit and rebuild.

### page: Admin Freelancers rebuilt — tiles, charts, directory, Add  —  2026-10-28
- **What changed:** KPI tiles, scope dropdown, Charts | Directory, Add Freelancer modal (the page had no create path).
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert 83781f02.

### page: Admin dashboard is platform-only; Clinics and Suppliers carry their own dashboards  —  2026-10-28
- **What changed:** SUPER_ADMIN's Dashboard drops the Platform / Clinic / Supplier toggle and shows one Platform Dashboard (clinics, marketplace, freelancers, subscriptions; side tiles click through). Tenants → Clinics gains a Dashboard tab (the old Clinic View) and Clinics + Suppliers both get a search dropdown in the header that scopes the page (same scope as the sidebar switcher). `SupplierMetricsDashboard` and `ScopePickerModal` removed (orphaned).
- **Record impact:** 🟢 None — read-only views.
- **Data dependency:** None — existing `/admin/platform-metrics` and `/admin/supplier-metrics`.
- **Rollback:** revert the commit and rebuild.

### component: Collect panel chase glow; profiles open on Financials → Invoices  —  2026-10-26
- **What changed:** amber travelling-border glow (`.chase-glow`) on Select all and unpaid untick'd invoice rows; client and pet profiles put Financials first and land on Invoices.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert a833d3e2.

### component: "Ask a vet to inspect" — buyer request flow + clinic inbox  —  2026-09-29
- **What changed:** redesign slice 5. New `RequestInspectionModal.tsx` — buyer
  filters by expertise ('Livestock'/'Poultry', new `specialties` values) or
  searches by name/town, picks a clinic, sets a preferred date and what to
  check. Listing detail page shows a new "Ask a vet to inspect" button plus
  any completed, seller-attached reports. Deals tab now shows sent/received
  inspection requests alongside marketplace orders, with a cancel action.
  Clinic side: new `InspectionRequestsView.tsx` under `components/livestock/`
  — deliberately the SAME shared primitives as `FarmVisitsView.tsx`'s
  call-out queue (`LivestockPage`/`Card`/`Modal`/`SegmentedFilter`), per
  John's direction that practitioner and farmer workflows should read as one
  system, not carry unrelated chrome.
- **Bug found and fixed**: the new "Inspections" sidebar item was placed
  under the Livestock-AUDIENCE sidebar only — but a buyer can send a request
  to ANY clinic carrying the specialty tag, not just farm-shell ones. Tested
  with a real general clinic (small-animal specialties, no farm shell) and
  confirmed it had no way to see a request sent to it. Fixed by also adding
  the item to the ordinary clinic sidebar's existing "Farm" submenu group
  (`showWhenLocked: true`, same as its siblings — no Farms add-on required to
  receive a request, the cost sits on the buyer's plan).
- **Also fixed in passing**: "Start a Quick Visit" (a walk-in-counter button)
  now also hides for any FARM-shell account, not just the `FREELANCER` role —
  a vet officer or clinic owner running a livestock practice does call-outs,
  not a walk-in counter, and was still seeing it because the old check only
  looked at role, not shell.
- **Record impact:** 🟢 None — reads/writes only the new backend tables.
- **Data dependency:** Requires backend migration 313 (see backend
  CHANGELOG, same date). Already live on staging.
- **Rollback:** revert `2b0e1172` (feature) + `56e4bc77` (menu placement fix).
- **Tested:** `tsc --noEmit` clean (94 baseline, unchanged), `eslint` clean.
  Verified live on staging end-to-end with two genuinely different real
  accounts (buyer ≠ seller — the backend correctly rejected the first attempt
  where I'd accidentally used the same account for both) and a real clinic
  (specialties temporarily extended for the test, then restored exactly):
  request → clinic finds it by searching expertise → accepts → submits a
  report → report renders on the listing for the buyer.

### component: sell-form "Pick from My Farm" prefill + draft-saving  —  2026-09-29
- **What changed:** completes redesign slice 2. New `PickFromFarmModal.tsx` —
  lists the seller's named farm animals (`clientPortalAPI.listFarmAnimals`),
  picking one prefills species/breed/sex (age computed from `dob`, weight from
  `weightValue` when the unit is kg) plus **verified** health chips derived
  from `clientPortalAPI.farmMedical`'s treatment history: a VACCINATION or
  DEWORMING record within the last 12 months on that specific animal
  (`farmTreatment.farmAnimalId`) pre-toggles the matching chip, and
  `isPregnant`/`isLactating` do the same for In-calf/Milking. Manual entry is
  untouched as the fallback — the picker only ever sets fields, never removes
  the option to type them by hand. Also: the sell form now autosaves to
  `localStorage` (400ms debounce) while open and restores on next visit if
  non-trivial (a title or description present) — same problem the Visit
  Wizard's autosave solves, no server-side draft involved since
  `createListing` always publishes immediately by design (see the service's
  own comment) and this doesn't touch that.
- **Record impact:** 🟢 None — reads existing farm/animal/treatment data,
  writes nothing new.
- **Data dependency:** None beyond what slices 1–2 already required.
- **Rollback:** revert commit `c6b80552` and rebuild.
- **Tested:** `tsc --noEmit` clean (94 baseline, unchanged), `eslint` clean.
  Verified live on staging: created a real named animal with real vaccination
  + deworming records via the API, picked it in the browser, confirmed every
  field including all three verified chips pre-toggled correctly. Separately
  confirmed the draft survives a full page **reload** (not just a component
  remount) — typed a title, hard-reloaded the tab, reopened Sell, title was
  still there.
- ⚠️ **Watch out:** the overnight demo-reseed cron (`DEMO_RESEED_CRON`, staging
  only) regenerates demo client/farm ids and wipes any manually-granted test
  subscription — don't assume a staging test account's entitlements or ids
  from a previous session are still valid; re-check before testing.

### component: sell-form photos, health chips, contact preference, price-on-request  —  2026-09-28
- **What changed:** redesign slice 2. New `ListingPhotoUploader.tsx` (up to 6
  photos, presigned direct-to-R2 upload via a new `marketplaceAPI.photoUploadUrl`
  + the existing `uploadsAPI.putToSignedUrl`, drag-to-reorder via `@dnd-kit`,
  first photo is the cover). Health/extras chips (Vaccinated/Dewormed/
  In-calf/Milking with a litres-per-day sub-field/Registered — server-validated
  against a fixed set, not free text). Contact-preference picker (in-app/phone/
  WhatsApp). "Price on request" toggle — disables and bypasses the price field's
  validation. Unit switched from free text to a constrained `<select>`. County
  suggestions expanded from a hand-picked 14 to the real 47. Live preview
  updated to show the cover photo, health chips, and "Price on request" in
  place of a price.
- **Record impact:** 🟢 None — additive fields, all optional, existing listings
  unaffected.
- **Data dependency:** Requires backend migration 312 (see backend CHANGELOG,
  same date) — `unitPrice`/`priceOnRequest`/`healthTags`/`milkingLitersPerDay`/
  `contactPreference` on `MarketListing`, and the new `photo-upload-url` route.
  Already live on staging as of this entry.
- **Rollback:** revert commit `448caba7` and rebuild. Backend fields are
  additive and safe to leave in place even if this frontend commit is reverted.
- **Tested:** `tsc --noEmit` clean (94 pre-existing errors, unchanged), `eslint`
  clean. Verified live on `app-staging.vethubcore.com`: real photo uploaded to
  R2 and rendered back (checked `img.complete`/`naturalWidth`, not just that a
  `<img>` tag existed), health-chip toggle + litres sub-field, contact-preference
  picker, price-on-request disabling the price field and the submit gate
  correctly, 47 counties in the datalist. Backend verified independently via
  curl: valid create succeeds, invalid health tags are silently dropped (not
  rejected — matches the "known set" design), missing price without
  price-on-request correctly 400s, the CHECK constraint holds.

### component: client portal shell now fixed-viewport, sell-form redesign slice 1  —  2026-09-28
- **What changed:** `ClientLayout.tsx` shell rebuilt on the Rekodi pattern —
  `fixed inset-0 flex` root, side rail is a real `h-full` flex child instead
  of a `sticky` box that only looked as tall as its own content, `<main
  id="cp-main-scroll">` is now the single scrolling element. `CpPage.tsx`
  gains an optional `section` prop (breadcrumb trail) and `aside` prop
  (switches to a 2-column `xl:` layout, sticky right rail). `ClientMarket.tsx`
  sell-something form ("`/client/market`"): 2-col layout with a live "buyers
  will see" preview, inline field validation replacing submit-time-only
  toasts, real `List it` disabled logic, styled checkbox (was a bare native
  one), responsive field grids (were fixed 2/3-col with no mobile stacking),
  "Mixed" sex option hidden at qty=1, KES-prefixed price input, promo copy
  "See Farmer" → "Upgrade to Farmer plan". Also fixed a real live bug hit
  while in this file: it imported `toast` from `react-hot-toast`, whose
  `<Toaster/>` is never mounted anywhere in the app — every toast from this
  file (including the "Listed" success message) rendered nothing. Switched to
  the app's real, mounted toast (`services`). `.cp-label` size bumped
  (0.72rem → 0.78rem, tracking eased) — portal-wide, every field label uses
  this class. Dark-mode-only `.cp-topnav` gradient now blends from the body's
  own dark tone instead of sitting as a flat disconnected green block.
- **Record impact:** 🟢 None — UI/CSS only, no new fields read or written.
- **Data dependency:** None.
- **Rollback:** revert commit `d87936af` and rebuild.
- ⚠️ **Watch out:** `window.scrollTo` no longer resets scroll on navigation
  inside the client portal — the scroll container is now `#cp-main-scroll`,
  not the document. Any NEW client-portal code that calls `window.scrollTo`
  will silently no-op; use `document.getElementById('cp-main-scroll')?.scrollTo(...)`.
  Also: `.cp-input`'s own `padding: 0 0.85rem` shorthand beats a Tailwind
  `pl-*` utility on the same element (equal specificity, CSS load order) —
  use an inline `style={{ paddingLeft }}` for any prefixed input, not `pl-*`.
- **Scope note:** slice 1 of 6 of a larger client + farm-practitioner portal
  redesign (John's brief, 2026-09-28). Still open: photo upload, "pick from
  My Farm" prefill, health/extras chips, contact preference, draft-saving,
  market browse filters (species/price already supported by the API, just
  never wired into the UI), and the farm-practitioner portal pass. Same
  promo-copy fix ("See Farmer" → "Upgrade to Farmer plan") should also be
  applied to the other two places it's duplicated: `ClientFarms.tsx` and
  `ClientFarmMedical.tsx` — not done yet, same pattern, quick.
- **Tested:** `tsc --noEmit` clean (0 new errors vs. baseline), `eslint`
  clean, verified live on `app-staging.vethubcore.com` (not just localhost)
  at 1440px and 400px via Playwright — full-height sidebar, 2-col sell form,
  live preview updating, inline validation, styled checkbox all confirmed
  working in the real served bundle (grepped the deployed JS for two new
  strings to rule out a stale-cache false positive).

### data-shape: 4 new permission grants added to the staff catalog  —  2026-09-16
- **What changed:** `constants/permissions.ts` gains `manage_supplier_payments`,
  `manage_expenses`, `manage_record_sharing`, `manage_handshake_settlements` (all `live: true`,
  new "Suppliers" category). Owner/Manager have them by default (`ROLE_DEFAULT_PERMISSIONS` uses
  `ALL_IDS` for those two roles); every other role needs an explicit grant through the existing
  `ModulePermissionsEditor` — no new UI needed, it renders `ALL_PERMISSIONS` by category already.
- **Record impact:** 🟢 None.
- **Data dependency:** None — matching backend gate ships same day (see backend CHANGELOG).
- **Rollback:** revert the commit.
- **Why:** closes the frontend half of four ungated backend routes found in the 2026-09-15
  billing gap-hunt. See [[Permission grant audit trail]] in the vault.

### component: Refund built out in Client Account Hub  —  2026-09-15
- **What changed:** the "Refund" quick action opens a picker listing every settled payment
  (flattened from `billing.invoices[].payments[]`, one row per settlement so a payment covering
  several bills offers several targets), pre-fills the full applied amount, requires a reason,
  confirms before submitting, then calls `transactionsAPI.refundSettlement`. Disabled when
  there's nothing to refund.
- **Record impact:** 🔵 Low — writes only against the specific settlement/visit a staff member
  picks and confirms; nothing else moves.
- **Data dependency:** Requires the backend's `settlementId` field on `ClientInvoice.payments`
  (same-day change, ships together).
- **Rollback:** revert the commit.
- **Why:** scoped with John (2026-09-15) — a refund has to return the money to the client's
  account, not just close the invoice. See [[Test report 2026-09-15]] in the vault.
- ⚠️ **Watch out:** money-movement UI. Test on staging against a real settled payment before
  prod — confirm the client's credit balance actually increases, not just that the toast says success.

### component: four more dead reports buttons wired up  —  2026-09-15
- **What changed:** Reports & Analytics quick-report pills — "A/P Aging Report" now routes to
  the existing Payables page (`onNavigate('payables')`), same pattern as the earlier A/R fix.
  "Revenue by Vet" and "Revenue by Department" now scroll to their own existing cards on the
  same page (`Top Veterinarians`, `Revenue by Department` donut) — both were already fully
  built and populated from `financeBI`, just not linked from the pill. "View All Insights" now
  actually expands the Business Alerts & Insights list past its 6-item cap instead of toasting
  "coming soon"; the button hides itself when there's nothing more to show.
- **Record impact:** 🟢 None — all four are navigation/display only, no writes.
- **Data dependency:** None — reuses data already being fetched on this page.
- **Rollback:** revert the commit.
- **Why:** same 2026-09-15 gap-hunt pass ([[Test report 2026-09-15]]). Leaves 10 of the
  original 17 dead buttons still parked: Refund, Credit Note, Payment Plan, per-row "more
  actions", and 6 report generators that need either real accounting infrastructure
  (Balance Sheet, Trial Balance — no chart-of-accounts/ledger exists in this codebase at all)
  or a product design decision before they're safe to build.

### component: three dead billing buttons wired up  —  2026-09-15
- **What changed:** Client Account Hub's "Email Statement" quick action now calls
  `clientsAPI.emailStatement` (confirm dialog first); the "Edit credit limit" pencil next to
  Payment Information opens a `dialog.prompt` and saves via `clientsAPI.update({ maxDebt })`
  (Preferred Method stays read-only — it's derived from payment history, not a stored field).
  Reports & Analytics' "A/R Aging Report" quick-report pill now routes to the existing
  Receivables page (`onNavigate('receivables')`) instead of a "coming soon" toast — that page
  and its data were already fully built, just not linked from here.
- **Record impact:** 🟢 None, except editing a client's credit limit which is 🔵 Low (writes
  `maxDebt` only on the client a staff member explicitly edits).
- **Data dependency:** None — all three reuse existing backend endpoints/fields.
- **Rollback:** revert the commit.
- **Why:** found during a 2026-09-15 gap-hunt pass — these were stub buttons left over from
  earlier UI work ([[Test report 2026-09-15]] in the vault). Refund, Credit Note, Payment
  Plan, per-row "more actions", and the nine other Quick Reports pills are still stubs,
  deliberately deferred to a separate scoping pass.

### app: smooth scroll on the landing nav, and SQV moves to the top bar  —  2026-09-08
- **Smooth scroll (user: "lets have smooth scroll ... when user clicks a menu").** The
  landing nav's in-page links (`#modules`, `#testimonials`, `#faq`) now glide, and a
  `/#faq` deep link lands on the section instead of the top of the page.
  - Handled in JS — `preventDefault` + `scrollIntoView`, with `replaceState` keeping the
    URL shareable without letting the browser jump there itself.
  - ⚠️ **The deep-link case was genuinely broken and is the real fix.** The browser
    resolves the hash before React has painted these sections, finds nothing, and never
    looks again — so a shared `/#faq` link silently landed at the top. It now retries
    across a few frames until the target exists.
  - ⚠️ The three targets carry `scroll-mt-24 md:scroll-mt-28`; the nav is `fixed` (~76px)
    and without it the section boundary lands underneath the bar. `scrollIntoView` honours
    scroll-margin, so one mechanism covers both paths.
  - `prefers-reduced-motion` falls back to an instant jump — smooth scrolling is a known
    migraine and vestibular trigger.
  - ⚠️ **A NOTE FOR THE NEXT DEBUGGER.** Measured from an automated/background tab, smooth
    scrolling looks completely broken — `scrollY` never moves. **A hidden tab gets no
    animation frames**, so `behavior: 'smooth'` (and any rAF tween) is a no-op there, while
    a plain `window.scrollTo(x, y)` still works because it is synchronous. Check
    `document.visibilityState` before concluding anything about scroll code.
  - **Two corrections to earlier passes of this change**, both from bad measurement rather
    than bad code: (1) a first pass set `scroll-behavior: smooth` on `<html>` and reported
    the anchor clicks as never firing — that came from a synthetic ref-click that never
    reached React; (2) a second pass replaced native smooth with a hand-rolled rAF tween on
    the belief that native smooth was a no-op on this page — that was the hidden-tab effect
    above. Native smooth works. The tween was reverted; the page keeps the simpler code.
- **SQV moved to the top bar (user: "SQV btn to be b4 tour btn").** It sat in the
  Appointments toolbar; it now sits in the global Navbar, immediately **before** the tour
  button. A walk-in does not arrive while you happen to be on the bookings page, so the
  action belongs in the bar that is always there.
  - ⚠️ **Clinic-side roles only.** The same Navbar renders for suppliers, freelancers and
    platform staff, and "start a visit" means nothing to a seller — it would navigate them
    to a view their sidebar does not carry.
  - **Removed from the Appointments toolbar**, not duplicated: two SQV buttons on one
    screen is worse than one in the right place. Dead `Zap` import dropped with it.
  - Still navigates by `vethub:navigate` event, so it needs no threading through `App.tsx`.
- **Record impact:** 🟢 None — UI only.
- **Rollback:** revert the commit.

### admin: tier-0 band plans, and a shell selector on the plan editor  —  2026-09-06
- **What changed:** migration 286 makes tier 0 a **band** (Practitioner / Boarding /
  Grooming / Counter), so tier 0 no longer means "add-on". The plan editor's tab filter now
  tells a band plan apart by its **`shell`** — without that they file under Add-ons, visible
  but in the wrong list and described wrongly. Anything else tier-0 and not an add-on is
  still the CLIENT free rung.
- **New control: "Sets app shell on purchase"** — `Leave unchanged` (every ladder plan) or
  Clinic / Farm / Boarding / Counter. Choosing one means buying the plan moves the account
  onto that navigation, which is what makes Practitioner different from Basic beyond its
  key list.
- **Record impact:** 🟢 None — UI and types only.
- **Data dependency:** backend migration **286** (`clinic_subscription_packages.shell`).
- **Rollback:** revert the commit.

### admin: Grants & Bundles — a screen for entitlements outside any plan  —  2026-09-06
- **What changed:** new page under **Billing & Plans → Grants & Bundles**
  (`grants-bundles`). Migrations 284 and 285 shipped API-only, which meant in practice only
  an engineer could issue a grant or author a rule. Two panels, because they are two
  different jobs:
  - **Grant to one account** — pick account type + id, look up what it already holds, then
    issue one or more keys with a source, an optional day count and a **required reason**.
    Live grants list with their reason and end date; expired/revoked ones collapse into a
    disclosure, because a revoke is soft and the audit trail is the point. Revoke is one
    click.
  - **Bundle rules** — list, activate/deactivate, and author "when the account holds ALL of
    X, grant Y" with an audience, a tier floor and a duration. **Run reconcile** applies
    rules immediately instead of waiting for the hourly sweep — waiting an hour to learn
    whether a rule works is a bad way to author one.
- **Feature keys render through `featureCopy()`**, so the picker shows *Boarding* rather
  than `view:boarding` — the module catalogue (280) paying off.
- **The unconditional guard is mirrored client-side**: a rule with no condition and no tier
  floor fires for every account in its audience, so the page asks for confirmation *before*
  the request rather than surfacing a 400 the admin has to interpret.
- **Record impact:** 🟢 None — UI only.
- **Data dependency:** backend migrations **284** and **285**, and the
  `/entitlement-grants` + `/bundle-rules` routes (SUPER_ADMIN / MERCHANT_ADMIN).
- **Rollback:** revert the commit; both APIs stay usable directly.

### app: the sidebar picks its audience from `shell`, not a boolean  —  2026-09-06
- **What changed:** `Clinic.shell` (`CLINIC | FARM | BOARDING | COUNTER`) is carried through
  the app and drives `audiencesForRole` / `defaultAudienceForRole` in place of
  `org.isLivestock`. `menus.ts` gains `shellOf()`, and `Sidebar.tsx` passes the shell down.
- **All FIVE mappers updated** — this is the field-by-field trap that migration 160's one
  boolean already walked into: `types.ts` `Clinic`, `ClinicContext` interface,
  `ClinicContext.transformApiClinic`, `AuthContext.extractAndCacheClinicData`, and
  `clinics.api.ts` `Clinic`. Miss one and a farm org renders the clinical sidebar after a
  refresh while the API returns the right value.
- **Record impact:** 🟢 None — reads only.
- **Data dependency:** backend migration **283**. **Every read falls back to
  `isLivestock ? 'FARM' : 'CLINIC'`**, so a session cached before 283 — which has no `shell`
  field at all — still lands on the right navigation. That fallback is load-bearing on the
  `AuthContext` path specifically, which reads from `localStorage`.
- ⚠️ **BOARDING and COUNTER resolve to the CLINIC nav for now, on purpose.** Their own
  navigations are phase D, and routing them somewhere that does not exist would render an
  empty sidebar. No org can hold either shell yet, so the branch is unreachable today.
- **Rollback:** revert the commit; the boolean path is untouched underneath.

### admin: configure what the free trial includes, per persona  —  2026-09-06
- **What changed:** the plan editor gains a **Free trial** control and a **Trial length in
  days** field. Marking a package as the trial makes it define what new sign-ups on its
  audiences get while trialling — instead of the old hardcoded "everything for 35 days".
  Selecting it clears `isAddon`, because a trial is resolved, never bought.
- **Per persona:** the trial is an ordinary package row, so its `audiences` do the work —
  one trial for clinics, another for suppliers, another for farms, each with its own
  feature grid. No new screen.
- **Record impact:** 🟢 None — UI and types only.
- **Data dependency:** backend migration **282** (`is_trial`, `trial_days`). Without it the
  fields are ignored and trials keep granting everything.
- ⚠️ **Watch out:** give the trial MORE than the entry plan but not everything — a trial
  that includes the top tier leaves nothing to sell. Leaving trial days at 0 keeps the
  built-in default (35 clinic / farm, 40 supplier).
- **Rollback:** revert the commit.

### admin: the Region selector is gone from both package editors  —  2026-09-06
- **What changed:** the `Region` type and every region control were removed from
  `SubPackagesAdminPage`, `SupplierPackagesAdminPage` and both package API modules.
  Creating a package no longer asks for a region, and the supplier plan card now shows the
  **currency** where it used to show the region.
- **Why:** region never did anything. The backend's region filter was commented out in
  migration 008 and never re-enabled, so the selector made admins choose a value that
  changed nothing — while the API still rejected a create without it. Backend migration
  **281** drops the column.
- **Record impact:** 🟢 None — UI and types only.
- **Data dependency:** backend migration **281** must be live. Sending `region` to the new
  backend is harmless (it is ignored), but reading `p.region` off a package would now be
  `undefined` — hence the supplier card change.
- **Rollback:** revert the commit; the backend ignores an extra `region` field either way.

### entitlements: module names now come from the server  —  2026-09-06
- **What changed:** module metadata — name, blurb, and the route each key gates — moved to
  the backend `modules` table (migration 280). `services/modules/moduleCatalog.api.ts`
  fetches `GET /modules`, and `hydrateModuleCatalog()` in `services/entitlements.ts`
  overlays it onto `FEATURE_COPY`, `KEY_LABEL`, `VIEW_KEY` and `BASELINE_KEYS`.
  - Fetched once per signed-in user from `PlanAccessProvider`, **admins included** —
    platform staff bypass plan gating but still need module names to render the admin
    plan editor, which is exactly where missing labels showed up as raw key suffixes.
  - The hardcoded maps are **kept as the fallback floor**. A module the server knows wins;
    a module only the maps know still works; an unreachable API changes nothing.
  - ⚠️ It MUTATES the exported map objects rather than replacing them, because `App.tsx`
    and `PlanFeaturesPanel.tsx` import them by reference — rebinding would leave those
    consumers holding the old object.
- **What this fixes:** 65 of the 91 keys had no `FEATURE_COPY` entry and fell through to a
  derived title. Three — `view:community`, `community:participate`, `livestock:basic` —
  are granted by nine prod packages and appear in no frontend catalog at all, so the admin
  plan editor could not display or toggle them. All now carry real names.
- **Record impact:** 🟢 None — reads only.
- **Data dependency:** backend migration **280** must be live, and `GET /modules` served.
  Without them the app silently keeps the old hardcoded behaviour.
- **Rollback:** revert the commit; the maps are untouched and still complete.

### clinic: the global catalog is the way out of an empty medicine search  —  2026-09-05
- **What changed:** new `components/clinic/shared/GlobalCatalogPicker.tsx`, wired into all
  three medicine searches — `wizard/steps/TreatmentStep` (the drug/item box),
  `InlineConsumableSearch` (the running-bill rail) and `shared/ConsumablePicker`
  (inpatient / boarding / grooming). "Not on your shelf" now offers the VetHubCore catalog
  instead of ending the sentence.
- **Record impact: 🟢 None.**
- **Data dependency:** backend `POST /inventory/from-catalog` and the widened `GET /drugs`
  serializer (`packSize`, `metadata`, `suggestedSellPrice`) — same-day backend entry. The
  picker degrades safely without them: the fields arrive `null` and only the prefill is
  poorer, nothing breaks.
- **Prefill is the point.** Unit, pack size, sell/cost units and per-item fees come off the
  catalog row. Sell price tracks cost through a 1.3 markup **until someone types in the sell
  box, and then stops for good** — a field that keeps overwriting what you typed is worse
  than one that never helped, and this one is a price. Dispense defaults to 1 (the only safe
  default for a drug); the shelf defaults to `packSize` — someone stocking mid-consult has a
  box in their hand.
- **⚠️ Two modes, not a lock.** With `view:inventory` the pick stocks and dispenses. Without
  it there is no shelf, so it charges the bill line directly and shows the upgrade against
  the stock count it genuinely cannot give — never a control that 403s.
- **⚠️ `refreshInventory()` after stocking** so the new product appears in the ORDINARY
  search next time; without it the same drug sends you back through the catalog forever.

### boarding: the stay page has no collapsibles left  —  2026-09-05
- **What changed:** `BoardingStayPage`'s `Disclosure` renders as a plain titled card —
  always open, no chevron, no toggle. Both panels it wraps (Stay details, Actions & charges)
  now show their content on arrival.
- **Record impact: 🟢 None.** Presentation only.
- **⚠️ This reverses 2026-08-20** ("make this info in a collapsible…", "this section to go to
  bottom collapsible"), on the user's instruction 2026-09-05: *"in boarding dont have any
  collapsible"*. Shipped shut, the page said nothing until you clicked twice — the rail
  carrying the open visit, grooming, pricing, the vaccine gate and the accruing charge read
  as empty. `summary` is kept and now renders beside the title, so the headline number (day
  count, accruing total) still leads.
- `defaultOpen` is accepted and ignored so no call site had to change.


### staff profile: restyled, and five settings tabs hidden  —  no migration
**1. Staff profile.** Reworked to the reference layout (user, 2026-09-03: *"just looks meh
n difficult to use"*).
- **Three cards for one person** became one. A full-height purple "Operational Status"
  panel whose entire content was the word ACTIVE is now a chip beside the name, next to the
  clinic-authorisation chips. Status is one fact, not a column.
- **Every value was uppercased**, so real data read as shouting *and* as placeholders —
  "DR. CYNTHIA NOLARI", "NOT_PROVIDED", "UNKNOWN". Labels stay small; **values now print as
  stored**. That single change does most of the readability work.
- The 2-column grid gave each of six fields a 32px icon tile, so six facts filled the
  screen. Three columns, inline icons, no tiles.
- The empty certifications state was a 2px-dashed eight-row block announcing nothing. One
  quiet line now.

**2. Clinic settings tabs.** Personnel, Categories & Services, Billables, AI and Billing are
**commented out of the tab bar, not deleted**.
- Each already has a home in the main nav — Personnel → Staff Directory, Categories &
  Services and Billables → Inventory & Billables, Billing → Finance — so carrying them here
  too made this the widest tab bar in the app and split "where do I change this?" across two
  places.
- The panels still render if `activeTab` is set to one of those ids, so deep links keep
  working and restoring a tab is uncommenting one line.
- **Record impact:** 🟢 None — presentation and navigation only.
- **Data dependency:** none.


### profiles: one place for actions on the patient and client headers  —  no migration
- **What changed:** on both headers, each column now reads *information above, actions
  below*, and the two action rows sit on the same line.
- **Why:** the patient header scattered actions through three bands — **Message owner /
  Book visit** hanging off the owner name on the left, alert and next-visit chips on the
  right, and payment meta beneath those. Nothing lined up, and the eye had no single place
  to look for "what can I do here" (user, 2026-09-03).
- The identity column is now a flex column with its buttons on `mt-auto`, so they pin to
  the bottom rather than floating under whichever line of detail happens to be last. The
  money column was reordered — payment meta (information) moved **above** the clickable
  chips (actions), which now carry the same `mt-auto` — so both rows land level.
- Same treatment on the client header, which already grouped its portal actions in one row
  but let it float.
- Nothing was added or removed: **same information, same buttons**, only their position.
- The patient buttons keep `whitespace-nowrap` — on a 390px phone the pair measured 244px
  inside a 180px column and *Book visit* was clipped off the screen.
- **Record impact:** 🟢 None — layout only.
- **Data dependency:** none.


### patients: sex is editable on the patient profile  —  no migration
- **What changed:** the **Sex** field on the patient profile is now an editable select
  (Unknown / Male / Female) instead of read-only.
- **Why:** it was the only thing blocking the edit. `EditPetModal` has always allowed sex,
  `updatePet` already accepts `gender` (`pet.service.ts:928`), and the profile save posts the
  whole `editedPet` — the field was simply flagged `editable: false` on the page where
  people actually look at the patient (user, 2026-09-03).
- The **blank "Unknown" option is deliberate.** Read-only mode prints "Unknown" for an unset
  sex, but a `<select>` whose value matches no option renders its FIRST one — so a patient
  with no sex recorded would have read "Male" the moment you pressed Edit, and saving
  anything else on the form would have quietly made that guess true. It also gives a way
  back to Unknown after a mistake.
- **Client gender was already editable** (a select on the client profile: Male / Female /
  Other, saved with the rest of the record) — checked rather than assumed, and left alone.
- **Record impact:** 🔵 Low — writes `gender` on the patient record when saved.
- **Data dependency:** none.


### billing: module record pages can add SERVICES and fees, not just stock  —  no migration
- **What changed:** the inpatient chart, boarding stay and surgery record each gain the
  shared `InlineServiceSearch`, next to the `ConsumablePicker` they already had.
- **The gap, stated properly.** These pages could always add **inventory**. What they could
  add of the *services* catalogue was either nothing (inpatient — a bespoke grooming-only
  picker) or a **single category** (`AddCategoryService` with `categoryKeyword` — `groom` on
  boarding, `surg` on surgery). So a cross-category charge — an **injection fee**, an IV
  set-up, a nursing charge, an anaesthesia top-up — had no home on any record page and had
  to be added over on the visit (user, 2026-09-03: *"i also aded injection fee and not
  here"*).
- **Why it was fixed this way.** The first instinct was a bespoke fee picker on the
  inpatient chart. The user pushed back — *"is this most robust way to fill in all gaps"* —
  and they were right: mapping the two shared pickers showed `ConsumablePicker` mounted on
  five pages while `InlineServiceSearch` was mounted only inside the visit world. The same
  half was missing from three pages, so the fix is mounting the component that already
  exists rather than writing a fourth bespoke picker.
- Procedure recipes come along for free — `InlineServiceSearch` already offers them.
- Each mount bills to the record's linked visit via `visitsAPI.addTask` and **deducts no
  stock**: a fee is not an item.
- The existing category pickers stay. They are a different job — a one-tap "add grooming
  service" that also drives the category's record creation — and live in the rail, not the
  day.
- **Record impact:** 🔵 Low — adds a task to the linked visit and its bill, on explicit pick.
- **Data dependency:** none.


### inpatient: adding a drug while EDITING an entry now actually dispenses it  —  no migration
- **What changed:** picking a drug in the MAR panel while editing an existing daily-sheet
  entry now deducts stock and bills it, exactly as it does on a new entry.
- **The bug:** the edit branch of `addLog` patched only the entry's `data`. The whole
  drug block — `consumablesAPI.log`, the stock deduction, the charge — ran **only on
  create**. So while editing you could search inventory, pick Ketamine, set the vials,
  toggle **Billable**, watch the panel promise *"deducts stock · KES 880"* — and **Save
  changes threw all of it away without a word** (user, 2026-09-03: *"how do i add it when
  editing"*). A form that lies about what it will do.
- **Why the old guard was wrong.** It skipped the drug for fear of deducting the same stock
  twice. But `startEditLog` calls `resetDrug()`, so the picker is **always empty when an
  edit opens** — a `drugItem` present during an edit can only be one the user just chose by
  hand, never a leftover from the original entry. Dispensing it adds a NEW consumable line,
  which is the entire reason for reaching for the picker.
- The dispense is now one helper shared by both paths, so create and edit cannot drift
  again. The over-stock refusal already sat above the branch and still covers both.
- **Record impact:** 🔵 Low — an edit can now deduct stock and add a billable line, which it
  previously (silently) would not. Only when a drug is actively picked; the over-stock
  guard still refuses.
- **Data dependency:** none.


### boarding: charges in the header, and back-dating  —  no migration
**1. The running total is in the header.**
- It was already computed — but inside the **Stay Details disclosure**, so the number
  staff quote at the desk needed a click to see (user, 2026-09-02: *"because i have to
  collapse"*). The inpatient chart has carried the same pill in its header all along.
- One `charges` memo now feeds **both** the header pill and the Stay Details fact, so the
  two can never print different totals. Nights + food + billable items, with the clinic
  day-rate fallback (`||`, not `??` — a stored 0 must fall back or the header reads KES 0
  next to a card reading the real rate).

**2. Back-date a stay.**
- New `POST /boarding/:id/backdate`, the twin of the inpatient one. A pet dropped off
  Friday but entered Monday was billed two days short, and the only fix was editing the
  drop-off silently — no preview, no reason, no trace.
- Same money contract as inpatient: `?preview=1` computes the delta without writing; the
  **settled-bill refusal fires on the preview too** (the answer to "may I?" must not change
  between asking and doing); a reason is required to apply; and a 90-day ceiling catches a
  mistyped year rather than clamping it. Confirm stays disabled until a priced preview and
  a reason both exist.
- ⚠️ **Boarding is not inpatient's flat nightly rate.** A stay can carry per-day overrides
  in `dailyRates`, so both sides of the preview go through `computeStayNights`. Multiplying
  nights by `dailyRate` would mis-state a mixed-rate stay, and the dialog would promise one
  number while `chargeStay` posted another. The response carries `mixedRates` so the UI
  declines to print a single rate.
- The audit lands on the **visit journey** as a billing event, not the care log — that
  sheet is rounds of care, and a system note there would render as a round with nothing
  ticked. Re-pricing runs outside the transaction; `chargeStay` is idempotent and adjusts
  by the delta rather than double-charging.
- `datetime-local` uses a local-time helper, not `toISOString().slice(0,16)` — the latter
  is wrong by the UTC offset, and in Nairobi a back-date to 09:00 would silently become
  06:00, crossing a day boundary and changing what is billed.
- **Record impact:** 🟡 Medium — applying moves `dropOffAt`, may move the visit date, and
  re-prices the stay and food lines on the bill. Refused outright on a settled visit.
- **Data dependency:** backend `42d98c2` must be live for the Back-date button to work.


### inpatient: a procedure's theatre tray no longer becomes ward medication orders  —  no migration
- **What changed:** admitting a patient after a procedure no longer prefills the chart's
  **Medication instructions** with the items that procedure consumed.
- **Why:** the carry-over (`AdmitInpatientModal.tsx`) took **every** medication on the
  visit. Admit after a neutering and the ward instructions came out as the whole theatre
  tray — ketamine, xylazine, meloxicam, suture, blade, gloves, drape. A blade and a drape
  are not drugs to administer, and the anaesthetic was given once on the table; none of it
  is a standing ward order (user, 2026-09-02: *"inpatient medicines are under the day
  administered"*). Inpatient dosing is logged per day on the chart as `MEDICATION` entries,
  so a recipe's items are already accounted for on the visit.
- Backend: the medication payload is built by an explicit **whitelist mapper** that never
  carried `procedureApplicationId`, so nothing downstream could tell a theatre consumable
  from a dispensed drug. It does now.
- ⚠️ **The payload is cached** under `appointment:<id>:medications`. Adding a field without
  bumping the key would have served the OLD shape for the whole TTL — the field reads
  `undefined` and the fix looks shipped while doing nothing, which is precisely what the
  `auth:user:v2` suffix exists to prevent. **All 7 references across three services were
  bumped together**; a partial rename would have broken invalidation instead of the shape.
- **Existing admissions keep the text they were saved with** — this only affects the
  prefill on new admits. Edit the field on the chart to clear an old one.
- **Record impact:** 🟢 None — changes what a form is prefilled with, writes nothing extra.
- **Data dependency:** backend `0ab3bc0` must be live, or every medication reads as
  non-procedural and the carry-over behaves as before.


### inpatient: the visit now links to the chart instead of describing it  —  no migration
- **What changed:** once a visit is admitted, the Treatment step shows **Open inpatient
  chart** next to the Inpatient badge, and the badge says whether the stay is admitted or
  discharged.
- **Why:** the badge read *"chart runs on the Admission step / linked chart"* — a sentence
  about a link rather than a link. The patient was in the ward, the visit knew it, and
  there was still no way through from the visit (user, 2026-09-01). Surgery has had
  "Open surgery page" in the same position all along.
- `openModule('inpatient')` resolves through `CATEGORY_TO_MENU_ID` exactly like every other
  module link. `openModule` was already on `StepProps`; `TreatmentStep` simply never
  destructured it.
- **Checked before changing anything:** the backend is correct here. For visit 2826
  `getAppointmentById` returns `hospitalizationId: "139"`, `hospitalizationStatus:
  "ADMITTED"`, and the admission row genuinely carries `appointmentId: 2826` — so the link
  between visit and stay was never broken. A visit page opened *before* the admission holds
  a stale copy and will not show the badge until it refetches; that is a staleness question,
  not a missing link.
- **Record impact:** 🟢 None — navigation only.
- **Data dependency:** none.


### procedures: removing a procedure now takes its fees and consumables with it  —  no migration
- **The bug:** deleting the procedure's service line left every other line the recipe had
  created still on the bill. A Neutering removed from the visit still charged anaesthesia
  fee, theatre fee, ketamine, xylazine, meloxicam, suture, blade, gloves and drape —
  **KES 4,163 for a surgery that is no longer on the visit** (user, 2026-09-01).
- **Why:** procedures are applied **anchorless** — `DiagnosticsStep` calls
  `apply(templateId, { appointmentId })` with **no `taskId`**. So the procedure's own
  service line is not an anchor; it is just one of the `generatedTasks` hanging off the
  `ProcedureApplication`, exactly like the fees and consumables. `deleteTask` removed that
  one row and left the application and its nine siblings behind.
- Note the schema makes this worse in the anchored case: `anchorTask` is `onDelete: Cascade`
  while `generatedTasks`/`generatedMeds` are `onDelete: SetNull`. Deleting an anchor task
  therefore destroys the application row and **orphans** its lines, so they can no longer
  even be removed as a group.
- **The fix:** removing a recipe line removes the whole application via
  `removeApplication`, which already deletes the generated tasks and meds and recomputes
  `totalCost` in one transaction — and already refuses when the visit is billed or when
  stock has been deducted. The confirm says plainly that the fees and consumables go too.
- Backend exposes `procedureApplicationId` on tasks so the UI can tell a recipe line from
  an ordinary one. Two of the three task queries `include` (scalar already returned); the
  third selects explicitly and needed the column. It is also mapped in `transformTask`,
  which is what the write-behind hash caches.
- **Record impact:** 🟡 Medium — one action now deletes several visit tasks and medication
  lines instead of one, and rewrites the visit's `totalCost`. All of it inside the existing
  guarded transaction; a settled or stock-deducted visit is still refused.
- **Data dependency:** backend `d2301d6` must be live for the UI to see the field. Until
  then the UI falls back to the old single-line delete.


### diagnostics: adding a service took several clicks — and results upload from the row  —  no migration

**1. The search result needed clicking two or three times.**
- `InlineServiceSearch` closed its list on the input's `blur` after 150 ms, and each result
  button tried to cancel that with `clearTimeout` in `onMouseDown`. **That guard never did
  anything.** The event order is `mousedown → blur → mouseup → click`, so the clear ran
  *before* `onBlur` had set the timer.
- The row therefore survived only by winning a 150 ms race. Hold the button a moment
  longer, or let the app re-render, and the list closed between mousedown and mouseup — the
  button unmounted, and **no `click` event was ever emitted**. Hence "takes a few clicks"
  (user, 2026-09-01).
- Fixed with `preventDefault()` on the result's `mousedown`, the canonical fix for this
  pattern: the input never loses focus, so no blur fires, no timer starts, and there is no
  race to lose. Applied to both the service list and the procedure-recipe list.

**2. "Upload result" on the request's ⋮ menu.**
- Attaches a scan, photo or PDF straight from the row. Previously the only route was
  **View result** → the inline editor → attach → save.
- It is a `<label>` wrapping a hidden file input, deliberately: a programmatic
  `input.click()` fired after a React re-render is outside the user gesture and browsers
  block it silently. A label opens the picker natively.
- New `attachResults.ts` holds the upload and the attachment shapes, because **the three
  record types store attachments three different ways** — lab `attachments: {url,name,kind}[]`,
  imaging `images: {url,description}[]`, surgery `images: string[]` (bare URLs). Spreading
  an object into surgery's array saves fine and silently attaches nothing. `InlineResultEditor`
  now shares that logic instead of keeping its own copy.
- A request with no result record yet says so rather than failing quietly.
- **Record impact:** 🔵 Low — attaching writes the file onto an existing lab/imaging/surgery
  record. Existing attachments are preserved, never replaced.
- **Data dependency:** none. Object storage must be configured (`STORAGE_*`); it is, on prod.


### wizard: Done → Next lands you at the top of the step you moved to  —  no migration
- **What changed:** changing wizard step scrolls the wizard card into view, so you arrive at
  the stepper and the new step's heading rather than partway down a form.
- **Why:** there was never any scroll code in the wizard. `completeAndNext`
  (`VisitWizard.tsx:354`) just called `next()`. The jump-to-top people saw was the browser
  clamping `scrollTop` when tall content was replaced by shorter content — so it only
  happened when the next step happened to be **shorter**, and otherwise dropped you into
  the middle of a form whose top you had never seen. It looked like a feature; it was a
  side effect (user, 2026-09-01).
- Keyed on `currentStep`, so **Back** and clicking a number in the stepper behave the same
  as Done → Next. Skipped on first render — opening a visit must not yank the page.
- `scroll-mt-20` clears the 64px fixed header (`<main>` carries `mt-16`), and
  `prefers-reduced-motion` downgrades the glide to a jump.
- `<main>` uses `overflow-x-clip` rather than `-hidden` on purpose (`App.tsx:3539`); clip
  does not create a scroll container, so vertical scrolling stays on the window and
  `scrollIntoView` targets the right thing.
- **Record impact:** 🟢 None — navigation only.
- **Data dependency:** none.


### settle: clicking Settle Invoice now takes you to the payment panel  —  no migration
- **What changed:** opening settle scrolls the payment panel into view.
- **Why:** `openSettleModal` flipped `workflowTab` to `'settle'`, but the panel mounts
  *below* the bill bar you just clicked. On a laptop it opened off-screen, so pressing
  **Settle Invoice** looked like it did nothing and you had to scroll to find the payment
  UI that had already opened.
- The scroll runs in an **effect keyed on `showSettleModal` + `workflowTab`**, not at the
  end of the click handler: the panel does not exist in the DOM until the state change has
  rendered, so scrolling inside the handler would target nothing. One `requestAnimationFrame`
  lets it lay out before we measure.
- `scroll-mt-24` on the wrapper keeps the panel header clear of the app chrome instead of
  tucking under it, and `prefers-reduced-motion` downgrades the glide to an instant jump.
- Every existing caller benefits — the bill bar, **Take Payment Now**, the pay gate, the
  summary preview and the client-balance row all route through `openSettleModal`.
- **Record impact:** 🟢 None — navigation only.
- **Data dependency:** none.


### documents: on desktop, "Share on WhatsApp" now opens WhatsApp  —  no migration
- **What changed:** the desktop share path goes to **WhatsApp Web**
  (`web.whatsapp.com/send?phone=…&text=…`) instead of the operating system's share sheet.
- **The bug:** the first cut gated on "can this browser share files?" That is the wrong
  question on a Mac. Safari and Chrome on macOS **do** support `navigator.share` with
  files — they open the *system* share sheet, which lists AirDrop, Mail, Messages, Notes
  and Freeform, and **no WhatsApp**, because WhatsApp is not registered as a share
  extension. A button labelled "Share on WhatsApp" visibly failed to offer WhatsApp.
- **The fix** asks about the **device**, not the browser capability (`isMobileDevice`).
  Handsets get the native sheet, where WhatsApp genuinely is. Desktops get the web link.
- iPadOS reports itself as `Macintosh` with an otherwise identical user-agent to macOS
  Safari, so the two are separated by `maxTouchPoints` — a real Mac reports 0. Verified
  against iPhone, Android, iPad, macOS and Windows user-agents.
- `web.whatsapp.com/send` is used rather than `wa.me` because `wa.me` bounces through an
  interstitial page first. With no phone number on file we fall back to `wa.me`, which at
  least offers a contact picker.
- **Record impact:** 🟢 None — presentation only.
- **Data dependency:** none.


### documents: Share on WhatsApp, and a Download PDF that actually downloads a PDF  —  no migration
- **What changed:** every clinic document — invoices, receipts, certificates and
  medical/boarding/grooming reports — now generates a **real PDF**, and leads with
  **Share on WhatsApp**.
- **The bug being fixed:** `printElementAsPdf` never made a PDF. It opened a window and
  called `window.print()`, so "Download PDF" was a print dialog wearing a costume, and on a
  phone it was close to useless. There was also no file at the end of it, so there was
  nothing to send anyone.
- **New `components/clinic/shared/documentShare.ts`** rasterises the document and lays it
  into an A4 PDF, giving us an actual `File`. That file is the whole point:
  - **phone** → `navigator.share({ files })` opens the native sheet; picking WhatsApp
    attaches the PDF itself.
  - **desktop** → no browser reliably shares files, so we save the PDF and open WhatsApp
    Web pre-addressed to the client. The toast says so plainly rather than leaving someone
    staring at an empty draft wondering where the invoice went.
- The share caption also links the client to the **pet-owner portal**, derived from
  `window.location.origin` so a staging clinic links to the staging portal. Attachment and
  portal do different jobs: the attachment is what sits in their chat, the portal is where
  they pull the document down again in six months once that chat is buried.
- **This is not the WhatsApp Cloud API** and deliberately so. It needs no `WHATSAPP_*`
  credentials (prod has none), no Meta
  template approval, and it is not subject to the 24-hour customer-service window. Staff
  taps, WhatsApp opens.
- **Two traps the renderer has to handle**, both easy to miss:
  1. **Dark mode.** `dark:` variants key off `.dark` on `<html>` (`App.tsx:855`) and a clone
     stays inside that root, so a clinic working in dark mode would have exported a black
     invoice. The class is stripped for the capture and restored in `finally` — including
     when the render throws, or we would strand the app in light mode.
  2. **`print:hidden`.** That is this app's existing convention for "chrome, not document",
     but it is a print-media rule and does not apply to an off-screen clone. Without
     stripping those nodes the PDF came out with a "Print / Save PDF" button rendered
     inside it. `data-nopdf` does the same job explicitly.
- `jspdf` + `html2canvas-pro` are dynamically imported, so they land in their own chunks —
  the main bundle grew 5.5 kB, not 1 MB. (`html2canvas-pro`, not `html2canvas`: the
  original is unmaintained since 2022.)
- Call sites updated: `ClientPaymentsTab`, `ClientProfileView`, `VisitDetailView` (invoice,
  receipt, group invoice, vaccination certificate, medical/grooming/boarding reports),
  `GroupVisitPanel`, `VaccinationRecordPage`, `DewormingStep`, `CustomCertificateModal`,
  `PetCertificates`, `PetProfileView`, `BillingView`, `PosReceipt`, `PosSaleDetail`.
- **Still on the old print path:** `VaccinePassportModal` and the client portal's
  `ClientPetProfile` certificate. Both build a standalone HTML document in a new window
  rather than rendering into the app's DOM, so they need converting separately.
- **Record impact:** 🟢 None — presentation only, no data written.
- **Data dependency:** none.


### seo: the app stops competing with the brand's own homepage  —  no migration
- **What changed:** `index.html` now sends `noindex, follow` and canonicals to
  `https://vethubcore.com/`. The app-side `sitemap.xml` is deleted and `robots.txt`
  no longer advertises one.
- **Why:** `/` routes to `staffOrPortal(<App />)` (`Router.tsx:85`), so the page Google
  actually indexed here was **a login form**. The keyword-rich `<noscript>` block that was
  written for crawlers is dead weight — Googlebot runs JS, React boots, and that content is
  replaced before it is ever indexed. Meanwhile the apex 301'd here, so the brand had no
  indexable home at all and the app subdomain was the only thing Google could see.
- The indexable site is now the static marketing site served at the apex
  (`vethubcore-marketing/`, served by Caddy from `/srv/vethub-marketing`). It has real
  server-rendered HTML — ~780 words on the homepage with no JS — plus feature, pricing,
  about, contact and four country pages.
- **Crawling stays ALLOWED in `robots.txt` on purpose.** A `Disallow` here would be the
  classic own-goal: Google could never fetch the page, so it would never read the
  `noindex`, and the URL could linger in the index as a bare link indefinitely.
- Also dropped the `<meta name="keywords">` list. Google has ignored it since 2009, and 60+
  stuffed terms is a spam pattern with no upside.
- Removed the app's JSON-LD graph. It declared a second `Organization` for the same brand
  under a different `@id` than the apex — competing entity nodes are precisely the
  disambiguation problem this work exists to fix. The apex owns the entity now.
- **Record impact:** 🟢 None — static metadata only, no runtime code path touched.
- **Data dependency:** none.


### inpatient: a Delete button on the chart, that asks what you actually mean  —  no migration
- **What changed:** the inpatient chart gains **Delete** in the header, next to Back-date.
  It opens a three-choice dialog rather than a yes/no confirm, because "delete this
  admission" means three different things and picking the wrong one is expensive:
  1. **Back-date it instead** — the stay is real, the dates are wrong. *Listed first and
     selected by default*, following the "use Void instead" precedent on payments: most
     reports of "this admission is wrong" are really "it started on the wrong day", and
     that is fixable without destroying anything. Choosing it just hands over to the
     existing back-date flow.
  2. **Delete only the inpatient record** — the visit was a real encounter that should not
     have been admitted. The visit and the rest of its bill stay.
  3. **Delete the admission and its visit** — the whole encounter was a mistake.
- **Both delete branches are priced live before the confirm**, the same way back-date is —
  it names the vitals, daily-sheet entries and plan sections that go, and the money coming
  off the bill. For "delete both" it also names **how many other lines on that visit** are
  destroyed and what they are worth, because "delete the visit as well" reads as harmless
  until you know it also takes the consultation, the lab work and the medicines. A reason
  is required, and that branch carries an extra "I understand" tick.
- **Record impact:** 🔴 **High — this is a delete control.** It is the UI for
  `POST /inpatient/:id/remove`; the server does the destroying and holds every guard.
- **Data dependency:** backend `feat(inpatient)` — `POST /inpatient/:id/remove`. Without
  it the button 404s.
- **Permissions:** the button is hidden unless the user holds `inpatient:delete`, and the
  "and its visit" option is shown **locked, with the reason**, unless they also hold
  `visits:delete`. Hidden rather than left to 403 — the house rule, stated in
  `ProceduresView`: *"the server enforces the same grants, so a hidden button is the
  courtesy, not the boundary."* The locked option is named rather than removed so nobody
  reads a missing choice as the feature being broken.
- ⚠️ Also hidden once the bill is **SETTLED**, the same rule Back-date uses: the server
  refuses there ("reopen the bill first"), so the button would be a dead end.
- ⚠️ **The control is on the CHART, not the ward card.** Each card in `InpatientView` is
  itself a `<button>` that opens the chart, so a nested delete control would have meant
  restructuring the card. The chart is one click away and is where every other stay action
  already lives (back-date, discharge, re-price).
- **Rollback:** revert the commit; the button disappears.

### dashboard: no more "Permission needed" modal over a page that then loads  —  no migration
- **What changed:** the Finance & BI tab fires seven calls. Six pass `{ silent: true }` or
  swallow failure; the seventh, `walletAPI.getByEntity`, **took no options at all**, so it
  could not be silenced. When it 403'd, the global interceptor
  (`services/api/interceptors.ts:367`) popped a **"Permission needed / Insufficient
  permissions / Got it"** modal — which blocked nothing, because the caller's
  `.catch(() => null)` had already decided the failure was survivable and the dashboard
  rendered in full the moment you dismissed it.
  - `walletAPI.getByEntity` now accepts `options?: RequestOptions`, and
    `ReportsAnalyticsView` passes `{ silent: true }` like its six siblings.
  - **`CASH BALANCE` no longer prints `KES 0.00` when the wallet could not be read.** New
    `walletsUnavailable` state separates "the clinic holds nothing" from "we could not
    read it"; the tile shows **`—`** for the second. On a finance dashboard a wrong number
    is worse than a blank one — that zero sat next to a real `KES 196,705.00` revenue.
- **Record impact:** 🟢 None — read-only presentation.
- **Data dependency:** Backend `fix(wallet)` — `CLINIC_MANAGER` added to the wallet route
  allow-list. **That commit is the actual fix**; a manager should never have been refused
  in the first place. Ship the backend first, or a manager keeps seeing `—` (honest, but
  still not their balance) instead of the real figure.
- **Rollback:** revert the commit; the modal comes back.

### inpatient: a daily-rate change is priced before it saves  —  2026-08-29

- **What changed:** the rate multiplies by every night **already accrued**, so moving 1,200 to 2,000
  on a nine-day stay is +7,200 the moment it saves — and it used to go straight to a PATCH with a
  success toast and no figure anywhere. `StayChargeCard`'s save now opens a dialog shaped like the
  back-date one: a live preview (days, rate, stay charge, and the visit total before → after), a
  required reason, and the server's refusal shown in place when the bill is settled. **Recalculate**
  pins the clinic default rate through the same dialog instead of quietly writing a rate the clinic
  never set, then bills.
- **Record impact:** 🔵 Low — only the admission the user is actively editing. The write itself is
  the backend's; this page decides whether it is made at all.
- **Data dependency:** **Requires the backend `POST /inpatient/:id/rate` endpoint** (same-day
  backend entry). Shipped before it, the preview 404s and the dialog cannot be confirmed — the old
  PATCH path is no longer used from here. Deploy the backend first.
- **Rollback:** revert and rebuild. Rates already changed keep their new value.
- ⚠️ **`StayChargeCard` is untouched** — it is S3's shared component. The whole flow lives in
  `InpatientChartPage`, which is why the card still just calls `onSaveRate` and knows nothing about
  pricing.

### visits: a visit can be RECORDED for a past day  —  2026-08-28
- **What changed:** `DateTimePicker` gains `allowPastDays` (default **0** — every other caller keeps
  the old rule) and `NewVisitView` passes 90, so the visit calendar no longer greys out yesterday.
  A past date is labelled "⏪ Back-dated — N days ago" in the Date & Time header. For Westlands
  Vets, who see the animal one day and enter the visit the next.
- **Record impact:** 🟢 None on existing rows. New visits can now carry an earlier `scheduled_at`,
  which is what date-grouped revenue reports file them under.
- **Data dependency:** None — the backend never rejected a past `scheduledAt`; the calendar was the
  only thing stopping it.
- **Rollback:** revert and rebuild. Visits already recorded keep their dates.
- ⚠️ **The DEFAULT is unchanged and must stay unchanged** (user, explicitly): the form opens on today
  at the next half-hour (16:57 → 17:00) and ⏱ Now still snaps to this minute. This lifts a refusal;
  it does not change what you get by not touching anything.
- ⚠️ **A bound, not a boolean.** 90 days, matching the inpatient back-date cap. An unbounded calendar
  lets a mistyped year file revenue in a closed reporting period.
- 🔵 **Every `toISOString().split('T')[0]` in this form was replaced with a LOCAL `YYYY-MM-DD`.**
  Those are UTC, so east of Greenwich a date built from a local wall-clock moment can land on the
  PREVIOUS day — in Nairobi (UTC+3) anything before 03:00 does. It was survivable while the calendar
  only went forwards; it stops being survivable once a visit can be recorded for a past day, which
  is exactly when someone types an early-morning time. ⚠️ If you add another date field here, use
  `localDay()`, not `toISOString()`.
- ℹ️ Time slots on a past day still render availability from the staff rota. Harmless — a past day's
  "2 staff available" is noise, not a claim — but it is why the chip exists to say the date is
  behind today.

### inpatient: Back-date the admission from the chart header  —  2026-08-28
- **What changed:** A **Back-date** control beside the header badges on `InpatientChartPage` opens a
  dialog that prices the change as the date is picked, then requires a reason before it commits.
  For Westlands Vets, whose patients are admitted days before anyone opens a chart.
- **Record impact:** 🟡 Medium — the button's whole purpose is to move a date and re-price a stay.
  The UI itself writes nothing; every guard is server-side.
- **Data dependency:** **Requires `POST /inpatient/:id/backdate`** shipped the same day. Reads
  `hospitalization.billing.isPaid` to decide whether to render at all.
- **Rollback:** revert and rebuild.
- 🔴 **The preview is the feature, not decoration.** Back-dating adds nights AND days of food; the
  panel names nights before → after, both charge lines and the new visit total, ending in "The
  client will be billed X more." Nobody should meet that number on the invoice.
- ⚠️ **Hidden once the bill is settled** — the same rule the reopen action bar uses. The server
  refuses there, so the button would be a dead end; the route forward is to unlock the visit.
- ⚠️ **`datetime-local` speaks LOCAL wall-clock.** The seed and `max` use a local formatter, not
  `toISOString().slice(0,16)` — in Nairobi the naive version reads back three hours early, and 09:00
  silently becoming 06:00 crosses a day boundary and changes what is billed.
- ℹ️ An admission with no daily rate and no food program says "back-dating moves the record, not the
  bill" rather than showing a confident "+0" that reads like a broken preview.

### procedures: a shared-library recipe is read-only in fact, and copyable  —  2026-08-28
- **What changed:** `ProcedureEditorPage` stops contradicting its own banner. The "Shared library ·
  view only" notice sat above a form where every field was editable and both Save buttons were
  enabled, so a clinic could rebuild a recipe line by line — the Cost & Price summary recomputing as
  they typed — and lose all of it to a red toast on save. The editable regions of all four tabs are
  now wrapped in `<fieldset disabled>`; Save draft / Save & activate are replaced by **Copy to my
  clinic** on a global; `ProceduresView` gets the same action beside its "View only" chip.
- **Record impact:** 🟢 None on existing records. A copy writes new clinic-owned rows.
- **Data dependency:** **Requires the backend `POST /procedure-templates/:id/copy`** shipped the
  same day. Without it the button 404s — the read-only lockdown is safe on its own, the copy is not.
  Reads `template.isGlobal`, which the API has returned since migration 202.
- **Rollback:** revert and rebuild.
- ⚠️ **The fieldsets use `className="contents"` (`display: contents`) so layout is untouched** and
  the browser disables every input, select and button inside — no per-control `disabled` plumbing to
  drift out of sync as the form grows. `disabled` propagation is a DOM behaviour and is unaffected
  by `display: contents`.
- ⚠️ **Two regions are deliberately left LIVE inside a global:** the components FILTER tabs and the
  example-patient QUOTE tester. Both are reads, and quoting a shared recipe against your own stock
  is exactly what the banner promises a global is good for. If you ever wrap the whole tab body in
  one fieldset you will kill both — a nested fieldset cannot re-enable.
- ⚠️ **The copy is a DRAFT and may be incomplete.** Components the clinic does not stock cannot come
  across; a second toast names them, and it is not decoration — a copy that quietly lost half its
  drug lines looks identical to one that copied cleanly.
- ⚠️ **A THIRD toast names components that copied with NO price.** Because the platform's price is
  dropped in favour of the clinic's own, a line the clinic has never priced resolves to **0 and is
  still billable** — money not charged. It cannot auto-apply (the copy is an inactive draft with no
  trigger), but activating without reading the price column would ship it. Set a price first.
- ℹ️ Prices on a copy come from the clinic's own stock and catalogue, not the platform's numbers
  (FEE lines excepted, where the amount IS the line). The trigger service is not inherited.

### staff: the create form now admits which permissions do nothing  —  2026-08-27
- **What changed:** `StaffRegistrationView`'s Permissions grid marks the inert tokens the way
  `StaffProfileView` already did — "n/a" badge, tooltip, 60% opacity — plus a per-category note
  where every token is inert, and a count in the section hint.
- **Record impact:** 🟢 None — labelling only. Enforcement is unchanged.
- **Data dependency:** None. Everything is derived from `PermissionDef.live` in
  `constants/permissions.ts`, so the badges cannot drift from the catalog.
- **Rollback:** revert and rebuild.
- 🔴 **19 of the 33 granular permission tokens are read by NO gate on either side (216).** Verified
  2026-08-27 against the code, not the flag: the API's `requireAccess` reads only
  `view_inventory`, `edit_inventory`, `view_payments`, `view_staff`, `manage_staff`;
  `LEGACY_GRANT_MAP` bridges the nine inventory/payments tokens; `userCan` in `VisitsListView`
  reads `create/edit/delete_appointments`. That is the whole live set — 14 tokens.
- 🔴 **Clients & Pets (7), Medical (5) and Reports (2) are inert END TO END.** Ticking "Delete
  Clients" off restricts nothing. Those categories say so once in the heading, because badging
  each switch individually still reads as "mostly works, a few gaps".
- ⚠️ **This form was the worse half of an asymmetry.** The profile editor had been honest since 216
  while the create form was not — and creation is where an owner actually sets someone's access.
  If you add a token to `ALL_PERMISSIONS`, set `live` truthfully or it will show as n/a here.
- ℹ️ Page Access (the five `VIEW_*` tokens) IS enforced, via `App.tsx canAccess`. The hint now
  points at it as the gate that works.

### payroll: Bonuses pane — award with a reason  —  2026-08-27
- **What changed:** `HrBonusesPane` adds a third pane under HR ▸ Payroll. Award a bonus to a staff
  member with an amount, a date earned, an optional category and a **required reason**; the next
  pay run covering that date picks it up automatically. Edit and cancel while unpaid.
- **Record impact:** 🔵 Low — a bonus feeds a pay run, which feeds a payslip and a Finance expense.
- **Data dependency:** **Requires migration 260** (plus 257–259 for the rest of HR/payroll).
- **Rollback:** revert and rebuild. Already-paid bonuses stay on their payslips.
- ⚠️ **The reason gets its own line on the card, not a tooltip.** It is the record, and it is what
  appears on the payslip — the server writes it as the line's label. The form says so explicitly
  ("write it for the person receiving it, not for the file"). Blank is refused client and server.
- ⚠️ **Status is read from the server, never computed here** (`PENDING` / `ON_RUN` / `PAID` /
  `CANCELLED`). It is derived from the run the bonus sits on so it cannot disagree with it — do not
  reimplement it from `payRunId` in the client.
- ⚠️ **Non-taxable warns.** A cash bonus is normally taxable; unticking it by accident underpays
  PAYE for that person.
- ℹ️ Edit/cancel are hidden once the bonus is PAID — at that point it is part of a payslip somebody
  was already paid from.

### payroll: Payroll tab under HR  —  2026-08-27
- **What changed:** `HrPayrollTab` adds a sixth tab to HR with two panes — Pay runs (create,
  recompute, approve, mark paid, statutory return) and Statutory rates (review, edit, verify).
  New `services/modules/payroll.api.ts`.
- **Record impact:** 🟡 Medium — Mark paid posts a real Payroll expense to Finance.
- **Data dependency:** **Requires migration 259** (and 257/258 for the rest of HR).
- **Rollback:** revert and rebuild. Already-posted expenses stay — reverse them in Finance.
- ⚠️ **Owner-only, and the tab is FILTERED OUT for anyone else** rather than left to 403 on every
  request. `HrView` also falls back to Overview if `tab` is a stale `payroll` for a non-owner.
  Every payroll view contains salaries by construction — this is deliberately narrower than the
  rest of HR, which is manager-and-above.
- 🔴 **The verification gate is stated where the Approve button is, not buried in settings.** A
  draft with unverified rates carries a red panel saying the figures are a starting point typed
  from public guidance, **not tax advice**, and that the run cannot be approved until somebody
  checks them against the current Finance Act. **Do not soften or relocate that panel.**
- ⚠️ **Mark paid says what it will write BEFORE writing it:** gross + employer NSSF + employer
  housing levy, which is the clinic's real cost and is NOT the net that reaches staff accounts. It
  also says it can only be done once.
- ⚠️ **The run header shows `employerCost` beside net for the same reason** — employer
  contributions never appear on a payslip and are the number owners are most often surprised by.
- ℹ️ The statutory return shows NSSF and the housing levy as BOTH halves, because they are remitted
  together. A missing KRA PIN renders in red rather than as a blank.

### hr: HR under Clinic Management — people, leave, rota, attendance  —  2026-08-27
- **What changed:** new `hr` view (`components/clinic/hr/`) and a sidebar entry in the Clinic
  Management dropdown, directly under Staff Directory. Five tabs: Overview, People, Leave, Rota,
  Attendance. New `services/modules/hr.api.ts`. Gated on `VIEW_CLINIC_MGMT` in `App.tsx canAccess`.
- **Record impact:** 🔵 Low — writes employment files, leave decisions, shifts and attendance.
  All are new records; nothing pre-existing is rewritten.
- **Data dependency:** **Requires migrations 257 + 258.** Every tab 404s without them — there is no
  graceful fallback, because a blank HR page would read as "no staff" rather than "not deployed".
- **Rollback:** revert the commit and rebuild. The sidebar entry disappears; data stays.
- ⚠️ **Pay renders on `'basicSalary' in record`, NEVER on truthiness.** The server OMITS pay keys
  for a non-owner rather than nulling them. A manager shown an empty salary box would fill it in,
  and the save would silently drop it — the server ignores pay fields from a caller who cannot see
  them. The People drawer hides the whole section and says who can see it instead.
- ⚠️ **`isoDay()` in `hrShared.tsx` formats the BROWSER's day, not UTC.**
  `toISOString().slice(0,10)` is wrong here and was the first bug: at UTC+3 (Nairobi) anything
  before 03:00 local is still *yesterday* in UTC, so "today" on Attendance would silently be the
  previous date. **Do not "simplify" it back to toISOString.**
- ⚠️ **The rota overlays approved leave for a reason.** The rota alone cannot tell "off" from "not
  yet rostered", and rostering someone who is on approved leave is the mistake the page exists to
  catch. Warned, not blocked — a clinic short-handed enough to ask may mean it.
- ⚠️ **Clock in/out sends a full ISO instant, not a time-of-day.** The server measures lateness
  against the rostered start and needs a real point in time; a bare "09:15" would be read in the
  server's timezone, not the clinic's.
- ℹ️ People is driven from `user_clinics`, not from who has an employment record, so a new hire
  appears before anyone has filled anything in. Overview leads with that gap ("N people have no
  employment file") because it is the actionable number.

### discounts: smaller Add button, three cards across  —  2026-08-27
- **What changed:** on the client Discounts & Credits tab the Add Discount button dropped from
  `px-5 py-2.5 text-xs` with a shadow to `px-3 py-1.5 text-[9px]`, matching the other controls on
  the page. The list went from one full-width row per discount to a
  `md:grid-cols-2 xl:grid-cols-3` grid, and the card restacks: identity (icon, name, state, value,
  note) on top, meta (expires / redeemed / by) underneath with `mt-auto`.
- **Record impact:** 🟢 None — presentation only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **The card had to restack, not just narrow.** It was one flex row with the meta in a
  right-hand column; at a third of the width the dates were the half that got crushed. `mt-auto`
  on the meta block is what keeps cards in a row lining up along the floor.
- ℹ️ The empty-state "Add First Discount" CTA was deliberately left at its larger size — it is a
  hero in a tall empty panel, not a toolbar control.

### payments: the amount box belongs to the method, and credit gets its own  —  2026-08-27
- **What changed:** in the client Payments tab collect bar — (a) the tendered-amount input moved
  from after the credit button to beside the method select, and its label/tooltip follow the
  chosen method; (b) credit is no longer all-or-nothing: a new box sets how much to draw, blank
  keeping the old "draw the most the selection absorbs"; (c) a red line names the case where
  credit already covers the selection and cash is tendered anyway.
- **Record impact:** 🔵 Low — it changes what a collection WRITES: `useCredit` now goes as a
  number when a figure is typed (`true` when blank, unchanged). Only collections staff actively
  submit are affected.
- **Data dependency:** None — `useCredit` has accepted `boolean | number` since the collect
  endpoint was built (`payment.service.ts`, `useCredit === true ? available : Number(...)`),
  and `VisitDetailView` has been sending the numeric form since 2026-08-13.
- **Rollback:** revert the commit and rebuild. The server accepts both forms, so a rolled-back
  bundle keeps working.
- ⚠️ **This bar never got the prod #158 guard.** Credit covering the selection in full while cash
  is ALSO tendered means the cash settles nothing and is handed straight back as credit — the
  client pays cash to gain credit. The visit settle modal was fixed for this on 2026-08-13 (see
  the ⚠️ block near `creditApplied` in `VisitDetailView`); this bar was not, and its layout
  invited it by putting the amount box directly after the credit button.
- ⚠️ **Deliberately NOT blocked.** Over-tendering into credit is legitimate here — a client
  leaving money on account — so the case is named in red with the way out (draw less credit),
  not refused. Do not "fix" it into a hard block.
- ⚠️ **The credit box is clamped to `min(credit, selectedTotal)` on the client** so the preview
  cannot promise a draw the server would clamp away. The server clamps again at
  `min(available, cap, netDue)` — keep both.

### wizard: clicking the active Seg pill clears it  —  2026-08-27
- **What changed:** the shared `Seg` single-select pill row (21 rows across the visit wizard —
  severity, confidence, appetite, visit outcome, client decision, follow-up reason…) deselects
  when you click the pill that is already on. It emits `''`. Added `aria-pressed` and a
  "Click again to clear" tooltip. The three call sites that log a journey event on change
  (`PriorPlanStep` reason, `FollowUpStep` closeOutcome, `CommunicationStep` decision) now guard
  on a truthy value.
- **Record impact:** 🟢 None — wizard step state only, nothing written until the step saves.
- **Data dependency:** None. `''` is already the not-set value: `TemplateStep`'s select variant
  of the same field has shipped an explicit `<option value="">—</option>` all along.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **A pill row had no other way back to unset.** A select has its "—"; a Seg did not, so a
  mis-click was permanent on fields that record clinical judgement. That is the whole reason for
  the change — do not "simplify" it back to `onChange(o)`.
- ⚠️ **Guard any NEW emit/side-effect call site on a truthy value.** `onChange` now fires with
  `''`, so an unguarded `` emit(`… ${v.toLowerCase()}`) `` logs a dangling label on a clear.

### portal: a submitted visit rating is a readout, not a form  —  2026-08-27
- **What changed:** "Edit your rating" is gone from `ClientVisitDetail`. A rated visit renders a
  new `SubmittedRating` block — average ⭐, the per-facet stars as static icons, the comment and
  the date — and states that the rating has been counted and can no longer be changed. The rate
  button renders only when unrated; the modal is additionally guarded on `!rating.rated`.
  `RatingModal` lost its `existing` prop: it always starts blank, warns that submitting is final,
  and its button always reads "Submit rating". `VisitRating` gained `ratedAt`.
- **Record impact:** 🟢 None — removes a write path, adds none. Existing ratings become
  uneditable, not altered.
- **Data dependency:** None. `ratedAt` is derived server-side from `visit_ratings.created_at`,
  which migration 091 already created; the field is optional and the panel renders without it.
- **Rollback:** revert the commit and rebuild. The server still refuses a second submit, so a
  rolled-back UI would offer an edit that 400s.
- ⚠️ **The UI guard is not the enforcement.** `rateVisit` refuses server-side. This change stops
  the portal inviting an edit it cannot honour; do not restore the edit affordance without also
  reverting the backend.

### bi: the right third takes all three small cards  —  2026-08-27
- **What changed:** in Reports & Analytics the right third beside the two stacked time-series
  charts now holds Revenue by Department, Payment Methods AND Business Health Score. The score
  card is last, with `flex-1 justify-center`, so it absorbs the leftover height. Row B is now a
  plain 2-up: Top Vets | Client Growth.
- **Record impact:** 🟢 None — JSX moved, no data, props or logic touched.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **NOTHING COMPACT FILLS THAT COLUMN — this was got wrong twice in one day.** It is
  `items-stretch` against two ~425px charts, so it is ~850px tall. One centred health-score card
  left ~450px of void; swapping in two donuts moved the void rather than closing it (~420px of
  content). It takes all three small cards (~620px) plus a `flex-1` card to absorb the rest.
  **If you move a card out of here, put another one in** — and do not re-litigate this by
  swapping which single card lives there.

### component: full-page action bars stop being viewport-wide slabs  —  2026-08-26
- **What changed:** the boarding admission gate, the inpatient admission gate and Edit Client size
  their Cancel/primary pair on a wide screen (`flex-1 sm:flex-none`, right-aligned) instead of
  stretching each to half the viewport. Boarding was the one the user hit
  ("cancle admint buttons too big"); the other two are the same shape.
- **Record impact:** 🟢 None — CSS classes only, no behaviour, no data.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **This is only a bug on FULL-PAGE forms.** All three render straight into the page with no
  width-constraining wrapper, so `flex-1` resolves against the whole viewport — a ~900px ADMIT
  reads as a banner, not a control, and hands Cancel the same visual weight as the action it is an
  escape from. The many `flex-1 px-6 py-3` pairs inside `max-w-*` MODALS are correct as they are
  and were deliberately left alone.
- ⚠️ **`flex-1 sm:flex-none`, not plain sizing.** The inpatient gate was sized down for exactly
  this complaint on 2026-08-22, which fixed the wide screen and left a PHONE with two small
  buttons and a band of dead space beside them. Full-width halves are right on a phone; only the
  wide screen needs them reined in. That page keeps its earlier decision and gains the phone half.

### component: the demo request form asks a supplier about their company, not their clinic  —  2026-08-26
- **What changed:** `DemoRequestModal` takes an `audience` prop (`clinic` by default — every
  existing caller). `/supplier-signup`'s closed-signups fallback passes `supplier`, which swaps the
  heading, the org-name label and placeholder, the email and message placeholders, and the
  confirmation copy, and tags the lead so the team can tell the two apart.
- **Record impact:** 🟢 None — a lead form; it writes no app records.
- **Data dependency:** Requires the backend `audience` handling for the lead to be tagged
  `SUPPLIER_SIGNUP`. Graceful fallback: an older server ignores the field and files it as a
  normal landing lead, exactly as today.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Found by actually opening the page**, not by reading the diff. Routing `/supplier-signup` to
  the demo form was correct; what it shipped was a supplier being asked for their CLINIC name, with
  "Westlands Paws Vet Clinic" in the box and "number of branches" as the prompt — telling a
  supplier the product is not for them, on the page whose whole job is to sign them up.
- ⚠️ **The field stays `clinicName` on the wire.** It is the org-name column on the lead; renaming
  it would be a migration for a label. The server relabels it "Company" on a supplier lead.

### page: supplier signup goes behind the signups switch, and becomes a demo  —  2026-08-26
- **What changed:** `/supplier-signup` now falls back to the landing page + `DemoRequestModal`
  when `signupsEnabled` is false, exactly as `/signup` and `/demo-signup` already did — that
  branch in `App.tsx` used to render the wizard unconditionally. The form is framed as a demo
  ("40 days free, no card required") and, on success, the app tells the supplier the real trial
  length returned by the register endpoint rather than a number the UI remembers.
- **Record impact:** 🟢 None — it stops account creation on a page, and adds no writes.
- **Data dependency:** Requires the backend `registerSupplier` change for `trialDays` to come
  back. Graceful fallback: the toast is skipped when it is absent, and registration works exactly
  as before.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **This is the courtesy half only.** The gate that actually holds is `requireSignupsOpen` on
  `POST /suppliers/register`. Hiding a wizard has never stopped a direct call to the endpoint
  behind it, and the previous state — signups off on prod, supplier wizard fully reachable — is
  what proved it.
- ⚠️ **Step 4's copy was wrong and has been replaced.** It promised the application would be
  "reviewed within 2-3 business days" with an email "once approved", while the endpoint created
  the account active and `App.tsx` logged the supplier straight in. It now says what actually
  happens: full access immediately, verification running alongside.
- ⚠️ **`DEMO_TRIAL_DAYS` in this component mirrors `SUPPLIER_DEMO_TRIAL_DAYS` on the backend.**
  It is only for copy shown before the account exists. Change the backend first.

### page: choose who receives the daily summary, and a broadcast template block  —  2026-08-26
- **What changed:** *Goes to* on the Daily Summary tab becomes a chooser — the owner pinned at the
  top, then every other staff member with an email, each with a tick box. Ticking saves
  immediately, like the hour control.
- ⚠️ **The owner cannot be unticked**, and the panel says why by simply not offering it: a summary
  switched on with nobody receiving it would look identical to one that is working.
- ⚠️ **Staff with no email are not listed** rather than listed and disabled — there is nothing to
  fix in that row from this screen.
- **What changed (WhatsApp tab):** the broadcast template gets its own block out of the optional
  overrides, with the exact MARKETING body to paste into Meta and a copy button.
- ⚠️ **It states that the broadcast template cannot be the default one** — different Meta
  category — and that with none configured, WhatsApp broadcasts reach only clients who messaged
  in the last 24 hours.
- **Record impact:** 🟢 None from the frontend — it writes clinic settings and template names.
- **Data dependency:** **Requires backend migration 256** and the `recipientIds` field on
  `PUT /digest/settings`. **Graceful fallback:** without it the chooser renders the owner alone
  and ticking fails with the API's error.
- **Rollback:** revert the commit and rebuild. Any recipients already chosen stay in the database.

### component: the floating Save card moves off the tab strip  —  2026-08-26
- **What changed:** Clinic Management's floating *Save changes* card moves from **top-right to
  bottom-right**.
- ⚠️ **It was covering the right end of the tab strip, and a faded card over a tab does not just
  look wrong — it eats the click.** Verification and Ratings were unreachable at common laptop
  widths. The strip grows every time a tab is added and Daily Summary was the one that pushed it
  under the card, so the fix is to get the card off that row rather than reserve a width the next
  tab overruns again. The page already carries `pb-20`, so nothing sits under it at the bottom.
- **Record impact:** 🟢 None — positioning only.
- **Data dependency:** None.
- **Rollback:** revert the class change.

### page: WhatsApp settings ask for one template, not four  —  2026-08-26
- **What changed:** the Approved templates block is now a single **Default template** field with
  the exact body to paste into Meta and a copy button. The four per-purpose fields fold away under
  *Different template for a specific purpose (optional)*.
- ⚠️ **Broadcasts are called out as the exception** — Meta approves marketing separately, so a
  broadcast never falls back to the default and sends nothing without its own template.
- ⚠️ **The body text is shown verbatim because variables are positional.** A template reworded in
  Meta sends the right values into the wrong slots and the send still succeeds, so the screen
  states the numbering rather than leaving it to the runbook nobody has open at that moment.
- **Record impact:** 🟢 None — it writes the same `templates` map, with one more key.
- **Data dependency:** **Requires the backend `default` purpose** (same day). Without it a name
  typed into Default is stored and ignored; every per-purpose field behaves as before.
- **Rollback:** revert the commit and rebuild.

### page: Daily Summary — the evening email, and a preview of what it will say  —  2026-08-26
- **What changed:** **Clinic Management ▸ Daily Summary.** One switch, the hour it sends, who it
  goes to, a *Send me a test* button, and a live preview of tonight's email — today's visits,
  reminders and open work, then tomorrow's appointments, expected checkouts and reminders due.
- ⚠️ **The hour is the CLINIC'S time, not the browser's**, and the control says so. Whoever is
  reading this screen may not be in the clinic's country, and "18:00" meaning two different
  instants to two people is the kind of setting that gets blamed on the cron.
- ⚠️ **Recipients are shown read-only** — clinic address, owner, branch manager. An editable box
  here would quietly become a mailing list for a whole clinic's day.
- ⚠️ **The test sends to you and nobody else, and does not use up the day's send.** Both halves
  matter: a test that mailed the owner makes previewing an outward-facing act, and one that
  consumed the slot would cancel that evening's real email without saying so.
- ⚠️ **Switched on with no address to send to is called out** rather than failing silently at
  18:00, as is a server with no email configured.
- **Record impact:** 🟢 None — the page writes two clinic settings and nothing else.
- **Data dependency:** **Requires backend migration 255** (`clinics.daily_digest_enabled`,
  `daily_digest_hour`, `daily_digest_last_sent_on`) and the `/digest/*` routes. **Graceful
  fallback:** without them the tab shows its loading state and the preview stays empty; no other
  screen is affected.
- **Rollback:** revert the commit and rebuild. Any clinic already opted in keeps sending — the
  switch lives in the database, so stopping it means `daily_digest_enabled = FALSE`, not a
  frontend revert.

### flow: estimate prepayments record channel, reference and payer  —  2026-08-26
- **What changed:** the boarding and inpatient admission gates replace their four flat method
  options (Cash / M-Pesa / Card / Bank transfer) with the shared `PaymentChannelPicker`, and send
  `channel`, `reference` and `payer` to `POST /clients/:id/advance` alongside the amount. The
  `PaymentMethod` enum is now DERIVED from the picked channel rather than chosen separately.
  `clients.api.ts#recordAdvance` finally declares the three fields, so `CreditTopUpModal` drops
  the `as any` it needed to get past the old signature.
- **Record impact:** 🔵 Low — it adds `metadata.channel` / `.reference` / `.payer` to advance
  transactions written from these two gates. Existing transactions are untouched and nothing
  backfills them.
- **Data dependency:** None. The server has accepted all three since the advance endpoint was
  built and stores them in `transaction.metadata` (Json) — no column, no migration.
- **Rollback:** revert the commit and rebuild. Advances already written keep their metadata,
  which is additive and harmless.
- ⚠️ **Never pick the method independently of the channel.** `channelById(id).method` is the only
  correct source: the enum is what the ledger, the drawer and every money report group on, and a
  channel is a label on it. If the two disagree the method wins — so letting them disagree is how
  a Pochi payment ends up filed as a bank transfer.
- ⚠️ **The descriptive note stays the note.** `CreditTopUpModal` copies the reference into `note`
  because it has nothing better; these two gates already write a real one ("Boarding estimate
  prepayment — Rex, 3 days (rate 1500/day + food 400/day)"), so the reference goes to its own
  field, which is what reconciliation searches on.

### flow: picking a species stops stamping a breed nobody chose  —  2026-08-26
- **What changed:** Register Patient resets the breed to `'Mixed Breed'` when the species
  changes, instead of to `breedOptions[0]`. Two bugs in one line: `breedOptions` is memoised on
  the CURRENT species, so in that handler it still held the OUTGOING one — choosing "Horse"
  stamped the pet with a **Dog** breed — and even the correct first option is only whatever
  sorts first, since `/breeds` comes back ordered by name ("Affenpinscher" for Dog,
  "Akhal-Teke" for Horse). `constants.tsx` `BREEDS` is also brought back in step with the DB
  for the seven species migration 240 expands.
- **Record impact:** 🔵 Low — it changes the `breed` string written on pets registered from
  this form. Existing pets are untouched; nothing rewrites past rows.
- **Data dependency:** Requires migration 240 for the default to resolve to a real catalogue
  row on Bird / Rabbit / Hamster / Snake / Horse / Lizard / Parrot. Graceful without it — the
  picker allows a typed value, so `'Mixed Breed'` simply shows as free text.
- **Rollback:** revert the commit and rebuild. No data to undo.
- ⚠️ **`BREEDS` in `constants.tsx` is still wired to nothing** — the picker reads `/breeds`
  from the DB. The constant is a readable reference kept deliberately in step with migrations
  181 / 182 / 240; editing it alone ships nothing a user sees.
- ⚠️ **Do not "tidy" any breed picker back to falling back on `[0]`.** EditPetModal and
  NewVisitView are already correct (`'Mixed Breed'` and `''` respectively); Register Patient was
  the odd one out.

### page: WhatsApp settings, enquiries, and attachments that survive  —  2026-08-26
- **What changed:** three surfaces for the gaps the 253 ship left open.
  · **Clinic Management ▸ WhatsApp** — a clinic sets up its own WhatsApp Business number here
  instead of someone writing SQL on the server. Phone number ID, WABA ID, the three secrets, the
  webhook URL to paste into Meta, a read-only **Test** against Meta, per-purpose template names,
  and the auto-reminder switch.
  · **Communication ▸ WhatsApp Enquiries** — messages from numbers with no matching client, which
  were previously logged server-side and dropped. Grouped by sender, converted into a real client
  with a name a human typed, or dismissed.
  · **Client thread attachments** — inbound photos and files now render from our own stored copy.
- ⚠️ **Secrets are write-only.** The API returns the last four characters, the form shows masked
  placeholders, and a blank field means *keep what is stored* — never *clear it*. Submitting the
  form untouched is safe. Nothing on this page can redisplay a permanent access token.
- ⚠️ **Test is a read-back, not a test send.** It asks Meta what the number is and what its quality
  rating is. A test SEND would put a message on a real person's phone.
- ⚠️ **Enquiries are grouped by SENDER, not by message**, and converting or dismissing closes that
  sender's whole backlog — otherwise the leftovers reappear tomorrow looking like a fresh enquiry.
- ⚠️ **A `mediaType` with a null `mediaUrl` now says "Attachment could not be saved"** rather than
  rendering the message as text only. Meta deletes the original after 30 days; if our fetch missed
  it, the thread has to admit the client sent something we no longer hold.
- **Record impact:** 🔵 Low — **converting an enquiry creates a client record**, on purpose and by
  an explicit click. Everything else on these screens is display or clinic-own configuration.
- **Data dependency:** **Requires backend migration 254** (`whatsapp_configs` secrets/templates/
  `auto_reminders`, `whatsapp_unmatched`, `media_url`/`media_fetched_at` on messages) and the
  `/whatsapp/*` routes from backend 254. **Graceful fallback:** without them the settings tab and
  the enquiries page render their empty state and the thread falls back to the 253 behaviour.
- **Rollback:** revert the commit and rebuild. Stored WhatsApp configs are untouched by a
  frontend rollback — the clinic simply loses the screen that edits them.

### flow: WhatsApp becomes a real channel, not a deep link  —  2026-08-26
- **What changed:** WhatsApp in the Messaging Portal now **sends** — server-side, through Meta's
  Cloud API — when the clinic has a channel and Meta's 24-hour window is open. Inbound client
  replies land in the same thread on the client profile, with delivery state (Sent / Delivered /
  Read / Failed) rendered per message. Broadcasts gained a Meta template field.
- ⚠️ **The WhatsApp button now has three modes, and it says which one it is in.** Staff previously
  had no way to tell whether pressing it delivered anything:
  · **Sends** — configured and inside the 24-hour window: VetHub sends it and tracks delivery.
  · **Opens WhatsApp** — no channel configured: unchanged handoff to the staff member's own app.
  · **Window closed** — configured, but the client has been quiet 24h+, so Meta accepts only an
  approved template. Free text would be rejected (131047), so the UI says so up front and keeps
  the deep link as the honest way through rather than failing after the message is typed.
- ⚠️ **A broadcast is outside the 24-hour window for almost every recipient.** The WhatsApp chip's
  note changed from `queued` to `template`, and selecting WhatsApp now surfaces a template name +
  language field. Without one, only clients who messaged in the last 24 hours receive it. The old
  copy — *"delivery goes out once the WhatsApp sender is connected"* — described a sender that did
  not exist; it is gone.
- ⚠️ **The broadcast toast no longer implies delivery.** It says "N WhatsApp queued", never sent,
  and adds "N no usable number" for matched clients whose phone does not normalise to E.164.
  Delivery is asynchronous and reported per message on each client's thread.
- **Record impact:** 🟢 None from the frontend — display and request shape only.
- **Data dependency:** **Requires backend migration 253** for `direction`, `status`, `errorCode`
  and the `/messages/client/:id/whatsapp-status` endpoint. **Graceful fallback:** if the endpoint
  fails or the server has no credentials, `configured` resolves false and every surface reverts to
  the wa.me deep-link behaviour it had before. A stack with no WhatsApp set up looks unchanged.
- **Rollback:** revert the commit and rebuild. No stored value changes.
- ⚠️ **Watch out:** `PlatformMessage.status` is **NULL on portal and email rows** — they have no
  delivery concept. Do not render a tick for them; a "Delivered" on a portal message would be an
  invention. Only WhatsApp rows carry a status.

### fix: client stats strip re-proportioned to 4 / 5 / 3  —  2026-08-26
- **What changed:** the Visits / Spend / Message strip on the client profile was `4 : 3 : 3`,
  giving the most room to the cell that needs the least. Now `4 : 5 : 3` — twelfths (user,
  2026-08-26).
  Spend is the only cell holding unbounded text — two `truncate`d currency figures side by side,
  and a lifetime total that grows for the life of the account. Visits and Message hold three short
  glyphs and an icon.
- **Also:** the two Spend figures were formatted differently. Lifetime went through
  `toLocaleString()` (thousands separators), Avg/Visit through `toFixed(0)` (none) — so the same
  currency read **"KES 54,874.5" beside "KES 7839"** in adjacent cells. Avg/Visit now uses
  `toLocaleString` too. Not requested; it was visible in the same strip and is plainly wrong.
- **Record impact:** 🟢 None. Layout and display formatting only — no stored value changes.
- **Migration / rollout:** code-only.
- **Rollback:** revert the commit.
- ⚠️ **Watch out:** these are Tailwind ARBITRARY values (`flex-[4]`, not `flex-4`), which emit
  nothing at all if the syntax is off — a class that looks right but produces no rule leaves the
  layout unchanged with nothing to see. Verified `flex:4`, `flex:5`, `flex:3` in the built CSS.
  Check the bundle, not the class name, if these are edited.
- ⚠️ **Watch out:** the middle cell is Spend only for staff who can see money; others get a
  "Last Visit" date in the same slot, which now sits in a 5/12 cell it does not need.

### fix: Sign-in Activity is SUPER_ADMIN only, in the nav AND on the route  —  2026-08-25
- **What changed:** the Admin sidebar is shared by SUPER_ADMIN and MERCHANT_ADMIN, but
  `/admin/login-events` is `requireRole(['SUPER_ADMIN'])`. A MERCHANT_ADMIN therefore saw a menu
  entry that answered **401** — nav promising what the API refuses. Gated in two places:
  - `MenuSubItem` gains an optional **`roles?: string[]`** hard role gate (new, general — the
    existing `requiredPerm` sits on the parent item and is a permission, not a role), and the
    sidebar filter applies it. Sign-in Activity carries `roles: ['SUPER_ADMIN']`.
  - `canAccess('admin-login-events')` in App.tsx returns `role === 'SUPER_ADMIN'`, so a deep link
    lands on Access Restricted. **Hiding a menu entry is not access control** — the view id is
    reachable by URL and MERCHANT_ADMIN sees the rest of the Admin section.
- **Record impact:** 🟢 None — visibility only. The server was already correct; this stops the
  client offering a door the server keeps shut.
- **Data dependency:** None.
- **Rollback:** revert the commit.
- ⚠️ **Watch out:** `roles` is now available to every sub-item. Use it only where the SERVER is
  narrower than the audience — it is a mirror of a real gate, never a substitute for one.

### feat: Sign-in Activity — Admin ▸ Trust & Safety  —  2026-08-25
- **What changed:** new `LoginEventsPage` showing every login attempt with the address, country,
  device and outcome. Two panels, in the order a human needs them:
  1. **Repeat failures, grouped by address** — "this address failed 60 times against 12 accounts"
     is the finding; four thousand rows is not. So the grouping leads and the feed follows.
  2. **The feed**, with a failures-only toggle and a debounced email filter.
- User agents are rendered as "Chrome on macOS" rather than the raw string — nobody reads a UA.
- **Record impact:** 🟢 None — reads only.
- **Data dependency:** backend **250** (`login_events`, `/admin/login-events`). Without it the page
  renders its empty state rather than erroring.
- **Rollback:** revert the commit; the sidebar entry goes with it.
- ⚠️ **Watch out:** the page deliberately does NOT show the pre-250 LOGIN rows from `activity_logs`.
  Those hold Cloudflare's address rather than the visitor's, and mixing them in would present the
  same kind of fact while being the wrong one. The empty state says so.
- ⚠️ **Watch out:** `outcome` distinguishes "no such account" from "wrong password" — the very
  thing the login response hides so it cannot be used to enumerate accounts. This page is
  SUPER_ADMIN only for that reason; do not reuse the type on any unauthenticated surface.

### fix: the reminder modal's action buttons were squeezed  —  2026-08-25
- **What changed:** the action row in `RemindersApptsTab`'s reminder modal wraps instead of
  crushing its buttons (user, 2026-08-25: *"button are squeezed"*).
- **The bug:** the row was `flex gap-2` with every button `flex-1`. It holds FOUR actions and
  sometimes five — "Mark done" appears once the due date arrives — so each got a quarter (or a
  fifth) of the width, and "Confirm & book" and "Edit / reschedule" broke across two lines. The
  modal had vertical space to spare, which is what made it read as broken rather than tight.
- **The fix:** `flex-wrap` on the row, plus `min-w-[9.5rem]` and `whitespace-nowrap` on each
  button. The LABEL never breaks now — the ROW does, onto a second line, and only when the
  buttons genuinely cannot fit. `flex-1` still fills whatever row they land on.
- **Record impact:** 🟢 None. Layout only.
- **Migration / rollout:** code-only.
- **Rollback:** revert the commit.
- ⚠️ **Watch out:** the count of buttons here is conditional (status, due date, already-booked,
  already-confirmed), so this row is between two and five wide depending on the reminder. Any new
  action must assume it can be the one that forces the wrap.

### fix: supplier billing hung on "Loading billing info…" forever  —  2026-08-25
- **What changed:** `SupplierBillingView` resolves which supplier it is showing, and can no
  longer hang when it cannot (user, 2026-08-25: *"billing not loading"*).
- **The bug:** `supplierId` came from `user.supplier.id` alone, which is **null for a platform
  admin using "View as → Supplier"** — an admin is not themselves a supplier. `fetchAll` then hit
  `if (!supplierId) return;` on its first line and returned **without clearing `loading`**, which
  starts `true`. Result: a permanent spinner with **no request, no error and nothing in the
  console** — the network tab showed 18 requests and not one of them was the subscription call.
  Undiagnosable from the UI, because a page that cannot load never said so.
- **The fix, in two parts:**
  1. `supplierId` now falls back to the supplier selected in the switcher, mirroring the
     resolution order the theme effect in `SupplierContext` already used for this same question.
  2. The guard clears `loading` and sets an explanatory message. **A page that cannot load has to
     say so** — the early return is the bug, not the missing id.
- **Also:** `onClick={fetchAll}` passed the click event into the `silent` parameter, so refresh
  bypassed the cache only by accident (a truthy MouseEvent). Now `onClick={() => fetchAll(true)}`,
  which is the same behaviour stated on purpose — and removes two long-standing type errors.
- **Also:** the same shape existed in `clinic/billing/BillingView` (`if (!clinicId) return;` with
  `loading` starting `true`) and is guarded the same way. It needs no clinic-less admin to be a
  bug, only an unselected clinic.
- **Record impact:** 🟢 None. Read path only.
- **Migration / rollout:** code-only.
- **Rollback:** revert the commit.
- ⚠️ **Watch out:** this is a CLASS of bug, not one page — any `loading` that starts `true` plus a
  guard clause that returns early is a permanent spinner. Worth checking before adding another.

### fix: Back from a lead returns to the queue you left  —  2026-08-25
- **What changed:** the leads queue's tab (Demo requests / Potential clients) and status filter
  now ride on the nav entry, so returning from a lead detail page lands where you were.
- **The bug:** found while walking the flow on prod. Opening a lead from **Potential clients** and
  pressing Back dropped you on **Demo requests** with the filter reset. The VIEW is on the nav
  stack, but a tab chosen *inside* a view is component state and unmounts with it — so the stack
  restored the page and lost the only thing that said which of its two queues you were reading.
- **The fix:** `rememberNavParams({ leadKind, leadStatus })`, the same mechanism the client
  profile already uses for its open tab, replayed via `initialKind` / `initialStatus`.
- **Record impact:** 🟢 None. Client-side routing only.
- **Migration / rollout:** code-only.
- **Rollback:** revert the commit.
- ⚠️ **Watch out:** this applies to any routed view with internal tabs. The nav stack restores the
  view, never the state inside it — that has to be written onto the nav entry deliberately.

### fix: the clinic switcher's tabs and Open Clinic button were off-screen  —  2026-08-25
- **What changed:** `ClinicSwitcherModal` scrolls correctly, and its header/tabs and its
  **Open Clinic** button now stay on screen (user, 2026-08-25).
- **The bug:** the overlay was `fixed inset-0 … flex justify-center … overflow-y-auto`. That is
  the classic **unreachable-overflow** trap: once content is taller than the viewport, flex
  centring pushes the content's TOP above the scroll origin and no amount of scrolling brings it
  back. With eight clinics the "Choose Your Clinic" heading and the CLINICS/SUPPLIERS/FREELANCERS
  tabs were simply gone off the top edge. Centring moved to an inner `min-h-full` wrapper, which
  centres when the content fits and scrolls from the top when it does not.
- **Also:** the header+tabs are `sticky top-0` and the Open Clinic button is `sticky bottom-0`.
  Previously the tabs scrolled away (switching to Suppliers meant scrolling back up to find them)
  and the one control that commits the choice sat below the fold.
- **Record impact:** 🟢 None. Layout only.
- **Migration / rollout:** code-only.
- **Rollback:** revert the commit.
- ⚠️ **Watch out:** this trap exists wherever `justify-center` meets `overflow-y-auto` on the same
  element. Worth grepping for before adding another full-screen overlay.

### feat: row actions move into a menu, and a lead opens as a page  —  2026-08-25
- **What changed:** two things the 53-row list made obvious (user: *"action to be in drpdwn n
  open details in page we can have some notes too"*).
  - **`RowActionsMenu`** replaces the inline buttons. Create/Contacted/chevron cost about a third
    of the table's width to buttons pressed on one row in ten, and turned the list into a wall of
    green. Closes on outside click, Escape and scroll, and flips upward near the fold so the last
    rows don't open a clipped menu. The inbound cards use the same menu — one place to learn
    where a lead's actions live.
  - **`LeadDetailPage`** is a routed view (`lead-detail`), not an expanded row, so it sits on the
    nav stack: Back returns to the queue with its filter intact and the browser back button
    works. Carries the note timeline, the full researched record, and editable email/phone.
  - **`LeadConvertDialog`** is the convert flow extracted so the queue and the detail page share
    one copy. That matters because of its second half: the temporary password is shown ONCE and
    the server keeps no readable copy, so a second implementation that mishandled it would cost a
    password reset every time.
- **Record impact:** 🟢 None on the client. Backend migration 235 is the data change.
- **Migration / rollout:** needs backend 235 deployed first.
- **Rollback:** revert the commit.
- ⚠️ **Watch out:** `lead-detail` is deliberately NOT in `PERSIST_VIEWS`. Its `leadId` lives in
  nav params, not the URL, so persisting it across a refresh would restore a detail page with no
  lead to show.
- ⚠️ **Watch out:** the credentials modal has no click-outside-to-close, deliberately — dismissing
  it by accident costs the owner a password reset.

### fix: logging in lands on the dashboard again, on a fresh back stack  —  2026-08-25
- **What changed:** an explicit login/signup now always lands on the dashboard with a
  single-entry nav stack (user: *"after login always start with dashboard n new back nav
  stacking that we using"*).
- **The bug:** `getInitialView()` read AND cleared the one-shot `vethub_just_logged_in` flag, and
  it was called from a **non-lazy** `useState` initialiser — so it ran on every render. The first
  render after `user` arrived consumed the flag and threw the answer away (state was already
  initialised). The effect that actually sets the landing view then called it again, saw no flag,
  fell through to `localStorage` — and dropped you on whatever page the *previous session* ended
  on. The dashboard redirect had been dead for anyone with a saved view.
  - `justLoggedIn()` now only PEEKS. Exactly one place clears it: the landing effect.
  - The `useState` initialiser is lazy.
  - `loginLandingView()` is the old branch extracted verbatim — role/permission behaviour is
    unchanged (SUPPLIER → supplier-dashboard, no dashboard permission → appointments).
- **Back stack:** login now REPLACES the stack unconditionally. It previously only rebuilt it
  `if (navStack.length === 1)`, so leftover entries sat underneath the dashboard and Back walked
  into the previous session's pages. Depth 1 also hides the back control via
  `__vethubCanGoBack`, which is the right affordance on a landing page — there is nowhere back to.
- **Record impact:** 🟢 None. Client-side routing only.
- **Migration / rollout:** code-only. Frontend redeploy.
- **Rollback:** revert the commit.
- ⚠️ **Watch out:** `user.id` joined the effect deps. Without it, signing in as a DIFFERENT user
  with the SAME role never re-ran the landing logic at all.
- ⚠️ **Watch out:** a REFRESH still restores the saved view — deliberately. Only an explicit
  login/signup forces the dashboard. The role-switch path in `AuthContext.login` does a hard
  reload, and the flag survives it in `sessionStorage`, so that path still lands correctly.

### feat: "Potential clients" — a second tab on the demo-request inbox  —  2026-08-25
- **What changed:** `DemoRequestsAdminPage` now has two queues. **Demo requests** is the inbound
  form, unchanged. **Potential clients** is the researched list we go after — 62 Kenyan and
  Ugandan practices imported from a spreadsheet (user: *"add as tab in demo request as Potential
  clients"*).
  - It renders as a **table sorted by lead score**, not the inbound cards: this list is scanned
    for the next call, not read one lead at a time. The row opens for the message, the internal
    note and the email field.
  - `LeadImportModal` takes the list two ways, because people have it in two states — the file as
    exported, and a selection copied out of the sheet they are already looking at (user: *"allow
    upload n paste too"*). Both reuse `utils/import/parse.ts` and `utils/import/paste.ts`.
  - `leadSheetMapping.ts` matches columns by HEADING, never position — the workbook's clinic tab
    and farm tab use different names for the same field ("Business / Facility" vs "Practice /
    Practitioner", "Town / Area" vs "Base Town"), and the next list will differ again.
  - `parse.ts` gained `listSheetNames()` and an optional `sheetName` on `parseXlsx`/`parseFile`.
    Existing callers are unchanged — they still get the first sheet.
- **Record impact:** 🟢 None on the client. Backend migration 234 is the data change.
- **Migration / rollout:** needs backend 234 deployed first.
- **Rollback:** revert the commit; the tab disappears, imported leads stay in the table.
- ⚠️ **Watch out:** `DemoRequest.email` is now `string | null`. Every render site must guard it —
  32 of 53 researched clinics have none, and the mailto link is now conditional.
- ⚠️ **Watch out:** the workbook holds **two** lead sheets. "All Clinics" (53) is auto-selected
  because it is the first that looks like leads; **"Farm Mobile Vets" (9) must be imported
  separately** via the sheet dropdown.
- ⚠️ **Watch out:** a lead with no email cannot become an account — the owner's email IS the
  login. The convert dialog now asks for one and saves it back onto the lead.

### fix: two small ones — a stale emergency alert, and a 73-year free trial  —  2026-08-25
- **Emergency alert bar held a deleted visit for up to 45s.** The triage row cascades with the
  visit (`onDelete: Cascade`), but the bar only polls every 45 seconds, so its "Open visit" link
  stayed live — and dead — for that window. `handleDeleteAppointment` now fires the existing
  `TRIAGE_CHANGED_EVENT`, which the bar already subscribes to. An alert that outlives its
  emergency is how people learn to stop trusting the bar.
- **"Free trial — 26,791 days left."** Three prod clinics carry `trial_ends_at = 2099-12-31`, a
  sentinel meaning "never expires". The date maths was right; the banner rendered it literally.
  New `isOpenEndedTrial()` in `services/entitlements.ts` (cut: 5 years) makes both render sites
  say **"Complimentary access — no expiry date."** and drops the "Choose plan" button there —
  nothing is running out, so there is nothing to convert, and offering one invites a clinic to pay
  for what it already has.
  ⚠️ Fixed in DISPLAY, deliberately not in data. The sentinel is intentional, and two of the three
  clinics are outside the prod-write rule — "fixing" their dates would END their access.
- **Record impact:** 🟢 None — one event dispatch and two labels.
- **Data dependency:** None.
- **Rollback:** revert the commit.

### fix: the inpatient admit gate was a hand-rolled copy  —  2026-08-25
- **What changed:** `AdmitInpatientModal` now renders the shared `<AdmissionGate>` like
  boarding, grooming and the visit wizard already do. It had its own copy of the card —
  same chips, same weight input, laid out by hand — which is exactly the drift the shared
  component exists to stop (2026-08-02: *"still not same... make same same"*).
- **What the copy had silently lost:**
  - **Vaccine prefill.** The shared gate reads the pet's ADMINISTERED vaccination records
    and pre-ticks them; the copy only ever prefilled weight. An inpatient admit therefore
    showed "no vaccination on record" for a patient whose vaccines were on file, and staff
    re-ticked by hand or recommended vaccines the pet already had.
  - **The certificate claim** (`claimCertificate`, 2026-08-04) — present on every other
    gate, absent here, so a client asking for a certificate at an inpatient admit had
    nowhere to be recorded.
- **Record impact:** 🟢 None — same fields, same submit payload. `vaccineChecklist` now
  arrives pre-populated where records exist, which is the point.
- **Data dependency:** None. Prefill uses `petsAPI`, already called by the other gates.
- **Rollback:** revert the commit; the hand-rolled card returns, minus nothing that was
  working.
- ⚠️ **Watch out:** the gate stays a **hard stop** here (`required`), matching the boarding
  admit — `submit()` still refuses without a weight and without either a recorded or a
  recommended vaccine. The wizard's hospital-admission step remains advisory
  (`required={false}`), which is deliberate: that step is reached mid-visit, after the
  patient is already in the building.

### feat: pet owners stop being sold Farmer plans  —  2026-08-25
- **What changed:** `ClientPlan` renders whatever rungs the server sends, which for a pet
  owner is now Free and Plus only. Below the grid, a **"Do you keep livestock?"** card
  reveals Farmer / Farmer Pro / Farmer Pro+ — free, reversible, and the only way INTO the
  farm half of the ladder for someone who bought a smallholding after signing up.
  - The card is hidden whenever the switch would not move anything: they already own a
    farm or hold a farm plan, or an admin / the platform mode decided it. The server sends
    `canChooseFarmPlans` for exactly this. A dead control is worse than no control.
  - **New `FarmPlansAccessPanel`** on Admin → Plans → **Client Plans**: a platform mode
    (Everyone / Farm accounts / Only my picks) plus per-account grant, withhold, or hand
    back to the rules, with a client search. It sits on that tab rather than in Platform
    Settings because the person editing Farmer Pro+ is the person deciding who sees it.
  - `PortalPlan` gains `farmPlan`; `listPlans` returns `PortalPlanList`.
- **Record impact:** 🟢 None in the frontend. The admin panel writes
  `clients.farm_plans_override` and `platform_settings.client_farm_plans_mode` (🟢 there).
- **Data dependency:** backend **233** and `/admin/farm-access`. Without them
  `GET /portal/me/plans` returns no `farmAccount`, the reveal card stays hidden (it renders
  on `canChooseFarmPlans`, which would be undefined) and the ladder shows as it does today
  — degrades quietly rather than breaking.
- **Rollback:** revert the commit and rebuild; every client sees all five rungs again.
- ⚠️ **Watch out:** the reveal is deliberately **free**. Charging for it would bill the
  same capability twice — an unlock fee, then the rung that actually grants the farms. The
  paid Farms add-on stays what it is: a bolt-on for clinics and suppliers, whose core
  business is something else.

### feat: the admission gate lives on the chart, and locks after day one  —  2026-08-25
🔵 **Record impact: low** — no schema change; an amendment writes one visit-journey event.
**Data dependency:** none new (`admittedAt` already on the hospitalisation; `visitsAPI.addEvent`).
- **The actual gate check is now IN the Admission Gate tab** (user, 2026-08-25). That tab showed a
  subset of the admission plus a sentence pointing at the visit header for the real checklist —
  two doors to one record, and the door you were standing at was the one that could not finish the
  job. The shared `AdmissionGate` (intake weight, vaccination verification, the recommend escape)
  was already wired into the form renderer; the admission spec simply never listed it.
- **It locks 24h after admission** — but **only once the gate is actually complete**.
  ⚠️ That condition is the important half. A pure clock would freeze exactly the record the yellow
  banner exists for: an imported stay arrives with reason / ward / resuscitation code blank because
  the old system never held them, and a day later it would lock **still blank** — so the person who
  could finally fill them in would need an amendment reason to enter facts that were never recorded.
  While incomplete it stays open; once complete, the clock applies.
- ⚠️ **The audit line posts through `visitsAPI.addEvent`, not the wizard's `emit`.** `emit` stages a
  line into the wizard's own timeline and does not reach the server until the step is completed —
  a draft that is never finished takes the reason with it. **Caught in a real browser on staging:**
  amending through `emit` left the visit on 12 events with no amendment recorded, which would have
  made the lock theatre. Non-fatal on failure: a failed post must not trap someone out of a record
  they are entitled to edit.
- **Amending asks why, and the why is written to the visit journey** ("Admission details amended —
  <reason>"), stamped with who and when. The event is emitted **before** the fields reopen, so the
  record carries the reason even if the person then edits nothing.
- ⚠️ **The lock is a record-integrity prompt, not security.** Anyone may amend; they just have to say
  why. Nothing here gates on role.
- ⚠️ **Read-only is applied by container, not by disabling twelve controls one at a time.** Every
  field kind (input, textarea, seg, checks, food, intake, gate) would need its own disabled path,
  and the one that got missed would be the editable hole in a locked record.
- ⚠️ **Fails OPEN:** if the stay cannot be read, there is no `admittedAt`, so nothing locks. A chart
  that refuses edits because a fetch failed is worse than one that allows them.

### fix: patient card — actions at the bottom, owner on one line, sex as M/F  —  2026-08-25
🟢 **Record impact: none.** Layout and one label.
- **Actions moved out of the header to the bottom of the card** (user, 2026-08-25: "button below
  all"). Beside the name they took ~150px, which forced the breed onto four lines on a two-column
  grid. Under `mt-auto` they now also line up across cards of unequal height, the way the client
  card's actions do — the card is `flex flex-col h-full` so there is something for `mt-auto` to push
  against.
- **Owner name · phone · email on one wrapping row** instead of three stacked lines. They answer a
  single question — who to ring — and stacked they cost three lines of a card whose job is to be
  scannable. They wrap rather than truncate on a narrow card.
- **Sex reads M / F**, not Male / Female. It was the widest value in a four-cell strip and truncated
  to "Fem…", which reads as broken rather than as short. Neutered still appends `·N`.

### fix: Patients gets its own row on the client card  —  2026-08-25
🟢 **Record impact: none.** Layout only.
- The pet avatars sat between Balance and Next appt, so three things competed for one row: the
  avatars squeezed the money column, and a client with four pets wrapped that row unevenly against
  the card beside it. **Patients is now its own full-width row, directly under the contact details**
  (user, 2026-08-25), leaving Balance and Next appt to share the row below it.

### fix: client card actions sit at the bottom of the card  —  2026-08-25
🟢 **Record impact: none.** Two layout classes.
- **Call · WhatsApp · Payments** now pin to the bottom of the card (user, 2026-08-25). The grid
  already stretches cards to equal height, but the row sat wherever the CONTENT ended — so two cards
  side by side put the same three buttons at different heights, and the shorter one left a dead band
  under them.
- Card is `flex flex-col h-full`, the action row takes `mt-auto`. ⚠️ Both halves are needed: without
  the flex column on the card there is nothing for `mt-auto` to push against.

### feat: the clinic can write a certificate, not only print a derived one  —  2026-08-25
🟢 **Record impact: none.** Composed and printed; nothing is written back to the patient.
- Birth, death and the vaccine passport are **derived** — the clinic picks nothing, the record fills
  them in. Everything else a vet is asked to sign (fitness to travel, health for export,
  sterilisation, microchip, soundness) is a sentence a human writes over the same patient facts,
  and it had nowhere to live — so those were being written outside the system entirely
  (user, 2026-08-25: "allow user to create cert too … for vaccine they get generated").
- **Write a certificate** joins the Certificates tab: a title (six presets, or type your own) and a
  free statement, over the **same derived patient/owner grid** every other certificate here carries —
  so a hand-written one cannot quietly contradict a generated one. Same seal, serial and signature
  block.
- Print is **disabled until there is a title and a statement**: a blank certificate under a clinic
  seal is worse than no certificate.
- ⚠️ **Not stored, and it says so on the modal.** Like every certificate here it is a document
  compiled from the record, not a record itself. A clinic that believes this was filed will not keep
  its own copy, so the footer tells them to print or export before closing. **Persisting these would
  need a table and a migration** — worth doing if the user wants an issued-certificates history.

### feat: Certificates open from inside a visit  —  2026-08-25
🟢 **Record impact: none.** One navigation door.
- A **Certificates** card joins the visit's patient rail, beside Patient & Owner, Behaviour and
  Clinical Snapshot (user, 2026-08-25). Someone standing in a visit is exactly who gets asked for a
  document, and the only route there was to leave the visit and find the patient.
- It **opens the patient's Certificates tab** rather than copying the documents into the visit.
  ⚠️ Those documents are compiled from the whole patient RECORD, not from one visit — two renderers
  for one document is how they start disagreeing.
- `onNavigateToPet` now carries an optional tab (rail → `VisitDetailView` → `App`), so any rail card
  can land on a specific tab instead of always Overview.
- ⚠️ Still open: the **per-visit vaccination certificate**, which went with the standalone
  Vaccinations page. This card covers birth, death and the vaccine passport.

### fix: seven mobile corrections across patients, visits and inventory  —  2026-08-25
🟢 **Record impact: none.** Layout and one navigation behaviour.
1. **Patient card stacks below `sm`.** Side by side on a phone the four action buttons took ~150px
   of a ~330px card, so the name was crushed to a few characters and the breed broke across three
   lines — with empty space underneath. Stacked, the name gets full width and the actions get a row.
2. **Owner + phone get a line each on mobile.** The single-line rule was **measured on a desktop**
   (251px available); on a phone the same row had ~300px for both, so it degraded to "CHAR… +254 7…"
   — two values, neither readable. `sm:` up is unchanged.
3. **The patient's Visits table becomes cards below `md`.** A 720px table on a 360px phone is a
   sideways scroll over six columns: you read one column at a time and never see a whole visit.
   · **Tab restore is now back-only, and on patients too.** `onTabChange` writes onto the CURRENT
     nav entry, which only replays when you come BACK to it — opening a profile fresh from anywhere
     pushes a new entry with no `initialTab` and still lands on Overview. Nothing is persisted.
     Clients already did this; patients never reported their tab at all.
4. **Records sub-tabs are one scrolling row.** Seven of them wrapped into four stacked rows on a
   phone, pushing the records off-screen — the index took more room than what it indexes. Matches
   the main tab bar, which already scrolls.
5. **Date picker shrinks on mobile** — smaller day cells and weekday header, tighter padding, and
   the quick ranges become **wrapping chips** instead of eight full-width rows that added ~280px
   below an already tall calendar and pushed Apply off the screen.
6. **Product details stop being thirteen cards.** Filled bordered boxes inside an already-bordered
   page read as boxes-in-a-box, and the 2-up grid turned a thirteen-fact readout into seven screens
   of scrolling. Now label-left / value-right rows with hairlines — the treatment the patient card's
   stat strip already got, for the same reason.
7. **Subcategory row stacks below `sm`.** The input's minimum width plus a `shrink-0` ~170px button
   ran past the right edge of a 360px screen: the button sat half off-screen and the form scrolled
   sideways.

### feat: All Clinics — KPI tiles open the clinics behind them; directory filter folds away  —  2026-08-24
🟢 **Record impact: none.** Read-only drill-down plus placement.
- **Total / Active / Inactive** open a searchable list of the clinics that make up the number;
  clicking a row opens that clinic. "7 active" said nothing about *which* seven.
- ⚠️ **Only three tiles can open a list, and that is a data fact, not a design choice:**
  · Total/Active/Inactive are answerable from the clinic rows this page already holds (`isActive`).
  · **Verified/Pending come from the server aggregate only** — no per-clinic verification field is
    loaded here, so a locally-built list would be a guess. They **navigate to the verification
    queue** instead, the screen that owns that state.
  · **Clients/Pets/MRR are platform sums** — there is no list of clinics "behind" a revenue figure,
    so they stay plain rather than inventing one.
- The panel's footer says how many it listed, because the tile above it may be a **server
  aggregate** while the list is what this page loaded. If the two ever disagree, the note explains
  why instead of leaving two numbers arguing.
- **Directory tab** now uses the shared `CollapsibleFilters`: search and the cards/table toggle stay
  out, the sales-rep attribution filter folds away. When no rep has ever brought in a clinic the
  panel says so, rather than opening onto nothing.

### feat: the Clients filter pattern is a shared component, now on admin and supplier  —  2026-08-24
🟢 **Record impact: none.** Placement only — every filter behaves as before.
- Clients and Patients had each grown this by hand, and admin/supplier were about to grow a third
  and fourth, so it now lives in **`components/shared/common/CollapsibleFilters.tsx`**: the controls
  reached for every time stay on the surface, the rest folds behind one toggle
  (user, 2026-08-24: "like in clients … they look good, so apply to admin n supplier").
- **Subscription Payments** (8 controls in a permanent grid): **Status**, **Clinic search**, **Apply**
  and **Reset** stay out; dates, package, channel and min-subs fold away. Apply/Reset deliberately
  stay visible — they are how a filter is committed, so hiding them behind the same toggle would
  make the panel a dead end.
- **Supplier ▸ Products**: search, results count, Refresh, Clear and Add Product stay out; date
  range, category and availability fold away. The **results count stays visible** because it is how
  you read the effect of a filter — hiding it behind the same toggle hides the answer.
- ⚠️ **`activeCount` is not decoration.** The panel shows a count when collapsed filters are set,
  opens itself on first paint when one already is, and `onClear` resets exactly those. A filter that
  is both hidden and silently narrowing a list is how a page comes to look empty for no visible
  reason — the bug that had to be fixed on Clients and Patients when their date range moved in.
- ⚠️ **Left alone on purpose: Admin ▸ Users.** Three controls (search + two selects) is not a
  crowded bar; folding one of three away costs a click and saves nothing.

### fix: the plan editor stops asking for the audience the tab already chose  —  2026-08-24
🟢 **Record impact: none.** The field is untouched — only the control that edits it is hidden.
- **"Offered to" is commented out** on the subscription plan editor (user, 2026-08-24: "since up
  here it is selected"). The Clinic / Supplier / Client / Farm tab above already states which
  audience you are working in; asking again on the plan is the same decision twice.
- Safe to hide because **nothing depended on the control to write the field**: create already tags a
  new plan from the tab it was made on (`audiences: [audienceTag]`), and save passes
  `selected.audiences` through untouched, so an existing plan keeps what it has.
- ⚠️ **Consequence, stated rather than discovered later:** a plan can no longer be offered to several
  audiences at once, or moved between them, from this screen — the tab it was created on is now the
  whole story. Uncommenting the block is the way back; nothing else has to change.
- ⚠️ The **add-on cards keep their own audience toggles**. The Add-ons tab implies no single
  audience — an add-on is sold to clinics *or* to suppliers — so that control is still doing work.

### fix: the patient profile stopped losing the owner and most of the visit history  —  2026-08-24
🔵 **Record impact: low** — no writes, but it removes a prompt that invited a wrong one.
- 🔴 **"NO OWNER · LINK" on patients who plainly have one** (user, 2026-08-24: Veer → Bina Shah,
  Musa → Jane Kanyotu — both named on the card one screen earlier). `getClientById` reads the
  DataContext cache, which holds only the page of clients that happened to load, so on a clinic with
  thousands of owners it returned `undefined` for an owner who exists. **The pet payload carries its
  own owner** — 216 already trusts that on the patient LIST — so the profile now falls back to it.
  ⚠️ Not cosmetic: **LINK invites staff to attach a second owner to a pet that already has one.**
- 🔴 **16 visits shown as 1.** The Visits tab read the same DataContext cache, which holds only the
  newest slice of the clinic's visits — the card's count comes from the server and was right all
  along. See `reference_context_cache_hides_history`: this is that trap, on a third surface.
- The per-pet **server** timeline (`GET /pets/:id/timeline`, limit 50) was already being fetched for
  the Timeline tab, so the missing visits were in hand. The two are now unioned by id, cache first
  because those rows carry tasks; a timeline-only row renders **"Not itemised"**, which is what a
  visit with no services already shows.
- ⚠️ **Still cache-bound, and stated rather than hidden:** the overview's own visit counters and the
  money fallbacks read `appointments` directly. They are correct whenever the server snapshot
  answers (it usually does) and short otherwise. Fixing those means changing displayed money, which
  wants its own verification pass — not a side effect of a display fix.

### fix: a hovered list card no longer rises over the sticky pager  —  2026-08-24
🟢 **Record impact: none.** One z-index.
- A patient card lifts to `hover:z-[50]` so its ⋮ menu clears its neighbours; the sticky pager was
  `z-40`, so hovering any card near the bottom of the screen pushed it straight over the bar
  (user, 2026-08-24).
- The bar is now **`z-[52]`** — a slot, not a round number: **60** navbar · **55** the list pages'
  filter card and the dropdowns that open downward onto it · **52** this bar · **50** a hovered card,
  which also bounds that card's own menu, since a child cannot escape its parent's stacking context.
- Consequence, stated on purpose: a ⋮ menu opened on the last visible row now passes **under** the
  pinned bar. That is what a pinned toolbar is for, and it beats the bar being covered by a card.

### fix: the sticky pager stays away on short lists  —  2026-08-24
🟢 **Record impact: none.**
- On an empty or short list the floating copy sat directly under the real one — two identical bars
  reading **"0-0/0"** (user, 2026-08-24: "if records below 10 or 20 hide the bottom pager"). It now
  renders only when there are **20+ rows on screen**; the bar at the end of the list is unchanged.
- ⚠️ Measured in **rows actually rendered**, not `totalItems`: 4,171 results at 5/pg is five rows on
  screen and needs no floating pager, while 40 results at 100/pg is forty rows and does.

### feat: the ward's Tasks due / Meds due cards open the patients behind the number  —  2026-08-24
🟢 **Record impact: none.** A read-only drill-down over data the page already holds.
- The two counters said how much work was waiting and stopped there — *which animal* was a scroll
  and a guess away (user, 2026-08-24: "can i click here and show me a hover list i can search and on
  click it takes me to that visit").
- Clicking either card opens a **searchable list of the admitted patients behind that number**,
  each row showing the patient, the owner and its own count, biggest first. Clicking a row opens
  that patient's chart.
- ⚠️ Built from the **same `due` map the totals are summed from**, so the list can never disagree
  with the figure that opened it.
- ⚠️ A card with nothing due does not open. A drill-down onto an empty list teaches people the
  control is broken.
- Closes on Escape or an outside click, like every other floating panel in the app.
- ⚠️ **It opens the chart, not a section of it.** The chart has no separate tasks/meds areas to land
  on — the daily sheet interleaves both by day — so "to the action clicked" is honoured by *which*
  list you opened, not by a scroll target that does not exist.

### feat: the Visits advanced filters actually filter — and are reachable  —  2026-08-24
🟢 **Record impact: none.** Client-side filtering of a list that is already loaded.
- 🔴 **Three built pieces, none of them connected.** `AdvancedFilters` (staff · categories ·
  patients · statuses · its own date range) was mounted on the Visits page with
  `setShowAdvancedFilters(true)` called from **nowhere**, so nothing could open it; `FilterChips`
  rendered from the same state; and `advancedFilters` was read by **nothing that filters the list**.
  Setting a filter there would have changed the list not at all.
- ⚠️ So the toggle could not be added first. **A filter you can set that changes nothing is worse
  than a filter you cannot reach** — the wiring had to come with it.
- Now applied in the `filtered` memo: statuses, patients, staff (matching a task's assignee or
  `staffMembers`, or the visit's vet) and service categories, AND-ed across kinds and OR-ed within
  a kind — which is what a chip row implies: two staff chips mean "either of these".
- ⚠️ **A silent key mismatch was doing the same damage.** The panel writes `serviceCategories`;
  this view stores `categoryIds`. Nothing translated them, so a category picked in the panel wrote
  a key nobody read. Mapped in both directions at the boundary rather than renaming either side —
  `FilterOptions` is shared with other callers. Removing a category chip clears the stored list too.
- The **More filters** toggle now lives in the dead space between the status select and the view
  buttons (user, 2026-08-24: "these spaces can be used well"), and shows a count when filters are on.
- Fixed two long-standing type errors in this file as a result (repo total 98 → 96).

### fix: Patients toolbar sheds the date row; the pager gains Bottom  —  2026-08-24
🟢 **Record impact: none.** Layout only.
- **Patients** now matches Clients: the date range moves into the collapsible and sits **beside**
  the A–Z strip rather than taking a whole row of the toolbar, and **Orphans** moves in with it —
  a cleanup job, not a daily one.
- ⚠️ The toggle's "· on" marker now covers the date range as well as the letter, and a **Clear**
  resets both. A filter that is hidden *and* silently active is how a list looks empty for no
  visible reason.
- The sticky pager's scroll controls read **Top · Middle · Bottom** (user, 2026-08-24), in the order
  the page runs.

### fix: the patient-card actions say what they do  —  2026-08-24
🟢 **Record impact: none.** Labels only.
- **Visit · Appt · Reminder** now read as words beside their icons from `sm:` up (user, 2026-08-24:
  "there is space"). An icon alone is a guess until you hover it, and a first-time user does not
  hover; below `sm:` they stay icon-only, where the room genuinely is not there.
- ⚠️ Heights still match across the row — the 14px icon sets the height in all four buttons,
  including the icon-only ⋮, so the 9px label widens the pills without making them taller.

### feat: the client plan screen, and farm mode becomes a paid rung  —  2026-08-24 (backend 231/232)
🟢 **Record impact: none** — UI and API calls only.
**Data dependency:** backend migrations **231** (`client_subscriptions`, `max_farms`,
`client_id` on the Paystack attempt) and **232** (the five-rung CLIENT ladder), plus
`GET/POST /portal/me/plan*` and `POST /portal/me/farms`. Deploy the backend first — without
231 the plan screen has nothing to read and every rung reads as Free.

- **`/client/plan`** — the portal's own billing screen. Shows the whole ladder including
  **Free**, because Free is a real rung (a tier-0 package row) and it is where cancelling
  returns you. The cancel button says so out loud — *"Cancel — back to Free"* — since on every
  other product "cancel" means losing access, and on this one it does not. Checkout is the same
  Paystack hosted flow the clinics and suppliers use; the return leg **polls the reference**
  rather than trusting the redirect, because the webhook is what actually provisions the plan and
  it can land before or after the browser does.
- **Farm mode is now the Farmer rung (tier 2+), not just a holding.** `usePortalMode` had derived
  the mode purely from `holdings`; it now also requires `canUseFarmMode`, and `canSwitch` goes
  quiet without it. ⚠️ A farmer whose plan lapsed **keeps their farm data** and lands in PETS with
  an upgrade card — never on a wall of 403s, and never on a switcher that fails when pressed.
- **A farmer can add their own farm** (`ClientFarms` empty state). Previously farms were
  clinic-created only, which would have made the ladder's farm counts — 1 / 3 / unlimited — a
  number nobody could ever reach.
- ⚠️ **The plan-gate dialog did nothing in the portal.** Pressing "See plans" dispatched
  `vethub:navigate → billing`, a listener that only exists in the clinic shell, so a pet owner got
  silence. It now routes to `/client/plan` when the path is under `/client`.
- ⚠️ **Admin → Plans filed every tier-0 row under Add-ons.** With a real tier-0 BASE rung (Free)
  that would have hidden the one screen where its entitlements are editable. The either-marker
  rule is kept for everything else on purpose — a row whose `tier` and `isAddon` disagree is
  broken, and hiding it would put it out of reach of the only screen that can repair it. A free
  base plan (tier 0, not an add-on, price 0) is the one shape that is legitimately both.
- **Max Farms** field added to the admin plan form. ⚠️ **0 = unlimited**, the Max Branches
  convention; it only bites on a plan that also carries `livestock:farms`.


### feat: a Certificates tab on the patient profile  —  2026-08-24
🟢 **Record impact: none.** Every certificate is a DOCUMENT compiled from the record — nothing here
writes to the patient.
- The clinic-issued documents for a patient were scattered: birth and death behind two buttons in
  the overview hero, the vaccine passport behind a third control elsewhere, and the per-visit
  vaccination certificate on a page that was closed earlier today. They are the same kind of thing —
  something compiled from this patient's record to hand to an owner — so they get one tab
  (user, 2026-08-24).
- **Birth certificate · Death certificate · Vaccine passport**, each as a card saying what the
  document is for.
- ⚠️ **A document that cannot be issued yet shows the reason instead of disappearing.** Death is
  "available once the patient is recorded as deceased"; the passport is "no vaccination visits on
  file yet". A hidden card leaves behind the question "why can't I print this for this animal".
- The hero's birth/death shortcuts stay — they are one visible tap, not a stale menu entry.

### fix: the date picker sits beside the letter strip, not under it  —  2026-08-24
🟢 **Record impact: none.** Layout only.
- The A–Z strip stops well short of the panel's right edge, so the date range now occupies that
  space rather than claiming a whole row beneath it (user, 2026-08-24).
- `lg:` only — below that the strip already wraps, and side-by-side would squeeze both.

### fix: the Clients toolbar keeps the daily controls and collapses the rest  —  2026-08-24
🟢 **Record impact: none.** Placement only — every filter behaves exactly as before.
- Four rows of controls sat permanently above the list; the user asked for whatever is not used
  often to go behind the collapsible (2026-08-24). Moved in: the **A–Z strip** (a whole row for
  something the search box does faster), the **date range** (rarely how anyone finds a *client*),
  and **Duplicates** (a cleanup job, not a daily one).
- Left in the always-visible bar: search, the client filter, Active/Deactivated/All, Walk-in,
  Register and reload.
- ⚠️ **The toggle now counts the moved filters as "on".** `advActive` gained `letterFilter` and
  `dateRange`, and **Clear** resets them too. A filter that is both hidden and silently active is
  how a list comes to look empty for no visible reason — that had to move with the controls.
- Toggle renamed to say what is actually inside it now, rather than "Risk & credit filters".

### fix: the reload button is a fixed 36×36 square  —  2026-08-24
🟢 **Record impact: none.** Supersedes the `self-stretch aspect-square` attempt earlier today.
- ⚠️ **That attempt was wrong and measured wrong on staging: 16px wide on Patients and Clients,
  20×20 on Inventory — narrower than the button it was fixing.** A flex item resolves its MAIN size
  (width, in a row) from content *before* the cross-axis stretch happens, so `aspect-ratio` had no
  height to derive a width from and the button collapsed to its icon.
- Now `w-9 h-9 p-0` — the house control height, on all three pages, and it cannot collapse.
- **Lesson: a CSS fix reasoned from the class names is a guess.** This one type-checked, linted,
  built and shipped to staging looking plausible; only measuring the rendered rect caught it.

### feat: Emergency quick add — search a patient, land in triage  —  2026-08-24
🔵 **Record impact: low.** Creates one visit + one task per use, exactly as Register Visit does.
**Data dependency:** none new — `POST /appointments` with `encounterType: VET_VISIT`,
`visitType: EMERGENCY`.
- An emergency arrives with an animal, not a form. Opening one meant six decisions — Register
  Visit → client → pet → encounter → visit type → save → *then find the Triage tab* — when the only
  real decision is **which animal** (user, 2026-08-24).
- **Quick add** on the Emergency board opens a branded search modal over patients **and** owners.
  Pick a patient and the visit is created as VET_VISIT / EMERGENCY and opened **on its Triage tab**
  (the board's existing `onOpenVisit` already passes `openTriage`).
- Pick an **owner** instead and their patients are listed — a visit needs a patient, so the modal
  will not let that step be skipped.
- ⚠️ **Search is server-side, deliberately.** `useData()`'s `pets`/`clients` hold only the page a
  list view happened to load, so on a clinic with thousands of patients a local filter would report
  "not found" for an animal that exists — the same trap as
  `reference_context_cache_hides_history`.
- ⚠️ **The seeded line is priced from the clinic's configured emergency entry fee, or zero** — never
  a catalog fallback. "First service in the Consultation category" is what once billed prod a
  KES 2,500 Behavioural Consultation nobody chose. The backend requires ≥1 task, so the line is not
  optional; its price is.
- Deceased patients are not listed, and a patient with no owner on file is shown but refused with
  the reason rather than failing at save.
- The list is refreshed before navigating: the detail view resolves a visit out of the cached list,
  so skipping that opens the page on "visit not found".

### feat: the calculator gets the VHC mark, opens under its button, and multiplies implicitly  —  2026-08-24
🟢 **Record impact: none.**
- **Brand.** Gradient pine→seafoam header with the VetHubCore mark in a chip, and the mark again as
  a watermark behind the readout. ⚠️ Both take `currentColor`: pine and seafoam are runtime CSS
  variables so clinics rebrand, and a hardcoded hex would survive the rebrand and clash.
- **Opens under the button that summons it** (user, 2026-08-24), right edges aligned, clamped to the
  viewport. ⚠️ The dragged position is **no longer persisted** — that is what made this impossible:
  a position stored from a previous session always beat the anchor. Dragging still works for the
  session.
- **`8(9-3)` is 48, not `Err`.** Every calculator treats juxtaposition as multiplication; JS reads
  `8(...)` as calling `8` as a function and throws. Only the three unambiguous joins are inserted —
  value then `(`, `)` then value, and `)(` — none of which can change an expression that already
  parsed. Verified: `8(9-3)`=48 · `(9-3)8`=48 · `(2)(3)`=6 · `(1+2)(3+4)`=21 · `2%(50)`=1 ·
  `200*15%`=30 · `((2))`=2.

### feat: patient card carries its three actions; the pager sticks to the bottom  —  2026-08-24
🟢 **Record impact: none.** Placement and navigation only — the same handlers, reached sooner.
- **Patient card quick actions.** *Start New Visit*, *Create Appointment* and *New Reminder* moved
  out of the ⋮ hover menu and onto the card, into the empty space beside the name (user,
  2026-08-24). They were two interactions deep — hover the ⋮, then aim at a menu row — for the
  three things reception does most. **Removed from the menu, not duplicated:** one action with two
  homes is how a menu goes stale. The menu keeps View Patient, View Visits, Edit, Transfer, Delete.
  All four icon buttons are `p-2`; a row of icon buttons at two sizes reads as a mistake.
  Deceased patients still disable all three, with the same reasons in the tooltips.
- **Sticky pager copy** on **Clients**, **Patients** and **Visits** (`alsoStickyBottom`). The bar at
  the end of the list stays exactly where it was — this is a **copy** that rides the bottom of the
  scrollport, so paging a 4,000-row list never costs a scroll. ⚠️ `sticky`, not `fixed`: fixed would
  cover the last row at every height; sticky pins only while there is more list below and settles
  above its twin at the end.
- The sticky copy — and **only** the sticky copy — carries **Middle** and **Top** scroll buttons in
  the dead space at its centre. On the bar at the end of the list, "back to top" would be a button
  you reach by doing the thing it offers to do.
- ⚠️ The scroll buttons find the real scrollport by climbing from the bar, because the app scrolls
  `<main>` rather than the window and a view may put its own scroller in between. Falls back to the
  document.

### fix: the reload button stops looking squeezed next to the toolbar pills  —  2026-08-24
### fix: the reload button stops looking squeezed next to the toolbar pills  —  2026-08-24
🟢 **Record impact: none.** Two utility classes on three buttons.
- The icon-only **reload** button on **Patients**, **Clients** and **Inventory** was sized off its
  OWN padding (`compact-button`'s `px-4 py-2`, overridden to `p-2.5`, around a 14px icon) while the
  Register / Orphans / Duplicates pills beside it were sized off `py-2.5` around 12px text. It came
  out shorter and tighter than everything on the row, at every width (user, 2026-08-24).
- It now takes `self-stretch` (the row's height) + `aspect-square` (that height as its width), so it
  is a true square that tracks the pills however they are sized, instead of a second guess at the
  same number. `px-0 py-0` neutralise the component class — without them its padding sets the
  min-width and the square goes oblong again.
- ⚠️ Fixed in all **three** places rather than the one that was reported: it is the same button with
  the same class string, and leaving two of them short would make the difference look intentional.

### feat: clients, patients and visits open at 100 per page  —  2026-08-24
🟢 **Record impact: none.**
- Default page size was **10** on clients and patients and **20** on visits — chosen when a clinic
  had tens of records. Westlands Paws has **4,171 patients**: 418 pages of ten, so the default was
  worst for exactly the clinics with enough data to need it (user, 2026-08-24: *"i want it to start
  here at 100"*). All three now open at **100**.
- The page size is **not persisted**, so this moves every existing user at once rather than only new
  sessions. The dropdown still offers 10 → 1,000 and sits below the list as before.

### fix: the per-page dropdown stopped at 100 when the server allows 1,000  —  2026-08-24
🟢 **Record impact: none.**
- `limitOptions` defaulted to `[10, 20, 50, 100]` on every list — clients, patients, visits,
  inventory and staff — so 100 was the ceiling (user, 2026-08-24). `parsePaginationParams` caps
  `limit` at **1,000**, so everything up to there is a request the API already honours; the dropdown
  simply never offered it. Now `[10, 20, 50, 100, 250, 500, 1000]`.
- ⚠️ 1,000 is the real maximum, not a round number: ask for more and the server silently clamps, so
  the pager would promise a page size it never returns.

### fix: 🔴 patients past page 100 rendered NOTHING  —  2026-08-24
🟢 **Record impact: none.** Found while raising the page-size ceiling above.
- DataContext caches the first **1,000** patients but `totalPages` came from the server's true total,
  so Westlands Paws — **4,171 patients** — offered 418 pages at 10/pg and rendered an empty grid from
  page 101 on. `filtered.slice(1000, 1010)` of a 1,000-row array is empty. The count was honest and
  the server was fine; the list was slicing an array that stopped short.
- This is **exactly the fault ClientsView fixed on 2026-08-17**, ported: when the requested slice
  starts past the cache and no local filter is active, the page is fetched from the server. It is
  also what makes the new page sizes real — 1000/pg page 2 is a server fetch, not an empty slice.
- ⚠️ Unfiltered only. Every filter on this page runs client-side over cached rows, so once one is
  active the server's ordering and total no longer describe what is on screen and paging must stay
  local. VisitsListView needs none of this — it derives `totalPages` from its own row count, so it
  cannot promise a page it does not hold.

### feat: search patients by owner name, phone or email  —  2026-08-24
🟢 **Record impact: none.**
- Both halves of the search now match the owner: the local filter over cached rows, and the API
  fallback behind it. Placeholder says so — *"Search by patient, owner, phone…"*.

### feat: owner name, phone and email on every patient card  —  2026-08-24
🟢 **Record impact: none.** One dropped field restored, one shared component, five card surfaces.
- 🔴 **Root cause: the pets API has ALWAYS returned `owner {id, name, phone, email}`, and DataContext
  threw it away.** That mapper whitelists fields, so every card had to re-find the client by id in
  the `clients` slice the context happens to hold — and on a clinic with **4,171 patients** most
  owners are not in that slice. The card then fell through to **"External" with a blank phone** for a
  client sitting right there in the payload (user, 2026-08-24). Same class as
  [[project_datacontext_field_mapper_footgun]]: check the include, the cache AND the mapper.
- New `OwnerContact` renders the block once for every list. ⚠️ **Spans, not links** — these cards are
  real `<button>` elements and an `<a>` inside a `<button>` is invalid HTML: the parser hoists it out
  and the card's markup breaks. The patients grid is a `div`, so it alone gets `tel:` / `mailto:`.
- Now showing the owner: **Patients** (name + phone were coded but rendered empty; email is new and
  both are now tappable), **Inpatient** and **Emergency board** (had no owner at all), **Boarding**
  and **Grooming** (name only).
- Grooming and Patients read the owner off the record first and keep the `clients.find()` lookup as
  the fallback, rather than depending on it.

### feat: the service catalog is cards that open, not rows that expand  —  2026-08-24
🟢 **Record impact: none.** Presentation only — every handler and save path is unchanged.
- The row packed six controls into a 12-column grid — name, default price, override input, attach
  button, toggle, save state — so the two things an owner **scans** for (is it on, what does it bill
  at) sat beside the things they **edit** rarely. Attached products expanded *inside* the list and
  pushed everything below them down (user, 2026-08-24: *"can we use cards n open to view details"*).
- **Card**: name, "Bills at", a product-count chip, an area chip when the service is scoped to
  particular workflows, and the on/off switch — because switching a service on is the one action you
  want without opening anything. It does not open the card.
- **Detail panel** (slide-over, so you keep your place): offered-here toggle, default vs this
  clinic's price, attached medicine/consumables with quantities, where it shows in workflows, and a
  footer that adds up to what it actually bills including product margin. Esc closes it.

### feat: "Bill anyway" — approving names the records still open (216)  —  2026-08-24
🟢 **Record impact: none.**
- Approve now surfaces the server's `INCOMPLETE_RECORDS` refusal as a list of exactly what is open
  (*"Lab: Complete Blood Count (CBC) — Ordered"*) with **Bill anyway** / **Go finish them**. Blocking
  by default; never a dead end, because pay-first bills before the notes on purpose.

### fix: boarding says when an admitted stay is already settled  —  2026-08-24
🟢 **Record impact: none.**
- A stay can be **ADMITTED and settled at once** — an interim settle mid-stay is legitimate — but the
  list showed a plain "Day 11" and the stay page then opened on **BILL SETTLED — LOCKED**, so the two
  screens read as contradicting each other (user, 2026-08-24: *"shows in care but…"*). The list card
  now carries a 🔒 **Settled** chip.
- **The reopen button is gone once the visit is paid**, on both the boarding stay and the inpatient
  chart. `reopenVisitForRecord` refuses there — money is in, and reopening would let the lines move
  under a receipt the client is holding — so the button was a dead end: press it, get a modal, no
  route forward. It is replaced by **Unlock on the visit**, which goes where the payment can actually
  be voided (user: *"if paid not reopen button till visit is unlocked to allow boarding to reopen"*).

### fix: the standalone Vaccinations page is closed — vaccination happens in the visit workflow  —  2026-08-24
🟢 **Record impact: none.** Navigation only. No record is read, written or deleted differently.
- User, 2026-08-24: *"all vaccination to happen in visit workflow itself"*, and the standalone
  per-visit **Vaccinations** page commented out until later. It held the same records the wizard's
  Treatment step already owns, behind a second door — two homes for one record that can disagree.
- The doors were closed in stages and **two were missed** on 2026-08-21, because four separate
  controls each re-derived the module page from `CATEGORY_TO_MENU_ID` inline and only two of them
  consulted `HIDDEN_MODULE_PAGES`. Still open until now: the **service-category header** ("Open
  page") and the **task images upload link**, both of which opened Vaccinations for any task in a
  vaccination category.
- All six now resolve through one `modulePageFor()` helper in `VisitDetailView` that applies the
  guard **with the lookup**, so a page closed to visits cannot be reached by adding a new control.
- The `vaccinations` route itself is commented out. An old deep link now lands on **the visit**
  rather than the page — or a blank screen, which is what `default: return null` would have given.
- ⏸ **Commented, not deleted.** `VaccinationRecordPage`, its route case and its import all still
  exist; restoring is one line in `App.tsx` plus removing `'vaccinations'` from `HIDDEN_MODULE_PAGES`.
- ⚠️ Untouched on purpose: the **patient profile's Vaccinations tab** (Immunization Timeline +
  Verified Passport) and the client portal's. Those are a read-out of history, not a place work is
  recorded, so the "one home" argument does not apply to them.
- Recording is unaffected: `TreatmentStep` unlocks `VaccinationPanel` for any visit whose type is
  VACCINATION **or** that carries a task in a vaccination/immunisation category — so a consultation
  that happens to give a vaccine still has somewhere to record it.

### feat: client money is a permission now, not a role (216)  —  2026-08-24
🟢 **Record impact: none.** UI gating + one nullable API field.
- The **Financials tab on a client** is gated on the new **`finance:view`**, and every money ACTION
  (collect, record advance, add/remove a discount, the per-visit money button) on **`finance:collect`**.
  Both were one hardcoded `FULL_ACCESS_ROLES.includes(role)` — which is why *"what permission shows
  client financials?"* had no answer (user, 2026-08-24). Owner and manager still short-circuit
  `can()`, so nothing they had moves.
- `hasFullAccess` survives in that file for exactly one thing — **the client's files**, which are part
  of the client record, not their account.
- The **balance chip on a patient profile** renders only when the server sends the block. It now
  withholds it from anyone without `finance:view`, so a driver no longer sees what a client owes.
- New group in the Page Permissions editor: **Client money**, with hints that say plainly what each
  grant opens.

### fix: the staff page stops presenting two permission systems as one (216)  —  2026-08-24
🟢 **Record impact: none.** Labels only — no stored grant is changed or dropped.
- **Page Permissions** and **Other permissions** are different models with different rules, and the
  page said so nowhere. Page Permissions can grant AND deny, and both app and API read it; the older
  flat list can only **ADD** — unticking one takes nothing away. That is now stated under the second
  heading, which is why `view_payments` looked missing while sitting right there.
- **19 of the 33 legacy tokens are read by nothing** — ticking "View Medical Records" or "Export Data"
  stored a string no gate consults, while looking every bit as authoritative as the ones that work.
  Those chips now carry an **n/a** marker and a tooltip saying so. `LIVE_PERMISSION_IDS` records the
  14 that a gate actually reads, directly or through `LEGACY_GRANT_MAP`.
- ⚠️ **Marked, not deleted.** The ids are stored on real users and the legacy bridge is currently
  honouring several of them; dropping them silently would revoke access.

### fix: a denied page read no longer takes the screen down (216)  —  2026-08-24
🟢 **Record impact: none.**
- The API interceptor raised the *"Permission needed"* modal on **every** 403, so gating a read meant
  a dead page with a dialog on top — the reason page access was cosmetic on the API at all.
- A 403 carrying `code: 'MODULE_VIEW_DENIED'` now passes as a **toast**. A denied READ is a page they
  were never meant to open; a denied ACTION is still a modal, because they pressed a button and are
  owed an answer.

### feat: supplier billing is now the clinic billing PAGE, sourced from supplier data  —  2026-08-24
🟢 **Record impact: none.** **Requires backend migration 225** (supplier-owned tickets).
- Supplier billing was a **tab inside Supplier Management**, so it had none of the clinic page's
  chrome. It is now a page at `supplier-billing` with the same header, the same four tabs —
  **Current Billing · Plan Features · Invoices & Receipts · Tickets** — and the same Report-an-issue
  flow (user: *"as page first not just tab"*, *"they must match exactly only thing different src of
  data"*).
- ⚠️ **Built by REUSE, not by copying.** `PlanFeaturesPanel`, `SupportTicketsPanel` and the new
  `BillingDocumentsPanel` are the very modules the clinic page renders. A clone would have matched
  on the day it was written and drifted by the next change — which is precisely what "must match
  exactly" rules out. Everything audience-specific is confined to props: the rows, the feature-key
  vocabulary, and one noun in one sentence.
- **`BillingDocumentsPanel` extracted** from ~118 lines that were inline in `BillingView`. The clinic
  page now renders the extracted component too, so there is exactly one statements table in the app.
- **`PlanFeaturesPanel` takes a `groups` prop**, defaulting to the clinic vocabulary so every
  existing caller is untouched. The supplier page passes `SUPPLIER_GROUPS` — a supplier plan has no
  `view:laboratory`, and listing clinic keys under "Not in your plan" would advertise an upgrade
  that does not exist for them.
- An **invoice** is every charge raised; a **receipt** is only the ones that settled. Both are
  derived from one list, so a receipt can never exist without its invoice.

### fix: a sidebar group now opens its first page, not just its arrow  —  2026-08-23
🟢 **Record impact: none.**
- Clicking **Management** in the supplier sidebar only revealed two children; reaching Account —
  the thing the group mostly exists for — always took two clicks (user: *"not opening first menu in
  sidebar menu"*). Opening a group now navigates to its first item as well as expanding it.
- ⚠️ **Only on the way OPEN, and only when you are not already inside the group.** Collapsing a
  group you are working in must not fire a navigation, or closing the tray would yank you off the
  page you were reading.

### fix: plan editor — "Offered to" moved out of pricing, livestock keys named  —  2026-08-23
🟢 **Record impact: none.** Admin UI + labels.
- **"Offered to" now sits above the tabs**, not inside *Limits & Pricing*. An audience is neither a
  limit nor a price — it is what the package **is** (user: *"offered to is not in correct place"*).
  It stays visible and editable whichever tab you are working in.
- 🐛 **Livestock feature keys had no copy at all.** `featureCopy()` reads `FEATURE_COPY`, and none
  of the `livestock:*` keys were in it — so it fell through to its last resort, the raw key suffix,
  and the plan editor listed them as **"farms"**, **"crops"**, **"produce"**. A *separate* label map
  higher in the same file did name them; nothing read it here. Two maps, one of them dead.
- ⚠️ **"Farm records" was ambiguous once crops existed** — a farm has both. The two halves are now
  named for what they hold: **Animal farm** (`livestock:farms`) and **Crop farm** (`livestock:crops`)
  (user: *"put animal farm crop farm"*). Both maps updated together so they cannot drift apart.

### fix: the triage bar still polled a clinic endpoint in ADMIN  —  2026-08-23
🟢 **Record impact: none.**
- Yesterday's fix excluded SUPPLIER and CLIENT roles, but that was the wrong axis. An **admin scoped
  to "All clinics (8)"** sends `X-Clinic-Ids` (plural) and no `X-Clinic-Id`, so the same 400 came
  back on the platform dashboard (user: *"triage call in admin"*).
- ⚠️ The real requirement is a **single clinic in scope** — which is also the only state where
  *"who is in emergency right now"* has one answer. Gated on that instead of on role.

### fix: a pay button that could only ever fail, and a double error toast  —  2026-08-23
🟢 **Record impact: none.**
- A plan priced in a currency Paystack cannot settle (anything but **KES** or **USD**) still showed
  a live **"Card or Mobile — NGN 20"** button. Clicking it round-tripped to the server just to be
  refused. The button is now **disabled** with the reason on the card — *"This plan is priced in NGN.
  Payments settle in KES or USD"*. The server still refuses; this stops the user reaching it.
- 🐛 **Two toasts for one failure.** The API interceptor already surfaces the server's message, and
  the pay handler *also* toasted `e.message` — so axios's **"Request failed with status code 400"**
  stacked on top of the sentence that actually explained the problem, and the useful one was the
  one people ignored. The handler now speaks only when nothing else did.

### fix: supplier billing showed only ONE plan — the rest were hidden for minutes  —  2026-08-23
🟢 **Record impact: none.**
- `PlanCard` staggers its entrance with framer-motion, whose `delay` is in **seconds**. The clinic
  page passes `i * 0.05`; the supplier page passed **`i * 60`** — a millisecond stagger fed to a
  seconds API. So plan 2 appeared after **1 minute**, plan 3 after 2, plan 4 after 3, and the page
  looked like it offered nothing but Starter.
- The API had been returning all five packages the whole time; nothing was filtering them.
- Hardened: `PlanCard` now **clamps** the delay to 1s, so a wrong unit degrades to a slightly late
  card instead of an apparently missing plan.

### fix: "Clinic ID is required" on supplier pages, and "on the a higher plan"  —  2026-08-23
🟢 **Record impact: none.**
- 🐛 **The emergency triage bar rendered for every audience.** It polls `triage-records?scope=board`
  — a clinic-scoped endpoint — every 45 seconds, so on a SUPPLIER account, which has no clinic
  context, every poll 400'd and dropped a **"Clinic ID is required"** toast onto whatever supplier
  page was open (user: *"i am in supplier and shows clinic id err"*). A triage board is meaningless
  to a supplier or a portal client; the bar now mounts only for clinic audiences.
- 🐛 **"branches is on the a higher plan."** `featureCopy().plan` is sometimes a determiner-led
  phrase ("a higher") and sometimes a plan NAME ("Enterprise"). `UpgradeGate` fixed that locally in
  August; the **API interceptor built the same sentence with its own hardcoded "the"** and kept
  shipping the broken copy — which is the modal in the report. Both now share one `upgradeSentence`
  builder, so a fix in one place cannot miss the other.

### fix: "Settled" appeared on visits nobody had billed  —  2026-08-23
🟢 **Record impact: none.** Labelling only — but it was labelling money.
- **Due on this visit** printed a green **Settled** whenever `due <= 0`, without asking whether
  anything had ever been billed. A visit with a KES 0 draft bill therefore claimed to be settled
  directly above a row reading *"Nothing billed yet"* (user: *"why is payment status sttled n visit
  still in bill stage"*).
- ⚠️ **`Settled` is a claim that money was collected.** It must never appear merely because a bill
  totals zero — a reassuring green on an unbilled visit is worse than no label at all, because staff
  read it and move on. Unbilled now reads **"Nothing due yet"** in neutral grey.
- Both rows now derive from **one** `payState`. They were two independent expressions of the same
  fact, which is exactly how they came to contradict each other.
- New states while we were in here: a **draft** bill says *"Draft bill — KES X, not yet approved"*
  instead of "Unpaid" (a bill still being edited is not a debt the client is ignoring), and a
  **voided** bill says "Bill voided". ⚠️ The pre-approval check covers `DRAFT` **and**
  `PENDING_REVIEW` — testing only for DRAFT would have called a bill under review "Unpaid".

### fix: Recalculate did nothing, and the header disagreed with the card  —  2026-08-23
🔵 **Record impact: low** — Recalculate now pins the rate it displays onto the record.
- 🐛 **Recalculate was inert on any stay without its own rate.** The server charges
  `if (record.dailyRate)` and knows nothing about the clinic default, so an admission showing
  *"CLINIC DEFAULT RATE · 2 days × KES 600 = KES 1,200"* recalculated to **nothing** and the header
  stayed at KES 0 (user: *"recalc doesnt update the top figure"*). Recalculate now **pins the rate
  it is showing** onto the record first, so what the card displays is what gets billed.
- 🐛 **`??` vs `||`.** The header and the day rows fell back to the clinic rate with `??`, which
  keeps a stored **0** — while the Stay charge card used `||`, which does not. So one panel read
  KES 0 and the panel beside it read KES 1,200 off the same record. Every site now shares one rule.
- The header, the per-day rows and the Stay charge card are now guaranteed to agree; they were three
  independent expressions of the same arithmetic, which is why they could drift at all.

### feat: the stay charge shows its working, and can be recalculated or reopened  —  2026-08-23
🔵 **Record impact: low** (Recalculate rewrites the stay line on the visit's bill).
**Requires the backend reopen endpoints.**
- Boarding and in-patient pages now carry a **Stay charge** card: days from the dates × the rate in
  force = the total, plus food and items. It replaces a read-only "Accruing: N × rate" line that
  rendered **only while the stay was active AND a rate was set** — so the two cases you need it in
  most, a closed stay and one with no rate, showed nothing at all.
- **Recalculate** re-runs the server's days × rate onto the bill. **Edit** changes the rate.
- ⚠️ **The RATE is editable, not the total.** The total is derived, so a hand-typed one would be
  silently re-derived away on the next recalculation — a number the clinic set, quietly overwritten.
  Change an input and the total follows.
- ⚠️ Food is per-day but is **not** folded into the editable rate: the edit saves that number as
  `dailyRate`, so including food would write rate+food back as the room rate and double-charge food
  on the next recalculation.
- **Reopen** on closed records (boarding, in-patient, grooming), each with its own action bar —
  a checked-out stay previously had no bar at all, so one closed at the wrong figure had no route
  back. Grooming offers it only when the lock is the visit's STATUS, not payment.

### fix: a discharged admission billed KES 0 and kept accruing nights  —  2026-08-23
🟢 **Record impact: none** (display), but it was quoting wrong figures at the desk.
- Two bugs in one line of `InpatientChartPage`:
  1. `calendarDaysBetween(h.admittedAt)` **defaults its end to now**, so a discharged admission kept
     accruing nights forever — a stay closed last week quoted this week's total.
  2. No fallback to the clinic's `inpatientDayRate`, so an admission where nobody typed a rate showed
     **"stay KES 0"** and looked free. Boarding already fell back; in-patient did not, which is why
     only this page showed zero.

### feat: boarding day window settings card (222)  —  2026-08-23
🟢 **Record impact: none.** **Requires backend migration 222.**
- Clinic Management → a new **Boarding Day** card: when a billable day starts ('HH:MM') and how days
  are counted (day windows crossed, or 24-hour blocks from drop-off). Applies to boarding and
  in-patient alike.
- A worked example prices the same three stays under the current setting. ⚠️ Its examples are the
  ones the setting actually **changes** — an example that reads the same under every option teaches
  nothing — and its preview mirrors the server's `computeNights` exactly.
- ⚠️ The preview builds its dates with `Date.UTC`, i.e. clinic wall-clock ms, so the server's
  timezone offset cancels and the number is right in any viewer's timezone. The obvious
  `new Date(y, m, d, h)` silently shifts every example by the browser's own offset.
- Saving warns that open stays will be re-priced at checkout; stays already billed keep their charge.

### fix: dashboard stats read the server for a picked range, not the 500-row cache  —  2026-08-23
🟢 **Record impact: none.** Read path only.
- The stat tiles, the encounter pie and the top-categories bar all filtered the DataContext cache by
  date — the same defect fixed in Visits. On a clinic with imported history the cache spans weeks, so
  older ranges silently counted **0** and the tile presented it as fact.
- The **6-month bar chart** fetches its own six-month window: it never respected the picked range by
  design, so it was reading a cache far shorter than the chart it drew.
- Paging now lives once in **`DataContext.fetchVisitsRange`** (server-backed, honours the API's
  1000-row cap, reports what it could not fetch). Visits and the dashboard both use it — the logic
  is no longer duplicated in a view.
- Truncation is stated in an amber banner. A stat short of the truth still reads as the truth.

### feat: filters on Procedures, Pharmacy, Petshop and Reminders  —  2026-08-23
🟢 **Record impact: none.**
- The four views that still had a bare search box now carry the shared `ListFilterBar` — search, date
  range, and status pills (Active/Inactive · Low/Out/Expiring · In stock).
- Date ranges filter the field that **means** something per view: procedure `createdAt`, medicine and
  product **expiry**, reminder **due date**. The pharmacy and petshop lists say which, since "date
  range" over a stock list is otherwise ambiguous.
- ⚠️ **Reminders keeps its own filter row on purpose** — the shared bar has no slot for its scope
  pills or service dropdown, so adopting it wholesale would have removed two working filters to gain
  one. It gets the date picker only.
- 🐛 Pharmacy and Petshop capped their catalogues at 80 and 60 rows **silently**. The cap stays (both
  are pick-lists, not registers) but now says "Showing 60 of 214 matches".

### fix: comparison lines were unreadable when the two windows differed in length  —  2026-08-23
🟢 **Record impact: none.** Read path only.
- Position-alignment assumed the two windows were the **same length** — true of the default compare
  (an equal span ending just before the current one), false the moment someone picks their own.
  Comparing 31 Jul – 23 Aug against a single day (1 Jul) drew the dashed series over index 0 alone:
  a 2px stub at the left edge that reads as a rendering fault rather than data (user: *"graphs seem
  confused"*). The comparison series is now **resampled** across the current window.
- ⚠️ **A stretched comparison is disclosed, not hidden.** The legend says `· 1d stretched to 24d`
  when the lengths differ, because a dashed line spanning the whole chart otherwise implies a
  day-for-day match that isn't there.
- **Tooltips name the comparison date.** Recharts labels the point with the *current* window's day;
  a dashed point belongs to a different day entirely, so the header now reads
  `08-14 · compared with 07-01`.
- **Financial Performance explains its single visible line.** With no expenses recorded, Profit
  equals Revenue exactly and the green line hides beneath the purple one — the chart now says so
  instead of looking like two missing series.
- Bills → Invoices → Receipts no longer formats **counts** as currency in the tooltip ("KES 5.00"
  for 5 bills); the money formatter now applies only in Value mode.

### feat: Compare now shows BOTH totals, and both windows on every chart  —  2026-08-23
🟢 **Record impact: none.** Read path only. **Data dependency: none.**
- Ticking **Compare** used to leave a single number and a bare delta — *"70.3% from KES 19,050.00"*
  — which never said what window the second figure covered, and showed no second figure at all on
  the point-in-time tiles (user: *"shouldnt compare show 2 values totals for 1st date rng n 2nd
  one"*). Each KPI tile now prints **both totals, each under its own date window**, with the delta
  beside the comparison figure.
- **Cash Balance, Outstanding (AR) and Payables (AP) say why they have no second number**: they are
  balances as of now, not period totals. Inventing a "previous" for them would be a fabricated
  figure, so the tile states the reason instead.
- **Charts carry the comparison window** as dashed, thinner, semi-transparent lines: Financial
  Performance (revenue/expenses/profit), Cash Flow (net only — a third and fourth bar set would be
  unreadable), and Bills → Invoices → Receipts. The legend gains a dashed key naming the window.
- ⚠️ **The two windows align by POSITION, not by date** — they are equal-length but sit at different
  points on the calendar, so day 1 lines up with day 1. The X axis stays the current window's
  dates; the comparison day rides along in the data as `cmpDay`.
- Bills → Invoices → Receipts also prints **both windows' totals** under the legend. A dashed line
  shows the shape of a difference; only the totals say how big it is.

### feat: date picker reworked — day→year presets, month jump, per-field picking  —  2026-08-23
🟢 **Record impact: none.** UI only. Shared component, so all **20** call sites get it.
- **Presets now run today → a year**: Today, Yesterday, Last 7/30 days, This month, Last month,
  Last 3/6 months, This year, Last 1 year. They were Grafana's minute/hour ladder — *Last 30
  minutes*, *Last 6 hours* — which nobody uses to filter a clinic's visits, and which pushed the
  useful entries out of view (user, 2026-08-23: *"start pressets with today up to a year"*).
- **The month header is now a button.** Clicking "August 2026" opens a year list beside a month
  grid; picking one moves the calendar and **nothing else** — no `onChange`, so browsing back to
  March 2025 to look at it never re-queries the API (*"on accept it applies to datepkr panel not
  api"*).
- **Start and End are each their own date picker.** Clicking a field arms it — the label says
  *"pick a day"* — and the next day-click fills just that endpoint instead of restarting the range
  (*"on click Start ... show the single date pkr on select date in applies to panel"*).
- **Panel is now a form: Close (X) · Clear · Apply.** ⚠️ **Behaviour change:** Clear used to commit
  an empty range and close. It now clears the *panel* and stays open; **Apply** is the only thing
  that reaches the caller. Applying an empty draft still clears the filter, so removing a date
  filter is Clear → Apply. Apply is no longer disabled.

### fix: the Visits date filter now asks the SERVER, not a 500-row cache  —  2026-08-23
🟢 **Record impact: none.** Read path only. **Data dependency: none** — the API already
accepted `startDate`/`endDate`.
- Picking **Jan 8 – May 8** on Westlands Paws showed **"No visits"** while 1,379 real visits sat
  in that window (user: *"did u add data for jan to july or is filter wrong"*). The filter was
  right; the rows were never loaded. `DataContext` fetches the newest **500** visits, which for a
  clinic carrying 2,649 imported visits reaches back only to **29 Jun** — everything older was
  invisible to a client-side filter.
- `VisitsListView` now fetches the picked range from the server and filters that, falling back to
  the context cache when no range is in play. `openOnly` is exempt: that mode ignores dates by
  design and reads the cache.
- The row→`Visit` mapper moved to module scope as **`mapVisitRow`**, exported from `DataContext`.
  A second fetch path with its own copy is exactly how `attendance` and `transactionId` went
  missing before — one mapper, both callers.
- The range read **pages through** — the API caps `limit` at 1000 and Jan–May alone is 1,379
  visits, so one page would have truncated silently. Up to 6 pages; beyond that the list says so
  in an amber banner rather than showing a short count as if it were the whole truth.
- ⚠️ The 500-row cap is still there for every OTHER consumer (dashboard tiles, calendar). Any view
  that must see old history has to range-fetch too; it will grow as more LeagPro years land.

### feat: Bills → Invoices → Receipts chart  —  2026-08-23
🟢 **Record impact: none.** **Data dependency: none.**
- New line chart in Reports & Analytics plotting the three documents against each other over the
  selected range, with a **Value / Count** toggle. Where receipts fall away from invoices is money
  billed but not collected; where invoices fall away from bills is work billed but never invoiced.
  Neither gap is visible on a revenue chart, which by definition only plots money that arrived.
- Fed by `GET /transactions/document-flow` (new).
- 🐛 **Fixed same day:** the chart read `docFlow.days` while the service returns **`series`**, so it
  showed *"No documents in this range"* over a window holding 220 bills, 67 invoices and 62
  receipts (user, 2026-08-23: *"chart no correct. it should find some payments"*). A silent shape
  mismatch between a new endpoint and its only caller.

### feat: reconcile a carried-over balance against its invoices  —  2026-08-23
🟢 **Record impact: none until you press Actualise.** Needs backend migration 221.
- The **Carried Over** tile on a client now opens a reconcile panel instead of raising the whole
  balance in one press. It shows the invoices the balance is made of — number, date, status, paid
  and outstanding — and lets the owner pick which to raise (user, 2026-08-23: *"they can actualise
  to visits n select them"*).
- **Both numbers are shown**: the carried-over figure AND what the documents say is outstanding,
  with the difference called out when they disagree. On Westlands 90% match to the shilling; the
  10% that don't are usually a payment taken after the balance was captured. Averaging that away
  would hide it.
- Invoices that already exist as an imported visit carry a **Visit** link — the bridge between the
  money and the clinical record. 655 of them do.
- ⚠️ **The list renders a 200-row window.** The heaviest real client carries **1,680** legacy
  documents; painting them all makes the panel crawl and is unscannable anyway. **Select N acts on
  every filter match, not just the painted rows**, and the footer says so — so bulk selection still
  reaches below the cut.
- Rows with no usable source date show *"no date on file"* rather than a fabricated one.

### feat: Storage tab in Clinic Management  —  2026-08-22
🟢 **Record impact: none** — read-only.
- New **Storage** tab: total used against the plan's allowance with a usage bar, file count, a
  per-source breakdown (lab, imaging, client files, visit attachments, portal photos, avatars) and the
  **largest files** with a size each (user, 2026-08-22).
- **Object storage vs "inside the database" are shown separately.** Base64 images written into JSONB
  are not in a bucket — they sit in table rows, slow every query that reads the record and are copied
  into every backup. The card says that where it is true rather than folding it into one number.
- ⚠️ **The headline is labelled as a floor.** Files saved without a recorded size are counted but add
  nothing, and the card states how many — presenting the sum as exact would have been the more
  comfortable lie.
- Files: `clinic/clinic-mgmt/StorageUsageTab.tsx` (new), `clinic/clinic-mgmt/ClinicManagementView.tsx`,
  `services/modules/clinicSubscription.api.ts`.
- **Data dependency:** backend `GET /clinic-subscriptions/:clinicId/storage` (same-day backend entry).


### change: calling a client opens OUR dialog, not the browser's  —  2026-08-23
🟢 **Record impact: none.**
- A bare `tel:` link made the OS ask *"app.vethubcore.com wants to open this application"* — a prompt
  nobody expects, that names no one, and that on a desktop usually opens something useless (user,
  2026-08-23). New `ContactDialog` shows **who** you are contacting, the number, and what they owe,
  with **WhatsApp · Copy number · Call**.
- **Call is last and needs an explicit press** — it is the one action that hands off to the OS, so it
  should never be the accident.
- Portalled to `<body>`, for the same reason as the calculator: several hosts sit inside
  `backdrop-blur` headers, and `backdrop-filter` makes an ancestor a containing block for
  `position: fixed`.
- Wired on Reports & Analytics (Top 5 outstanding) and Receivables.

### feat: filters on Receivables  —  2026-08-23
🟢 **Record impact: none.**
- The debtor list printed *"Showing the 12 worst of 34"* and stopped there — the other 22 were
  **unreachable from the page whose whole job is chasing them**, and there was no way to ask "who is
  past 90 days?" without reading every row (user, 2026-08-23).
- Adds search (name or phone) and ageing pills — **All · Current · 31–60 · 61–90 · 90+** — with a
  running count and total for the filtered set, and a **show all** for the unfiltered list.
- ⚠️ Filtering deliberately **bypasses the 12-row cap**: truncating a filtered list would hide the
  very rows the filter was for.

### feat: Boarding step is tabbed  —  2026-08-23
🟢 **Record impact: none.**
- **Daily sheet & care log · Stay & plan** are now tabs, mirroring the Admission step (user,
  2026-08-23: *"boarding has its own too"*). `BoardingStayPage` gained the same `pane` prop as the
  inpatient chart; omitted, it renders both columns as before.
- ⚠️ **No gate tab here, deliberately.** Boarding's gate is already its own step
  (`boardingAssessment`), separated from the stay by the mandatory vet check (077). Rendering it
  here too would write to the **wrong place**: the wizard scopes a step's form to
  `state.data[currentStep]`, so a gate shown on the `boardingStay` step would save into the stay's
  bucket, not the assessment's — two identical-looking forms silently storing to different keys.
  Admission can carry its gate as a tab precisely because the gate *is* that step.

### feat: meet-up venue composer  —  2026-08-23
🟢 **Record impact: none.**
- "Where" was one free-text line doing four jobs — country, city, street, and sometimes a Zoom link
  (user, 2026-08-22: *"country city physical address, if online link address"*). The composer now
  asks **In person** or **Online**, then country / city / address, or a joining link.
- An online meet-up's "where" renders as a **link you click**, not a place you travel to.
- The one-line summary is still shown on the card and still stored — see the backend note; these
  fields exist so meet-ups can be filtered by place.

### feat: suppliers can pay with Paystack  —  2026-08-23
🟢 **Record impact: none** (frontend). Needs backend migration 220.
- The supplier billing page's plan cards now offer **Card or Mobile** and redirect to Paystack's
  hosted checkout, addressed with `x-supplier-id`. Suppliers previously activated a plan without
  ever paying.
- The clinic header the endpoint used to demand is **never sent** — the page still touches no clinic
  id anywhere.
- Missing account email is caught **before** calling Paystack, which rejects a transaction without
  one, so the user gets a sentence they can act on instead of a gateway error.

### correction: the visit's consumables list was NOT stale  —  2026-08-23
🟢 **Record impact: none. This reverses a change made earlier the same day.**
- Auditing for more of the inpatient staleness bug, `VisitDetailView`'s `medConsumables` looked like
  another instance — keyed on `[appointment.id, activeBottomTab]`, neither of which changes when a
  consumable is added — and it was "fixed" with a refresh counter bumped from `ConsumablePicker`.
- **Driving it on staging showed the fix was inert, and the bug was not real.** The only
  `<ConsumablePicker>` in that file sits inside `SHOW_RETIRED_SERVICES_TAB && workflowTab ===
  'services'`, and that flag is hard-`false` — dead code, so the counter could never be bumped.
  The list is reachable only through Records → Meds & consumables, and arriving there changes
  `activeBottomTab`, which refetches. No stale state is reachable.
- The counter is reverted and the effect carries a comment explaining why its deps are sufficient,
  and what would have to change if the retired services tab is ever revived.
- ⚠️ The lesson, recorded because it nearly shipped as a real fix: the original finding was reasoned
  from the code's own comment ("authoritative", "invoice freshness") without checking whether the
  code path could execute. **Reachability first, then the dependency array.**

### change: the TPR trend table shows the date  —  2026-08-23
🟢 **Record impact: none.**
- The table spans the whole stay, so "08:50 pm" alone could not say which day it belonged to (user,
  2026-08-23). On a five-day admission the date is the only thing that makes the trend readable.

### fix: deleting an inpatient item left the row on screen, then 404'd  —  2026-08-23
🟢 **Record impact: none — no data was lost.** The deletes were working; the screen was not.
- The chart's consumables fetch keyed on `[appointmentId, h.logs.length]`. **Removing an item
  changes neither** — same visit, same number of log entries — so `load()` refreshed the
  hospitalization while `consumables` kept the row that had just been deleted server-side. It stayed
  on screen looking like the delete had failed, and clicking it again asked the API to delete a row
  that was already gone: `404 Consumable record not found` (user, 2026-08-23).
- Verified on prod: the id in that failed request no longer exists — the first delete had succeeded.
- The fetch now also keys on a counter bumped by every consumable **add, edit and remove**. Adding
  had the mirror bug: a new item would not appear until something unrelated changed.
- A 404 on delete is now treated as **success**, in both the chart and `ConsumablePicker`. It means
  the row is already gone, which is the outcome the click asked for — so the list reconciles instead
  of showing an error for a job already done.

### feat: Visits tab on the patient profile  —  2026-08-22
🟢 **Record impact: none.**
- A **Visits** tab beside Timeline, using the same columns and visual language as the Visits page —
  Visit Type · Services · Payment · Status · Scheduled · Actions (user, 2026-08-22). The timeline is
  a narrative; this is for scanning status and money.
- **No Patient column**: on a patient's own profile every row is that patient, so it would be dead
  width. Imported visits show *"Not itemised"* rather than an empty Services cell — they carry a
  total but no basket.
- ⚠️ Not extracted from `VisitsListView`: that table is welded to its page's pagination, filters,
  bulk actions and row handlers. Lifting it out is a refactor of its own; copying six columns is not.

### feat: filters on the Emergency board  —  2026-08-22
🟢 **Record impact: none.**
- The board had an Active/All toggle and nothing else, so finding one case on a busy day meant
  reading every card (user, 2026-08-22: *"filters"*). It now uses the shared `ListFilterBar`:
  search (patient, breed, complaint), date range, and a triage-category pill row.
- The empty state distinguishes **"No emergency cases"** from **"No cases match these filters"** —
  the same words for both is how people conclude a filter is broken.

### feat: surgery gets the inline result editor  —  2026-08-22
🟢 **Record impact: none.**
- Surgery services now appear in the visit's Diagnostics panel and open the same inline collapsible
  as lab and imaging, with photo/PDF upload straight onto the record (user, 2026-08-22: *"if lab
  collapsible is for lab, surgery same"*). A surgeon photographing a site should not have to leave
  the visit to attach it.
- ⚠️ Surgery matches on **taskId only**, unlike lab/imaging which fall back to "any record on this
  visit". A visit can carry several procedures, and that fallback would attach the wrong report.
- ⚠️ `SurgeryRecord.images` is a plain `string[]`, not the `{url,…}` shape the other two use — the
  save path appends URLs rather than spreading objects into it.

### change: the TPR table says what it is for  —  2026-08-22
🟢 **Record impact: none.**
- With vitals now shown on their day, a reading appears both in the stay-wide **Monitoring (TPR)**
  table and on its day card — and the user rightly asked whether that was a duplicate.
- It is the same reading answering two questions: the table is the **trend across the whole stay**,
  newest first, for spotting a climbing temperature at a glance; the day card shows it beside the
  entry it was taken with. The heading now says exactly that, instead of leaving two
  identical-looking lists for the reader to reconcile.

### fix: every imported visit printed a bare "0" on the patient timeline  —  2026-08-22
🟢 **Record impact: none — the data was fine, the render was not.**
- `hasDetail` was `c.kind === 'visit' && (c.services?.length || c.categories?.length)`. With no
  services and no categories that evaluates to the **number 0**, and `{0 && …}` renders a literal
  **"0"** in JSX rather than nothing. Every imported visit has neither (LeagPro rows carried no
  service lines), so each card showed a stray `0` under its subtitle (user, 2026-08-22).
- Coerced to a real boolean. This was the only instance of the pattern in the codebase — I checked.
- ⚠️ Not a bug, for the record: **Spend KES 0.00 beside Outstanding KES 8,500** is correct. Spend
  counts money *received*; those imported visits are unpaid. And LeagPro genuinely stored each day
  of a hospitalisation as its own KES 500 visit — the import mirrored that faithfully rather than
  inventing a stay.

### change: one card per moment on the daily sheet  —  2026-08-22
🟢 **Record impact: none** (presentation only — nothing is re-linked in the database).
- Vitals, the entry and the items given with it were three separate strips — a *"1 vitals entry
  (table above)"* line pointing somewhere else, the entry, then the item (user, 2026-08-22:
  *"an entry is all together, not vitals separate from the entry … entry in one card"*).
- They now render as **one card**: the entry's fields, its vitals inline, and the items given with
  it. **Every row carries its own time and its own delete**, including vitals, which previously had
  neither on this sheet.
- ⚠️ **How the grouping works, and its limit.** Nothing in the database links a vitals reading or a
  dispensed item to the log entry it was saved with — they are three tables that share only a
  timestamp. So grouping is **by time**: a vital or an item joins the nearest entry recorded within
  **two minutes**. Entries are **never merged with each other** (two entries a minute apart are two
  entries), and anything that matches nothing keeps its own card, so nothing is hidden by failing to
  match. A real foreign key would need a schema change.

### change: Admission step is tabbed  —  2026-08-22
🟢 **Record impact: none.**
- **Admission gate · Daily sheet & chart · Stay & plan** are now tabs (user, 2026-08-22: *"okay make
  them tabs"*). Stacked, reaching day four's vitals meant scrolling past a finished admission form
  every time; the gate is a ten-second form filled once, the sheet is what you return to daily.
- `InpatientChartPage` gained a `pane` prop (`'chart' | 'plan'`) so the wizard can show its main
  column and its side rail as separate tabs. Omitted — as on the standalone page — it renders both
  side by side exactly as before, and the sticky-rail behaviour is dropped in tab mode since a
  full-width panel has nothing to stick beside.

### fix: the day's items were listed twice  —  2026-08-22
🟢 **Record impact: none.**
- The inpatient day editor printed the day's consumables itself AND the item picker inside it
  printed the same rows again, so one dose appeared as **Recorded (1)** in the form and again as
  **ITEM …** below it — reading as two doses at a glance (user, 2026-08-22: *"here should be rec for
  that day or empty"*).
- The picker now runs with `hideLoggedList` — it is the place you ADD an item, the day's list is the
  place you read them back. `ConsumablePicker` has had that prop since the boarding sheet hit the
  same problem; the chart simply never passed it.
- Nothing was lost in the move: the day's rows now carry the `price × qty` line and the
  *"Carries injection fee — own bill line"* note the picker used to show.

### change: admission gate and daily sheet on one page, as sections 1 and 2  —  2026-08-22
🟢 **Record impact: none.**
- A **clinical** workflow has no separate chart step, so on those visits the daily sheet was
  reachable only from the standalone in-patient page — the Admission step showed the gate and
  nothing else (user, 2026-08-22: *"same to be here but as sec 2, sec 1 is admission gate"*).
- The Admission step now renders **1 · Admission gate** then **2 · Daily sheet & chart**, with a
  clear "not hospitalized yet" note in section 2 when there is no stay.
- The `inpatientChart` **step** is dropped from the admission entry point — it would have shown the
  chart twice. Its definition and render branch are kept so any clinic-built workflow that names it
  explicitly still works.

### change: diagnostic rows keep two buttons, the rest go in a menu  —  2026-08-22
🟢 **Record impact: none.**
- Each request carried five chips — Complete, View result, Full page, To partner, Remove — wrapping
  across three lines, and the two that matter were the hardest to pick out (user, 2026-08-22:
  *"some button there can be in drop down"*).
- **Complete** and **View result** stay out. **Full page**, **To partner** and **Remove from visit**
  move into a `⋮` menu, with a click-away catcher so it dismisses on touch.
- ⚠️ An **existing partner job chip stays visible**: it is status, not an action. Hiding a job's
  progress in a menu would hide the answer to *"where is this test?"*.

### change: the day editor closes after you record  —  2026-08-22
🟢 **Record impact: none.**
- The inpatient day editor sat permanently open under every day, so after pressing **Add entry** the
  whole TPR grid, the kind chips and the drug fields were still staring back at you — and the thing
  you had just saved was reduced to a one-line strip beneath the form that saved it (user,
  2026-08-22: *"after i click add entry i dont want to see this"*).
- It now opens on demand (**＋ Record on day N**) and closes on save.

### change: a saved entry reads back field by field  —  2026-08-22
🟢 **Record impact: none.**
- A logged entry was one squashed sentence — `drug · dose · route` run together (user:
  *"just show me in details what was added … i find this lacking"*). Each entry now prints its
  fields **labelled, in the order the form asks for them**: Drug / Dose / Route, Type / Amount,
  Food / Offered / Eaten, and so on.
- Same shape as the form that wrote it, but flat and not editable — a record, not an input still
  waiting for you. The **pencil reopens the very same panel, prefilled**, and saves back over the
  original rather than creating a second entry.
- ⚠️ The item picker is **hidden while editing**: it logs a *new* consumable for the day, not the
  entry being corrected. Leaving it open invited a second stock deduction for a dose that was only
  being reworded. Items already logged keep their own edit control in the list.

### feat: unfinished visits ask for attention  —  2026-08-22
🟢 **Record impact: none.**
- **Open visits · N** now pulses with an amber ring and a dot when there is unfinished work and you
  are not already looking at it (user, 2026-08-22: *"blink or show alert for Open visits"*). An
  unfinished visit is money not yet billed; the chip should not look like every other filter.
- The **ring** pulses, not the label — blinking text is hard to read and this sits beside numbers
  people need to trust. Turning the filter on stops the pulse: you are already looking at them, and
  a nag that never ends stops being a signal.

### fix: the calculator never appeared  —  2026-08-22
🔴 **My own bug, shipped hours earlier.** The launcher sits in the Navbar, whose `<nav>` carries
`backdrop-blur-xl`. **`backdrop-filter` makes an element a containing block for `position: fixed`
descendants**, so the panel resolved `left/top` against a 64px-tall bar instead of the viewport and
opened outside its parent's box — the button toggled state, nothing showed (user: *"calculator not
opening"*). It is now portalled to `<body>`. The same trap applies to `transform`, `filter` and
`will-change`, which is why the fix is a portal rather than hunting down one offending class.

### feat: supplier prices state their unit  —  2026-08-22
🟢 **Record impact: none.** Needs backend migration 219.
- The **Their price** box was a bare number: 1,200 could mean per tablet or per box of 24 (user,
  2026-08-22: *"set their price per bought unit or the bigger one if set"*). Each row now names the
  unit, and where the product actually has an outer pack, offers **per {unit}** / **per pack of N**.
- Choosing per-pack shows the derived figure inline — `= 50/Tablet` — because that is the number
  reorder estimates use, and it should not be a surprise.
- The per-pack option only appears when a pack size exists; offering it otherwise would invite a
  division by nothing.

### fix: the buy/sell panels rendered unstyled  —  2026-08-22
🔴 **My own bug, shipped this morning.** The BUY panel's field classes were written as a literal
`"''' + FIELD + '''"` — a scripting artefact that survived into the JSX — so "Units bought" and
"Units per pack" rendered as raw unstyled controls with the label running into the value
(*"Units bought *Tablet"*). Repaired, and every field in those panels now carries real classes.

### change: buy panel amber, sell panel blue  —  2026-08-22
🟢 **Record impact: none.**
- **You buy & stock it in** is amber, **You bill & sell it in** is blue, both in light shades (user,
  2026-08-22). Two panels that decide two different numbers should not be the same colour.
- **Billable** is now a small checkbox chip in violet rather than a full-width bar — it is a yes/no
  on one property and should not outweigh the units above it.

### feat: the date range picks WHICH date  —  2026-08-22
🟢 **Record impact: none.**
- The inventory range filtered on expiry **OR** any batch's received date, whichever matched — so
  "this month" quietly meant two things at once and a row could appear for a reason you could not
  see. A selector beside the picker now chooses: **Expiry date · Date bought · Last updated ·
  Date added** (user, 2026-08-22). Defaults to expiry.
- A missing or unparseable date now EXCLUDES the row instead of padding the range.

### feat: many suppliers per product, chosen at reorder  —  2026-08-22
🟢 **Record impact: none.** Needs backend migration 218.
- The product form's single Supplier dropdown is now a list: add any number, tick one as default,
  and record what each one charges (user, 2026-08-22). Removing the default promotes another — the
  list is never left without one.
- **Suggested reorders** turns the supplier column into a per-row dropdown when a product has
  alternatives (single-source items stay plain text, not a select with one option). Est. cost
  follows the chosen supplier's own price when they have one on file.
- Items saved before 218 fall back to their single supplier, so nothing shows an empty list.

### fix: confirm before deleting, across the app  —  2026-08-22
🟢 **Record impact: none** — but these were one-click, no-questions destructive actions.
- **Inpatient chart**: only MEDICATION entries confirmed, so the trash beside a treatment task
  deleted it on a single mis-click. Every kind confirms now.
- **Consumables** (chart, boarding day sheet): removing a line RETURNS STOCK and rewrites the bill.
  Both did it silently; both now confirm and say what the removal costs.
- Nine `window.confirm` / bare `confirm()` sites converted to the app dialog — the native one cannot
  be styled, is suppressed by some browsers, and looks nothing like the rest of VetHub.
- **Deactivate workflow** now confirms.

### change: adding an entry looks different from the entries  —  2026-08-22
🟢 **Record impact: none.**
- The search box and the already-logged rows sat in one flat card, so a line that was already
  recorded **and already billed** read like a field you were still filling in (user, 2026-08-22:
  *"ui to add a record to be different from display of the entries, its confusing to have one ui"*).
- The add area is now a dashed, tinted **Add an item** zone; below it a **Recorded (n)** heading with
  its running total. One is where you type, the other is what is.

### feat: logged items show the sum, not just the total  —  2026-08-22
🟢 **Record impact: none.**
- Each billable line now prints `KES 10 × 400 ml = KES 4,000` (user, 2026-08-22). A bare "KES 4,000"
  is unauditable — 400 mL at 10 and 400 mL at 100 render identically without the multiplication.
- Products carrying service charges say so — *"Carries Injection fee KES 550 — billed as its own
  line"*. Worded as **carries**, not *charged*: whether it was applied was decided by the tick boxes
  at add-time and lives on its own bill line, so claiming otherwise would be a guess.

### fix: product P&L multiplied a per-mL price by a bottle count  —  2026-08-22
🔴 **Record impact: none on stored rows — but this was WRONG MONEY on screen, and the wrong
number was the wallet debit.** No backfill needed; nothing was persisted from it.
- Both readouts on the product form did `price × quantity`. `price` is per **sell** unit (mL);
  `quantity` is in **stock** units (Bottle). For 300 Bottles of 50 mL at KES 250/mL the form showed
  a sale value of **KES 75,000 instead of KES 3,750,000**, and "Total buy cost" — which is the
  **wallet debit and the Total Due** — read **KES 2,400 instead of KES 120,000** (user, 2026-08-22).
- The inline margin band had been half-fixed on 2026-08-20, but it decided *whether* to convert by
  comparing the **cost unit against the sell unit** — the wrong axis. When both were mL (cost per mL,
  sold per mL) it concluded "same unit, no conversion" and multiplied by the bottle count anyway.
  The conversion is driven by **stock vs sell**; the cost unit only says which of the two the cost
  price is quoted in.
- Both readouts now share one `unitMath()` helper, so they cannot drift apart again. It also reports
  when a figure is **not derivable** — split units with no pack size, or a cost quoted in a third
  unit — instead of printing a confident wrong number.
- The old *"P&L assumes 1:1; adjust if they aren't"* warning only fired when cost unit ≠ sell unit,
  so in exactly the broken case above it stayed silent.

### fix: service charges were not applied outside the visit wizard  —  2026-08-22
🟢 **Record impact: none.**
- A product with an injection fee configured, dispensed from the **inpatient chart** (or anywhere
  else using `ConsumablePicker`), billed only the dose — the KES 550 injection fee never reached the
  bill (user, 2026-08-22: *"no injection fee"*). `TreatmentStep` charged them; nothing else did.
- `ConsumablePicker` now reads `metadata.fees`, shows each configured charge as a tickable chip
  (on by default, click to waive), and adds each ticked one as its own bill line — the same
  mechanism the visit wizard uses, so a fee behaves the same wherever the item is dispensed from.

### fix: over-stock check compared sell units against stock units  —  2026-08-22
🟢 **Record impact: none.**
- `ConsumablePicker` tested `qty > item.quantity` — mL against Bottles. Giving 300 mL from a shelf
  holding 5 Bottles (250 mL) passed the check. It now converts through `packSize` first, and the
  warning states the remaining stock in both units.

### feat: draggable pop-up calculator  —  2026-08-22
🟢 **Record impact: none.**
- Calculator icon in the top bar opens a small floating panel, draggable anywhere, position
  remembered between sessions (user, 2026-08-22). Deliberately **not** a modal — a modal would cover
  the figures being copied from. Keyboard-driven, and it ignores keystrokes while focus is in a
  field so typing a price into the form underneath never lands in the calculator.
- Arithmetic only: the expression is whitelist-checked before evaluation, `%` is divide-by-100.

### change: product form separates BUY from SELL  —  2026-08-22
🟢 **Record impact: none** (layout + labels).
- "Units bought" sat on the batch row, a whole row away from "Billed / sold in" — which is what made
  the two easy to confuse (user, 2026-08-22: *"rearrange so as not to confuse, esp buying vs selling
  unit"*). They now sit side by side in two labelled panels — **You buy & stock it in** /
  **You bill & sell it in** — with the pack-size bridge in the sell panel.
- Below them, the whole relationship in one sentence: *Buy in Bottle, bill in mL · 1 Bottle = 50 mL*,
  and a warning in its place when the bridge is missing.
- **Quantity to add** is labelled with the stock unit and now shows the sell-unit total underneath —
  `= 15,000 mL · 300 × 50` (user: *"show total of small unit when user edit Quantity to add"*).
- Fields throughout the form are a step smaller (user: *"make it smaller ui also just a bit"*).

### feat: edit a logged consumable in place  —  2026-08-22
🟢 **Record impact: none.**
- Correcting a mistyped dose meant delete-and-re-add, which bounced stock out and back and left two
  movements in the ledger for one correction (user: *"allow edit"*). Each logged line now has an
  edit control for amount and unit price; the server adjusts stock by the difference.
- Logged lines show both units — `4 mL (0.08 Bottle)` — as does the add row before you commit.

### feat: 2-year and 3-year billing cycles  —  2026-08-22
🟢 **Record impact: none.**
- Admin → Plans → **Billing options** now has a **2 Years** and a **3 Years** row alongside Monthly,
  Quarterly, 6 Months and Yearly, each with its own price and discount % (user, 2026-08-22). The
  rows render from the `CYCLES` list, so adding the presets was enough — nothing is hand-wired.
- **Featured cycle** picker gains both, and plan cards label them `2 Years` / `3 Years` with `2yr` /
  `3yr` suffixes and 730 / 1095-day maths for the per-month comparison and cycle-downgrade gate.
- Needs backend migration 217 (enum values) — the picker 400s against an un-migrated API.

### change: supplier billing uses the clinic's PlanCard  —  2026-08-22
🟢 **Record impact: none.**
- The supplier billing page had its own hand-rolled plan card: one flat monthly price, no cycle
  picker, no discounts, no feature-key list (user, 2026-08-22: *"copy exactly as clinic billing but
  pkgs are for supplier filtered"*). It now renders the **same `PlanCard`** as the clinic page,
  against the same one-catalog API filtered to `audiences has 'SUPPLIER'`.
- `supplierSubscription.api` re-exports the canonical `SubscriptionPackage` type instead of a
  narrower local one — its mapper had been dropping `billingOptions`, `featureKeys`, `featuredCycle`
  and `isAddon`, so those fields could never reach the card no matter what the API returned.
- Add-ons are filtered out of the plan grid, matching the clinic page — an add-on is tier 0 and
  subscribing to one would replace the supplier's real plan.
- ⚠️ **No clinic id anywhere on this page**, by design (user: *"not requirement for clinic id in
  supplier, i keep getting that error"*). `onPayWithPaystack` is deliberately left unwired:
  `/subscriptions/paystack/initiate` requires an `x-clinic-id` header and answers *"clinicId is
  required"* for a supplier. Suppliers activate through the supplier-scoped subscribe endpoint via
  the card's fallback CTA. Paystack for suppliers needs a backend schema change and is not built.

### remove: Lipana payment rail removed from every screen  —  2026-08-22
🟢 **Record impact: none.** Lipana ceased operating in Kenya (user, 2026-08-22). Paystack (card +
mobile money) is now the only subscription rail.
- **Billing → Plans**: the STK-push modal, its phone-choice step, the 2-minute status poll and all
  of its state are gone. The "Pay with M-Pesa" button had already been commented out; the code
  behind it is now deleted rather than dormant. `PlanCard` no longer takes `onPayWithLipana` /
  `lipanaLoading`, and the payment gate keys off Paystack alone.
- **Add-ons and "upgrade to next tier"** used to open the Lipana modal — both now go through
  Paystack, so neither is a dead button.
- **Admin → Platform settings**: the whole Lipana provider tab (API key, webhook secret, save and
  clear) is removed. ⚠️ "LipaNaMpesaOnline" in the **M-Pesa** tab is Safaricom Daraja's own term for
  its STK product and is unrelated — it stays.
- **Admin → Plans**: the *"Add a custom Lipana payment link"* checkbox and URL field are gone from
  both the plan form and every per-cycle billing-option row — the fields the screenshot flagged as
  unusable. Billing options keep price and discount %.
- **Report a payment issue**: `LIPANA` dropped from the channel picker (you cannot pay that way any
  more). It is **kept** in Admin → Subscription payments, which lists historical attempts — 16
  successful Lipana payments would otherwise vanish from the ledger.

### feat: package and bundle detail pages  —  2026-08-22
🟢 **Record impact: none** (read-only view over data already returned by the list endpoint).
- Vaccine packages and service bundles were a grid of cards and nothing else — the per-item
  breakdown had nowhere to live, so a card had to choose between naming its items and showing its
  price (user, 2026-08-22: *"show create ones in beautiful cards n detail pages"*).
- **Cards** are now clickable, taller and carry badges (item count, pricing mode, an Inactive flag),
  the description, the first three items, and the price above a divider. The per-card pencil/trash
  buttons are gone — a whole card being a click target and containing two other click targets is a
  mis-tap waiting to happen; edit and delete now live on the detail page.
- **Detail page** shows every line item in a table (item · qty · unit · line total) beside a pricing
  panel that spells out mode, subtotal, discount and the final "Sells for". Back link returns to the
  grid; **New package / New bundle** is hidden while a detail page is open.
- Detail is resolved from `packages`/`bundles` **by id, not by holding a copy of the row**, so an
  edit-and-save refreshes what the detail page shows instead of leaving it stale.

### fix: package and bundle forms fill the page  —  2026-08-22
🟢 **Record impact: none** (layout only).
- **Vaccine Packages → New package** and **Service Bundles → New bundle** were capped at
  `max-w-2xl`, so on a normal desktop the form sat as a narrow column in a mostly empty page (user,
  2026-08-22: *"this ui is bad n meh, widen to fit"*).
- Both now use a **3:2 two-column layout** at `lg` and up: name, description and the item picker on
  the left; pricing mode, batch price, discount and the running "Sells for" total in a tinted panel
  on the right. Below `lg` they stack exactly as before, so mobile is unchanged.

### change: five weight bands for stay rates  —  2026-08-22
🔵 **Record impact: none.**
- **0–10 · 10+–20 · 20+–40 · 40+–60 · 60+ kg** — Small, Medium, Large, Extra large, Giant (user,
  2026-08-22). Labels show the boundary (`10+ – 20 kg`) instead of implying it, because "10–20" next
  to "0–10" leaves a 10 kg dog ambiguous and a rate table cannot be vague about the animal in front
  of you.


### fix: setting a trial could hit the wrong clinic without saying so  —  2026-08-22
🔴 **Record impact: clinic trial dates.** Guardrails, no schema change.
- The free-trial control **shares its clinic selector with tier assignment** and said only "the
  selected clinic". So a trial could be set — or **cleared** — on whichever row happened to still be
  picked, with nothing on screen to catch it. A "0" intended for one clinic cleared another's trial
  (user, 2026-08-22).
- The control now **names the target** where the action is, and confirms before writing: *"Clear the
  trial on Kabi Vets Clinic - Kinoo?"* with a warning that a clinic without an active subscription
  loses access immediately. Clearing is styled as the destructive action it is.

### change: Surgery joins the shared list filter bar  —  2026-08-22
🔵 **Record impact: none.**
- Surgery was the odd one out — a cramped search box and a status **dropdown** jammed into the header
  row (user, 2026-08-22: *"ugly"*). It now uses the same bar as Boarding / In-patient / Grooming /
  Lab / Imaging: status as pills, and a date range it never had.


### feat: In-patient gets ward counts, like Boarding's occupancy cards  —  2026-08-22
🔵 **Record impact: none.**
- "124 shown" answers how big the LIST is — a filter fact that says nothing about how many animals
  are actually in the ward or how much work is waiting on them. After the migration the gap was
  stark: 124 shown, every one of them historical (user, 2026-08-22).
- Three cards now lead the page: **In the ward · Tasks due · Meds due**, counted from ALL rows rather
  than the filtered list, so "how many are in tonight" cannot change because someone typed in the
  search box. Tasks and meds go amber/rose only when something is actually outstanding.


### change: Laboratory and Imaging use the shared list filter bar  —  2026-08-22
🔵 **Record impact: none.**
- Boarding, In-patient and Grooming already shared `ListFilterBar`; Lab and Imaging carried a
  hand-copied twin of the same search input — identical classes, free to drift apart (user,
  2026-08-22: *"unify filter for boarding n inpatient n do same to others too"*).
- Both now use the shared bar, which also **gives them a date range they never had** — on a clinic
  with years of panels and studies, a list you cannot narrow by date is unusable. Their own
  dimensions ride in the status slot: **source** (internal / incoming) for Lab, **modality** for
  Imaging.


### fix: billing reloaded twice on every tab switch; the subscription invoice is now a page  —  2026-08-22
🟢 **Record impact: none** — fetching behaviour and layout.
- **It reloaded twice, and blanked the page each time.** `visibilitychange` AND `focus` both fire when a
  tab regains focus, and both ran the same refresh — so glancing at another window and back triggered
  two full reloads. Because `fetchInfo` set the loading flag, each one dropped the page to its skeleton.
  It also called `fetchHistory` on top of the one `fetchInfo` already does, so a single resume fetched
  history three times (user, 2026-08-22: *"billing page keeps reloading if i move to new screen n back …
  and does twice"*).
  - Now one throttled handler with a **30-second floor**, refreshing **silently** so nothing blanks.
  - The reason it exists is unchanged: a payment webhook can land while the user is away approving on
    their phone.
  - ⚠️ `fetchInfo` gained a `silent` parameter, so the Refresh button is wrapped as `() => fetchInfo()`.
    Passed bare it would have received the MouseEvent as `silent` — truthy — and a manual refresh would
    have run with no spinner and looked dead.
- **The subscription invoice is a page, not a dialog** (*"make it a page to view"*). It is a document —
  read, checked against a statement, printed — and a `max-w-md` overlay over a dimmed billing table read
  as a confirmation prompt with no room to read it. It now renders as its own page at `max-w-2xl` with
  **Back to billing**, via an early return placed after every hook so hook order cannot change.
- Files: `clinic/billing/BillingView.tsx`.
- **Data dependency:** none.


### change: the M-Pesa (Lipana) button is hidden on plan cards  —  2026-08-22
🟢 **Record impact: none** — a payment rail is hidden, not removed. No pricing, plan or subscription
data changes.
- Plan cards offered two rails at the same price — **Pay with M-Pesa** (Lipana STK push) and **Card or
  Mobile** (Paystack). The M-Pesa button is commented out (user, 2026-08-22: *"comment lipana button"*);
  Paystack carries subscription payments meanwhile.
- Commented, not deleted: `onPayWithLipana`, `lipanaLoading`, the phone-number modal and the whole STK
  round-trip stay wired end to end, so restoring the rail is uncommenting one block.
- ⚠️ **The gate had to change too.** It read `lipanaEnabled && (onPayWithLipana || onPayWithPaystack)`,
  which was fine while M-Pesa was primary — but with the M-Pesa button gone, that flag would have taken
  **Paystack down with it** the moment Lipana was switched off, leaving plan cards with no way to pay at
  all. Paystack now stands on its own handler.
- Files: `clinic/billing/PlanCard.tsx`.
- **Data dependency:** none.


### change: the in-patient chart is its own step, not bolted under Admission  —  2026-08-22
🔵 **Record impact: none.** Workflow layout.
- Step 1 carried two jobs: the admission **gate** you fill once at the door, and the **chart** you come
  back to every day of the stay — intake form, dashed rule, then monitoring, daily sheet, treatment
  plan and discharge, all on one scroll (user, 2026-08-22: *"this ui is off … adm gate to page 1 …
  so one more"*).
- Admission is now step 1 and is only the gate. **In-patient Chart is step 2**, so today's vitals are
  not behind a form somebody finished last Tuesday. The remaining clinical steps shift down by one.


### fix: in-patient cards show admitted AND discharged dates  —  2026-08-22
🔵 **Record impact: none.**
- The card showed one date or the other, so a discharged stay lost its admission date entirely — and a
  migrated stay, whose discharge date was never captured at source, rendered the bare word
  "Discharged" with nothing after it (user, 2026-08-22).
- Admitted always shows; the discharge half says **"(date not recorded)"** where the source never held
  one, rather than trailing off into blank space.


### fix: visits list printed "NULL" as a payment status; date range now sticks  —  2026-08-22
🔵 **Record impact: none.**
- The payment pill was `isPaid ? paymentMethod : 'Unpaid'`, so a visit that was paid but carried no
  method rendered the literal string **NULL** — true of every migrated visit and of any KES 0 visit
  where no money ever changed hands. A pill reading NULL looks like a broken record; it now says
  **No charge** at zero and **Paid** when the method is unknown.
- The **date range survives navigation** (user, 2026-08-22): picking "Jul 24 – Today", opening a
  client and pressing Back used to snap the list back to today, so the filter had to be re-picked
  after every single record.


### fix: full-width Cancel/Admit slabs  —  2026-08-22
🔵 **Record impact: none.**
- `flex-1` on both footer buttons made two half-width slabs: a ~900px ADMIT reads as a banner rather
  than a control, and gave Cancel the same visual weight as the primary action. Both the in-patient
  admit gate and the walk-in modal now size to content and sit right-aligned.


### feat: the admission gate prompts when it is still blank  —  2026-08-22
🔵 **Record impact: none.** Prompt only.
- Admission is already step 1 for any in-patient visit (`ENTRY_POINTS.admission`, and any visit with a
  hospitalisation routes there whatever its type) — but on a migrated visit every field arrives empty,
  and an empty form looks identical to one somebody deliberately left blank.
- The step now names what is missing — **reason for admission, ward / cage, resuscitation code** — and
  says why it is blank on an imported visit. Worded as the fields you regret not having at 2am rather
  than "required fields", because none of them are required.


### change: Finance & BI — comparison is opt-in, and charts zoom/scroll  —  2026-08-22
🔵 **Record impact: none.**
- Two pre-filled date pickers side by side read as "which one am I meant to set?", and the second
  silently drove every "▾ 100% from KES x" figure on the page (user, 2026-08-22). Comparison is now a
  **Compare** checkbox, off by default: one picker, one meaning. With it off the deltas are hidden
  too — showing a delta with nothing to compare against is what caused the confusion.
- **Financial Performance and Cash Flow charts now zoom and scroll** via a brush: drag the handles to
  narrow the window, drag the middle to slide it. Only appears past 12 points, below which a month of
  daily data still reads fine at full width.


### fix: orphan badge wrapped onto two lines; client stats now 4:3:3  —  2026-08-22
🔵 **Record impact: none.**
- The "Orphaned · no owner linked / Link owner" pill wrapped and hung an underlined link off the end,
  reading like a mistake. It is now one nowrap pill — **No owner | + Link** — that IS the action.
- Client overview sections sized 4:3:3 (Visits : Spend : Message) per the user.


### feat: Billables — set boarding / in-patient rates by species and size  —  2026-08-22
🔵 **Record impact: none directly** (rows land in `clinic_stay_rates`, backend 213).
- Dog and Cat sit in the species list with everything else behind the same dropdown, so the everyday
  case is two clicks and the long tail is still reachable. Size bands carry their weight window
  (Small 0–10, Medium 10–25, Large 25+), and one row per service can be **starred as the fallback**.
- Purely additive: the two flat rates stay as the last rung, so a clinic that ignores this section is
  charged exactly as before.


### feat: record a diagnostic result from the request row  —  2026-08-22
🟡 **Record impact: lab_records / imaging_records.** Writes notes, findings and attachments.
- The Diagnostic Requests panel could only DISPLAY a result and said *"results are attached from the
  {category} page once uploaded"* — a page change, a re-search for the same patient and a walk back,
  for the commonest action on a request. Findings, images and PDFs now go in on the row itself, with
  **Save** or **Save & mark resulted** (user, 2026-08-22).
- Files go straight to storage via a presigned PUT, so a 12MB radiograph never travels through the
  API, and the URL is written to the record only once the bytes land — a failed upload leaves no
  broken reference. Attachments are shown before saving and can be removed.
- Saving forces a reload of the record; without that the panel kept rendering the pre-save copy and
  the user's own edit looked like it had not taken.

### feat: filter patients by Orphaned / With an owner  —  2026-08-22
🔵 **Record impact: none.**
- An orphaned patient has nobody to bill, remind or call, so being able to LIST them is the difference
  between fixing a few and never finding them.

### fix: "126" was still showing as a patient's age  —  2026-08-22
🔵 **Record impact: none.**
- The API was fixed to return `null` for a sentinel date of birth, but the client read
  `p.age || calculateAge(p.dob)` and had its OWN age function — so a correct null fell straight
  through and recomputed 126. Both halves now agree, and `??` replaces `||` so a real age of 0
  (a patient under a year old) is no longer discarded as falsy.


### feat: link an owner to an orphaned patient — find one or create one  —  2026-08-22
🟡 **Record impact: pets.owner_id.** Links a patient to a client; creates a client in the create path.
- The "Orphaned · no owner linked" badge was inert, and the only cure sat in a panel far below, so the
  obvious thing to click did nothing. The badge now opens a dialog with **Find existing** and
  **Create new**.
- Create exists because search alone assumes the owner is already in VetHub — precisely the case that
  fails after a migration, where the pet came across and its owner did not. The client is created and
  linked in one action, so a half-finished attempt cannot leave the patient orphaned AND add a stray
  client beside it.

### change: Actualise from the list opens the client first  —  2026-08-22
🔵 **Record impact: none** (the invoice is still only raised on confirm).
- Confirming over a grid of cards means deciding to bill someone while their record is a 200px tile —
  you cannot see what they already owe or whether it is even the right person. The list now opens the
  client and asks there, where the balance, history and the resulting invoice all live.

### fix: client overview stats were too squeezed to read  —  2026-08-22
🔵 **Record impact: none.**
- Six equal cells crushed "0 Total · 0 Done · 0 Upcoming · KES 0 Avg/Visit · KES 0 Lifetime" into an
  unreadable strip (user, 2026-08-22). They are three ideas — how many visits, what it is worth, and
  message them — so they are now three grouped sections.
- The result count (`1-10/74`) also appears on the TOP pager, not only under the list: you decide
  whether to page or filter before scrolling to the bottom to learn how many there are.


### fix: patients beyond the loaded page said "Pet not found"  —  2026-08-22
🔵 **Record impact: none.** Read path.
- Context loads ONE page of pets (limit 1000). Westlands Paws has **4,047**, so opening roughly three
  thousand of them hit *"Pet not found. The pet may have been deleted or you may not have access"* —
  alarming, and untrue. The code even predicted it: *"the pet is beyond the first 100 records"*.
- Now fetches the single pet that was asked for (`ensurePetById`) and renders the profile. The
  missing-record message survives only for a fetch that genuinely fails.

### feat: lists remember your page and scroll position  —  2026-08-22
🔵 **Record impact: none.**
- Opening a client from page 7 and pressing Back landed you at the top of page 1. Both the page and
  the offset are now restored (user, 2026-08-22). Session-scoped and keyed per screen, so two clients'
  profiles never inherit each other's position.
- Scroll is kept OUT of React state deliberately — routing every wheel tick through a re-render would
  make the whole app stutter while scrolling. Restore waits two frames so the list has its real
  height; scrolling to an offset a short page cannot accept silently clamps to 0.
- A changed filter or search **forgets** the page: page 7 of a 3-page result shows nothing.


### change: Actualise uses the VetHub dialog, and lands you on the invoice  —  2026-08-22
🔵 **Record impact: none.** Interaction only.
- Confirmation moved from `window.confirm` to the app's own `dialog.confirm` (user, 2026-08-22). A
  native browser prompt reads as if it came from somewhere else — a poor look on the one action that
  creates a financial document. Same for the result: `toast` instead of `window.alert`.
- After a successful raise, the client card opens that client's **Invoices** tab and the profile
  switches to it, rather than leaving you on a list whose only visible change is a button vanishing.


### fix: THE reason clients showed no patients — DataContext dropped the fields  —  2026-08-22
🔵 **Record impact: none.** Read path only.
- The clients API embeds each client's `pets` and `petCount`, and now `legacyBalance` too. **The
  DataContext mapper is an allow-list and copied none of them**, so every consumer saw `undefined`:
  cards read "0 PATIENTS" with no pet faces, the profile showed "PETS (0)", and the Actualise button
  never appeared for anyone. The API had been correct throughout — verified client-by-client against
  the database.
- Mapper now carries `pets`, `petCount`, `legacyBalance`, `legacyBalanceSource`. `getClientPets`
  prefers the server's embedded list and keeps the loaded slice only as a fallback — that slice is one
  page, so on a clinic with 4,047 patients it is empty for most clients.


### feat: "Carried-over debts" tab in Import data — actualise in bulk  —  2026-08-22
🔵 **Record impact: none directly** — but each row RAISES an invoice (backend 212).
- The first live migration landed **738** carried-over balances (KES 16.8M). Pressing Actualise 738
  times individually is nobody's afternoon, so the Import screen gains a fifth tab listing them all,
  searchable, with select-and-raise.
- Invoices are raised **sequentially, not in parallel**: each takes a number from a shared counter and
  writes a bill + invoice, and concurrency there buys lock contention, not speed. A failure is counted
  and the run continues, so one bad row cannot strand the other 737 — and since the server is
  idempotent per client, re-running the batch cannot double-bill anyone.
- The tab is a migration follow-up, not an importer: no file, no template, no column mapping. It sits
  here because this is where you land after bringing a clinic's data across.


### fix: "0 PATIENTS" on client cards + Actualise on the client profile  —  2026-08-22
🔵 **Record impact: none** on the count fix; the Actualise button CREATES an invoice (backend 212).
- The card counted the `pets` slice held in context, which is ONE PAGE. On a clinic with thousands of
  patients most clients' pets are not in it, so cards read "0 PATIENTS" for clients who plainly had
  one. The count now comes from the server's `petCount`; the local slice is used only for the FACES
  we actually hold, and where none are loaded the card says "Open profile to view" rather than "None".
- The client profile header gains a **CARRIED OVER** cell beside Outstanding Balance, with Actualise.
  Kept separate from Outstanding on purpose: that figure is what this clinic invoiced.


### feat: filter clients by "With Pets" / "Without Pets"  —  2026-08-22
🔵 **Record impact: none.** Read-only filter.
- Two new options in the Clients filter. "Without Pets" is the one that earns its place: after a data
  migration it shows exactly who arrived with no patient attached (224 of Westlands Paws' 2,244).
- Uses the server's `petCount` when present rather than counting the loaded `pets` slice — counting
  locally would call a client pet-less merely because their pet sits on a page not yet fetched.


### feat: Actualise a brought-forward balance from the client card  —  2026-08-22
🔵 **Record impact: none directly** — but the button CREATES an invoice (backend 212).
- A clinic migrating off another system arrives owing money that was never billed here. It now shows
  on the client card as an amber **Actualise KES x,xxx** action; pressing it raises a real LEGACY
  invoice so the debt can be collected through the normal flow.
- Deliberately **not** folded into the card's existing `outstanding` figure: that number is real
  receivables this clinic invoiced, and quietly adding money it never billed would misstate what is
  owed. Confirmed before raising, since an invoice created in error has to be voided.

### fix: migrated pets displayed as "126 YEARS"  —  2026-08-22
🔵 **Record impact: none.** Display only.
- Pets with no known birthday carry a sentinel `dob`; the card rendered it as a real age. Age is now
  omitted when unknown, and `age ?? 0` no longer turns "we don't know" into "0" (a newborn).


### tweak: smaller locked banner, a header that stays on one row, procedure above the invoice  —  2026-08-21
🟢 **Record impact: none** — layout and ordering.
- **"Visit locked" was a hero card** — `p-5`, a 24px icon in its own tinted tile, a two-line paragraph —
  and on a phone it pushed the patient header, the bill and the tabs below the fold on every paid visit
  (user, 2026-08-21: *"Visit locked msg card too big on both desktop n mobile"*). It is a status note
  now: one line, with the explanation kept on wider screens.
- **The header stacked on mobile**, dropping the Visit Details button below the title as a lone blue
  square that read as a stray tile rather than the counterpart to "Open Workflow" (*"back button and
  details pagr nav button look off"*). One row at every width, and Back uses the `ArrowLeft` icon
  instead of a bare "←" character.
- **The procedure recipes now sit ABOVE the invoice summary** (*"shouldn't the procedure be abve invoice
  information"*). The recipe generated the lines it sits under; the invoice is the document that closes
  them off. Passed to `BillPanel` as a `beneathLines` slot so the panel keeps knowing nothing about
  procedures.
- Files: `clinic/appointments/VisitDetailView.tsx`, `clinic/appointments/BillPanel.tsx`.
- **Data dependency:** none.


### feat: correct a stabilization quantity in place, and a smaller triage action bar  —  2026-08-21
🔵 **Record impact: stock + bill.** Editing a logged quantity moves inventory to match — up takes more,
down returns it — and reprices the line.
- **Quantity is editable on the stabilization lines** (user, 2026-08-21: *"i want to edit quantity
  here"*). Those lines were drawn from the intervention's CONFIG — "Royal Canin Adult Dog 3kg ×1 Bags"
  is what the protocol says to give, not what was given. Ticking the intervention logs a real
  consumable, and correcting it meant leaving the emergency for another screen.
  - The box is bound to the **logged row**, not the protocol figure, and saves through
    `consumablesAPI.update`, so stock follows the correction.
  - A line with no logged row yet stays read-only text rather than offering an edit that would go
    nowhere, and a read-only (closed) triage shows the number without a box.
- **The action bar was two full-width bars** that stacked on a phone, eating a third of the screen
  above the keyboard on a form you scroll constantly (*"buttons too big eesp in mobile"*). Save is now
  sized to its content, Discharge takes the rest because it is the act that ends the triage, and its
  label shortens to "Stabilized → vet visit" on small screens.
- Files: `clinic/triage/EmergencyTriagePanel.tsx`.
- **Data dependency:** none — `PATCH /consumables/:id` already existed.


### tweak: the payment-posted dialog stacks its actions  —  2026-08-21
🟢 **Record impact: none** — layout.
- Three actions side by side in a `max-w-sm` dialog wrapped the middle label onto two lines and made
  all three read as cramped (user, 2026-08-21: *"too squeszed"*). Each action now gets its own
  full-width row and **Later** drops to a subordinate text button.
- Files: `clinic/appointments/VisitDetailView.tsx`.
- **Data dependency:** none.


### fix: two defects found by testing the settle panel on staging  —  2026-08-21
🔴 **Record impact: money** — one of these made a valid collection 400, the other made Confirm appear
to do nothing. Neither moved money incorrectly; both stopped a payment being taken.
- **The split divided the wrong pot.** The server spends CREDIT first — oldest invoice first, funded by
  the oldest unapplied payment — and only THEN validates manual allocations against what each invoice
  still owes. The editor totalled against credit + cash, so it sent
  `allocations: [3500, 2208.8]` with `amountTendered: 700` and the server refused: *"Cannot apply
  3500.00 to an invoice with only 0.00 outstanding"* — credit had already cleared that invoice. The
  400 rolled back cleanly; no transaction was written.
  - The split now divides **what is actually being collected**, is labelled with that figure, and is
    hidden entirely when credit covers everything — there is nothing to divide.
  - Credit allocation stays FIFO and is deliberately NOT user-directed: each credit settlement names
    exactly one funding transaction, which is what keeps the credit derivation reversible.
- **Confirm silently did nothing on a re-opened panel.** `settleSelectedWalletId` survives between
  opens, but `openSettleModal` resets `settlePaymentMethod` to the visit's own — null on an unpaid
  visit. On the second open the wallet-defaulting guard was therefore false, so the method was never
  re-derived: a wallet card sat highlighted with no method behind it, and Confirm hit its
  `!settlePaymentMethod` guard. The guard now re-derives when the METHOD is missing too, which cannot
  stomp a deliberate choice because picking cash, cheque or a wallet always leaves it truthy.
- Verified on staging: the payload now carries `amountTendered`, `useCredit` and `allocations`
  correctly, and the over-allocation guard blocks submission with no network call.
- Files: `clinic/appointments/VisitDetailView.tsx`.
- **Data dependency:** none.


### feat: choose what each invoice gets, show discounts on invoices, and put the money on the timeline  —  2026-08-21
🔵 **Record impact: allocations + audit events.** A typed split instructs the server where the money
lands. Money milestones are now written to `visit_events`.
- **Split the payment by hand** (user, 2026-08-21: *"allow user to choose which invoice gets what amt"*).
  Every invoice in the collection gets an amount box beside its due figure. Blank keeps the server's
  allocation — oldest first, discount pro-rata — because that default is right most of the time and
  typing numbers to accept it would be worse. A split that allocates more than is being paid is
  **refused before sending**: a wrong money instruction is worse than none.
- **Discounts show on the invoice and on the client's invoice rows** (*"invoice show discounts too
  there"*). The receipt already broke out Amount → Discount applied → Final, but the invoice — the
  document the CLIENT is handed — printed one total, so the two papers for the same visit did not tally
  on their face. Client-tab invoice rows show it too; only receipt rows did before.
- **The timeline runs to settlement** (*"timeline to show evething till when settled"*). It recorded
  the clinical work in detail and stopped: on prod visit 165 a cheque for 22,917.5 across two invoices
  left no trace at all. Invoice generation, part payments and settlement now land on the journey AND in
  `visit_events`, so the record survives the device. A joint payment names this visit's share, the
  credit spent, the credit created and the receipt — "settled" alone cannot explain a figure that never
  matches the bill.
- **The completion dialog shows on joint collections**, which it never did — that branch toasted and
  returned early, so the one payment that most needs explaining explained nothing. It offers the
  receipt for this visit and, when other visits were paid too, a second button to the client's payments
  tab, because a joint collection reconciles on the CLIENT, not on any single visit.
- Files: `clinic/appointments/VisitDetailView.tsx`, `clinic/clients/ClientPaymentsTab.tsx`.
- **Data dependency:** none — `allocations` and `POST /visits/:id/events` already existed.


### fix: cheque payments were 500ing — the frontend sent a sentinel as a wallet id  —  2026-08-21
🔴 **Record impact: money** — cheque collections were failing outright with "Internal server error".
- The settle panel strips `__cash__` from `walletId` before posting, but `__cheque__` was added later
  (2026-08-13) and never added to that guard, so it went to the server as though it were a wallet id
  and died on `BigInt("__cheque__")` (prod, client 113, visits 165 + 135).
- The guard now tests a SET of synthetic ids, so the next off-wallet method cannot reintroduce it. The
  server was hardened in the same pass — see the backend changelog; it no longer trusts the field at all.
- Files: `clinic/appointments/VisitDetailView.tsx`.
- **Data dependency:** backend `walletIdOrNull` hardening (same-day) — but this fix stands alone.

### tweak: discount is one field and a switch; the bill card runs full width  —  2026-08-21
🟢 **Record impact: none** — layout.
- **Discount** was a labelled section with two full-width buttons and a large input — three rows for an
  optional field that is empty on most payments, sitting above the ones that are not. It is now a
  single row beside the money controls: a narrow number field and a two-state **% / currency** switch,
  with the computed reduction shown inline once there is one (user, 2026-08-21: *"make discount small
  and move it somwhere here … field and checkbox/swtch for %tage/fixed"*).
- **The header bill card** sat in a two-column grid whose second card — Follow-ups & Reminders — moved
  out to its own tab long ago, leaving one card and half a header of empty blue (*"should we extend
  this to the end"*). One column now, so the card and its Finalize → Bill → Invoice → Settle track run
  the full width.
- Files: `clinic/appointments/VisitDetailView.tsx`.
- **Data dependency:** none.


### change: Settle is a top-level tab that closes when you leave it, and the panel is tighter  —  2026-08-21
🟢 **Record impact: none** — layout and placement. Payment logic unchanged.
- **Moved up a level** (user, 2026-08-21: *"Settle tab to be upto not next to invoice n bill"*). Beside
  Bill and Invoice it read as one more document to browse; in the top strip it reads as the act it is,
  and it gets the full width.
- **It closes when you switch away** (*"if user switches from it it shhould close till settle invoice is
  clicked again"*). The tab is transient — an action in progress, not a place — so it must not sit
  there afterwards inviting a second, half-remembered payment. Reopening resets every field, as before.
  - This also removed a latent conflict: the effect that snaps the Bill sub-tab back to `bill` would
    have knocked a Settle **sub**-tab out from under the user on any workflow-tab change.
- **The total is in the header.** It was a card three sections down, so the one figure the panel is
  about scrolled away while you typed (*"put total n subtotal upto header"*). Subtotal and discount
  ride above it, small; the header names the invoice count when several are being paid together.
- **Payment reference and paying account are side by side**, and the credit card sits beside **Amount
  paid** — the two controls that decide what is actually collected, together (*"put in grid 2"*).
- **The credit card looks pressable** (*"doesnt look clickable"*): a real tick box, `role="switch"`,
  `aria-checked`, hover state and a tooltip that says what tapping does. It was a static-looking summary.
- Sizes reduced throughout — header, panel padding and inputs.
- Files: `clinic/appointments/VisitDetailView.tsx`.
- **Data dependency:** none.


### change: Settle is a TAB beside Bill and Invoice, not a full-screen modal  —  2026-08-21
🟢 **Record impact: none** — same panel, same payment logic, different place on the page.
- It was a portal overlay covering the page, which put the bill it settles BEHIND it: to check a line
  you closed the payment, looked, and reopened — losing whatever was typed (user, 2026-08-21: *"can we
  make it a tab that opens when settle invoice is clicked"*). Now it sits in the Bill & Invoice tab
  strip, so the bill is one click away and the typed amount survives the trip.
- Every existing trigger still works unchanged — the bill bar, the pay gate, the summary preview, the
  client-balance row. `openSettleModal` sets the tab as well as the flag, so no caller had to learn
  about tabs.
- The tab only lists once payment has been opened; an empty Settle tab on a visit with nothing to
  collect is a dead end, and the button that opens it is never far. Its ✕ returns to the Bill tab.
- Labelled **Collect** on a pay-first quote and **Settle** otherwise, matching the action.
- Files: `clinic/appointments/VisitDetailView.tsx`.
- **Data dependency:** none.


### fix: the settle modal did its maths against ONE invoice while collecting several  —  2026-08-21
🔴 **Record impact: money.** A multi-invoice collection previously ignored the typed amount and the
credit toggle entirely. Both are now sent, so what is written matches what the modal shows.
- **The display was wrong.** 4,400 of credit against a 1,717.5 visit read *"nothing left to collect ·
  2,682.5 stays on account"* — while the ticked selection totalled **22,917.5**. The truth: credit
  clears 4,400 and **18,517.5 still has to be collected**. Typing 5,000 was reported as *"3,282.5
  over"* when it was in fact 17,917.5 **short** (user, 2026-08-21: *"do math"*).
- **The write path was worse.** With other invoices ticked, `clientsAPI.collect` was called with
  neither `amountTendered` nor `useCredit` — so on that path the amount box and the credit switch did
  **nothing**, and the full combined total was collected in cash regardless of what was on screen.
  Both now travel with the call; `useCredit` is sent as the capped NUMBER so the draw equals what was
  displayed, and credit is not part of `amountTendered` because it reduces the cash needed.
- **One money model, derived once.** `combinedDue` (this visit + every ticked invoice) now feeds the
  credit block, the amount placeholder, the typing hint and the confirm handler, so display and write
  cannot drift apart again.
- **Allocation is shown, not asserted** (*"show allocation of funds n how much more in needed"*): Due →
  − From credit → Still to collect now, plus "Left owing after this" and "Credit staying on account"
  when either applies.
- **Overpayment is named while typing** (*"show how much goes to credit if more paid"*): how much is
  over, that it lands on the client's account as credit, and what the balance becomes.
- Files: `clinic/appointments/VisitDetailView.tsx`.
- **Data dependency:** none — `POST /clients/:id/collect` already accepted `amountTendered`/`useCredit`.


### change: any change on the Bill tab re-evaluates the recipes and syncs the bill  —  2026-08-21
🔵 **Record impact: bill lines + visit tasks** — re-evaluation re-prices recipe lines; the sync appends
new visit lines and drops task-backed lines whose task is gone. Hand-added lines are never touched.
- Unticking the certificate deleted its visit task and dropped the recipe card to KES 1,517.5, while
  the bill above went on listing the certificate and totalling 1,717.50 — the two halves of the same
  tab disagreeing about what the client owes (user, 2026-08-21: *"so uncheck cert to also reavlute n
  rebuild… actually everything on this tab when changed reevalute n rebuilt bill"*).
- Anything the applied-procedure panel changes now re-evaluates every recipe on the visit, then brings
  the bill back in line.
- ⚠️ **It SYNCS, it does not `refresh`.** `refresh` deletes every bill line and re-snapshots — right
  when a human presses "Rebuild from visit", fatal as an automatic call, because it would silently
  destroy a line typed in by hand at bill review. The automatic path uses the new
  `POST /visits/:id/bill/sync`, which only appends what is missing and drops lines whose task is gone.
- Locked bills are never touched behind the user's back — an approved bill is a document, and work
  logged after approval belongs on a new one.
- Files: `clinic/appointments/BillPanel.tsx`, `clinic/appointments/VisitDetailView.tsx`,
  `services/modules/bills.api.ts`.
- **Data dependency:** backend `POST /visits/:id/bill/sync` (same-day backend entry) must be live.


### change: "Rebuild from visit" re-evaluates the procedure recipes first  —  2026-08-21
🔵 **Record impact: visit tasks** — re-evaluation re-prices per-kg lines and pricing-rule adjustments on
each applied procedure, against the facts already stored on it. No new facts are invented.
- The bill copies the visit's TASKS. A procedure's per-kg lines and pricing rules live on its
  **application**, and were only re-priced when someone pressed **Re-evaluate** on that card — so
  rebuilding copied stale recipe lines and the bill came back with the old figures, which reads as the
  rebuild not working (user, 2026-08-21: *"let rebuilt to do reevaluate then rebuilt"*).
- Rebuild now runs Re-evaluate on every application on the visit, then rebuilds. Each is re-evaluated
  against **its own** stored weight and flags, so a visit whose recipes are already current is unchanged.
- Best-effort per application: one recipe that cannot re-evaluate (locked, template deleted) does not
  block the rebuild, which is the part actually pressed. The toast says how many were re-evaluated.
- Files: `clinic/appointments/BillPanel.tsx`.
- **Data dependency:** none — `POST /procedure-templates/applications/:id/reevaluate` already existed.


### fix: recommended items tick BOTH ways, and stop re-charging what is already billed  —  2026-08-21
🔵 **Record impact: visit tasks** — unticking now DELETES the visit task (or the consumable line, which
returns stock). Nothing is deleted without a click on a ticked chip.
- **The certificate could be charged twice.** `isAdded` needed `serviceId` or `inventoryItemId` to
  recognise an item as already added. A plain FEE line carries neither, so "Vaccination certificate"
  never counted — the chip went on offering it while KES 200 of certificate already sat on the bill
  (user, 2026-08-21: *"Vaccination if added dont added again the cert cost"*). Matching now falls back
  to the item NAME.
- **The chip is a tick box, both ways** (*"btn to be checked n uncheckable"*). Every optional item now
  renders — ticked ones are on the visit, unticked ones are not. Before, only the un-added ones showed,
  so a mis-tick could not be undone from this panel at all.
  - Unticking removes what the tick created: a stock-deducting product goes through
    `consumablesAPI.remove` (stock returns), a plain service through the visit's task delete. There is
    no "dematerialize" endpoint, so this is deliberate rather than symmetric.
- Files: `clinic/shared/AppliedProcedurePanel.tsx`.
- **Data dependency:** none — `DELETE /visits/:id/tasks/:taskId` and `DELETE /consumables/:id` exist.

### fix: "Rebuild from visit · +400" measured from a column that drifts  —  2026-08-21
🟢 **Record impact: none** — the badge only reports; the rebuild it offers is unchanged.
- The badge read `visit.totalCost` while the amber banner on the same card read the live **task sum**.
  So the two disagreed: the duplicate lines were deleted, the banner cleared, and the button went on
  advertising **· +400** for work no longer on the visit (user, 2026-08-21: *"when deleted them Rebuild
  from visit · +400 should not be there because i did it then deleted duplicates"*).
- `total_cost` is a denormalised column and it **drifts** — 10 prod visits carry a wrong one, in both
  directions. The badge now measures from `visit.tasks`, and falls back to `totalCost` only when the
  payload carried no tasks.
- ⚠️ This fixes the READOUT, not the drift. The column is still wrong on those 10 visits.
- Files: `clinic/appointments/BillPanel.tsx`.
- **Data dependency:** none.

### change: a visit no longer links out to the standalone Vaccinations page  —  2026-08-21
🟢 **Record impact: none** — no route or record removed, only the ways in from a visit.
- The per-visit Vaccinations page duplicated records the wizard's own vaccination steps already own,
  behind a second door, so the same work had two homes that could disagree (user, 2026-08-21: *"I DONT
  want this page accessed"*, *"comment this"*).
- Three entry points closed: the wizard header's **Open Vaccination page** (`ENTRY_PAGE_CATEGORY`), the
  violet **Open Vaccination page** chips under the visit header, and the `moduleLinks` quick-nav — all
  now filtered through one `HIDDEN_MODULE_PAGES` set.
- Commented, not deleted: the page and its route still exist, so restoring an entry point is a
  set-membership change.
- Files: `wizard/VisitWizard.tsx`, `clinic/appointments/VisitDetailView.tsx`.
- **Data dependency:** none.


### fix: an encounter can be added on mobile — and from the Clinical Workflow tab at all  —  2026-08-21
🟢 **Record impact: none** — placement of an existing control. The encounter it creates is unchanged.
- **Two gaps, one of them worse than reported.** `AddEncounterSelect` was `hidden sm:block`, so no phone
  could add an encounter. Checking that turned up the bigger one: the bar it lives in renders **only on
  the Bill and Follow-up tabs**, so on **Clinical Workflow there was no control at any width** — while
  the base-workflow chip sitting right there told you to add one (user, 2026-08-21: *"add it to mobile
  too everywhere"*).
- **Now in two places.** A compact **＋ Encounter** in the wizard's Workflow row, beside the chips, at
  every breakpoint; and the bill bar keeps the full **＋ Transfer / add encounter…**, now rendered on
  mobile too.
- Two instances rather than one responsive class: a native `<select>` shows **one** label at every
  width, and the full string does not fit a phone bill bar beside the total and the primary action. The
  compact twin is `sm:hidden`, the full one `hidden sm:block`.
- The 2026-08-02 decision to move this OUT of the wizard header still stands for the *transfer* wording
  — mid-flow "Transfer" read as a mode switch. The row's copy is **＋ Encounter** for that reason: it
  reads as adding a second workflow, not switching the current one.
- The base-workflow tooltip now points at the control beside it instead of a bar on another tab.
- Files: `clinic/appointments/AddEncounterSelect.tsx` (`compact`), `wizard/VisitWizard.tsx`,
  `clinic/appointments/VisitDetailView.tsx`.
- **Data dependency:** none — `POST /visits/:id/encounters` already existed.


### tweak: the base-workflow tooltip says WHERE to add an encounter  —  2026-08-21
🟢 **Record impact: none** — tooltip copy.
- Yesterday's tooltip told people to "add another encounter to switch" and pointed at nothing: the
  add-encounter picker was moved OUT of the workflow row and down to the finalize/payment bar on
  2026-08-02, so the advice was unfollowable from where it was given (user, 2026-08-21: *"where do i
  add and encounter?"*). It now names the control — **＋ Transfer / add encounter…** — and the bar it
  sits in.
- Files: `wizard/VisitWizard.tsx`.
- **Data dependency:** none.
- ⚠️ **Known gap, not fixed here:** `AddEncounterSelect` is `hidden sm:block`, so on a phone there is
  **no way to add an encounter at all**. Registered in `docs/HANDOFF_2026-08-20.md`.


### tweak: unpaid visits name the patient  —  2026-08-21
🟢 **Record impact: none** — display only, on data the row already carried.
- The **Unpaid visits** list on Bill & Balance read `#135 · 27/07/2026` and nothing else. The list is
  per **client**, and a client can have several animals, so it never said who the debt was for
  (user, 2026-08-21: *"mention the patient too"*). Rows now read `#135 · 27/07/2026 · Bella`.
- Falls back to the pets store by `petId` when a row's `pet` is absent, rather than rendering a bare
  trailing separator — the DataContext mapper is the usual reason a field goes missing on a list row.
- The amount is `shrink-0` and the label truncates, so a long pet name cannot push the figure out.
- Files: `clinic/appointments/BillBalanceCard.tsx`.
- **Data dependency:** none — `Visit.pet` is already in the appointments mapper.


### fix: a workflow you never added no longer appears, and the base one stops pretending it can go  —  2026-08-21
🟢 **Record impact: none** — this only changes which workflow chips are OFFERED. No task, encounter or
bill line is created or deleted by it.
- **"i deleted Vaccination n vet visit came added itself."** Deleting the Vaccination encounter left
  its vaccine lines on the bill; `availableEntries` then re-derived a flow from those lines and pushed
  a chip back on. A workflow the user had just removed reappeared on its own.
- **New rule (user, 2026-08-20: *"if its the base thats okay but if we have another other or others
  dont [activate] unless added"*).** Once a visit has **encounter rows**, only the **base** flow may be
  inferred — every other chip must come from a row somebody deliberately added. A row is a statement of
  intent; a task-derived chip is a guess, and a guess that survives a deletion is a bug.
  - Legacy visits are untouched: with **no** rows at all the old task derivation still returns every
    chip, so visit 137's task-only grooming+vet chips still stand.
  - The vet-family guard stays — a bare After-hours fee is not a consultation and must not staple a
    Vet Visit chip onto a direct vaccination visit.
- **"i still cant remove vet visit why?"** Because it was never derived from the bill. `resolveEntryPoint`
  falls back to `standard`, so **Vet Visit — clinical is the visit's BASE workflow** — the surface the
  wizard renders when nothing else claims the visit. Removing every vet-visit service could not clear it.
  - The ✕ is now **hidden when it is the only chip**, with a tooltip saying it is the base workflow.
    Offering a control that cannot work was the actual defect.
  - The removal toast no longer promises the chip "clears once no … lines remain" for a base flow — it
    says the chip stays and that changing the visit type is what swaps it. That toast branch exists to
    avoid claiming success that did not happen; it was doing the opposite one level up.
- Files: `wizard/useVisitWizard.ts` (`availableEntries`), `wizard/VisitWizard.tsx` (chip ✕ + tooltip),
  `appointments/VisitDetailView.tsx` (`handleDeleteEncounter` toast).
- **Data dependency:** none — existing `visit_encounters` rows and task categories only.


### change: the custom workflow is a chip in the Workflow row, and removable  —  2026-08-20
🟢 **Record impact: none** — clearing it is a per-visit form choice, not a data change.
- The clinic's own workflow showed as a read-only badge in the header strip, styled unlike anything
  near it and with no way to drop it (user, 2026-08-20: *"custom workflow to appear as other and be
  deletable … bring it here"*). It now sits in the **Workflow row** with the encounter chips, ✕ and
  all.
- ⚠️ **Its ✕ does NOT delete an encounter.** It clears the per-visit template override, so the visit
  falls back to the VetHubCore default form for its entry point. The tooltip says so, because that ✕
  sits inches from encounter chips whose ✕ removes real billable work.
- Kept visually distinct (indigo, not seafoam) for the same reason: it is a different KIND of thing
  from the encounters beside it.

### tweak: the post-payment reminder names pay-first for what it is  —  2026-08-20
🟢 **Record impact: none** — copy and colour on an existing block.
- On a **prepaid** visit the money arrived BEFORE the work was written up, so the report is not merely
  "still open" — it is the thing outstanding. The block now reads **"Paid up front · the report is
  still to write"** in amber, and says the visit stays on the unfinished list until it is done
  (user, 2026-08-20: *"this to appear if user paid first to remind them to fill in"*).
- ⚠️ `appointment.prepaid` was never actually read here — the file only mentioned it in a comment
  claiming the condition "mirrors the server's `prepaidStillOpen` exactly". It mirrored half of it.
  The gating is unchanged (record editability is status-based); only the wording now distinguishes
  the two cases.

### fix: two procedure searches on the same tab  —  2026-08-20
🟢 **Record impact: none.**
- The Treatment step has its own "Search your created procedures…" AND `AppliedProcedurePanel` was
  rendering its "Apply a procedure recipe…" picker underneath it (user, 2026-08-20: *"we hv 2
  Procedures searches"*). Yesterday's `pickerOpen` change made the panel's picker controlled on the
  bill tab but left it self-managed here.
- The panel is now mounted **controlled-and-closed** in the Treatment step, so it renders the applied
  procedure cards only. One search, the step's own.

### tweak: "One invoice for everything" now sits on the right  —  2026-08-20
🟢 **Record impact: none** — button ORDER only. Which button does what is unchanged.
- New `reverseActions` on `ConfirmDialog` / `dialog.confirm` puts the cancel action on the right.
- ⚠️ **Position only, deliberately.** The obvious way to move a label rightward is to make it the
  CONFIRM — but dismissing a dialog (Esc, backdrop) resolves as CANCEL, so the cancel action has to
  stay the safe one. Swapping the roles here would have meant an accidental dismiss silently chose to
  **split the invoice**; it still lands on one whole invoice.

### change: Vaccine Packages removed from the sidebar  —  2026-08-20
🟢 **Record impact: none** — navigation only; no data, no route, no component removed.
- The **Inventory & Suppliers → Vaccine Packages** entry is gone from the sidebar on request
  (user, 2026-08-20).
- ⚠️ **Commented, not deleted.** The `vaccine-packages` route and `VaccinePackagesView` are untouched,
  so existing deep links still resolve — and the **`vaccinations` record page names
  `vaccine-packages` as its sidebar parent** (`navParent.ts`), which would break if the route went.
  The `Syringe` import is deliberately left in place so restoring is a one-line uncomment.

### tweak: Meds & Consumables is a two-column grid  —  2026-08-20
🟢 **Record impact: none.**
- A surgical visit runs to 19 rows and each one is short, so a single column made a long scroll out of
  a list that fits a screen side by side (user, 2026-08-20). Two columns from `md` up, one on mobile
  where two would truncate every name; long names truncate and the quantity no longer wraps.

### fix: triage charges reached the bill but not the rail; a blocked void now points at the payment  —  2026-08-20
🟢 **Record impact: display + navigation.** No write path changed.
- ⚠️ **Ticking an emergency intervention logged its consumables and told nothing to reload.** Stock
  moved and the lines landed on the bill, while the Running Bill kept the total it already had —
  after-hours 1,000 on the rail against **5,600** on the Bill tab (user, 2026-08-20). Same shape as
  the dispense bug a day earlier: a real charge, an unrefreshed reader. `EmergencyTriagePanel` now
  takes **`onChargesChanged`**, wired at both mounts.
- **"Money has already been collected against this invoice" is now a modal that leads somewhere.**
  It named the blocker and left you to find it, on a client who may have a page of payments. It now
  offers **Open the payment** → the client's Payments tab, with the payment that settled *this*
  invoice **glowed and scrolled into view** (user: *"glow the borders of the payment where this
  invoice is"*).
- ⚠️ The match is on the payment's **`allocations[].invoiceId`** — which invoices it actually settled
  — not on dates or amounts, so a client with several same-value payments still gets the right one.
- **Data dependency:** None.

### feat: a billed visit offers the unlock instead of just refusing  —  2026-08-20
🟢 **Record impact: none** — it surfaces an unlock that already existed; unlocking itself is unchanged.
- Every procedure mutation 400s with *"This visit is already billed — the procedure lines are locked"*
  once the visit is billed. That arrived as a red toast naming the obstacle and offering nothing, so
  the vet was told what they could not do and left to find the unlock themselves (user, 2026-08-20:
  *"its bill so point user to unlock and in the error can be a modal and have the unlock button
  there too"*).
- The panel now turns that 400 into a **dialog with an Unlock workflow button**, on apply,
  re-evaluate, edit, remove and add-component alike.
- ⚠️ **Unlocking the WORKFLOW is what clears this guard** — it tests
  `isPaid || PENDING_PAYMENT || COMPLETED`. The bill is not touched, and you can re-bill afterwards.
- ⚠️ **A SETTLED bill is not helped by it**, so that case says to reverse or reopen the payment on the
  Bill & Invoice tab rather than offering a button that cannot work. A user whose role cannot unlock
  is told who can, instead of being shown a dead control.
- Wired from both mounts — the bill tab and the wizard's Treatment step, which is where it was hit.
- **Data dependency:** None.

### feat: edit a logged portion in place, and the shelf follows  —  2026-08-20
🔵 **Record impact: adjusts stock** — an edit moves the difference, same as logging would.
- The care-log item row was read-only but for its bin, so half a tin instead of a whole one meant
  **deleting the line and logging it again** — two stock movements for one correction
  (user, 2026-08-20: *"allow to edit the consumable portion, recalc inventory"*).
- The quantity is now an input on the row: save on blur or Enter, the charge re-prices, the visit
  total follows and the shelf is adjusted by the difference. A non-numeric or ≤ 0 entry reverts, and
  a failed save puts the old number back rather than leaving the row lying.
- ⚠️ The unit beside it is the **SELL** unit — `quantity` is counted in what the item is billed in,
  not what it is stocked in. The row previously printed `inventoryItem.unit`, which is only right for
  items that do not split.
- ⚠️ Editable only while the stay is OPEN, matching the bin next to it.
- **Data dependency:** the matching backend commit — `updateConsumable` labelled the rewritten line in
  the stock unit. Ship them together or editing a split item's portion renames it wrongly.

### fix: boarding care log, new-visit picker, and where a grooming came from  —  2026-08-20
🟢 **Record impact: display only**, except the boarding refresh fix (a read, not a write).
Nine items reported off one boarding stay on mobile. Spec: `docs/HANDOFF_2026-08-20.md`.
- ⚠️ **"Nothing added" and "can't see it till I save" were ONE bug, and the item HAD been added.**
  The consumables effect depended on `[appointmentId, dailyLogs.length]`; logging an item changes
  neither, so the row was written and the page kept the list it fetched before it. Prod visit 161
  holds **two** Beef & Carrot rows stamped 16:11 — one per click, because the first looked like it
  failed. A `consRefresh` counter now covers log and remove.
- ⚠️ The per-entry editor passed a **composite `dayKey`** (`"2026-08-14#123"`) to `ConsumablePicker`,
  which its day filter can never match. `openDayEditor`/`saveDayDraft` already stripped the `#`; the
  picker did not.
- **Pet gender** on the boarding header, and **two collapsibles** — stay details, and actions &
  charges — each keeping its headline figure (day/kennel, accruing total) visible while closed.
- **New Visit patient tiles** show name · gender · breed · species; species alone did not tell three
  cats from one owner apart. **Add patient** moved below the list, where it stops competing with the
  patients and stops moving as the pet count changes.
- **Gate Check flattened** — it was three nested bordered cards before the first field. `Section`,
  `BoardingIntakeFields` and `AdmissionGate` take `flat` now.
- **Grooming says where it came from** — *From boarding / inpatient / vaccination / vet visit /
  direct visit* — and offers **Back to boarding / Back to inpatient** beside Linked appointment and
  Go to billing, so checkout ends where the work continues.
- ⚠️ The origin is **derived** from the visit's encounter type and its reverse links, not stored —
  no new column to fall out of step. The consequence is that it cannot say **which care-log DAY** a
  grooming was added on; that part of the request needs a stored field and is **not done**.
- **Data dependency:** None.


### fix: "Add procedure" beside "Add item"; profit counted a shelf in the wrong unit  —  2026-08-20
🟢 **Record impact: display + UI.** No write path changed.
- ⚠️ **The profit readout under-read a whole shelf by the pack factor.** "Quantity to add" is in STOCK
  units while profit is per SELL unit, and they were multiplied directly: 20 Vials of 50 mL at
  KES 14/mL showed **"On 20 mL: KES 280"** instead of 1,000 mL worth **KES 14,000** (user, 2026-08-20).
  It converts first now and names both units — *On 20 Vials (1,000 mL)*.
- **"Vials per pack" changes nothing, and now says so on the form.** It is a purchasing note held in
  metadata; `packSize` — "mL in 1 Vial" — is the load-bearing bridge. Typing 42 there and looking for
  it in the figures found nothing, because there was nothing to find (user: *"show me how Vials per
  pack affect the numbers"*).
- **The recipe picker is a search, not a native `<select>`.** It listed every recipe in one unfiltered
  column with no way to narrow it and no way out but choosing something — and duplicate names were
  indistinguishable. It now matches the add-item search: type to filter, click outside or Cancel to
  leave, visible × to close (user: *"shouldnt this drpdwn be just same as"*, *"click outside to always
  close search drpdwns n add a visible close btn"*).
- **It opens from a new "Add procedure" button beside "Add item"** on the bill, rather than sitting
  there permanently as a dropdown card (user: *"or add item next to it add procedure"*). The panel now
  renders nothing at all when the visit has no applied recipe and none is being picked.
- ⚠️ The picker is **controlled** when `pickerOpen` is passed and self-managed otherwise, so the other
  mount (the retired services tab) keeps its old behaviour.
- **Data dependency:** None.

### fix: the qty unit dropdown multiplied what you typed; dispensed lines reach the rail at once  —  2026-08-20
🟢 **Record impact: display + input.** No write path changed.
- ⚠️ **The unit dropdown silently multiplied the quantity.** The field read **QTY (TABLET)** while the
  selector sat on **¼ Pack**, so a typed `12` dispensed **36 Tablets** — both readings on screen at
  once (user, 2026-08-20: *"i dont understand the drpdwn"*). On an item with no split the same control
  rendered as plain text, which read as a control that refused to open (*"the drpdwn is locked"* —
  Amphotericin B, which is genuinely sold per vial).
- **The dropdown is gone.** You type the number in the unit the item is billed in — mL, g, Tablet,
  Vial — and the container equivalence sits beside it as text (*1 Pack = 12 Tablet*). Both complaints
  were the same design: a unit picker where the unit was never in question.
- ⚠️ **A dispensed line could sit in the database while the running bill showed the old total.** The
  rail renders `visit.tasks`, which only change when the whole appointments list is refetched, so the
  charge was real but invisible (user: *"sometimes i add something but does not add in running bill"*
  — prod visit 85 had task 480 "Ketamine ×10 mL" 2,200 written while the rail read KES 5,000). The
  line is now placed on the rail from the server's own response, keyed on the returned task id so the
  later refetch replaces rather than duplicates it.
- **A saved row recorded the STOCK unit**, labelling 10 mL of ketamine as "10 Vials". It now records
  the sell unit, matching the quantity beside it.
- **Data dependency:** None.

### fix: say plainly how much is being dispensed, and let the number be the number  —  2026-08-20
🟢 **Record impact: display + input bounds.** Nothing stored changes shape.
- ⚠️ **The box showed a different number than it billed.** The qty input rounded to 2dp while the
  emitted value kept 3, so a typed `0.254` sat in the field as **0.25** and charged **15.24** instead
  of 15. The field now shows exactly what will be billed (user, 2026-08-20: *"confusing as to how
  much am dispensing"*).
- ⚠️ **The qty was capped at ONE stock unit.** A 12-tablet pack refused a 13th tablet with 4,800 on
  the shelf and no message explaining why the number would not grow. And the floor forced ¼ of the
  chosen unit, so nothing finer than a quarter tablet could be typed at all.
- **Free numeric entry, 0 → 100,000 sell units**, in whatever the item is sold in — mL, g, Tablet,
  Vial (user: *"user can state in numeric 0.00 to 100000… ml/g/tablet/vials"*). The box now **starts
  at the item's `minSellQty`** instead of a blanket 1.
- ⚠️ The minimum is enforced at **Add**, not while typing — a floor inside the input fights you
  halfway through "0.5". A product with no minimum stays freely divisible, which is the point for
  liquids.
- **The summary line leads with the dose** rather than opening on a unit price and burying the amount
  inside a multiplication: *Dispensing **0.25 Tablet** · KES 15 (60/Tablet) · leaves 4,799.75 Tablet
  (399.98 Pack) of 4,800*.
- **Data dependency:** None — `inventory_items.min_sell_qty` (211) already exists.

### fix: the dispense row subtracted tablets from a count of packs  —  2026-08-20
🟢 **Record impact: display + a guard.** No stored quantity changed; the server always converted
correctly. What was wrong was what the screen said, and what it let you do.
- **Stock is counted in PACKS and dispensed in TABLETS, and the preview mixed them.** `before - qty`
  took a sell-unit quantity off a stock-unit balance and labelled the result with the wrong unit:
  Albendazole (400 packs of 12) read **"stock 400 → 388 Pack"** for 12 tablets. It holds **4,800**
  tablets; 12 leaves **4,788** — or 399 packs (user, 2026-08-20: *"can we know the packs and tablets
  in total?"*).
- Now shows **both**, because both answer a real question — what can I hand out, and how many boxes
  are on the shelf: *stock 4,800 → 4,788 Tablet · 400 → 399 Pack*. Single-unit items are unchanged.
- **The price was quoted against the stock unit** — "60/Pack" on an item priced 60 per Tablet. Now
  reads "60/Tablet", matching the line total beside it.
- ⚠️ **The stock guard compared unlike units and blocked real dispensing.** `qty > draft.stock`
  refused the 401st tablet out of 400 packs — 4,800 tablets — so a split-unit item looked empty with
  a full shelf behind it. It now converts before comparing, and reports what is left in the unit you
  are dispensing in.
- **Data dependency:** None.

### fix: switching an item's sell unit no longer leaves the price meaning the wrong thing  —  2026-08-19
🟢 **Record impact: none** — a guard on the product form; no data touched, no pricing changed.
- **The setup already existed and nobody could safely use it.** "Billed / sold in" + "mL in 1 Vial"
  (2026-08-03) is exactly how you say *a vial holds 10 mL, I dispense in mL* — it makes the visit's
  qty field read **QTY (ML)** and offers ¼/½/1 Vial shortcuts. But changing the sell unit **does not
  rescale the price**: flip a 2,200-per-Vial ketamine to mL and it bills **2,200 per mL**, a 10×
  overcharge on every dose, silently, on an item that looks correctly configured.
- ⚠️ **Not one of prod's 69 vial/bottle/bag items had a sell unit set** — 35 Bottles, 19 Bags, 14
  Vials, 1 Box, zero configured. So every container item could only be dispensed in fractions of a
  container, which is what surfaced it (user, 2026-08-19, on a `0.25 Vials` ketamine line).
- The form now warns **in money** the moment a split is created: *"Price is still 2,200 — per Vial,
  not per mL. Billing 10 mL would charge 22,000 instead of 2,200"*, with **Rescale to 220 / mL** and
  **Keep 2,200 / mL**.
- ⚠️ Armed only on the transition **into** a split, capturing the price at that instant; re-picking
  another sell unit while already split must not re-arm against an already-rescaled price. It stays
  quiet once the price matches the ratio, however it got there, and never fires on merely opening a
  saved item — a saved price already means what its saved units say.
- ⚠️ Silent until **"mL in 1 Vial"** is filled, because that ratio *is* the size of the mistake.
- **Data dependency:** None.

### fix: three views disagreed about the same open visits  —  2026-08-19
🟢 **Record impact: display only.** Two reads corrected; nothing about how a visit is stored changed.
Reported as one confusion across three screens on prod clinic 3, which has **6 visits still
`IN_PROGRESS`, every one of them dated before today** (18 Jul – 18 Aug):
- **Dashboard said 1 Inpatient, the Inpatient page said 0.** The tile matched on `hospitalizationId`
  being set — which a discharged patient keeps forever. Visit 151 is still open but its admission was
  discharged on 18 Aug, so it counted as inpatient work it no longer is. It now requires a
  **non-discharged** admission, using the new `hospitalizationStatus`. The visit is still open work;
  the Consultation tile already counts it.
- **Dashboard said 5 Consultations, the Visits list said "No visits".** Both were reading correctly
  and disagreeing anyway: the strip counts *in range **or** still open*, while the list filtered on
  date alone — and its default window is **today → 2099**, which excludes every one of those six.
- **The fix is an open-visits MODE, not an exception to the date filter.** New **Open visits** chip on
  the Visits list shows every unfinished visit (`IN_PROGRESS` / `SCHEDULED` / `PENDING_PAYMENT`) at
  any date, and the date picker greys out while it is on because it genuinely is not being applied.
  Clicking a dashboard work-in-progress tile lands you in it — those counts include earlier days, so
  the page they open must not hide them again.
- ⚠️ **The first attempt merged open visits into the normal date-filtered list, and that was wrong.**
  A filter reading "Aug 19 – Today" listing July visits reads as a broken date picker, which is
  exactly how it landed (user: *"filter is for today but visits are past"*). The date range is now
  either obeyed exactly or openly ignored — never half-applied.
- ⚠️ `DataContext`'s mapper had to copy the two new status fields explicitly; a field it does not
  name is dropped before any view sees it.
- **Data dependency:** the matching backend commit (`boardingStayStatus` / `hospitalizationStatus` on
  the appointment response). Ship them together — without it the status reads `null` and, since null
  is not `'DISCHARGED'`, the Inpatient tile would keep counting discharged patients.

### fix: boarding items now sit under the round they were logged in  —  2026-08-19
🟢 **Record impact: display only.** Nothing about how an item is recorded, priced or deducted changed.
- **Items printed in one lump at the foot of the day.** A day with a morning and an evening feed
  showed both tins together, neither saying which meal it belonged to
  (user, 2026-08-19: *"each food/consumable to be under the entry"*). Each item now renders indented
  under its own round.
- ⚠️ **There is no entry id on a consumable row to join on** — what the two share is a TIME, because
  logging from inside an entry stamps the row with that entry's `recordedAt`. An item is filed under
  the **last round at or before its own stamp**, which also does the sensible thing for a row added
  outside the care log: it lands under the round it followed. Anything earlier than the day's first
  round has no owner and stays at day level rather than being back-dated into a round it preceded.
- **The editor's picker no longer repeats them.** Opening "+ Add entry" re-listed the day's existing
  items directly under the new entry's search box, reading as though the morning's tin were about to
  be added a second time (user: *"i should not see the last added food/consumable again"*). New
  `ConsumablePicker` prop **`hideLoggedList`** renders the search only, for hosts that print the
  lines themselves. Default is unchanged, so every other caller keeps its list.
- **Data dependency:** None.

### fix: a per-kg recipe dosed against 1 kg, and the applied card never appeared  —  2026-08-19
🟢 **Record impact: display only on the frontend** (the billing half is in the backend entry).
Three separate faults, all reported off one visit (prod visit 162, patient "rex"):
- **The dose used no weight.** Examination captures "Weight (kg)" at step 2; the recipe applied at
  step 6 never received it, because **a wizard step only gets its own slice of the draft**. The
  server fell back to its 1 kg assumption and billed 0.1 of a Drontal tablet for a dog
  (user: *"its not picking correct value"*). `StepProps.patientWeightKg` now carries this visit's
  weight — the Examination entry first, the patient record second — and Treatment sends it on apply.
- **The applied card never showed.** Two things could apply a recipe — the Treatment step's own
  search and `AppliedProcedurePanel`'s dropdown — but the panel holds its own list and refetched
  only after **its own** mutations. Applying from the search box billed the lines and left the panel
  offering "Apply a procedure recipe…" as if nothing had happened. It now takes a **`refreshKey`**.
- **…and could not show for an auto-applied recipe at all.** The card was gated on the draft's
  `procedures` array, so a recipe auto-applied off a trigger service — the whole point of silent
  auto-apply — was billed with no card, on a draft that had never heard of it. The panel is always
  asked now; it renders null when the visit genuinely has none.
- ⚠️ The assumed-weight fallback (211) is **untouched** — with a real weight now reaching apply, it
  stops being the path most visits take, which is the point. Skipping the line instead was tried on
  2026-08-18 and rejected the same day: *"applied 250 with the drug simply gone"*.
- **Data dependency:** None.

### feat: the procedure card says what it assumed  —  2026-08-19
🟢 **Record impact: display only.**
- A blue banner names any line dosed on an assumed weight: *"No patient weight recorded — dosed at
  1 kg (0.1). Set the weight and re-evaluate to correct it."*
- ⚠️ Shown SEPARATELY from skipped-item warnings because the action differs: a skip needs the line
  adding, an assumption needs a number correcting and a re-evaluate — which the card already offers.


### fix: one card per procedure, with its actions on it  —  2026-08-18
🟢 **Record impact: UI only.**
- ⚠️ **The same procedure rendered TWICE** — a thin draft row with an × at the top, and the full card
  below carrying its stages, warnings, price and its own edit / delete / re-evaluate. The screenshot
  showed "Deworming (Dog)" three times over, with its actions split across two places
  (user, 2026-08-18: *"this ui is confusing… in one card delete edit etc in the same card"*).
- The thin list is now only for procedures with **no application behind them** — a draft entry typed
  before it was applied, which has no card and would otherwise be unreachable. Everything applied
  lives in one card with everything you can do to it.
- The card's delete also treats **404 as already-removed** and reloads, matching the draft list — a
  stale card could otherwise only be dismissed by a button that always failed.


### fix: removing an already-deleted procedure, and a search that would not close  —  2026-08-18
🟢 **Record impact: UI only.**
- ⚠️ **A 404 on remove now clears the row.** The wizard draft keeps its own list of applied
  procedures, so an application deleted elsewhere left a row pointing at nothing: pressing × returned
  *"Procedure application not found"* AND kept the row, so the only way to clear it was a button that
  could never succeed (user, 2026-08-18). Absence IS the requested state — the row is dropped and the
  toast says it was already removed.
- **The inventory search closes on an outside click.** It rendered purely off the query text, so the
  only way to dismiss it was to clear the field — meanwhile it covered the running bill beneath it.
- ⚠️ Uses `mousedown`, matching the option buttons' own `onMouseDown`. A `click` listener would fire
  after an option's handler and race it; the `contains` guard keeps picking an item working.


### change: "Unlock" is now "Unlock workflow"  —  2026-08-18
🟢 **Record impact: label only.**
- Both Unlock buttons (visit header and footer) read **Unlock workflow** (user, 2026-08-18). They set
  the visit back to IN_PROGRESS, which reopens the clinical workflow — steps, procedures and records.
- ⚠️ That is a DIFFERENT act from the bill's own **Reopen bill**, and one word of ambiguity between
  them decides whether a locked record or a frozen bill gets opened. The tooltip now says which is
  which.


### feat: stock history shows the shelf before → after  —  2026-08-18
🟢 **Record impact: display only.**
- Each movement now reads e.g. **-2 Tablets · 48 → 46** (backend 210). The delta alone never answered
  "how much was there when this dose was given" — the question every stock dispute turns on.
- Rows written before 210 show the delta only; the pair is omitted rather than shown as 0, since 0 is
  a real count.


### feat/fix: partner filter, search-first, Outpatient default, reminder jump  —  2026-08-18
🟢 **Record impact: UI only.**
- **Shares & Partners lists only what a partner will take.** It offered *Administration fee* to a
  partner clinic — a fee no partner performs. Eligibility is asked once per distinct CATEGORY, and
  when nothing matches it says so: *"No service on this visit matches any partner's agreed
  categories — nothing to send."* (user, 2026-08-18)
- **The procedure search sits ABOVE the added items.** It sat below a list that grows, so on a visit
  with a few procedures the way to add another was pushed off screen — the control you came for
  should not be the one you scroll to.
- **Treat as defaults to Outpatient.** An unset value rendered BOTH buttons inactive, reading as
  "nothing chosen" on a field that always has an answer. Inpatient is an explicit, pay-gated act and
  is never what silence means.
- **The reminder badge on a client card opens that reminder** — Reminders tab, modal open. ⚠️ If the
  current filter excludes it (an overdue reminder is hidden by "Today & future") the filter widens to
  All rather than opening nothing.


### feat: client profile refreshes when money lands elsewhere  —  2026-08-18
🟢 **Record impact: display only.**
- An open client profile listens for `client.credit.changed` and refetches billing + credit, so a
  portal top-up (or another till) appears without a manual reload (user, 2026-08-18).
- Filtered to THIS client — a busy clinic streams everyone's money.


### refactor: one definition of "a supply", replacing three regexes  —  2026-08-18
🟢 **Record impact: none — same rule, stated once.**
- `isSupplyTask` joins `isVisitFeeTask` in `shared/visitFees.ts`. **The rule, stated once:** a supply
  is never evidence that work happened — it is always drawn by something else (the vial by the
  vaccination, the gloves by the groom, the catheter by the stay). It is still BILLABLE; it is simply
  not proof of an encounter.
- The divergence between three private copies cost three bugs in one day: the undeletable Vet Visit
  chip, the split prompt on a grooming-only visit, and the first approval guard reporting 118 while
  missing 45,864.
- ⚠️ **This deliberately did NOT become a `parent_task_id` column**, which was the plan until the data
  was checked: only **2 of 103** consumable rows on prod carry the `serviceTaskId` link that already
  exists, and only **1 of 5** consumable pickers passes it. A parent column would have been null for
  almost every row while these call sites carried on guessing. The invariant needs no provenance —
  a supply is a supply whoever drew it.


### feat: Confirm & book / Just confirm on a reminder  —  2026-08-18
🟢 **Record impact: UI.**
- The reminder card gains two actions (user, 2026-08-18):
  · **Confirm & book** — records the confirmation and puts the visit on the schedule.
  · **Just confirm** — records that the client is coming, with nothing scheduled yet.
- ⚠️ Neither marks the reminder DONE. "Done" means the deworming happened; confirming means the
  client committed. The reminder stays PENDING and keeps showing up, which is the point — a
  confirmation that quietly closed the reminder would lose the very follow-up it promised.
- **Confirm & book is two calls, deliberately.** Booking can fail (deceased patient, already booked),
  and a failure there must not lose the confirmation the client just gave — so the confirmation lands
  first and the booking failure is reported on its own.
- Confirm & book hides once an appointment exists; Just confirm hides once confirmed.


### feat: open several invoices at once, jump to one from its payment  —  2026-08-18
🟢 **Record impact: UI only.**
- **Multiple invoices expand at once** (user, 2026-08-18). Opening one used to close the last, which
  makes comparing two invoices — the reason you open them side by side — impossible. Each row keeps
  its own fetched document, so two open invoices cannot show each other's lines.
- **A payment's `INV #…` and its receipt number are now links.** Each switches to the matching tab,
  expands that document and scrolls it into view. Landing on the right tab at the wrong scroll
  position leaves you hunting the row you just navigated for.
- ⚠️ The receipt jump matches on the receipt NUMBER, not the id — that is what the payment row
  shows, and therefore what was clicked.
- **Collect** on a client card now lands on **Invoices** rather than the Financials overview — that
  is where the collectable rows are.
- The *Not finalized* wording now says "has no invoice yet", matching the corrected rule.

### fix: client and pet tab strips scrolled vertically  —  2026-08-18
🟢 **Record impact: display only.**
- ⚠️ `overflow-x-auto` alone is not enough: CSS computes the OTHER axis to `auto` when one is set, so
  a one-line tab strip grew a vertical scrollbar (user, 2026-08-18). Both strips now pin
  `overflow-y-hidden`.


### feat: generate-invoice button generates, and every generate confirms  —  2026-08-18
🟢 **Record impact: UI + confirmation dialogs.**
- The footer **Generate invoice** now GENERATES it (user, 2026-08-18). It previously only switched to
  the Bill tab — a button labelled "Generate invoice" that only changes tabs is a button that lies.
- **Confirmations on both generates, each naming the amount:**
  · *Approve this bill for KES X?* — and if the visit records more than the bill, it says by how much
    and turns the dialog red, because approving charges the smaller figure and locks the record.
  · *Generate an invoice for KES X?* — the figure is what the client will be asked to pay.
- ⚠️ **A one-encounter visit is no longer asked to split.** A GROOMING-only visit was offered "split
  clinical and grooming" because its glove lines (category `Consumables`) counted as non-grooming
  work (user, 2026-08-18). A consumable belongs TO the encounter that used it — same fault as the
  vaccination chip. Supplies no longer count as evidence of a second encounter.
- Splitting stays on the Bill tab where its decision tree lives; the footer dialog says so and offers
  that route rather than duplicating the rule.

### fix: settle modal names the pet on other outstanding invoices  —  2026-08-18
🟢 **Record impact: display only.**
- "Other outstanding" rows read **Whiskers · #152 · 05/08/2026** instead of just the visit number.
  Pet first: it is how staff recognise a visit; the number and date are the reference, not the
  identity.


### feat: Rebuild from visit glows when the bill is behind the work  —  2026-08-18
🟢 **Record impact: display only.**
- When `visit.totalCost` exceeds the bill total, **Rebuild from visit** turns amber, glows, and shows
  the gap inline (*· +45,864*), with the reason in its tooltip (user, 2026-08-18).
- A stay billed on day one that has since run a fortnight looks entirely normal until you compare it
  against the visit — so the button that fixes it now says so itself instead of waiting to be found.
- A breathing ring, not a flashing button: the control stays readable while it pulses, and a flashing
  control reads as broken rather than as a prompt.
- ⚠️ Honours `prefers-reduced-motion` — the amber border, the figure and the tooltip carry the whole
  message without the animation.


### fix: Bill & Balance says what is paid, what is due, and why the numbers differ  —  2026-08-18
🟢 **Record impact: display only.**
- **Paid** is now always shown, even at zero. Hiding the row when nothing had been paid left no way
  to tell "nobody has paid" from "this card doesn't say" (user, 2026-08-18).
- **Payment status** names the state outright — *Unpaid* / *Part paid — KES X still due* / *Paid in
  full* — instead of leaving it to be worked out by comparing three numbers.
- ⚠️ **The card now explains its own contradiction.** "This visit" is the BILL total; "client
  outstanding" is built from the visit's TASK totals. On prod visit 151 those read **3,528** and
  **49,517** side by side with no hint why: the bill was raised on day one of a stay that has since
  run 14 days. When the task total exceeds the bill, the card now says by how much and points at
  **Rebuild from visit**.


### fix: a vaccination no longer grows a "Vet Visit" chip you cannot delete  —  2026-08-18
🟢 **Record impact: display + a more honest message.** No data touched.
- ⚠️ **CAUSE: a consumable was being read as clinical work.** A rabies vaccination bills two lines —
  *Rabies vaccination* (category `Vaccination`) and *Rabies Vaccine (Nobivac Rabies)* (category
  **`Consumables`**). `Consumables` matched no module keyword, so it counted as independent clinical
  content and stapled a **Vet Visit — clinical** chip onto a vaccination-only visit (user, 2026-08-18).
- A consumable is **never** clinical work on its own — it is always drawn BY something: the vial and
  syringe belong to the vaccination, the gloves to the grooming. `consumable`/`supply` now sit with
  the other module keywords.
- ⚠️ **And the × on that chip claimed success while doing nothing.** A task-derived chip has no
  encounter row to delete, so it returned on the next reload — the same "says deleted and not
  working" shape reported on 2026-08-04. It now says the services were removed and that the chip
  clears once no such lines remain, instead of reporting a deletion that did not happen.


### fix: care-log entry time now shows what you set  —  2026-08-18
🟢 **Record impact: display + one extra field sent.**
- The entry list reads `recordedAt` instead of `logDate`, and reopening an entry seeds the picker
  from it. `logDate` is a date-only column (see backend 209), so it rendered as 03:00 for every
  entry in Nairobi regardless of what was chosen.
- Falls back to `createdAt` for rows written before the fix, so nothing shows a made-up time.


### feat: deal products click into a purchase order, and posts pick their audience  —  2026-08-18
🟢 **Record impact: UI** (writes covered by backend 208).
- A deal lists its **products**. Click one — or "Order everything in this deal" — and the purchase
  order opens pre-filled with the supplier and the items.
- ⚠️ **The OFFER price travels, not the list price.** Pre-filling at list after advertising a discount
  would quietly bill the buyer a number they did not click on.
- **Who sees this** in the composer: towns/cities/villages first, then countries, then continent.
  Locality leads because it is the level that decides whether a post is useful — a Nairobi delivery
  deal matters in Nairobi and nowhere else.
- Leave a level blank and it reaches everyone there; the composer says which of the two it is doing
  rather than leaving the author guessing.


### feat: Community is built — feed, composer, deals and meet-ups  —  2026-08-17
🟢 **Record impact: UI** (writes covered by the backend 207 entry).
- Replaces the "Not built yet" placeholder with a real feed: **Everything / Articles / Deals /
  Meet-ups**, each post carrying its author (clinic, supplier or practitioner), body, tags and views.
- **Deals** show price, the struck-through was-price and when the offer ends. **Meet-ups** show when
  and where.
- ⚠️ **Promoted posts are labelled "Promoted".** Placement is what a boost buys; rank is earned.
  There is deliberately no way to promote something quietly.
- The Post button is shown to every non-client role rather than hidden behind an entitlement check.
  A clinic without the add-on gets the server's 403, which names the add-on — hiding the button would
  make the thing they can buy invisible.
- Practitioners get a meet-up-only composer that says why, matching the server rule.
- Clients see the feed and no composer: reading is free and always open.


### feat: change a client's profile photo — staff side and portal  —  2026-08-17
🟢 **Record impact: UI.**
- **Client profile (staff):** hover the photo for a Change overlay — upload and it saves straight to
  the record. Put here rather than only inside the edit form, because this is where you are looking
  when you notice the photo is wrong.
- **Client portal → Account & settings:** tap your photo to replace it. Falls back to the initial
  letter when no photo is set.
- ⚠️ The portal upload sets the photo the CLINIC sees too — one person, one face. That is the
  server's behaviour and the UI says so rather than implying the change is private to the portal.
- The new photo shows immediately from local state rather than waiting on a refetch.


### feat: A–Z filter is server-side, and its total is the letter's total  —  2026-08-17
🟢 **Record impact: display and querying only.**
- Picking a letter now **changes the total and the page count** to that letter's count (user,
  2026-08-17). It previously kept showing the clinic-wide total, so the pager offered pages the
  letter did not have.
- ⚠️ It also **matches all clients, not just the 1,000 held in memory.** Filtering the cache silently
  hid every client past the first 1,000 — a clinic with 1,875 would never see the later Fs.
- **On: Both / First name / Surname** picks which name the letter reads, shown once a letter is
  chosen. Both suits not knowing which name a client was filed under; one field suits reading the
  list as a register.
- Server-side only when the letter is the ONLY filter. Combined with a date range or a risk filter it
  stays local, because those run over cached rows and the server cannot reproduce them.
- Changing the letter or its scope resets to page 1 — page 3 of the previous result set means nothing
  in the new one.


### fix: client list showed empty pages past 1,000 records  —  2026-08-17
🟢 **Record impact: none — records were always there, the list stopped showing them.**
- A clinic with 1,875 clients got 19 pages of pagination and **nothing at all from page 11 onward**
  (user, 2026-08-17). DataContext caches the first 1,000 clients while the page count comes from the
  server's true total, so `filtered.slice(1000, 1100)` sliced past the end of a 1,000-row array.
- ⚠️ The count was honest and the server was fine. The list was paginating a local array against a
  remote total — the two only agree for the first ten pages.
- Pages beyond the cache are now fetched from the server as you reach them, with a loading state.
- Only when the list is UNFILTERED. Every filter here runs client-side over cached rows, so with one
  active the server's ordering and total no longer describe what is on screen and paging stays local.

### fix: duplicate modal left the sidebar undimmed  —  2026-08-17
🟢 **Record impact: display only.**
- The modal and the sidebar were both `z-100`, so the backdrop stopped at the sidebar edge. Now
  `z-150` — above the sidebar, and deliberately **below** the shared confirm dialog at `z-200`, which
  this modal raises for every delete. Covering that would make the confirm button unclickable.


### feat: duplicate cleanup — per-record delete, match criteria, and what was skipped  —  2026-08-17
🟢 **Record impact: UI only** (deletion itself is unchanged and still archives anything with history).
- **Delete one record** from a group without touching the rest. The bulk path deletes everything
  ticked across every group, which is the wrong tool when a single row is wrong.
- **Match on: phone / email** toggles, so a clinic that knowingly puts one number against a
  household or a company can switch phone matching OFF rather than remember to ignore those groups
  every time (user, 2026-08-17).
- ⚠️ Toggling a criterion **re-scans and clears the selection**. Filtering the list on screen would
  have left Delete carrying records the user could no longer see.
- **"Ignored as placeholders"** names the filler values that were deliberately not grouped, with how
  many records carry each. Silently dropping them would look like the scan had missed something.


### change: client cards show a balance figure, not the word "Settled"  —  2026-08-17
🟢 **Record impact: display only.**
- A zero balance now reads **KES 0.00** instead of *Settled* (user, 2026-08-17). The row is a money
  row either way, and a figure states the balance rather than asserting a status the card cannot
  prove. Outstanding amounts now carry 2 decimals too, so the two states line up.


### feat: three ways to fill a catalogue, in the places you'd look  —  2026-08-15
🟢 **Record impact: UI only** (the writes behind the buttons are covered by the backend entries).
- **Products page** now carries **Upload** and **Copy** beside Add Item. Building a catalogue is one
  job with three routes — one at a time, a spreadsheet, or a supplier's list — and they belong
  together rather than scattered across the app.
- **Copy** asks which supplier, then **which products** — a tick list, not all-or-nothing. Items the
  clinic already stocks are shown but locked, labelled *Already stocked*, and matched the same way
  the server matches (SKU then name) so the label and what the copy skips cannot disagree.
  Everything not already stocked is pre-selected, so "take the lot" stays one click.
- Search runs on the SERVER, so a supplier with thousands of products is reachable; when the list is
  longer than one page it says *Showing 300 of N* rather than looking complete.
- The confirmation names the number being copied and what will happen: no stock, no selling price,
  nothing ordered.
- **Supplier hub → supplier → Catalog** gains **Upload** for suppliers the clinic created itself, so
  a supplier who isn't on VetHub can still have their price list loaded and ordered from.
  ⚠️ Hidden for suppliers with their own VetHub account — that catalogue is theirs to publish, and
  the server rejects it regardless of what the UI shows.
- Column names are matched loosely (`price`/`unit price`/`cost`, `product`/`item`/`name`, …) so a
  real supplier price list works without being reformatted into a template first.

### feat: Community in the sidebar, above Clinic Management  —  2026-08-15
- Nav entry added where you asked, with the route, the `PERSIST_VIEWS` registration (so a refresh
  lands back on it) and a page behind it.
- ⚠️ **The page says plainly that Community is NOT BUILT.** A nav item that dead-ends looks exactly
  like a broken one — the board records a supplier page reported "done" on a passing API test that
  was unreachable through three separate layers. It states the agreed model instead: ranking earned
  not bought, free for clients and farm owners, universal read with writes gated by subscription,
  advertising separate and labelled.
- ⚠️ **No plan gate on the route, deliberately.** Read access is universal; the subscription gates
  writes. Gating the route would take the space away from a clinic whose plan lapsed — the exact
  failure `reference_gate_writes_not_reads` exists to prevent.
- **Record impact:** 🟢 None — a nav entry and a static page. No schema, no endpoints.

### feat: the Supplier hub opens on YOUR suppliers  —  2026-08-15
- **My suppliers · Directory** toggle. A clinic now lands on its own list — bought from, stocked a
  product from, or saved (backend 205) — instead of every supplier on the platform.
- ⚠️ **The directory is one tap away, and the empty state points at it.** Prod has almost no links
  yet, so a hub that only showed "mine" with no way out would read as broken on day one. Empty now
  explains how a supplier joins the list and offers **Browse the directory**.
- **Admins still default to the directory** — they are looking at the platform, not running a clinic.
- ⚠️ **"Mine" is never cached.** The 30-minute API cache and the localStorage copy are directory-only:
  the scoped list is per-clinic and changes the moment a supplier is saved, and the cache key has no
  clinic in it — caching it would show a stale list right after the action meant to change it.
- `suppliersAPI` gains `save()` / `unsave()` for the directory to feed the hub.
- **Record impact:** 🟢 None — read scoping plus link rows.
- **Not done:** the save/unsave buttons on directory cards. The API and endpoints exist; the cards
  don't call them yet, so the only way onto the list today is buying or stocking.

### feat: paste your old client list and Import cleans it up  —  2026-08-15
- **What changed:** Import only accepted a CSV or Excel **file** whose columns already matched the
  template. A clinic coming off an old system has no such file — they have a block they can copy out
  of an admin screen, a JSON export, or a spreadsheet where the whole name sits in one column. Import
  now has a second source, **Paste data**, that takes any of those, works out which column is which,
  cleans the values into template shape, and shows the result in an **editable** table.
- **What the cleaner repairs** (`utils/import/clean.ts`), each one reported rather than applied
  silently: HTML entities decoded (twice — these dumps are commonly double-encoded) and tags
  stripped; `MRS.Jane Ng&#039;ang&#039;a` split into title / first / middle / surname with the title
  implying a gender; SHOUTED and lowercased names re-cased without flattening acronyms (`G4S`, `LTD`,
  `McBorrough`); phones normalised to E.164 against a chosen country; placeholder names
  (`client client`, `xxxx`) and placeholder phones (`07`, `0700000000`, a bare row id) rejected with a
  reason; a typo'd email repaired (`@yahoocom` → `@yahoo.com`); and the email that legacy systems
  routinely leave sitting in the **address** column recovered into the email column.
- **Column matching** (`utils/import/match.ts`) reads header names first, then falls back to sniffing
  what each column actually *contains* — which is what makes a headerless dump usable. Its guess is
  shown as an editable source → template list with a live sample value, so a wrong guess is one
  dropdown to fix, not a re-export.
- **The preview table is now editable for both sources** — file upload included. A single bad phone
  number used to send the user back to Excel and round the whole loop again; now the cell is an
  input, the valid count updates as it is typed, and rows can be deleted outright. There is also a
  *show only the rows needing attention* filter, and **Cleaned CSV** / **Review list** downloads.
- ⚠️ Editing a cell does **not** re-run the cleaner — remapping regenerates rows from source and
  would discard the user's corrections. Changing the mapping or the country deliberately does.
- ⚠️ Only Kenya gets strict phone rules (9 digits, mobile prefix, placeholder detection), because
  that is where the placeholder rows live. Every other country takes a loose 8–15 digit check: a
  wrong strict rule rejects real numbers, which is worse than admitting a doubtful one the user can
  see and edit.
- ⚠️ Nothing here bypasses validation. Cleaned rows go through the same `validateRows` gate and the
  same `POST /imports/:entity` endpoint as an uploaded file, and rows still showing errors are left
  behind, not imported.
- **Record impact:** 🟡 Medium — it is an import; it creates rows in bulk. Unchanged from the
  existing file path.
- **Data dependency:** None — no new columns; output is the existing template shape.
- **Rollback:** revert the commit and rebuild. The file-upload path is untouched by a revert.

### feat: the Treatment step is tabbed  —  2026-08-14
- **What changed:** Vaccinations, Medications & items, Procedures and Plan were four stacked cards
  in one long column, so recording a vaccine meant scrolling past a drug form and a procedure
  search that had nothing to do with it (user: *"i find this difficult … put procedure n medication
  as tabs"*). They are separate acts on the same visit, and now sit on separate tabs.
- ⚠️ Tabs sit **on top of** the workflow template's `show()` filter, never instead of it: a tab is
  offered only when its section would have rendered anyway, and the bar hides entirely below two
  tabs. A vaccination visit opens on Vaccinations.
- ⚠️ The stale-tab correction runs in an **effect**, not during render — the sections are built
  inside an IIFE, where a render-phase `setState` loop is easy to introduce and easy to miss.
- **Record impact:** 🟢 None — layout.
- **Next (not built):** editing an applied procedure's components in place (`updateApplication` /
  `materializeItem` already exist server-side), and confirming procedure-generated vaccination
  records reach the reports.

### feat: what the stay has cost so far, where you can see it  —  2026-08-13
- **Inpatient chart** now carries a running total in the header, top-right: **stay + food & items**,
  with the split spelled out. Until now the per-day line showed "stay X + items Y" for the day you
  happened to be looking at, and the rail's accrual covered the **stay alone** — so the one figure
  staff actually want, *what this admission has cost*, existed nowhere (user, 2026-08-13).
- **Boarding's "Charges so far"** counted nights + food and **left items out**, so drugs and
  consumables logged against a stay were invisible in the number quoted at the desk. They are in it
  now.
- ⚠️ Both use the **nights** rule, not calendar days — the same basis the day rows and the bill
  use, so the header can never disagree with the lines beneath it.
- **Record impact:** 🟢 None — display of figures already stored.

### fix: a patient's balance counted debts that were already settled  —  2026-08-13
- **What changed:** "Balance on this patient" summed raw `outstanding` across **every** visit,
  settled ones included — so a visit whose settlements fall short of its face value (a collect-time
  discount, a write-off, or a split invoice covering only part of the bill) kept contributing its
  gap forever. The card read **KES 33,800** directly above its own sub-label **"Nothing
  outstanding"**, with all three invoices marked PAID (user: *"where is 33k bal coming from"*).
- Settled visits are now excluded, so the number and the label are computed from the same question.
  Same rule the clients list adopted: **a gap on a settled visit is a discount, not a debt.**
- Fixed at **both** call sites — the pet profile's strip and `AccountStatCards` had the identical
  line, which is how it survived the earlier clients-list fix.
- **Record impact:** 🟢 None — display. Nothing owed changed; the figure was wrong, not the data.

### feat: credit is spent by default, and says so out loud  —  2026-08-13
- **Credit is now applied by default** wherever money is collected — the visit settle modal and the
  client collect bar — as soon as a balance is known (user, 2026-08-13). It is the client's own
  money already in the clinic's hands; asking for cash while holding it is how the balance grew in
  the first place. Staff can still switch it off for a client deliberately holding credit back.
- **It is stated boldly, not implied by a toggle's tint:** *"Deducting KES 1,200 from credit —
  collect KES 800 in cash"*.
- **When credit falls short**, an amber panel names the gap — *"Credit does not cover this bill:
  KES 1,200 on account against KES 2,000 owed, KES 800 still to collect"* — and when it covers
  everything, a green one says what stays on account. Both are **informational, never blocking**:
  read it and carry on.
- **Record impact:** 🔵 Low — changes the DEFAULT funding of a collection. It can only reduce cash
  asked for; the server still caps credit at what is owed.

### fix: a VOIDED invoice was quoting the amount owed  —  2026-08-13
- **What changed:** the Invoices row displayed **KES 2,300** next to a chip naming
  **INV-2026-000027**, whose own document totals **22,367** — one row quoting two different
  invoices (user: *"2,300.00 not matching"*). Prod visit **#159** carries a voided INV-…026 for
  2,300 and a live INV-…027 for 22,367.
- **Cause:** `docByVisit` kept the LAST document it saw per visit and **filtered nothing**, so the
  voided one overwrote the live one. The chip beside it comes from `getClientBilling`, which does
  exclude VOID — hence the contradiction on a single line.
- Voided documents are now skipped outright, and a **split** bill's live invoices are **summed**
  (`docTotalByVisit`) rather than one half being quoted as the whole visit — the same class of error.
- **Record impact:** 🟢 None — display. No money moved; the figure shown was wrong, not the data.

### fix: the collect bar says what it will do  —  2026-08-13
- **"Collect as one payment"** named a mechanism, not the act, and read identically whether one
  invoice or six were ticked (user: *"make it easy for user to understand"*). The button now states
  the amount and the count — *"Collect KES 22,367 · 3 invoices"* — and says **"Tick an invoice to
  collect"** when nothing is selected, instead of sitting there disabled without explanation.
- A one-line caption under the bar explains the thing that was never said: several invoices ticked
  together become **ONE payment, reversible as a unit** — void it and all of them return to unpaid.
- **Record impact:** 🟢 None — labels.

### feat: shared-library procedures are marked, and read-only on purpose  —  2026-08-13
- **What changed:** the 12 global recipes seeded to prod rendered **identically to a clinic's own**,
  so the only way to discover one was shared was to try editing it and get *"Procedure template not
  found"* — which reads as a bug, not a rule.
  - A **GLOBAL** badge sits beside the name.
  - Edit / Delete are **replaced** by a "View only" chip rather than shown and refused, and the
    Active toggle is disabled with the reason in its tooltip.
  - The editor opens for reading with a banner explaining why, and `save()` refuses early with a
    sentence instead of letting the server answer 404.
- The banner says the useful half too: a global **can** still be applied to a visit, and its drugs
  resolve against **your own** stock, with anything you do not carry skipped and a reason given.
- **Why read-only:** every mutation scopes to `{ id, clinicId }`, which can never match a global's
  NULL clinic. That guard needs no code — but the UI must not offer an action the server will
  reject.
- **Record impact:** 🟢 None — display and a client-side guard. The server was already safe.
- **Data dependency:** `isGlobal` on the template payload (backend, same release).

### feat: Back returns to the client tab you were on  —  2026-08-13
- **What changed:** opening a visit from a client's **Financials** tab and pressing Back dropped you
  on **Overview**, so you had to find your way back to what you were working in (user, 2026-08-13).
  The client profile now reports its open tab up, and the navigation entry remembers it — Back
  replays the tab exactly as scroll position already replayed.
- Built on plumbing that already existed: nav entries have always carried `{view, params}`, and
  `initialTab` was already an accepted param. The only missing piece was writing the tab down on
  the way out.
- ⚠️ `rememberNavParams` deliberately does **not** touch `window.history` — this annotates the page
  you are standing on, it is not a navigation. Pushing or replacing there would desync the browser
  stack from `navStack`, which is the very thing `goBackInFlight` exists to keep straight.
- ⚠️ It no-ops when nothing changed, so a component calling it on every render cannot loop.
- **Record impact:** 🟢 None — navigation state.

### fix: patient header uses its empty space; settle modal fits a screen  —  2026-08-13
**Patient header** (user: *"arrange well, use this space"*)
- The money column was pinned by `xl:items-start`, so its `justify-between` had nothing to
  distribute across and the card's extra height — driven by the taller identity column — fell out as
  a **dead band** under the last-payment line. It now stretches, so that line sits at the bottom
  where it was meant to.
- The freed middle carries an **at-a-glance row**: health alerts, vaccines due, and the next
  appointment. None of these were readable from the header before — the alerts existed only as a
  COUNT beside the patient's name, so you had to go hunting for what the alert actually was. The
  vaccine and appointment chips are buttons into their tabs.
- Calm state is explicit: "No alerts" rather than an empty space that could mean either.

**Settle modal** (user: *"this is long, make it wide"*)
- `max-w-sm` → `max-w-3xl`, capped at `max-h-[92vh]` with a scrolling body, so Confirm can never be
  pushed off a laptop screen — it had grown past one as the reference, payer and credit rows landed.
- **"Settle into" is a horizontal grid** of wallets (1 / 2 / 3 up by width) instead of a tall stack,
  which was the single tallest thing in the dialog.
- **Record impact:** 🟢 None — layout only.

### feat: record who paid, and make the picker fit  —  2026-08-13
- **WHO paid is now captured** beside the transaction's reference — the phone number an M-Pesa came
  from, the account a transfer was debited from, the account a cheque is drawn on (user,
  2026-08-13). Labelled per channel, and stored on `transactions.metadata.payer`.
- Kept **separate from the reference** on purpose: one identifies the TRANSACTION, the other the
  PAYER. A client rings quoting whichever they have to hand, so both must be searchable — a single
  merged box would make that impossible.
- **The top-up modal got wider and shorter** (user: *"increase width reduce height"*): `max-w-sm` →
  `max-w-2xl`, channel groups laid out two-up instead of stacked, and reference + payer side by
  side. The body scrolls inside a `max-h-[92vh]` shell so the confirm button can never be pushed
  off a laptop screen.
- **Record impact:** 🔵 Low — one more optional Json field on the transaction. No schema change.
- **Data dependency:** backend accepting `payer` on collect + advance (same release).

### feat: pick how the money arrived — Pochi, Till, Paybill, cheque, deposit  —  2026-08-13
- **What changed:** a shared **`PaymentChannelPicker`** replaces the four flat method buttons
  (M-Pesa / Cash / Bank / Card) and the vague *"M-Pesa code, slip no."* box. You now pick the actual
  channel — **Send Money · Pochi la Biashara · Paybill · Till**, or **Bank transfer · Cash deposit ·
  Bank paybill · Cheque** — and the reference field is **labelled by that channel**, so staff are
  told what to type: a cheque number is not an M-Pesa code (user, 2026-08-13).
- Cash shows **no** reference field at all, rather than an unanswerable optional box.
- One definition in `components/clinic/shared/paymentChannels.ts` drives every money screen, so the
  top-up modal and the settle modal can't drift apart on what a payment reference means.
- **The settle modal derives its channel from the wallet** — money landing in a Pochi wallet arrived
  by Pochi — so a cashier is never asked to restate what the wallet choice already said.
- **Record impact:** 🔵 Low — writes `metadata.channel` on the transaction. Nothing existing changes.
- **Data dependency:** backend accepting `channel` on collect + advance (same release). Older API
  ignores it, so the picker degrades to recording the method alone.
- ⚠️ The channel never replaces the METHOD: the enum is what the ledger, the drawer and every money
  report group on. The channel is the detail underneath it.

### feat: bank wallets are real destinations  —  2026-08-13
- **What changed:** the Add-wallet picker gains **Real — Bank** beside Virtual and Real — Mpesa.
  `BANK` and `BANK_PAYBILL` were already in the schema and the form, flagged `realSupported: false`;
  they are now offered, with their own rail step and fields (bank name + account number, and for a
  bank paybill the account number clients quote).
- **⚠️ Real money, manual confirmation — and the UI says so.** Researched before building: a bank
  paybill (KCB **522522**, Equity **247247**, Co-op **400200**, NCBA **880100**) is the **bank's**
  shortcode, not the clinic's. Safaricom's Daraja can only call back an app that owns its shortcode,
  so a bank rail **cannot auto-confirm**. `autoConfirms` now sits beside `realSupported` in the meta
  because those are different properties, and conflating them is how a clinic comes to believe its
  bank balance is live. Each bank rail carries a note saying to record the payment when it clears.
- Daraja credential fields are deliberately **not** shown for bank rails — there is no shortcode of
  ours to authenticate.
- ⚠️ The bank's own shortcode is shown as a hint, not captured: `handleSaveWallet` encodes this rail
  as `bank|account`, so a third input would be typed and silently dropped on save.
- **Record impact:** 🟢 None — no schema change; the enum values already existed.
- **Next (not built):** automatic confirmation needs each bank's own feed — KCB Buni instant payment
  notifications, Equity Jenga alerts, NCBA APIs — one integration per bank, not one per clinic.

### fix: a split bill explains its own gap  —  2026-08-13
- **What changed:** after a CLINICAL invoice is issued the bill stays APPROVED so the stay or
  grooming can be invoiced separately (170) — but the footer read **"Bill approved · awaiting
  invoice · KES 23,167"** with a Generate-invoice button, directly beneath a live **INV-…027 for
  22,367**. Three numbers on one screen and nothing explaining the gap (user: *"a bit confusing"*,
  *"i already generated invoice"*). Prod visit **#159**: clinical 22,367 invoiced, **800 of grooming
  still on no document**.
- The stage line now names what is actually left — *"clinical invoiced · KES 800 not yet on a
  document"* — instead of claiming the whole bill is awaiting one.
- **Record impact:** 🟢 None — a label.
- ⚠️ **Nearly shipped a white screen doing this.** The label is a render-time IIFE and I first put
  it ABOVE `visitInvoices`, referencing a `const` declared further down — a temporal dead zone that
  throws on every render. `tsc` did not flag it inside the nested arrow function, exactly like the
  hooks-order class this file has been bitten by twice. It now sits below the declaration.

### fix: "receive payment" means one thing  —  2026-08-13
- **What changed:** the credit card's **"Click to top up"** is now **"Receive payment"** (user,
  2026-08-13). Top-up is wallet language for what is, in a clinic, simply taking money from a
  client before there is a bill.
- ⚠️ That rename collided with an existing **"Receive Payment"** quick action which opens the
  INVOICES tab to collect against bills — a different act entirely. Two identical labels doing
  different things is worse than either name, so the collector is now **"Collect on invoices"** and
  every entry point to the advance flow — quick action, New-transaction menu, the Financials bar
  button, the modal title and its submit — says **Receive payment**. One action, one name.
- **Record impact:** 🟢 None — labels.

### feat: cheques and payment references in the settle modal  —  2026-08-13
- **Cheque is a payment option.** It sits beside Cash as off-wallet, labelled **"Clears later"**,
  and records as its own method rather than as cash (which inflates the drawer) or a bank transfer
  (which claims money the bank does not hold yet).
- **A payment reference field.** Cheque no. / M-Pesa code / bank slip / card auth, with a
  method-aware label and placeholder. Hidden for cash across a counter, which has no reference.
  Marked *Recommended* for a cheque — a cheque with no number cannot be chased when it bounces —
  but **never enforced**: a clinic mid-transaction must not be blocked by a field.
- Entering a reference routes the settle through the account collect endpoint, because that is the
  only path that can store one. Without that the number would be typed and silently dropped.
- **Record impact:** 🔵 Low — writes `metadata.reference` on the transaction, and `CHEQUE` as the
  method where chosen.
- **Data dependency:** backend migration **201** (`CHEQUE` enum value) must be live first, or a
  cheque settle fails on an invalid enum.
- ⚠️ The client Invoices bar has had a REF field for a while; the visit settle modal — where most
  money is actually taken — had none, so a cheque was banked with nothing identifying it.

### fix: one client's balance, shown once  —  2026-08-13
- **What changed:** the Financials sub-tab header reprinted **Payment account** and **Outstanding**
  directly beneath the Credit Available and Current Balance stat cards, which themselves sit beneath
  the profile header's Available Credit and Outstanding Balance — **the same two figures three times
  on one screen** (user: *"this is a repetition"*). The third copy is gone.
- **+ Record advance** stays: the action was the only thing unique to that row.
- **Record impact:** 🟢 None — display.

### fix: paying part of a bill you have the credit to clear  —  2026-08-13
- **What changed:** applying credit AND typing a part amount sent both at full size. A client with
  **3,600 credit paying 500 of an 800 bill** sent `useCredit: 800` *and* `amountTendered: 500` —
  1,300 against an 800 bill. The server capped the credit at what was owed, took the 500 cash on
  top, and handed it straight back as credit: **the client paid cash to gain credit** (prod #158,
  found by the user).
- **Amount paid now governs.** It is what is being settled right now; credit funds it first and cash
  covers only the remainder. Paying 500 of 800 with credit available draws **500 of credit, collects
  nothing**, and leaves 300 outstanding — the rest of the credit stays on the account.
- Settling part of a bill you *could* clear from credit is a legitimate choice, not a mistake to
  correct — the owner may be holding that credit for something else. The UI no longer overrides it.
- The credit chip and the outstanding note both mirror the same rule, so the line that promises
  "applying X" can never disagree with what the payment applies.
- **Record impact:** 🔵 Low — changes what a credit-funded part payment sends. It can only ever
  reduce what is drawn and collected, never increase it.
- **Data dependency:** backend accepting a collect on an approved-but-unfinalized visit (same
  release) — without it this scenario 400s before any of the above matters.

### chore: hero tablet commented out, copy spread into the space  —  2026-08-12
- **What changed:** the parallax tablet device on the landing hero is commented out at the user's
  request. The hero now runs on the photo, headline and CTA alone.
- Commented, not deleted, and it sits next to the already-parked floating vet card. The
  `tabletImg` import stays — the devices section further down still renders it — and `deviceY`
  stays with a note, since uncommenting either block needs it.
- **The hero copy now uses the width the device freed.** `max-w-[15ch]` and the smaller type
  existed to keep the headline clear of the tablet, so with it gone the copy sat in the left third
  of an empty hero broken across four short lines. The headline runs to ~24ch and scales up through
  `lg`/`xl`; the sub-copy widens to `max-w-2xl` at a larger size.
- Deliberately **not** stretched to the full 1280px container: past roughly 25ch a display headline
  stops scanning in one glance, and body copy stays under ~65ch for the same reason.
- **Verified in a real browser** at 1280 / 1440 / 1920: the headline resolves to two lines
  ("The operating system for" / "veterinary practice.") and the sub-copy to one. At 390px
  `doc=390 win=390` — no horizontal overflow.
- **Record impact:** 🟢 None — marketing page markup.

### fix: the client card's "Collect" shows what is actually owed  —  2026-08-12
- **What changed:** the card computed its own outstanding by adding up `totalCost` for every unpaid
  visit (`ClientsView.tsx`), subtracting nothing — so **"COLLECT KES 6,017.50"** sat on prod client
  #110 who owed 3,500. It now uses the server's `outstandingBalance`, which nets settlements per
  visit exactly as the client's Financials page does.
- The old sum survives ONLY as a fallback when the field is absent (an older API). It is wrong, but
  it is what shipped, and a card claiming nothing is owed would be worse than one overstating.
- **Record impact:** 🟢 None — display.
- **Data dependency:** backend `outstandingBalance` netting settlements (same release).

### fix: the workflow strip stops ticking INVOICE when there is no invoice  —  2026-08-12
- **What changed:** the Finalize → Bill → Invoice → Settle strip ticked **every** step once
  `isPaid` was true, so a visit that reached PAID without any invoice ever being generated showed
  **✓ INVOICE** above a Bill & Invoice tab with nothing in it — because there genuinely was no
  document (prod #157 and #94). Step 3 now asks the only question that matters: does a live
  invoice exist? It reads `visitInvoices`, already loaded for the Invoice tab, so it costs nothing.
- **Why:** the strip is what staff use to decide what to do next. A tick that means "paid" dressed
  as a tick that means "invoiced" sends them looking for a document that was never created.
- **Record impact:** 🟢 None — display.
- **Data dependency:** none. Pairs with backend invoice-at-approval (same release), after which new
  bills have the document the tick claims.

### fix: ask for credit by the visit's clinic  —  2026-08-12
- **What changed:** `clientsAPI.credit()` takes an optional `clinicId`, and the settle modal passes
  **the visit's own clinic**. Without it the server falls back to the first clinic in the active
  selection, which on a multi-clinic scope need not be the clinic holding the money — so the modal
  could offer a credit balance that cannot be applied to the bill in front of you.
- **Why:** found while fixing the client Financials page, which had the same `clinicIds[0]`
  assumption and showed KES 0.00 for a client the list said owed 6,017.50.
- **Record impact:** 🟢 None — a query parameter on a read.
- **Data dependency:** backend `GET /clients/:id/credit?clinicId=` (same release). Omitting it
  keeps the old behaviour, so the call is safe against an older API.

### fix: the money screens stop contradicting themselves  —  2026-08-12
From a live prod session the user could not reconcile. Four separate things, one theme: the screen
knew the answer and did not say it.
- **The amount box kept its last value.** Opening the settle modal reset the payment method, the
  discount and the client discount — but not **Amount paid**. Prod visit #157: 1,500 collected on
  an 1,800 bill, then the modal reopened on the 300 balance still holding `1500`, and 1,500 was
  tendered again. It now clears on every open, so blank always means *the balance you are looking
  at*.
- **Nothing said where the extra went.** The success panel read "PAYMENT POSTED 1,500 · OUTSTANDING
  AFTER 0" while 1,200 quietly became client credit. It now names it — amount, whose account, and
  that it can settle their next bill. Credit **spent** is called out too, so the drawer and the
  receipt can't look like they disagree.
- **Credit is offered before cash is.** The settle modal shows the client's credit balance and a
  tap applies it, routing through the account collect endpoint (the only path that can spend it).
  Previously credit was invisible at the one moment it mattered, so it grew instead of being used.
- **The reconciliation slip stopped arguing with itself.** Prod visit #94 — paid in full, server
  returning `settled: true, balance: 0` — printed **"BALANCE OUTSTANDING"** over a KES 0 balance
  and promised "a receipt is issued once the balance reaches zero". A third state now exists:
  paid, receipt not due yet, because a **pay-first** visit settles a quote and its receipt waits
  for finalize. It says that instead.
- **Record impact:** 🔵 Low — display and defaults, plus one real behaviour change: applying credit
  now takes the collect path, so credit is actually spent. Nothing changes what a bill totals.
- **Data dependency:** backend `creditAdded` / `creditUsed` on the collect response (same release).
  Both have client-side fallbacks, so the UI is honest against an older API.
- ⚠️ The credit toggle caps at the bill total — the server caps it again. Credit can never be
  applied beyond what is owed, or it would bank straight back as credit.

### fix: a surcharge is a bill line, not a groomable service  —  2026-08-11
- **What changed:** an **After-hours surcharge** rendered as a full grooming SERVICE DETAILS card —
  difficulty slider, "steps taken", before/after photo strips, its own consumables picker — beside
  the real service on a grooming visit (user: *"no After-hours surcharge, it should just appear in
  billing"*).
  - Visit-level fee lines (after-hours / walk-in surcharge, house-call call-out and travel) now
    carry their own category, `VISIT_FEE_CATEGORY = 'Fees & Surcharges'`, instead of borrowing the
    encounter's. A synthetic category, like the existing `Grooming Discount` / `Procedure
    Adjustment` lines — no catalog row.
  - `isVisitFeeTask` in `components/clinic/shared/visitFees.ts` is now the single definition of
    "this is a fee, not clinical work"; `useVisitWizard` uses it instead of its own copy of the
    name regex.
- **Why:** the fee borrowed `Grooming` so the wizard would stop stapling a "Vet Visit — clinical"
  chip onto boarding visits (2026-08-02). That fixed one mis-read by causing another: the backend
  auto-creates a module record for every task in a module category.
- **Record impact:** 🟢 None — billing is untouched. The task, its price and its bill line are
  exactly as before; only the heading they group under changes.
- **Data dependency:** none. Category is a free string on `appointment_tasks`.
- ⚠️ The name test inside `isVisitFeeTask` exists **only** for visits created before the category
  did. It is safe because these names are generated by the app — do not extend it to
  clinic-entered catalog names (see the vaccine-name trap on the session board).

### fix: the money document told the truth about a part-paid visit  —  2026-08-07
- **What changed:** the receipt printed **"SETTLED IN FULL"** over an unpaid balance — prod visit
  #142 itemised seven lines totalling 5,017.50 under a 2,517.50 receipt reading balance 0.
  `isReceipt` was `kind` + the presence of a receipt row and never consulted `data.settled`.
  - `isReceipt` now requires `settled`, so a part-paid visit renders the reconciliation slip.
  - The banner names the issued receipt and distinguishes a **reversed payment** from **charges
    added after settlement**; the old copy blamed a reversal for both, which is simply wrong.
  - Every payment shows the receipt it produced, and a **"Still to pay"** row closes the list
    instead of it stopping silently after money received.
  - The settle modal collects the **outstanding balance**, not the bill's face value, and itemises
    bill total / already paid / balance due.
- **Why:** two numbers on one screen disagreed — the bottom bar read 5,017.50 while the settle
  modal offered 2,517.50 "paying in full".
- **Record impact:** 🔵 Low — display, plus the amount the settle modal proposes.
- **Data dependency:** backend `kind`/`settled` fix, `receipt.amount`, and per-payment
  `receiptNumber` (migration 193). All live on staging and prod.
- ⚠️ `isReceipt` keeps `data.settled` in the condition even though the server now sets `kind`
  correctly — the document stays honest against an older API.

### feat: pay first, fill the record later — the app now says so and takes you there  —  2026-08-07
- **What changed:** after a payment on a visit that is still open, the confirmation says
  **"Paid · record still open"** and offers a navigating action. On an **EMERGENCY** visit that is
  an explicit yes/no — **"🚨 Yes, open triage"** / **"No, go to the workflow"**. Otherwise it is
  **"Fill the report now"**. The dismiss button is now "Later", not "Done".
- **Why:** vet ask — *"sometimes you're in a rush and you just want to bill and come back to the
  notes later"*. **This already worked and nobody could tell.** `assertRecordEditable` exempts a
  PREPAID visit still SCHEDULED/IN_PROGRESS, so taking money never locked the record — but nothing
  said so and nothing took you back, so it read as impossible.
- **Record impact:** 🟢 None — messaging and navigation only. No change to when a record locks.
- ⚠️ The "still open" condition **mirrors the server's `prepaidStillOpen` exactly**. Promising
  "still open" on a visit the server has locked would be worse than saying nothing — the user
  would write notes into a form whose save 400s.
- ⚠️ Triage is reachable: the tab renders for `isEmergency`, so the yes/no branch only shows where
  the destination actually exists.

### fix: a money event in the Journey opened Records, not Bill & Invoice  —  2026-08-07
- **What changed:** `journeyNavigate` sends billing events to the `billing` tab + `bill` sub-tab.
- **Why:** clicking "Payment received" in the journey landed on the clinical write-up. Same defect
  the rail's "Bill & Invoice ›" link had — a money affordance pointing at Records.
- **Record impact:** 🟢 None — navigation only.

### chore: breed reference constant synced to migration 182 (NOT user-visible)  —  2026-08-07
- **What changed:** `BREEDS` in `constants.tsx` regenerated from migration 182 — Dog 221, Cat 78.
- **Record impact:** 🟢 None.
- ⚠️ Still **dead code** — `BREEDS` is imported by no file and tree-shakes out of the bundle. The
  picker reads `useReferenceData()` → `GET /breeds`. Kept in step with the DB only so it does not
  become a lie; **the user-visible change is backend migration 182**.
- **Data dependency:** backend migration **182**.

### chore: expanded Dog/Cat breed reference list (NOT user-visible)  —  2026-08-06
- **What changed:** `BREEDS` in `constants.tsx` grown to match backend migration 181 (Dog 48, Cat 34),
  including **Kenyan Shepherd Dog (KSD)** and the Kenyan **Sokoke** cat.
- **Why:** vet feedback 2026-08-06.
- **Record impact:** 🟢 None.
- ⚠️ **CORRECTION to this entry's first wording: the constant is not a fallback, it is DEAD CODE.**
  `BREEDS` is imported by no file, so the bundler tree-shakes it out — confirmed by grepping the
  served prod bundle for "Kenyan Shepherd Dog" and getting **0**. The picker reads
  `useReferenceData()` → `GET /breeds`, whose only fallback is the literal `['Mixed Breed']` in
  `RegisterPetView`. **The user-visible change is backend migration 181, and that is live.** This
  edit is documentation only; it is kept in step with 181 so the list does not become a lie.
- **Data dependency:** backend migration **181**.

### feat: late-fee settings, inpatient stay notes + row deletes, billing/workflow navigation  —  2026-08-06
- **What changed:** four things asked for in one pass.
  1. **Late Collection** card in Clinic Management ⇒ Billables, beside the daily rates: grace
     minutes, per-hour or flat, amount — with a worked-example row (30m / 1h15 / 3h20 late).
  2. **Inpatient** gained whole-stay notes sharing ONE card with the notes-format toggle (mirroring
     the boarding stay page), and delete buttons on vitals rows, daily-sheet entries and day
     consumables.
  3. **Go to billing** on all six record pages — surgery, lab, imaging, grooming, boarding,
     inpatient.
  4. Opening a visit from a **patient profile or client details** now lands on the visit
     **workflow** instead of the read-only detail sheet.
- **Why:** the late-fee policy had been enforced server-side since migration 190 but was only
  settable by SQL. Inpatient had `admissionNotes`/`dischargeNotes` — both moment-in-time — so
  anything true of the whole stay landed on whichever day was open. Billing was always one extra
  click from a record page. And a visit opened from a patient is nearly always opened to *do*
  something with it.
- **Record impact:** 🔵 Low — the late-fee card writes three clinic columns; stay notes write one
  new nullable column. The deletes are 🔴 on the row they target, which is the point.
- **Data dependency:** backend migration **192** (`hospitalizations.notes`) and the 190 columns
  exposed on the clinic API. Both live on staging and prod.
- ⚠️ The late-fee preview **duplicates the server's `computeLateFee` arithmetic** (grace first,
  then STARTED hours). Change one, change the other — a preview that disagrees with the invoice is
  worse than no preview, because staff price the policy off that number.
- ⚠️ Deleting a **MEDICATION** daily-sheet entry does NOT return stock or drop the charge: those
  live on a separate consumable record. The UI confirms and says so; removing the consumable row
  is what returns the stock.
- ⚠️ Client details renders explicit **Workflow / Details pairs**. Repointing `onViewAppointment`
  alone would have given the two buttons one destination, so its Details button keeps the
  read-only sheet through a new `onViewVisitDetails` prop.

### feat: Revenue Desk — one page for bills + invoices, tabbed by state  —  2026-08-06
- **What changed:** new page `revenue-desk` ("Bills & Invoices", Finance ⇒ second entry).
  A document switch (BILLS / INVOICES), five stat tiles per document, and status tabs that ARE the
  states — bills: Running (DRAFT) · Pending approval (PENDING_REVIEW) · Approved · Quoted (ISSUED)
  · Invoiced · Settled (PAID+RECONCILED) · Void; invoices: Open · Part paid · Overdue · Paid ·
  Void. Plus a time window (30d / 90d / 12m / all), debounced search over patient, client and
  document number, and **Invoice** in-row on an APPROVED bill.
- **Why:** the states a bill moves through were only ever visible one visit at a time. The old
  `bills` queue listed PENDING_REVIEW + APPROVED and nothing else, and it has had **no nav entry
  since 2026-07-27** — so "what have we invoiced this month" and "what is still owed" had no page.
- **Record impact:** 🟢 Read-only, except the existing `POST /visits/:id/invoice` behind the
  in-row Invoice button — the same call the old queue made.
- **Data dependency:** backend `GET /revenue-desk/bills` + `/revenue-desk/invoices` (same commit
  date, backend CHANGELOG). No migration.
- ⚠️ **Every hook sits above every early return — there are no early returns in the page at all.**
  `BillingView` and `BillPanel` both shipped a hooks-after-early-return that crashed at runtime
  with `tsc` at 0. `npm run lint` (rules-of-hooks) passes on this file with 0 errors, 0 warnings.
- ⚠️ Rows are fetched once per (window, search) with `status=ALL`; tab filtering is client-side so
  switching is instant. Tab **counts** come from the server aggregate over the whole window, and
  the page shows an explicit banner when it is holding fewer rows than the counts describe rather
  than silently under-reporting.
- ⚠️ **"Outstanding" here is window-scoped and says so.** Receivables still owns the all-time
  balance; two pages quoting different totals for the same word is how that number stops being
  trusted.
- ⚠️ **Fixes a mis-link:** "Bills to action" and "Bills needing action → View all" on the Owner and
  Front-Office dashboards navigated to `billing`, which is the **subscription plan** page. They now
  open this one.
- ⚠️ `bills:view` gated no view before today; the page is now its `views` entry. Every role preset
  grants view on every module, so this takes access from nobody — but a clinic that has explicitly
  revoked `bills:view` will not see the page, which is the intent.

### feat: see each invoice on the Invoice tab, and combine split invoices back into one  —  2026-08-06
- **What changed:** (1) When a visit has more than one live invoice, the Invoice tab shows a
  chooser and renders **that invoice's** lines and total. (2) A **Combine into one** action on the
  Bill tab voids the live splits and issues a single full invoice.
- **Why:** 170 could SPLIT a bill (clinical / stay / grooming) but never un-split it, and the
  Invoice tab built one page from the whole bill — visit 135 showed a single 21,208 document while
  the real records were KES 8 clinical and KES 21,200 stay. The page matched neither.
- **Record impact:** 🟡 Combining VOIDS the existing invoice numbers and issues a new one. Voided
  rows are kept (158) — if a client holds one, it reads as withdrawn rather than vanishing.
- ⚠️ **Combine is refused once any of the invoices has money against it** (server-side too):
  consolidating a paid document would orphan its settlements. Void the payment first.
- ⚠️ The FE scope rule mirrors backend `scopeOfLine`. Both must change together.
- **Data dependency:** backend `POST /visits/:id/invoice/consolidate` and the split-invoice line
  scoping fix must be live.

### feat: horse added to the auth background rotation  —  2026-08-06
- **What changed:** one more image in `AuthShell`'s `PET_IMAGES`, shared by login, forgot, OTP and
  reset. **Self-hosted** at `public/auth-bg-horse.jpg`.
- **Why:** user request; widens the set beyond cats and dogs now that livestock/farm is a
  first-class audience.
- **Record impact:** 🟢 None.
- ⚠️ **630×400 only** — the source CDN serves no larger render and ignores `?width=1920`. Every
  other slide is 1920w, so this one is visibly softer full-bleed. Swap when a higher-res copy exists.
- ⚠️ EXIF identifies it as Alamy `K8R52X` — licensed stock, and no licence is held. Downloading it
  removed the hotlink fragility, not the licensing question.
- **Data dependency:** none.

### fix: money rows and the rail's "Bill & Invoice ›" open the BILL  —  2026-08-06
- **What changed:** (1) `VIEW →` on invoice / receipt / payment rows in a client's or pet's
  Financials now opens the **visit workflow on the Bill tab** instead of the read-only details
  view. (2) The wizard rail's "Bill & Invoice ›" link goes to the Bill & Invoice tab.
- **Why:** someone clicking through from a money row is going there to look at the money.
- **Record impact:** 🟢 None — navigation only.
- ⚠️ The rail link was sending you to the **Records** tab on the *invoice* sub-tab — neither of
  which is the tab it names, and the invoice may not exist yet. It now uses `billing` + `bill`.
- ⚠️ `onOpenVisitBill` already existed and already carried `bottomTab: 'bill'`; the Financials
  tabs simply passed `onViewAppointment` instead. 8 call sites across Client and Pet profiles.

### fix: "INVOICES (0)" above a listed invoice  —  2026-08-06
- **What changed:** the Invoices tab chip counts invoice DOCUMENTS instead of OPEN invoices.
- **Why:** the count used `open.length`, which excludes settled invoices — so a client whose only
  invoice was PAID saw "INVOICES (0)" directly above that invoice. The OPEN/OVERDUE/PAID tiles
  underneath were already right (0 / 0 / 1), which is what made it read as a contradiction.
- **Record impact:** 🟢 None — display only.
- ⚠️ Not fixed with `visible`/`invoiceable`: both derive from `only` (the ACTIVE tab), so the chip
  would have shown a different number depending on which tab you were standing on.
- ⚠️ Search-independent, matching Payments and Receipts, which also count totals rather than the
  filtered view — the "N of M shown" line above the list already covers search.

### chore: ESLint + react-hooks — the check that would have caught the Billing crash  —  2026-08-05
- **What changed:** added `eslint`, `eslint-plugin-react-hooks`, `@typescript-eslint/parser` and a
  narrow `eslint.config.js`. `npm run lint` (and `lint:hooks` for hooks only).
- **Why:** the Billing page crashed on every visit for four days and `tsc` reported 0 errors
  throughout — a hooks-order violation is a runtime contract the type-checker cannot see.
- **Record impact:** 🟢 None — tooling only.
- ⚠️ **Only the hooks rules are enabled.** `rules-of-hooks` = error, `exhaustive-deps` = warn. A
  full recommended set would emit thousands of pre-existing warnings on a repo that has never had
  a linter, and a signal nobody reads is not a signal.
- ⚠️ Ignores must be `**/dist/**` and `.claude/**`, not `dist/**` — linting a minified bundle
  yields dozens of bogus errors and OOMs the linter (it did, at 4 GB).
- ⚠️ `strict`/`strictNullChecks` are OFF in `tsconfig.json`, so TS will not flag a null
  destructure. Worth knowing when a hook can return null.
- **Fixed by the new rule:** `Navbar`'s tour button called `useTour()` inside a `try/catch` — a
  hook that throws mid-render leaves React's hook cursor inconsistent, so the guard only appeared
  to work. `TourContext` now exports `useTour` (throws, unchanged for its three real consumers)
  and `useOptionalTour` (null outside the provider) for chrome rendered in both trees.

### fix: Today's work in progress cards open their own page  —  2026-08-05
- **What changed:** each card navigates to its module — Boarding, Inpatient, Surgery, Grooming;
  Consultation goes to the visits list, which is that view.
- **Why:** both dashboards passed `onOpen={() => onNavigate('appointments')}`, discarding the
  block key, so five different cards had one destination.
- **Record impact:** 🟢 None — navigation only.
- ⚠️ The destination now lives on the BLOCK definition, so the two dashboards cannot drift.

### feat: remove a logged item from a boarding day; reorder procedure components  —  2026-08-06
- **What changed:** (1) the read-only day summary's `ITEM` rows get a delete, so a mis-logged
  consumable no longer needs the day editor opened to remove it — it returns the stock and drops
  the charge. (2) Procedure components get move up / move down, mirroring the controls the
  protocol STAGES already had.
- **Why:** user, 2026-08-06 — *"allow delete … n drag to reorder"*.
- **Record impact:** 🔵 Low — deleting a consumable reverses stock and an itemized charge.
- ⚠️ **Delete is gated on the stay still being ACTIVE.** A checked-out stay's bill is settled or
  settling and is not this screen's to edit.
- ⚠️ **Reorder swaps against the FILTERED neighbour**, then applies that to the real array. Moving
  by raw index would jump a component past ones the active type filter is hiding, so "move up"
  would appear to skip a position — or silently do nothing.
- ⚠️ Component order **persists**: save writes `sortOrder: idx` from this array, so the order you
  arrange is the order the recipe applies in.
- ⚠️ Implemented as **arrow buttons, not drag**. It matches the stage reorder already on this page,
  survives the type filter, and works on touch — a drag target inside a scrolling form on a phone
  fights the scroll.

### fix: "Items used this day" listed the whole VISIT's consumables  —  2026-08-06
- **What changed:** `ConsumablePicker` takes a `dayKey` (local `YYYY-MM-DD`); the boarding day
  editor passes the day being edited and the inpatient chart passes the day it is rendering. The
  list and the KES total now cover that day only.
- **Why:** the picker loaded every consumable on the appointment and never filtered by date, so a
  multi-day boarding stay showed day 1's food while you were logging day 4, under a heading that
  said *"this day"*, with a total belonging to neither (user, 2026-08-06: *"dont show me all
  consumables added to the visit here, show only in day n log it was added on"*).
- **Record impact:** 🟢 None — display filter. Nothing about what was logged or billed changes.
- **Rollback:** revert; the list goes back to the whole visit.
- ⚠️ **`recordedAt` and `dayKey` are different jobs.** `recordedAt` decides which day a NEW row is
  filed under; `dayKey` decides which rows are LISTED. Passing only the first is what produced a
  correct write under a wrong list.
- ⚠️ Keyed on `createdAt`, which is correct because `recordedAt` overwrites it on create
  (`appointmentMedication.service`) — so a back-filled row files under the day it was logged FOR.
- ⚠️ The day key is built from local date parts, NOT `toISOString().slice(0,10)`: in GMT+3 an
  evening entry would otherwise file itself under the next day.

### fix: a shared link said "veterinary clinics", the page it opened said "veterinary practice"  —  2026-08-06
- **What changed:** `<title>`, `og:title` and `twitter:title` now read **"VetHubCore — The
  Operating System for Veterinary Practice"**, and `public/og-image.jpg` was re-rendered with the
  headline in the amber the rest of the card already used. Cache-buster **`?v=3` → `?v=4`**.
- **Why:** the hero, the meta description and the noscript `h1` all said *practice*; only the
  three titles and the artwork said *clinics*. A link preview therefore contradicted the page it
  opened (user, 2026-08-06: *"link still shows veterinary clinics"*).
- **Record impact:** 🟢 None — metadata + a static asset.
- ⚠️ **Bumping the query string is the load-bearing part.** WhatsApp, Facebook and X cache an OG
  image BY URL; replacing the file at the same path leaves the old card serving for weeks.
- ⚠️ `keywords` and the structured-data `alternateName` lists still carry "VetHub", "Vet Hub" and
  "Vet Hub Core" **on purpose** — those are what people type into search. They are not the
  wordmark and must not be normalised away.
- ⚠️ The card was **re-rendered from HTML**, not exported from the original design source.
  It matches closely; a future edit should come from the real source and replace this.
- ⚠️ `public/og-image.png` is the older 1200×630 and is now stale. Nothing references it.

### feat: admin Add Clinic creates the OWNER (and the wizard could never create a clinic before)  —  2026-08-06
- **What changed:** the wizard gains an **Owner** step (add mode only) — first name, surname,
  email (labelled as the login), phone, optional password. On create the server makes the user
  and the org together and returns a temporary password **once**, on a hand-off panel that
  replaces the wizard body.
- **Why:** a clinic with no owner cannot be signed into — the owner's email *is* the login (user,
  2026-08-05: *"where do i add the user, the owner"*).
- ⚠️ **Add Clinic never worked at all.** `clinics.merchant_id` is NOT NULL and `createClinic` does
  an unconditional `BigInt(data.merchantId)`; the wizard never sent one, so every attempt 500'd
  with *"Cannot convert undefined to a BigInt"*. The owner path works because `authService.signup`
  creates the Merchant itself. The org-only branch now returns an explanatory **400** instead.
- **Record impact:** 🔵 Low — creates a user + merchant + clinic, which is the point.
- ⚠️ An email that already has an account is **refused (409)**, never silently attached — that
  would hand someone else's login to a new clinic.
- ⚠️ Edit mode has no Owner step: changing owners is a **transfer**, not a create.

### ui: the wordmark is VetHubCore everywhere, and the hero subject carries the brand amber  —  2026-08-06
- **What changed:** display copy saying "VetHub" or "VetHub Core" now says **VetHubCore** (24
  files), including `alt` text. The landing hero renders *"veterinary practice."* in `#F2A41C`.
- **Why:** the logo, the OG share card and the domain all say VetHubCore, while the product called
  itself two other things — most visibly *"Shipped with VetHub"* on Workflows. And the hero was
  flat white while the ad people arrive from puts the subject in amber.
- **Record impact:** 🟢 None — copy.
- ⚠️ **Identifiers were deliberately NOT renamed.** `vethub:navigate`, `vethub_active_view`,
  `/vethubcore-*.svg`, `vethub*.api.ts` are contracts and asset paths; the sweep skips comments,
  imports and `src=` and only rewrites capital-V display strings. Verified: 0 diff lines touch an
  event name, storage key or asset path.

### fix: Billing page crashed on EVERY visit — hook declared after an early return  —  2026-08-05
- **What changed:** `BillingView`'s `dismissedPending` state moved above the `if (loading)` early
  return. Same fix applied to three hooks in `CreatePartnershipPage`.
- **Why:** React #310, "rendered more hooks than during the previous render". `loading` starts
  `true`, so the first render returned early and never called that hook; the loaded render did.
  **Every visit to Billing hit this** — the page has been showing the error boundary since
  `c544dab8` (2026-08-01), when the dismissible stuck-payment banner put the hook beside its
  markup instead of with the other hooks.
- **Record impact:** 🟢 None — render order only, no data touched.
- ⚠️ `CreatePartnershipPage` had the same defect (3 hooks under `if (!activeClinic)`), so it
  crashed the moment a clinic was picked. Fixed here too; the moved values are now null-safe.
- ⚠️ **Root cause is missing tooling, not carelessness: the frontend has no ESLint at all.**
  `react-hooks/rules-of-hooks` catches this class in one pass, and `tsc` cannot — a hooks-order
  violation type-checks perfectly. Worth adding; nothing currently guards it.

### fix: BillPanel crashed with React #310 — §7.4's hooks sat after an early return  —  2026-08-05
- **What changed:** the five hooks §7.4 added (`useAuth` + three `useState`, plus `modulePerms`)
  moved ABOVE the `loading` / `!bill` early returns.
- **Why:** the first render returns early while loading, so those hooks never ran; the second
  render ran them — "rendered more hooks than during the previous render". The Bill panel threw
  every time a bill finished loading, which the page-level boundary caught as
  "Something broke on billing".
- **Record impact:** 🟢 None — render-order only, no data touched.
- ⚠️ Shipped broken to prod for ~1h. Caught by a live user, not by tsc: **a hooks-order violation
  type-checks perfectly and only fails at runtime**, so "0 errors" said nothing about it. Adding
  UI behind an existing early return is the shape to watch for.

### feat: bill approval becomes THREE RIGHTS + how the client approved (§7.4)  —  2026-08-05
- **What changed:** `BillPanel` gains **Raise for review** (DRAFT only) and **Client approved…**
  alongside **Approve bill**. Someone holding both rights sees all three. New catalog module
  **Bills** with `bills:raise` and `bills:approve`.
- **Why:** spec §7.4 — "raise bill", "approve bill" and "raise and approve" were one action, so a
  front-office user either signed off clinical records or could not finish a bill at all.
- **Record impact:** 🟡 Approving still LOCKS the clinical record; raising deliberately does not.
- ⚠️ **This CLOSES a door.** Approve was ungated — any authenticated clinic user could sign a bill
  off. It now needs `bills:approve`, held by VET plus the full-access roles (owner, manager,
  admins). Desk/finance roles get `bills:raise` instead. Grant `bills:approve` to anyone who
  needs it back.
- ⚠️ `views: []` on the Bills module on purpose — it gates ACTIONS only. Giving it a view would
  start gating a page that has never been gated.
- **Data dependency:** backend migration **180** (`raised_by/at`, `raised_to`,
  `client_approval_channels[]`, `client_approved_at/note/by`).

### feat: surgery · lab · imaging finish adopting the shared record-page shell  —  2026-08-05
- **What changed:** all three now carry the pinned `RecordActionBar`, and surgery's side column
  joins `STICKY_RAIL`. Terminal actions moved into the bar: surgery **Save record / Reopen /
  Open visit / Share**, lab **Save results / Edit result / Share / Linked appointment**, imaging
  **Save study / Edit study / Share / Linked appointment**.
- **Why:** adoption was uneven — surgery had the header but no rail and hand-rolled its OWN
  sticky action card inside the side column; lab and imaging had header + rail but no bar at all,
  with **Save sitting above the results table**, so filling a long panel meant scrolling down to
  type and back up to save (user, 2026-08-05: *"like inpatient — update surgery lab imaging"*).
- **Record impact:** 🟢 None — placement. Every handler is the one that was already there.
- **Rollback:** revert; the three go back to scattered/stranded actions.
- ⚠️ **Save is `primary` only when `dirty`.** A permanently enabled Save on a clean record trains
  people to ignore it, and on lab/imaging "dirty" is the real signal that results are unsaved.
- ⚠️ A finalized bill offers **no terminal action at all** — `hint` says why, instead of showing a
  button that refuses. Surgery previously rendered a disabled-looking "Reopen" in that state.
- ⚠️ Surgery's own sticky card was REMOVED, not left alongside: two competing "finish"
  affordances is the exact problem `RecordActionContext` was introduced to end.

### ui: module banners drop their hardcoded hues — the ICON carries identity  —  2026-08-05
- **What changed:** `RecordPageHeader`'s `accent` is now optional and defaults to the exported
  `BRAND_BANNER` (`from-pine to-seafoam`). The four record pages that passed a literal gradient —
  Inpatient, Boarding, Vaccination, Grooming — no longer pass one.
- **Why:** two pairs had silently collided (Lab + Vaccination both emerald→teal, Boarding +
  Inpatient both pine), so colour identified nothing, and every hue was a hardcoded Tailwind
  palette entry that ignored the clinic's brand. User decision, 2026-08-05: drop the hues.
- **Record impact:** 🟢 None — presentation only.
- ⚠️ `pine`/`seafoam` are `rgb(var(--secondary-rgb))` / `rgb(var(--primary-rgb))`, so the banner
  now follows a clinic's rebrand. A literal `from-emerald-700` never could — that is the point.
- ⚠️ **11 more banners did not use `RecordPageHeader` at all** and had to be changed by hand:
  Lab (`LaboratoryView`, `LabDrawer`, `LabRecordPage`), Imaging (`ImagingView`, `ImagingDrawer`,
  `ImagingRecordPage`), Surgery, Grooming (`GroomingDrawer`, `GroomingAdmitModal`) and the
  Boarding/Inpatient admit modals. Caught only by grepping the BUILT bundle for the old hue
  after the first deploy looked clean — the four `accent` call sites were not the whole story.
- ⚠️ `from-pine to-seafoam` was already the banner in Billing, Clients, Pets and Inventory, so
  this converges the modules onto the app's existing standard rather than inventing one.
- **Data dependency:** none.

### feat: "Transfer stock between clinics" is its own grant  —  2026-08-05
- **What changed:** new `products:transfer` action in the permission catalog. `products:stock`
  **implies** it (mirrored `IMPLIED_GRANTS` in `grantsFor`), so no existing user lost anything.
- **Why:** user asked for "may receive stock but may not transfer it" (decision #5). That is
  reachable now by denying `-products:transfer`.
- **Record impact:** 🟢 None — access control only.
- ⚠️ The implication is applied **before** denials, so an explicit `-products:transfer` still
  wins and `modulePerms().transfer` reads false — the UI hides what the server would 403.
- **Data dependency:** backend gate on `POST /stock-transfers` must ship together.

### feat: Demo Requests — "Create account" replaces the bare Converted button  —  2026-08-05
- **What changed:** a green **Create account** action opens a dialog asking only what the lead
  cannot tell us — the organisation's real name and CLINIC vs FARM. It creates the org **and its
  owner**, then shows the credentials once.
- **Why:** "Converted" was a status change; someone still had to build the account by hand. The
  owner's email is the login (user, 2026-08-05).
- **Record impact:** 🟢 None — UI only; the org/owner rows come from the backend.
- ⚠️ The temporary password is shown **once** and the server keeps no readable copy — the dialog
  says so and offers Copy. Dismissing it without copying means a password reset.
- ⚠️ Owner name, email and phone come from the LEAD, never retyped.

### fix: grooming joins on taskId; consumables scope by service task id (200)  —  2026-08-05
- **What changed:** the rail's price join uses `record.taskId` instead of the service NAME, and
  `ConsumablePicker` takes `serviceTaskId`, scoping products by id.
- **Why:** a grooming record has carried `task_id` all along, so the name match was never needed —
  renaming a service dropped the rail's price to 0 and orphaned its logged products.
- **Record impact:** 🟢 None — UI only (see backend 200 for the column).
- ⚠️ The name/notes match is kept as a **fallback** for pre-200 rows and records whose task was
  deleted, so nothing that groups correctly today stops.

### fix: the supplier's Import Products page was unreachable, and the upgrade modal said "the a higher plan"  —  2026-08-05
- **What changed:** `supplier-import` joins `ALWAYS_SUPPLIER_VIEWS`. `UpgradeGate` no longer
  hardcodes "the" in front of `copy.plan`.
- **Why:** `allowsView` returns **false for every view** when the plan state is LOCKED unless the
  view is in an always-allowed set. `import-data` is in the clinic set for a good reason — getting
  your data IN is the on-ramp, not a paid feature — but its supplier equivalent was never added,
  so the nav entry was silently filtered out and the route rendered the upgrade wall. The API
  worked the whole time, which is exactly why it looked fine when tested that way.
  Separately, `featureCopy`'s fallback is `plan: 'a higher'`, and the heading template already
  supplied "the": *"branches is on the a higher plan"*.
- **Record impact:** 🟢 None — entitlement set + copy.
- **Rollback:** revert; suppliers without an active plan lose the page again.
- ⚠️ **Verifying an API is not verifying a page.** This shipped as "done" on a green API test; the
  gate lives entirely in the frontend nav + route.
- ⚠️ `copy.plan` is sometimes a determiner-led phrase ("a higher") and sometimes a plan NAME
  ("Enterprise"), so the article has to be conditional, not fixed.

### fix: the consumables picker said VIALS when it meant mL, and sat outside the entry it belongs to  —  2026-08-05
- **What changed (three things):**
  1. **The quantity field is labelled with the SELL unit**, not the stock unit, and reads *Amount*.
     When the two differ it now spells out the stock draw: *"2 mL · draws 0.02 Vial from stock"*.
     Logged lines state the amount administered in the unit it was given in.
  2. `ConsumablePicker` gains `flat` — drops its own card. Applied at the inpatient, boarding and
     grooming call sites, all of which render it inside another card.
  3. On the inpatient chart the picker moved **above "Add entry"**, inside the entry form.
- **Why:** consumable `quantity` is canonically in SELL units — the server does
  `quantity × stockPerSellUnit` for stock and `price` is per sell unit — but the field was
  labelled with the STOCK unit. A 100 mL vial sold per mL showed **"Qty (Vials)"** while `1`
  actually meant 1 mL, so a vet reading the form believed they were giving a whole vial (user,
  2026-08-05: *"I need to see amounts that am injecting or administering"*). Placement: the items
  are part of the entry being written, and sitting under the button read as an unrelated panel.
- **Record impact:** 🟢 None — labelling, layout and a derived hint. **No change to the number
  submitted**, so nothing about existing stock or billing maths moves.
- **Rollback:** revert; the field goes back to naming the wrong unit.
- ⚠️ **The value was always in sell units.** This corrects what the label CLAIMS, not what is
  stored — do not "fix" it back by multiplying the input.
- ⚠️ The stock-draw hint only renders for genuinely split items (`isSplitUnit`); for the majority
  where sell unit == stock unit it would just restate itself.

### fix: a grooming service row showed no service NAME on a phone  —  2026-08-05
- **What changed:** the row's `<summary>` stacks below `sm` — name on its own line, controls under it.
- **Why:** the name shared a flex row with the status chips, price, billable toggle and delete, all
  `shrink-0`. The only flexible element was the name, so `truncate` collapsed it to nothing: a list
  of services with no service names on it (user, 2026-08-05: *"I can't tell what service is which"*).
- **Record impact:** 🟢 None — layout only.
- **Rollback:** revert; names vanish on narrow screens again.
- ⚠️ Same shape as the other mobile-overflow fixes: one flexible child among `shrink-0` siblings
  does not shrink gracefully, it disappears.

### fix: action-bar popover collision, vitals labels, Add-entry hierarchy  —  2026-08-05
- **What changed:** ① `RecordActionBar` closes its overflow menu when you interact with the
  `slot` (`onPointerDownCapture`). ② The inpatient TPR row gets **persistent labels** instead of
  placeholders. ③ `Add entry` becomes an outline button rather than a solid full-width accent bar.
- **Why:** ① the slot renders INLINE, so opening the grooming picker grew the bar upward into the
  absolutely-positioned menu and "Share" painted across the middle of it. ② a placeholder vanishes
  on typing, leaving six bare numbers with nothing saying which was which — on a clinical chart a
  value in the wrong box is invisible. ③ the most *repeated* action was the loudest thing on the
  page while `Discharge`, the irreversible one, whispered.
- **Record impact:** 🟢 None — UI only.
- **Rollback:** revert.
- ⚠️ `onPointerDownCapture` is used because `slot` is an opaque ReactNode the bar cannot reach
  into, and capture fires *before* the child opens its picker. With the menu's `z-50` this covers
  both orders. It does not need AddCategoryService to change.
- ℹ️ NOT done, still needs your decision: the per-module banner hues are hardcoded Tailwind
  colours (`from-fuchsia-700`, `from-emerald-700`, …) that ignore the clinic's brand variable —
  and two modules currently share a hue, so colour identifies nothing. Fixing it means first
  choosing whether each module gets a distinct hue or the ICON carries identity.

### feat: Inventory and Products are two pages  —  2026-08-05
- **What changed:** `InventoryView` takes a `mode` prop — `'overview'` renders the ERP control
  centre (dashboard, reports, expiry, transfers, stock takes), `'products'` renders the stock list
  (filters, grid, all modals). New `products` route + sidebar entry; `inventory` now opens the
  overview. Also: import gains an `image_url` column.
- **Why:** one page carried both, so reaching the stock you came for meant scrolling past five
  dashboards — worse the moment a real catalogue landed (user, 2026-08-05: *"lets have inventory
  page and product pg to separate these"*).
- **Record impact:** 🟢 None — routing + layout.
- **Rollback:** revert; the two halves recombine (`mode` defaults to `'all'`).
- ⚠️ **One component, two routes, deliberately.** Both halves read the same `inventory` array and
  the same permission/supplier hooks; splitting ~2,300 lines into two components would guarantee
  drift. `mode` defaults to `'all'` so anything still rendering it bare is unchanged.
- ⚠️ **The new view had to be added to `INVENTORY_MODULES.views`.** `canOpenView` returns **true**
  for any view it cannot map to a module, so a new route that is not listed is silently
  **un-gated** — every role would reach the stock list.
- ⚠️ Existing `navigateTo('inventory')` call sites (staff/owner dashboards, Reports & Analytics)
  now land on the OVERVIEW. That suits "Inventory alerts", but any link that meant the list wants
  `'products'`.

### fix: the downloadable inventory template models a SAFE row  —  2026-08-05
- **What changed:** the template's second sample row filled `category` again (it had been left
  blank to demonstrate deriving it from `subcategories`), and the schema subtitle now names the
  subcategory path and supplier columns.
- **Why:** sample rows exist to be **copied**. A copied blank `category` fails validation on any
  client still running a pre-2026-08-05 bundle, where the column was required — which is exactly
  what happened to a generated stock file. The column's `help` text still teaches the
  leave-blank-to-derive option; the sample now models the safe default instead of the clever one.
- **Record impact:** 🟢 None — template content only.
- **Rollback:** revert; the template ships a row that only validates on the newest client.
- ⚠️ The template is **generated from `INVENTORY_SCHEMA`**, so its header already picked up
  `subcategories` and `supplier` automatically — only the sample rows needed touching.

### fix: Import Data warns when the file belongs to a DIFFERENT tab  —  2026-08-05
- **What changed:** the import panel scores the uploaded file's headers against every entity
  schema's keys + aliases. When another entity is a clearly better fit it shows a banner naming
  it, above the validation summary.
- **Why:** the panel validated whatever it was handed against whatever tab happened to be open.
  Dropping the inventory file on the **Clients** tab produced 114 rows of "3 errors" — first name,
  surname, phone missing — with nothing saying the file was simply in the wrong place (user,
  2026-08-05). Every row failing the *same* required fields is the signature of that mistake, not
  of a bad file.
- **Record impact:** 🟢 None — a warning; it never blocks an import.
- **Rollback:** revert; wrong-tab uploads go back to looking like a broken file.
- ⚠️ Deliberately advisory, and deliberately needs a **margin of 3** over the open tab before it
  speaks: Clients/Pets/Staff legitimately share `name`/`phone`/`email` columns, so a tie must stay
  silent. Verified against both generated stock files — silent on Inventory, warns on the other
  three.

### feat: the inventory import template gains a subcategory path + supplier, and tells the SKU truth  —  2026-08-05
- **What changed:** `INVENTORY_SCHEMA` adds `subcategories` (semicolon-separated path, broadest
  first) and `supplier` (matched by name). `category` is no longer required on its own — a new
  cross-field rule requires **category OR subcategories**. The SKU help now says *"Unique within
  YOUR clinic"*.
- **Why:** the template could only express a one-level category while the Add Product form builds
  an ordered path, and had no way to attach a supplier at all. The SKU text still said "Must be
  unique" after migration 176 made it unique **per clinic** — misleading to anyone preparing a
  multi-branch import.
- **Record impact:** 🟢 None — template + client-side validation only.
- **Data dependency:** the backend `importInventory` change must be deployed, or the two new
  columns are accepted by the preview and then ignored on import.
- **Rollback:** revert; the template loses both columns.
- ⚠️ The downloaded file is **generated from this schema** — changing a column key changes the
  template header, so a file someone saved earlier keeps working only through `aliases`.

### feat: early discharge / check-out asks why  —  2026-08-05
- **What changed:** the inpatient discharge form grows an amber **"Leaving before the expected
  date"** panel with a required reason, and Confirm reads *"Reason required"* until it is filled.
  Boarding check-out opens a **"Going home early"** prompt before it will proceed.
- **Why:** user, 2026-08-04. Backend migration **178** stores it and enforces it.
- **Record impact:** 🟢 None — UI only.
- **Rollback:** revert; the server still enforces the rule and returns a 400 instead.
- ⚠️ **Only appears when the release is actually early.** On or after the expected date, and when
  no expected date was ever set, nothing is asked and the reason is stamped server-side.
- ⚠️ The "is it early?" test is duplicated FE↔BE on purpose (the server is the rule, the form is
  the affordance) — both compare **start-of-day**, not timestamps. Change one, change the other.

### fix: the sidebar keeps the related menu item lit on DETAIL pages  —  2026-08-04
- **What changed:** new `components/shared/layout/sidebar/navParent.ts` maps each detail view to
  the menu entry that owns it (`boarding-stay` → Boarding, `client-profile` → Clients,
  `surgery-record` → Surgery, `purchase-order-detail` → Purchase Orders, …). `Sidebar` resolves
  `activeView` through it **for highlighting only**.
- **Why:** the sidebar highlights on `activeView === item.id`, and a detail page carries its own
  view id, which matches no entry. Opening any record un-highlighted the entire nav — you were
  deep inside Boarding with nothing saying so — and a collapsed group (Medical, Patients &
  Clients, Finance) stayed shut over the very page you were on (user, 2026-08-04: *"keep related
  menu in sidebar even in detail pages or other in pgs"*).
- **Record impact:** 🟢 None — UI only.
- **Rollback:** revert; detail pages go back to an un-highlighted sidebar.
- ⚠️ Mapping a detail view also **opens its group**, because `hasActiveChild` tests the same
  resolved id.
- ⚠️ Values must be real menu item ids from `menus.ts` — an invented id silently does nothing, and
  **a new detail page must be added here by hand**; nothing warns you that it is missing.
- ⚠️ The supplier-vs-clinic nav switch deliberately still tests the **raw** view: it chooses which
  nav to render, not what to highlight.

### fix: the visit's vaccine picker offers the CLINIC'S catalogue, and shows what it will bill  —  2026-08-04
- **What changed:** `VaccinationPanel` loads `servicesAPI.catalog()` and offers the clinic's own
  enabled services in a vaccination category, instead of only the hard-coded
  `constants/vaccines` list (kept as the fallback for a clinic that hasn't built its catalogue).
  Typing a name now shows **what it will charge** — the catalogue price, or an amber warning that
  it isn't in the catalogue and will land at 0.
- **Why:** the panel posted a bare `vaccineName` from a constant the clinic never edits, so the
  server had nothing to price against and every dose billed KES 0 (user, 2026-08-04: *"how does
  it pick without charge"*). Pairs with the backend fix that creates the bill line.
- **Record impact:** 🟢 None on its own — the charge is written server-side.
- **Data dependency:** backend `catalogPrice.service` + the `createVaccinationRecord` change must
  be deployed, or the picker looks right and still bills 0.
- **Rollback:** revert; the picker goes back to the hard-coded list.
- ⚠️ The name is matched **case-insensitively by name** server-side. A catalogue entry renamed
  after a dose was given stops matching for FUTURE doses — the historical line keeps its frozen
  name and price, which is the intended behaviour.

### feat: the inpatient chart's patient header and side rail stay put  —  2026-08-04
- **What changed:** on `InpatientChartPage`, the patient banner is **sticky and condenses on
  scroll** (full banner at rest → one line: icon · name · cage · id once moving), and the side rail
  is **sticky** with its own scroll. The **Expected discharge** field moved out of the banner into
  the rail as a labelled control. The line *"Discharge from the bar at the bottom."* is gone.
- **Why:** the daily sheet is long, so both who-the-patient-is and the actions scrolled away.
  Identity must never leave a clinical chart — every vital and drug on the sheet is recorded
  against that animal (user, 2026-08-04).
- **Record impact:** 🟢 None — layout only.
- **Rollback:** revert.
- ⚠️ **It CONDENSES rather than pinning at full height on purpose.** Navbar 4rem + header + the
  pinned Discharge bar are all permanently off the chart; on a 13" screen that is ~200px gone from
  the page with the most content.
- ⚠️ `lg:self-start` on the rail is load-bearing — a grid child stretches to the row by default and
  a stretched column cannot stick. Its `overflow-y-auto` matters too: a long treatment plan would
  otherwise push Complexity past the viewport with no way to reach it.
- ⚠️ Sticky offsets assume the **fixed 4rem navbar** (`top-16`, and `z-30` under its `z-[60]`).
  Sticky is skipped entirely when `embedded` in the wizard, which owns its own chrome.
- ℹ️ Requires `<main>` keeping `overflow-x-clip` (not `-hidden`) — hidden makes it a scroll
  container and sticky silently stops working. That comment is already in `App.tsx`.

### fix: the More menu no longer paints through the grooming picker  —  2026-08-04
- **What changed:** `RecordActionBar`'s overflow menu gets an explicit `z-50`.
- **Why:** the `slot` renders INLINE (`AddCategoryService` has no positioning), so opening the
  grooming picker grows the bar upward into the space the absolutely-positioned More menu occupies
  — "Share" painted across the middle of the picker.
- **Record impact:** 🟢 None — z-index only.
- **Rollback:** revert.
- ⚠️ **This makes the overlap legible, it does not prevent it.** The bar hosts two independent
  popovers that don't know about each other; closing the slot's picker when More opens needs the
  slot to expose its open state.

### fix: the whole app was laying out WIDER THAN THE PHONE — one missing `min-w-0`  —  2026-08-04
- **What changed:** `<main>` in `App.tsx` gains **`min-w-0`**. Plus two rows that still overflowed
  after it (`ClientsView` action buttons, `PetProfileView` owner-row buttons) now `flex-wrap`.
- **Why:** `flex-1` is `flex: 1 1 0%` — it does **not** reset a flex item's default
  `min-width: auto`, so `<main>` could never shrink below the min-content width of the page inside
  it. Measured on a 390px viewport (Pixel 7, logged in, staging), `<main>` rendered:

  | page | document width | | page | document width |
  |---|---|---|---|---|
  | Staff | **1369px** | | Inventory | **578px** |
  | Clinic settings | **1047px** | | Clients | **469px** |
  | Client profile | **969px** | | Partners | **418px** |
  | Patient profile | **756px** | | Finance & BI | **413px** |
  | Bills | **594px** | | | |

  Two consequences, both reported by the user: `overflow-x-clip` on `<main>` clipped **nothing**
  (the box itself had grown, so there was no overflow left to clip), and the `fixed` navbar
  stretched to the document width — which is why the top bar looked cut off on both sides. Every
  page had to be pinch-zoomed out to read.
- **Verified:** all 23 URL-addressable views + 31 module views + client profile (7 tabs), patient
  profile, boarding stay (incl. the expanded day editor) and surgery record now measure **exactly
  390px** at a 390px viewport. Harness + before/after numbers in the commit body.
- **Record impact:** 🟢 None — CSS only.
- **Data dependency:** none.
- **Rollback:** revert; every page goes wide again.
- ⚠️ **`min-w-0` is load-bearing — do not "clean it up".** With it, `<main>` clips, so genuinely
  wide content (tables, long tab rows) MUST scroll in its own `overflow-x-auto` container or it
  becomes unreachable rather than merely ugly.

### feat: the pinned record action bar is a COLLAPSIBLE SHEET on a phone  —  2026-08-04
- **What changed:** `RecordActionBar` (Boarding stay, Inpatient chart, Grooming record) starts
  collapsed below `sm`: a grab handle plus the primary action (Check out / Discharge). Drag the
  handle up — or tap it — and the sheet expands to reveal the status pills, the `slot` field
  (e.g. discharge weight) and every secondary action, each on its own row. Drag down or tap to
  collapse. Keyboard: the handle is focusable, Enter/Space toggles.
- **Why:** the full bar does not fit one phone row, and letting it wrap turned it into a three-row
  block covering a third of the screen (user, 2026-08-04: *"Stuck bottom and allow to open up n
  collapse"*).
- **Record impact:** 🟢 None — UI only.
- **Data dependency:** none.
- **Rollback:** revert; the bar wraps to multiple rows on a phone again.
- ⚠️ **From `sm:` up the layout is byte-for-byte the old one-row bar** — the collapsible wrapper
  becomes `display: contents` so its children rejoin the flex row. That is also why the collapse
  classes carry `sm:` resets: `visibility` **inherits through a `contents` box**, so `invisible`
  without `sm:visible` would blank the desktop bar.
- ⚠️ The primary action lives **outside** the collapsible region on purpose — the one terminal
  action of the record must never be a gesture away.

### feat: an ErrorBoundary so a render throw stops being a WHITE PAGE  —  2026-08-04
- **What changed:** new `components/shared/common/ErrorBoundary.tsx` wraps `renderContent()` in
  `App.tsx`. A render-time throw now shows a panel naming the error, with the component stack behind
  a **Technical detail** toggle, plus **Try again** and **Reload**.
- **Why:** there was **no boundary anywhere in the tree** — zero matches repo-wide for
  `ErrorBoundary`/`componentDidCatch`/`getDerivedStateFromError`. `App.tsx` dispatches views from a
  plain switch, so any throw unmounted the whole app to a blank `#root`. Three features have shipped
  as white pages this way; the most recent was a one-line missing import in `InventoryView` that
  threw a `ReferenceError` and gave no clue where to look.
- **Record impact:** 🟢 None — UI only.
- **Rollback:** revert; throws blank the page again.
- ⚠️ **Keyed on `activeView`.** Without the key the boundary stays latched after a failure and every
  page you navigate to afterwards renders the OLD error — turning one broken page into a broken app.
- ⚠️ A boundary catches **render**, lifecycle and constructor throws. It does **not** catch event
  handlers, async rejections or `setTimeout` callbacks. It is a net, not a substitute for handling
  errors where they happen.

### feat: default service charges are stored on the CLINIC, not in localStorage (177)  —  2026-08-04
- **What changed:** the four Billables defaults (Service / Administration / Injection /
  Prescription) now read and write `clinics.fee_*` via `updateClinic`, saving on blur/Enter — the
  same mechanism `DefaultRateEditor` uses for daily rates. `defaultItemFees()` takes the clinic;
  `chargesFromClinic()` replaces `loadServiceCharges()`.
- **Why:** they were in `localStorage` (`vethub.serviceCharges.v1`) and **not keyed by clinic**, so
  they were browser-scoped, not clinic-scoped: a colleague saw nothing, a second device saw nothing,
  and the Managing switcher didn't change them. Since `metadata.fees` is read **and billed**, two
  people could create the same product at different prices with neither aware.
- **Record impact:** 🟢 None on the frontend (see backend 177 for the columns).
- **Rollback:** revert; the editor goes back to browser-local values.
- ⚠️ **Needs migration 177 applied first**, or the four fields silently read/write nothing.
- ℹ️ The pre-177 browser copy **seeds the editor** when the clinic has nothing set, so numbers typed
  before the move aren't lost — first save writes them to the clinic and drops the local copy. There
  is no server-side backfill; that data only ever existed in individual browsers.
- ⚠️ Four fields added to **three** places (`clinics.api.ts` type, `ClinicContext` type **and its
  field-by-field mapper**). Missing the mapper is the standing footgun — the field never reaches the
  app whatever the API returns.

### fix: boarding stay facts lead the page  —  2026-08-04
- **What changed:** the STATUS / KENNEL / CHECK-IN / EXPECTED PICKUP grid moved out of the actions
  card and to the **top** of `BoardingStayPage`, in its own card, widened to 4-up on `sm+`.
- **Why:** completes the 2026-08-04 handover — it was still under a scroll-length of care sheet,
  and it is what staff check on opening the page.
- **Record impact:** 🟢 None — layout only.
- **Rollback:** revert.

### feat: close a whole follow-up plan in one action  —  2026-08-04
- **What changed:** the **Plan · N points** card gained a menu with **Mark plan done** and **Dismiss
  plan**, each confirming first and reporting *"N open of M"*. It touches only the **open** points;
  ones already done or dismissed keep the record of how they ended.
- **Why:** closing a plan meant opening each point in turn (user, 2026-08-04).
- **Record impact:** 🔵 Low — sets `status` on every open reminder in the group. Nothing is deleted,
  and appointments already booked from a point stay booked.
- **Data dependency:** `reminders.group_id` (backend **134**, live).
- ⚠️ **Watch out:** two things this deliberately does NOT do —
  1. **Done and dismissed are not interchangeable.** Done = the rechecks happened; dismissed = the
     plan was abandoned. Collapsing them into one "close" button would erase the distinction that
     makes `remindersClosed` and the conversion rate mean anything.
  2. **Partial failures are reported, not swallowed.** Each point is a separate request; if 3 of 4
     succeed the toast says so and names the remainder as still open. Saying "plan closed" over a
     point that is still live in the queue is how a recheck gets missed.


### feat: the Reminders page shows a follow-up plan as ONE card  —  2026-08-04
- **What changed:** reminders sharing a `groupId` (backend **134**) now render as a single **Plan ·
  N points** card: the patient once, then each point as a compact row with its own due date, overdue
  flag and booked state. The card's action books the **next open point** and is labelled *"Book point
  2"*. Plans lead the grid, ordered by their soonest open point; the header counts them
  (*"… · 2 follow-up plans"*).
- **Why:** *"recheck at 3, 7 and 14 days"* is **one** clinical decision. As three unrelated cards the
  plan was invisible and the queue looked three times as long (user, 2026-08-04, item 2).
- **Record impact:** 🟢 None — presentation only. Each point is still its own reminder with its own
  status and booking.
- **Data dependency:** `reminders.group_id` (backend **134**, live on staging and prod).
  **Graceful fallback** — reminders without a group render exactly as before.
- ⚠️ **Watch out:** a group of **one** is deliberately not a plan — it renders as an ordinary
  reminder, matching how the plan builder leaves a single point ungrouped. And the card books **one**
  point at a time: booking a whole plan up front would invent appointments nobody asked for, on dates
  the client has not agreed to.


### fix: the un-billed banner cried wolf on boarding stays  —  2026-08-04
- **What changed:** the *"added afterwards and is not billed"* banner no longer renders on a visit
  with an **accruing stay** (boarding/inpatient/food) or on a **split** bill.
- **Why:** an accruing stay re-prices its tasks into bill lines — *8 days × rate*, *meals × price* —
  so the task total and the bill legitimately differ. The banner read **"carries KES 734,008"**
  against a **21,208** bill and was simply wrong (user, 2026-08-04). A split bill is the same story:
  each invoice covers part of it by design. It now speaks only where a task **is** its bill line,
  one for one.
- **Record impact:** 🟢 None. **Data dependency:** None.
- ⚠️ **Watch out:** a wrong money warning is worse than none — people stop reading the right ones.

### feat: a split bill shows ALL its invoices  —  2026-08-04
- **What changed:** the Bill panel lists **every** non-void invoice on the visit, with a
  *"2 invoices on this visit · KES … total"* header, instead of the single one `forVisit` returns.
- **Why:** splitting produces more than one invoice — clinical now, the stay at discharge — and the
  panel showed the KES 8 clinical split while hiding the rest (user, 2026-08-04).
- **Record impact:** 🟢 None — read-only. **Data dependency:** None (`/invoices?clientId=`, filtered
  by visit; falls back to the single fetch).

### feat: "reminders closed" beside the conversion rate  —  2026-08-04
- **What changed:** the dashboard's *Reminders → visits* block now also reads **"N closed"** —
  booked, marked done, or dismissed. Backend `summary.service` returns `remindersClosed` per day
  and in totals.
- **Why:** conversion answers *did it bring them in*; closed answers *did anyone work it* (user,
  2026-08-04). A queue at **0% converted but 100% closed** is being worked — the single number
  called that a failure.
- **Record impact:** 🟢 None — derived. **Data dependency:** backend `remindersClosed` (same push);
  **graceful fallback** — renders `0 closed` against an older API.

### ui: checkout/discharge pinned; notes format moved to the bottom  —  2026-08-04
- **What changed:** (user, 2026-08-04) **Boarding** check-out (with its discharge-weight input) and
  **inpatient** discharge now live in the pinned `RecordActionBar` at the bottom, like the grooming
  record page. The **Notes format** toggle moved to the bottom of both pages — deliberately *not*
  pinned.
- **Why:** on a long care log the terminal action sat below everything, so ending a stay meant
  scrolling the whole sheet; and a formatting preference was leading the page above the record.
- **Record impact:** 🟢 None. **Data dependency:** None.
- ⚠️ **Watch out:** the finished-stay summary stays inline — it is a fact, not an action.

### feat: pick which animals get a vaccination protocol  —  2026-08-04
- **What changed:** the protocol (procedure recipe) staged on a **VACCINATION** visit now carries the
  same **All / per-pet** control staged services have. Group creation applies it only to the animals
  it was picked for (`groupMembers[].procedureTemplateId`).
- **Why:** completes the 2026-08-04 ask — *"i can state for each patient or all taking one
  vaccination"*. Services got per-animal targeting; the protocol did not, so a roster where two of
  four were due their booster billed the whole protocol to all four.
- **Record impact:** 🔵 Low — fewer, more accurate applications on group visits.
- **Data dependency:** None — the same `POST /procedure-templates/:id/apply` per created visit.


### ui: inpatient chart & boarding — one place to log a day, and it is the day itself  —  2026-08-04
- **What changed:** (S2 → S3, user 2026-08-04)
  - **Inpatient chart:** the *Monitoring (TPR)* inputs, the whole *Add to daily sheet* form and the
    *Consumables & medication used* card have moved **inside the selected day** of the daily sheet.
    Picking a day binds the record-as time to it, so TPR, any of the ten entry kinds (including
    feeding) and the items used all land on that date. The TPR **table** stays at the top as the
    read-across. *"Fill this day"* no longer scroll-jumps to a form a page above — the form is there.
  - **Boarding:** the standalone *Log today's care* form is **removed**. The per-day check-in below
    already opens today and carries the same fields plus its own items picker.
- **Why:** on both pages the writer sat at the top and the thing it wrote to was a scroll below, so
  the same day could be logged two ways that disagreed about which day you meant.
- **Record impact:** 🔵 Low — same writes, now correctly dated (see the fix below).
- **Data dependency:** None.
- ⚠️ **Watch out:** today still means **now** (`backfillAt = null`); only a past day pins to noon.

### fix: back-filled vitals were stamped today  —  2026-08-04
- **What changed:** `addVital` now sends `recordedAt` when a back-fill time is set.
- **Why:** filling Day 3 from the paper sheet wrote its **vitals** with today's timestamp while the
  daily-sheet entries beside them dated correctly — so a reconstructed stay had all its TPR readings
  piled on the last day. The API has honoured `recordedAt` since the endpoint was written; nothing
  was sending it.
- **Record impact:** 🔵 Low — new vitals get the right timestamp. Existing rows are not corrected.
- **Data dependency:** None.


### feat: "client agreed to vaccinate" now reminds you to actually add it  —  2026-08-04
- **What changed:** (user, 2026-08-04) ticking **"Client agreed — transfer to vet visit for
  vaccination"** on the admission gate raises a violet callout: *"The client agreed to vaccinate.
  Add it to this visit so it gets recorded and billed."* In the visit wizard it carries an **Add
  vaccination** button (opens the Add Services drawer); everywhere else it points. **Skip**
  dismisses it — the agreement stays logged on the journey either way.
- **Why:** the tick was a **promise, not a booking**. Boarding/inpatient/grooming admits already
  materialize vaccination tasks from it, but the wizard's gate step recorded the flag and stopped
  there, so the vaccine the client had just agreed to was never added, recorded or billed.
- **Record impact:** 🟢 None — the reminder writes nothing; the Add button uses the existing
  add-service path.
- **Data dependency:** None.
- ⚠️ **Watch out:** deliberately **skippable and never blocking** — a gate that refuses admission
  over a vaccine is a gate people learn to lie to. The reminder is per-mount, so it returns on the
  next open until the vaccination is actually on the visit.


### ui: patient identity card is shorter, actions sit on the right  —  2026-08-04
- **What changed:** (user, 2026-08-04) **Message owner** / **Book visit** moved to the right end
  of the owner row instead of taking a line of their own. Card padding, the avatar
  (`w-32` → `w-28`) and the inter-row gaps all tightened.
- **Record impact:** 🟢 None — layout only.
- **Data dependency:** None.
- ⚠️ **Watch out:** the two buttons stay **grouped** (`ml-auto` on the pair, not on each) so they
  wrap together — split them and Book visit drops to its own line the moment an owner name runs
  long, which is the row this change removed.


### fix: Settle did nothing on an invoiced-then-reopened visit  —  2026-08-04
- **What changed:** the per-row **Settle** button on Financials → Invoices now respects
  `inv.collectable` — the server's own "this visit is finalized" signal. When it is false the
  button reads **Finalize first** and is disabled, with a tooltip saying the visit is open again.
  The row's amount on the Invoices view now quotes the **invoice document**, not the visit total.
- **Why:** a visit can carry an issued invoice and still be open — 131 was invoiced, then reopened
  to `IN_PROGRESS`. The row showed a live Settle button that silently did nothing, because
  `collect` refuses an unfinalized visit (user, 2026-08-04: *"this settle not working"*). The same
  divergence made the row read **1,717** against a **1,517** invoice: the row was quoting the
  visit, which had grown after the invoice was issued.
- **Record impact:** 🟢 None — it stops offering an action the server rejects.
- **Data dependency:** None — `collectable` is already on the payload.
- ⚠️ **Watch out:** the comment above that button used to claim *"every row here IS finalized"*.
  It was true when the Invoices view was filtered to invoice documents, and stopped being true the
  moment a bill could be reopened. Don't re-derive finalized-ness in the UI; read `collectable`.

### feat: reopening a bill offers to void the invoice blocking it  —  2026-08-04
- **What changed:** **Reopen bill** on a bill whose invoice is issued-but-unpaid now asks
  *"Void INV-… to reopen the bill?"* and does both in one step. An invoice with money against it is
  never offered — that is a refund, not an edit — and the un-billed banner says so instead.
- **Why:** the refusal was a dead end: a toast reading *"void it (Bill & Invoice tab) before
  reopening"* — naming the tab you are already on — while the banner one line above told you to
  reopen the bill (user, 2026-08-04).
- **Record impact:** 🔵 Low — voids an invoice and unlocks the bill, both already-supported ops.
- **Data dependency:** None.


### fix: the same procedure recipe could be applied to a visit many times over  —  2026-08-04
- **What changed:** applying a procedure template that is **already on the visit** now returns
  **409** and the UI asks *"Applying it again adds a SECOND full set of services and products to
  the bill"* before proceeding. The apply button also ignores a click while one is in flight.
  Applying twice on purpose (two limbs, two doses) still works — you confirm it.
- **Why:** the backend only guarded duplicates **when the application was anchored to a task**;
  `task_id` is `UNIQUE` but **NULLABLE**, so Postgres accepted unlimited anchorless rows.
  Prod visit **131** ended up with three identical *Rabies Vaccination (Dog)* applications — two
  created **three seconds apart**, i.e. a double-fire — dragging 13 billable tasks worth
  **4,751** behind a **1,517** bill.
- **Record impact:** 🟢 None — this only prevents new duplicates. Existing ones are untouched;
  remove them from the panel.
- **Data dependency:** backend `allowDuplicate` on `POST /procedure-templates/:id/apply` (shipping
  in the same push). **Graceful fallback** — an older backend just never 409s.
- ⚠️ **Watch out:** the guard is per `(visit, template)` for **anchorless** applications only.
  A task-anchored application is still one-per-task, as before.

### feat: a locked bill warns when the visit has grown past it  —  2026-08-04
- **What changed:** an approved/invoiced bill is a **snapshot**. Anything added to the visit
  afterwards was silently missing from it. The Bill panel now shows an amber banner naming the
  gap: *"This visit now carries KES 4,751 of services, but the bill was approved at KES 1,517 —
  KES 3,234 was added afterwards and is not billed."*
- **Record impact:** 🟢 None — it reads what is already there.
- **Data dependency:** None.
- ⚠️ **Watch out:** only shown on a **locked** bill. While editable, the panel already
  re-materializes from the visit on every load, so a gap there would be a rendering bug, not a
  billing one.

### ui: branded dialogs on the procedure panel; grooming services can be removed  —  2026-08-04
- **What changed:** (user, 2026-08-04)
  1. The two native `window.confirm()` boxes on the applied-procedure panel are now branded
     `dialog.confirm()` — remove-procedure and remove-line.
  2. **Grooming:** each service card has a **delete** button. It deletes the visit *task*, so the
     grooming record cascades off it (`task_id` FK) **and** the charge leaves the bill; deleting
     the record alone would have left the line billed with nothing behind it.
  3. **Grooming:** the panel now re-lists whenever the visit's grooming tasks change, not just
     when the visit id does (user: *"deleted and still there"*) — a service removed from the
     wizard's bottom picker left its card on screen until a full remount.
  4. **Grooming:** tighter — smaller photo tiles, denser cards, less section padding.
- **Record impact:** 🔵 Low — the delete removes a task, its module record and its bill line.
- **Data dependency:** None.
- ⚠️ **Watch out:** deletion 409s when the bill is settled; the toast says so.

### fix: the visit header offered "Settle bill" before an invoice existed  —  2026-08-04
- **What changed:** the header Bill card's action now follows **`billStage`** — the same machine as
  the footer and the Finalize → Bill → Invoice → Settle chain drawn right above it. It shows
  *Approve bill* / *Generate invoice* / *Settle invoice* / *Collect pay-first* to match. The settle
  modal is titled **Settle invoice** (or *Collect pay-first*), never "Settle Bill".
- **Why:** the header gated on the **visit status** alone, so any finalized-but-uninvoiced visit
  showed a settle button — sitting directly beneath a chip reading *"Bill approved · awaiting
  invoice"* (user, 2026-08-04: *"this is wrong, for i have not generated invoice yet"*).
  You settle an invoice; there is nothing to settle before one exists.
- **Record impact:** 🟢 None — presentation and navigation.
- **Data dependency:** None.


### fix: every M-Pesa payment 400'd — wrong enum spelling in four selects  —  2026-08-04
- **What changed:** the payment-method selects sent **`MPESA`**, but the column is a Prisma
  enum whose value is **`M_PESA`**. Prisma does not coerce — it threw
  `PrismaClientValidationError`, which the error handler flattens to a bare
  *"Invalid data provided"* / 400 with nothing naming the field. Fixed in
  `CreditTopUpModal`, `ClientPaymentsTab`, `ClientAccountHub`, `AdmitInpatientModal`,
  `AdmitBoardingModal`. The backend now also normalises the value at the controller edge
  (`utils/paymentMethod.ts`), so old clients keep working and no future call site can get it wrong.
- **Why it happened:** the app has **two correct spellings** of M-Pesa in different namespaces —
  the *gateway provider* is `MPESA` (Daraja config, STK push) and the *payment method* stored on
  a transaction is `M_PESA`. The provider spelling leaked into the method selects.
  `ReportPaymentIssueModal` and `SupplierWallet` keep `MPESA` — those genuinely are providers.
- **Record impact:** 🟢 None — these payments were failing outright; nothing was written.
- **Data dependency:** None.
- **Rollback:** revert; M-Pesa payments start 400ing again.
- ⚠️ **Watch out:** reported from **prod** with a real 35,000 top-up. Cash / Card / Bank were
  unaffected — only M-Pesa, which is the one method most clinics actually use.

### ui: modal overlays are neutral, not brand-tinted  —  no migration
- **What changed:** (user, 2026-08-04) the full-screen overlay behind modals was `bg-pine/95`,
  which renders as the clinic's brand colour — a heavy maroon wash over the whole page on this
  theme. Now `bg-slate-900/60 dark:bg-black/70` on the top-up, prompt, settle/payment, receipt
  and profile-photo modals. The settle overlay was fully opaque `bg-pine`; it is now translucent
  too, so you can still see the visit behind it.
- **Record impact:** 🟢 None — presentation only.
- **Data dependency:** None.
- ⚠️ **Watch out:** the **guided-tour** overlays (`TourOverlay`, `TourMenu`) deliberately keep
  the brand wash — that one is a spotlight, not a modal scrim.


### feat: claim a vaccination certificate from the admission gate — Pro and above  —  2026-08-04
- **What changed:** (user, 2026-08-04) once at least one vaccine is ticked on the
  **admission gate**, a **"Claim a vaccination certificate"** checkbox appears. It is gated on
  `capability:vaccination-certificates` — granted to **Pro** and **Enterprise** by backend
  migration **135**. On Starter the checkbox still renders, but disabled, with a padlock and
  the line *"Available on Pro and Enterprise"*.
- **Why:** verifying a patient's vaccines at admission is exactly the moment a client asks for
  the certificate — there was nowhere to record that they wanted one.
- **Record impact:** 🟢 None — a new optional flag on the gate value; nothing existing is written.
- **Data dependency:** backend **135** (applied to staging and prod). Ships safe either way —
  without the grant the box is simply disabled, which is the same as it not existing.
- **Rollback:** revert the commit; the flag becomes inert.
- ⚠️ **Watch out:** the checkbox appears *only* when something is verified. A certificate for
  no vaccines is not a thing to claim, so the empty gate keeps showing the existing
  "recommend a vaccine" block instead. The gate itself is **not** gated — Starter clinics
  still admit patients normally; only the certificate claim is a paid capability.


### feat: a follow-up plan's points are tied together  —  2026-08-04
- **What changed:** the Follow-up Plan already created **one reminder per point** — what it
  did not do was record that they belonged to the same plan, so a vet's three-point recall
  read as three unrelated reminders everywhere afterwards. Creating a plan of 2+ points now
  stamps them all with one `groupId` (backend **134**), and the Created list says
  *"One follow-up plan · 3 points"* with a **Plan** tag on each row.
- **Record impact:** 🟢 None — the same reminders are created; they now carry a key.
- **Data dependency:** backend **134** (live on staging and prod; column applied to both
  databases).
- **Rollback:** revert the commit and rebuild; existing keys become inert.
- ⚠️ **Watch out:** a SINGLE point is deliberately left ungrouped — one reminder is not a
  plan, and keying it would make every lone reminder render as one. The Reminders page
  does not group yet either; it still lists points individually, which is correct
  behaviour (each has its own due date and status) but means the plan is only visible on
  the visit for now.

### ui: finalize lands on Bill & Invoice, and the header shows where the visit IS on the chain  —  no migration
- **What changed:** (user, 2026-08-04)
  1. Finalizing a visit now switches to the **Bill & Invoice** tab. Finalizing *is* generating
     the bill, so the next thing anyone does is look at it — staying on the clinical tab meant
     hunting for a tab to see what you had just produced. It also forces the billing sub-tab to
     **Bill**, because that tab remembers its last sub-tab and a visit finalized after viewing a
     receipt would otherwise open on Receipt.
  2. The header's Bill card now shows a **Finalize → Bill → Invoice → Settle** chain with the
     completed steps ticked and the next one highlighted, plus the precise stage label
     ("Bill · draft", "Bill approved · awaiting invoice", "Invoiced · awaiting payment"…).
- **Why:** the card showed one flat badge — "Awaiting payment" — which says nothing about
  whether the bill still needs *approving* or an invoice still needs *generating*. Staff could
  not tell what to do next without opening the Bill tab.
- **Derived from `billStage`, the same source the footer button uses**, so the header and footer
  can never disagree. That divergence is exactly what previously produced "Awaiting payment ·
  Settle bill" sitting over a DRAFT bill.
- **Record impact:** 🟢 None — presentational.


### feat: a client's discount is surfaced where the money is taken  —  2026-08-04
- **What changed:** (user: "in payment here n elsewhere detect client has discount and
  display") the collect flow could ALWAYS send a discount, but nothing told the front desk
  one existed — so a client with a standing 8% was charged full price unless someone
  remembered to check the Discounts tab. The collect bar now loads the client's **active**
  discounts and shows them as tappable chips (*Return 3rd time · 8%*); tapping one applies
  it to that collection via the `discountType`/`discountValue` the endpoint already
  accepted, and it clears after posting.
  Also tightened the **Discounts & Credits** card — name, value and status on one line, the
  note inline, and Remove beside the meta instead of in a mostly-empty footer band.
- **Record impact:** 🔵 Low — applying a discount reduces what is collected, as the visit's
  own discount flow already did.
- **Data dependency:** None — `clientDiscountsAPI.getActive` and `collect`'s discount
  params both already existed.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the chip applies the discount to the WHOLE collection, not to one
  invoice, and it does not mark the discount redeemed — redemption is still the visit-side
  flow's job. A discount can therefore be applied more than once until that is unified.

### feat: change the service behind a running-bill line  —  2026-08-04
- **What changed:** (user: "allow me to change service eg behaviral ctrl to another") the
  running-bill rail let you edit a line's **quantity and price** but not the thing being
  charged for — so a wrongly-picked service had to be deleted and re-added, losing anything
  recorded against it. The line name is now a button that opens the existing
  `SwapServiceDialog` (already used elsewhere on the visit), keeping the task and its work
  while changing the catalog service behind it. Hidden once the visit is locked.
- **Record impact:** 🔵 Low — swapping rewrites that task's service and price, which is
  the point; the dialog already existed and its behaviour is unchanged.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### ui: surgery record's save bar sticks to the bottom  —  2026-08-04
- **What changed:** (user) making the surgery record one-column pushed **Save record**
  below a long form, so the action you came to perform sat a scroll away from the fields
  you had just filled in. The block (Save · Reopen · the locked notice) is now
  `sticky bottom-0` with a fade behind it and safe-area padding, so it stays in reach
  while you work down the record.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### ui: void/delete payment use a branded modal, not the browser's prompt  —  2026-08-04
- **What changed:** (user: "modal please with logo") voiding or deleting a payment called
  native `prompt()`, so the confirmation appeared as the browser's own
  **"app.vethubcore.com says"** box — unbranded, unstyleable, and visually indistinguishable
  from a phishing dialog on a page that is about to reverse money. New
  `dialog.prompt()` on the global dialog manager plus a `PromptDialog` carrying the
  **BrandMark**, a danger header, the consequence text and a reason field. Delete requires
  a reason; void leaves it optional. Cancel resolves `null`, so a deliberately blank
  reason stays distinguishable from dismissing.
- **Record impact:** 🟢 None — same calls, same confirmations.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** `dialog.prompt()` is now available app-wide. Four other native
  `window.prompt()` call sites remain (admin transfers, admin plans, supplier payables,
  the client portal's pet memories) — they should move to it too, but they are other
  lanes' files.

### feat: stage a service for SOME animals on a group visit  —  2026-08-04
- **What changed:** (user: "i can state for each patient or all taking one vaccination") a
  group visit sent **one task list to every animal**, so a vaccination staged for one
  patient was created — and billed — on all three visits. Each staged service now carries
  `petIds`: a **For: All · Hazel5 · Hazel · Jasper** chip row appears on the service card
  whenever the roster holds more than one animal, and `App.tsx`'s per-member create loop
  gives each visit only the lines staged for it (recomputing that visit's total from them).
  Absent or empty = every animal, which is the old behaviour, so nothing changes for a
  single-patient visit.
- **Record impact:** 🔵 Low — it changes WHICH visits get which task at registration. It
  can only ever narrow a line to fewer animals than before.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the chip row is per SERVICE, not per category — staging two vaccines
  for different animals is two lines, each with its own targets. And the roster's own
  per-animal totals now differ, so the estimated bill on the right is the combined figure,
  not what any one owner pays.

### feat: credit top-up; the report signs off once, at the bottom  —  2026-08-04
- **What changed:** (user)
  ① **Credit is toppable up from both places it is shown** — the header's *Available
  credit* cell and the *Credit available* stat card, on the client AND patient profiles
  (patient tops up the owner's account). New `CreditTopUpModal`: amount, method chips
  (**M-Pesa · Cash · Bank · Card**), optional reference, and a live *credit after* line.
  It posts `clientsAPI.recordAdvance`, so the copy says **record**, never charge — the
  front desk has already taken the money. The panel states plainly that card and M-Pesa
  capture are not wired yet.
  ② **The report's sign-off moved below everything.** *Attending Veterinarian · Date ·
  Generated by VetHub Core* sat inside `MedicalReport`, with the Diagnostic Record and
  every other module record printing UNDERNEATH it — so the vet appeared to have signed
  off on half the document. It is now an exported `ReportSignOff`, rendered once after all
  sections; `MedicalReport` takes `hideSignature`.
- **Record impact:** 🔵 Low — a top-up writes an advance transaction (the same call the
  Payments tab's "Record advance" already made).
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the top-up does NOT initiate an STK push or a card charge. It records
  money already in hand. Wiring the gateways is separate work, and until then the method
  is a label on the record, not a payment route.

### feat: a bill PER ENCOUNTER on the visit's Bill tab  —  backend 123/125 + `?encounterId=`
- **What changed:** when a visit holds more than one bill, the Bill tab shows an encounter
  selector — one tab per encounter, each with its own lines, status, total and invoice.
  Every operation (add/edit/remove line, header discount, refresh, approve, issue) now carries
  `encounterId`, so an edit lands on the bill you are looking at.
- **Nothing changes for a single-encounter visit** — which is all of prod today. The selector
  only renders once `bills.length > 1`, and `encounterId` stays null, which the API treats as
  the visit's primary bill exactly as before. This must not add furniture to the common case.
- **Why the selector could not ship earlier:** every bill endpoint resolved through `forVisit`
  to the PRIMARY encounter's bill, so a UI listing several bills would have had every edit
  silently write to the first one — worse than not showing them at all. The endpoints were made
  encounter-aware first; this is the UI on top.
- **What it unlocks:** closing and invoicing the groom while the consult keeps accruing on its
  own bill — the reason the encounter-bill model exists.
- **Record impact:** 🟢 None — reads and writes existing endpoints with one extra parameter.


### ui: invoice and bill are proper documents  —  2026-08-04
- **What changed:** (user: "invoice collapsed can look like this too"; "a look and feel for
  a Bill all in one bill sectioned inside signed off at the bottom")
  ① the expanded **invoice** gains a document header — **Patient · Client · Clinic** —
  a *Services & items* section with each line's category, and a **Total settlement** band.
  It was a header strip and a bare line list. `ClientPaymentsTab` takes `clientName` /
  `clientPhone` so the document can name who it is addressed to; both profiles pass them.
  ② the expanded **bill** is now one sectioned document: lines grouped by what they ARE —
  Service · Medication · Consumable · Other — each with its own subtotal, then discount and
  total, then a **Signed off** footer reading *Approved &lt;date&gt;* or *"Not signed off —
  the vet approves this on the visit."* A flat list of mixed services, drugs and
  consumables is what a vet had to check line by line.
- **Record impact:** 🟢 None — presentation of what is already loaded.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### feat: receipts open the REAL document; full settle returns its receipt  —  2026-08-04
- **What changed:** (user: "open actual recept"; "make the full settle return its receipt too")
  ① expanding a receipt now renders `ReconciliationDocument` — the same document the visit
  and client profile print — with clinic name, patient, client, **line items**, final
  amount, paid, balance and payment received, plus **Print** and **Open visit**. It was a
  three-row summary before. Line items come from `/visits/:id/invoice`, deliberately NOT
  the bill: reading a bill materializes a draft as a side effect, and the invoice is what
  the receipt is against anyway. A pre-157 receipt (issued per payment, no single visit)
  says so instead of rendering a document it cannot have.
  ② **the full settle now reports its receipt.** I said yesterday this needed a backend
  change — it did not. `visitsAPI.processPayment` has always returned the transaction and
  receipt; `handleProcessPayment` in `App.tsx` read the receipt number, applied it
  optimistically, and then returned `void`, so the caller could never see it. It now
  returns `{ transactionId, receiptNumber, amount }` and the visit's payment-posted screen
  shows the real receipt number and amount on a full settle, as it already did on a part
  payment.
- **Record impact:** 🟢 None — both read what the server already sends.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### feat: the visit settle gets its payment-posted screen  —  2026-08-04
- **What changed:** (user) the payment-posted panel and the settlement/allocation trail
  shipped earlier only on the client and patient **Financials** tabs. The **visit** settle
  — where staff actually are when they take money — only toasted. It now shows a
  confirmation: amount, receipt number, **outstanding after**, the per-visit allocation
  when one payment covered several, and a button straight to the receipt (or the
  reconciliation slip on a part payment). Green when it cleared, amber when a balance
  remains.
- **Record impact:** 🟢 None — reports what already happened.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** on a FULL settle the visit path goes through `onProcessPayment`, which
  returns nothing, so the panel reports the visit total with no receipt number and no
  allocation rows. A PART payment goes through `collect` and carries all three. Making the
  full path return its receipt is a backend change in the revenue-cycle lane.

### fix: visit-card menu follows the chain; richer pet card  —  2026-08-04
- **What changed:** (user: "menu is old old"; "improve card ui")
  ① the client profile's visit-card menu offered **Process Payment** and **Invoice** on
  every visit — including one still `IN_PROGRESS`, where paying 400s and the invoice does
  not exist. It now shows the ONE next act for that visit, read from the billing payload
  the page already loads: not finalized → *"Not finalized — finish the visit to raise its
  bill"*; finalized, no invoice → **Generate invoice** (into the visit's Bill tab, action
  pulsed); invoiced → **Settle invoice**; settled → **Receipt** + Invoice. Settlement is
  judged by `isSettled()` on the money, not the stale `isPaid` flag.
  ② the Pets tab card stopped being an avatar and four key/value rows: photo, name,
  deceased / scheduled chips, breed · species, sex · age · weight, three stat tiles
  (Visits · Vaccines · Weight) and any allergy / chronic-condition / health-alert chips.
  Card radius and padding pulled in to match the rest of the app.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the menu now depends on the billing payload having loaded. Before it
  arrives a visit falls back to `appt.isPaid`, so an unfinalized visit briefly shows the
  "not finalized" note rather than a wrong action — the safe direction.

### feat: revenue workflow queue on the front-office dashboard  —  2026-08-04
- **What changed:** the front desk gets its money to-do list, in the order the chain runs:
  **Bills awaiting review · Bills ready for invoice · Visits awaiting payment**, each with
  a count and a button into the place the work is done. Counts come from the bill queue the
  dashboard already loads, so it costs no extra request, and rows with a count of zero are
  hidden rather than shown as empty noise.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### feat: one revenue-status chip, a payment-posted panel, and the settlement trail  —  2026-08-04
- **What changed:** (user: "go") the last three gaps from the design audit.
  ① **`RevenueStatusChip`** — one component, one derivation, seven states
  (Bill draft · Bill approved · Invoiced · Part paid · Paid · Overdue · Credit). The same
  states were being re-derived and re-styled in every money list, so "Paid" was emerald in
  one place and slate in another and Overdue existed nowhere. `revenueStatusOf()` judges
  settlement on the MONEY (`outstanding`), never the visit's `isPaid` flag, which has been
  seen stale on prod. Used on the Bills rows and the account timeline.
  ② **Payment posted panel** — after collecting, what the SERVER did stays on screen
  instead of a toast: amount, receipt number, each invoice with what was applied and
  whether it cleared or has a remainder, and the client credit left. Read from the collect
  response, so it reports the allocation that happened rather than the one the UI
  predicted.
  ③ **Settlement trail** — every payment row has an **Allocation** toggle showing which
  visits and invoices the money hit. Voiding a payment reverses every invoice it touched,
  so seeing that set BEFORE voiding is the audit trail. Payments predating per-invoice
  allocation say so rather than rendering empty.
- **Record impact:** 🟢 None — all three read what already exists.
- **Data dependency:** the allocation list needs backend `3982f5b` (live on prod).
- **Rollback:** revert the commit and rebuild.

### feat: stage a vaccination PROTOCOL at visit creation  —  backend categoryKey
- **What changed:** a vaccination visit's staging area now offers **vaccination-category
  procedure recipes** as chips, beside the vaccine and package chips already there. Picking
  one applies the whole protocol (fees, products, diagnostics) when the visit is created.
- **⚠️ This is NOT a reinstatement of the picker removed on 2026-07-29.** That one was
  removed because "registration should capture who is being seen and why, not stage a
  protocol before anyone has looked at the patient" — and that still stands for general
  visits, which continue to send `procedureTemplateId: null`. This is scoped to
  **VACCINATION visits only**, where the protocol *is* the reason for the visit: you know a
  rabies shot is being given before the patient is examined.
- **Filtered on the STABLE category key**, never the display name — a clinic can rename
  "Vaccination" and a name match would silently find nothing (`project_category_stable_keys`).
  **Species-filtered** too, so a cat visit isn't offered the dog protocol; a recipe with no
  species means "any".
- **Single-select on purpose:** two protocols on one visit would double the shared fees, and
  the visit can still apply another from its own applied-procedure panel afterwards.
- **Loaded only for vaccination visits**, so no network call is added to a normal
  registration mount — the reason the old recipe list was deleted rather than left dangling.
- Applied via the existing `procedureTemplateId` contract, which App's create handler already
  honours through the same endpoint auto-apply uses, so stock, billing and deferred deduction
  behave identically to picking the trigger service by hand.
- **⚠️ A vaccination recipe with NO category stays invisible here, by design** — guessing from
  the name is the fragile matching the stable-key rule exists to prevent. On prod that is one
  row ("Rabbits vaccination"), a data gap to fix by categorising it, not in code.
- **Record impact:** 🟢 None — reuses existing endpoints.


### feat: overdue invoices, invoice counters, and a payer reference on collect  —  2026-08-04
- **What changed:** (user: "handle these then" — the top gaps from the design audit)
  ① **Overdue now exists.** `invoices.due_date` and its whole controller→service path were
  already there; the app simply **never sent one**, so every invoice had `dueDate = null`
  and nothing could ever be overdue. Generate invoice gains an optional **Due** date, and
  an invoice past it while still owing shows an **Overdue · Nd** badge. Blank still means
  due on receipt — the app does not invent payment terms.
  ② **Invoice counters** — Open · Overdue · Paid, as counts, above the invoice list
  (the reference design's ask). Due dates come from `invoicesAPI.list({clientId})`, since
  the billing payload's invoice stub carries no date.
  ③ **Payer reference** — an optional Ref field on the collect bar (M-Pesa code, cheque
  no.), shown on the payment row afterwards. Backend commit `3982f5b` stores it in the
  transaction's metadata.
- **Record impact:** 🔵 Low — a due date is written when generating an invoice; the
  reference is written with a payment.
- **Data dependency:** the reference needs backend `3982f5b`. Without it the field is
  simply ignored — nothing breaks.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** existing invoices all have `dueDate = null`, so **nothing shows as
  overdue until invoices are generated with a due date**. That is honest rather than
  back-dating terms nobody agreed, but it means the Overdue counter reads 0 on historical
  data.

### feat: collect shows before/after and who is recorded as receiving  —  2026-08-04
- **What changed:** (user, "Receive Payment" reference design) the collect bar gains the
  mockup's summary strip — **Outstanding before · Payment amount · Outstanding after ·
  Client credit after** — derived from the same numbers the collect call itself uses, so
  the preview and the outcome cannot disagree (credit drawn reduces the balance, a surplus
  adds to it). It also names **who the payment will be recorded against**.
- **Record impact:** 🟢 None — display only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Two fields from the mockup were deliberately NOT built, because the API cannot
  honour them:** ① **Reference** — `POST /clients/:id/collect` accepts no reference; the
  transaction's `reference` is derived from the receipt number. A box here would silently
  discard whatever was typed, so it needs a backend field first (revenue-cycle lane).
  ② **Received By** as an INPUT — the server records `req.user`, so a free-text name would
  put a different person on screen than on the record. It is shown, not typed. The rest of
  the mockup already exists: amount, method, per-invoice apply amounts, automatic /
  manual / selected allocation, and surplus-to-credit.

### feat: receipts open in place as the actual document  —  2026-08-04
- **What changed:** (user chose collapsibles over draggable windows) a receipt row showed
  a number and a total and nothing else. Clicking **Open** now expands it in place into the
  document: subtotal, discount, final amount, paid and any balance as real rows; the
  **visit it is a receipt FOR** (clickable through to that visit); and the payment(s) that
  produced it with method and date. Voided/un-issued receipts carry their reason. This
  completes the set — Bills and Invoices already expanded to their documents, receipts did
  not.
- **Record impact:** 🟢 None — reads what the billing payload already returns.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** a pre-157 receipt has no `visitId` (those were issued per PAYMENT, not
  per filled bill), so "Receipt for" shows the covered-invoice count instead of a visit —
  that is the old data being honest, not a lookup failure.

### feat: part payment on the visit; only invoiced visits offered alongside it  —  2026-08-04
- **What changed:** (user: "client might not pay in full so log outstanding but remember
  amount goes to client account then pays for this visit"; "if the visits are not invoiced
  dont show them here")
  ① the Settle Bill modal gains **Amount paid**. Blank (or exactly the total) keeps the
  original settle-in-full path untouched. A SHORT amount routes through
  `POST /clients/:id/collect` — the endpoint that records the money on the **client
  account** and then applies it to this visit's receivable — so the visit keeps a real
  balance instead of being marked settled. The field states the consequence live:
  *"KES 1,200 stays outstanding on this visit. The KES 2,000 is recorded on Charity's
  account and applied here, so both sides reconcile."* Overpaying says the excess lands as
  credit. `onProcessPayment` has no amount parameter at all, which is why it could only
  ever settle in full.
  ② **Other outstanding** now lists only visits that are BOTH invoiced and collectable.
  Ticking an unfinalized one sent it to collect and came back **400 — "3 of the selected
  invoices are not finalized yet"**: the server refusing work the UI should not have
  offered.
- **Record impact:** 🔵 Low — a part payment writes a transaction + settlement against the
  client account, exactly as the Financials collect flow does.
- **Data dependency:** None — `collect` already accepted `amountTendered`.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the part-payment path does NOT go through the payment gateway. A short
  amount is recorded directly; STK/card remains full-settlement only.

### fix: Invoice tab appeared on an approved-but-uninvoiced bill; pages go full width  —  2026-08-04
- **What changed:** (user) ① the visit's **Invoice** tab was gated on
  `!liveBill.editable` — but an APPROVED bill is already locked, so the tab appeared the
  moment the vet signed off, before any invoice existed ("i have not generated invoice but
  i can see it"). It now requires a status that only exists AFTER generation —
  `INVOICED` / `PAID` / `RECONCILED` (plus legacy `isPaid`). `ISSUED` is deliberately
  excluded: pay-first quotes a bill without producing an invoice document.
  ② the page shell drops its `max-w-[1800px]` cap for `w-full` ("occupy space please dont
  shy") — the cap left a wide monitor with a dead band on the right while bill tables and
  card grids stayed cramped. Still LEFT-aligned with the inset set once, no `mx-auto`.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the width change is GLOBAL — every clinic, admin, supplier and
  livestock page now fills the viewport. Wide tables that relied on the cap to stay
  readable will stretch; check the admin list pages on a large monitor.

### fix: removing the PRIMARY encounter claimed success and changed nothing  —  2026-08-04
- **What changed:** (user: "says deleted and not working") the encounter-chip ✕ ran its
  removal, hit the `isPrimary` branch — where the API **refuses** to delete, by design,
  because the primary encounter is what the visit IS — and then fell through to
  `toast.success("… removed from this visit")` and a "removed" journey event anyway. The
  chip stayed, the workflow stayed, and the app said it had gone. The code comment even
  said *"Primary rows are refused by the API by design — surface that rather than
  pretending"*; it then pretended. That branch now returns early with an explanation of
  what actually happened — **its services were removed, the encounter stays** — and how to
  change what the visit is.
- **Record impact:** 🟢 None — the services were always being deleted; only the reporting
  was wrong. No journey event is emitted for a removal that did not happen.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the ✕ on a primary chip still **deletes that encounter's services and
  their charges** before discovering it cannot remove the encounter. That is pre-existing
  behaviour and it is destructive — the message now says so instead of hiding it behind a
  green tick, but the order (delete services, then find out) is worth fixing properly in
  the workflow lane.

### fix: Visit team dead-ended on a visit with no encounter  —  2026-08-04
- **What changed:** (user: "i cant add or remove staff from visit") staff are recorded
  against an **encounter** (`visit_encounter_staff`), not the visit — the groomer attended
  the groom, the vet attended the consult, and one visit-level "attending staff" cannot
  express that. But a visit with **no encounter yet** had nothing to attach anyone to, and
  the panel just said "add one in Clinical Workflow" and stopped. The empty state now
  explains why, and offers **Add &lt;type&gt; encounter** — creating the visit's primary
  encounter from its own `encounterType` via `POST /appointments/:id/encounters`, after
  which the normal picker works. Hidden when the record is locked.
- **Record impact:** 🔵 Low — the button CREATES an encounter on the visit (the same row
  Clinical Workflow would have made). Nothing else is written.
- **Data dependency:** None — the endpoint is long live.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** it creates the PRIMARY encounter for the visit's own type. If the work
  was actually a different type (a groom on a vet visit), add that encounter in Clinical
  Workflow instead so the record reads correctly — this button is the "the visit is what
  it says it is" shortcut, not a type picker.

### fix: the LAST result in the service search couldn't be clicked  —  no migration
- **What changed:** (user, 2026-08-04: "i cant add the last option") `InlineServiceSearch`
  rendered its dropdown as an `absolute` child. That works everywhere except the place it
  matters most — the wizard's running-bill rail is `max-h-[72vh] overflow-y-auto`, and an
  absolutely-positioned element is **clipped by any scrollable ancestor**. The bottom result
  (usually the violet PROCEDURE row) rendered half-cut at the panel edge and the clipped part
  was unclickable.
- **It looked like a broken procedure handler and was pure layout** — `onAddProcedure` was
  wired correctly the whole time.
- **Fixed with a portal** to `<body>` using fixed positioning, which escapes every ancestor's
  overflow. The position is re-measured on scroll and resize, because a fixed element does not
  follow its anchor on its own, and the list **flips above the input** when there isn't room
  below — otherwise a short viewport reproduces the same bug in a different form.
- `z-[60]` clears the wizard's sticky bottom bar (z-40).
- **Record impact:** 🟢 None — presentational.

### ui: "Bill & Invoice" link in the Running Bill header  —  no migration
- **What changed:** (user) the rail's header gets a link straight to the Bill & Invoice tab.
  The rail is a summary; the full document lives on that tab, and there was no way through
  from here.
- **Record impact:** 🟢 None.


### flow: the visit footer names the real stage; collect gains allocation order  —  2026-08-04
- **What changed:** (user: "status inconsistencies … it is generate invoice here after
  generate & approve bill, then moves to invoice tab to Settle Invoice not Bill … or just
  add option oldest/highest amount, lowest amt, most recent")
  ① the visit's sticky footer said **"Awaiting payment · Settle bill"** over a bill that
  was still a DRAFT. It is now derived from the bill's own status and offers exactly one
  next act along **Bill → Invoice → Payment**: `Bill · draft` → **Approve bill**;
  `Bill approved · awaiting invoice` → **Generate invoice**; `Invoiced · awaiting payment`
  → **Settle invoice**; `Issued · awaiting pay-first` → **Collect pay-first**; then
  *Settled*. Approve and Generate jump to the Bill tab and pulse the real button (the
  split-invoice choice lives there and is not duplicated).
  ② the collect flow's AUTO split gains an **order**: Oldest first (the server's own
  default), Most recent first, Highest amount first, Lowest amount first. Non-default
  orders are computed client-side and sent as explicit `allocations`, because the server
  only knows FIFO and would otherwise silently fall back to it.
- **Record impact:** 🔵 Low — the allocation order changes WHICH invoices a short payment
  clears. The amount taken is unchanged.
- **Data dependency:** None — `collect` already accepted `allocations`.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** "Settle invoice" now only appears once an invoice EXISTS. A bill that
  is approved but not invoiced offers Generate invoice instead — that is the chain the
  user asked for, but it is one more click than the old footer, which would settle
  anything.

### feat: start the inpatient treatment plan from the visit's Treatment step  —  backend 132
- **What changed:** (user, 2026-08-04) the vet-visit wizard's **Treatment** step now shows the
  same **Treatment plan** panel as the inpatient chart, so the plan can be drafted at the
  moment the vet decides to admit — or left blank and filled in later from the daily log.
- **Only once the admission exists** (`visit.hospitalizationId`): the plan hangs off a
  hospitalization, so before admit there is nothing to attach it to. The step already knew
  this state — it renders the "Inpatient — chart runs on the Admission step" badge from the
  same field.
- **Same panel, same data** — whichever end it is started from, it is one plan, not a second
  copy that could drift from the chart's.
- Labelled optional on the step, because leaving it blank is a legitimate workflow.
- **Record impact:** 🟢 None — reuses the existing plan endpoints.


### flow: Skip now says whether it DEFERS the follow-up or drops it  —  2026-08-04
- **What changed:** (user) "Skip for now" hid an important difference. **Inpatient
  discharge and boarding check-out already raise this same gate**, so on a visit with an
  open stay — the surgery→inpatient case — skipping at finalize genuinely defers: the
  follow-up is asked again when the patient actually leaves. With no stay, nothing asks
  again and the follow-up is simply gone. The gate takes a new `askAgainAt` prop and the
  panel now states which of the two is happening: *"Skipping is fine here — this patient
  isn't leaving yet, so you'll be asked again at discharge"* vs. an amber *"Skipping
  leaves this visit with no follow-up…"*. `VisitDetailView`'s pre-receipt gate (the one
  hit when coming off surgery to take payment) derives it from
  `hospitalizationId` / `boardingStayId`.
- **Record impact:** 🟢 None — copy and a hint; the skip path is unchanged.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the deferral is a consequence of the discharge/check-out gates
  existing, **not** a stored flag. If either of those gates is ever made optional, a
  skipped follow-up on a stay becomes silently lost and this copy becomes a lie.

### fix: logged consumables were INVISIBLE on the running bill — and missing from its total  —  no migration
- **What changed:** (user, 2026-08-04: "i added gloves here and not showing") the workflow's
  Running Bill rail listed only `visit.tasks`, so a consumable logged **without a parent
  task** — gloves, a syringe, a vial used outside a service — left the rail reading
  **"No services yet · KES 0"** while the bill charged for it anyway. The rail now lists them
  and includes them in its total.
- **Two separate causes, both fixed:**
  1. **Not listed** — the rail mapped `tasks` only. The server's `snapshotLines` has always
     included standalone billable consumables; the rail simply never showed them.
  2. **Not counted** — `visit.totalCost` is recalculated server-side from **tasks only**
     (`appointmentMedication.service` sums `appointment_tasks.price`), so a standalone
     consumable never reaches it. The rail now shows `totalCost + standalone consumables`,
     which agrees with what the bill will actually charge rather than with a column that
     doesn't count them.
- **The filter matches the server's exactly** — `billable` and no `taskId`. A consumable
  attached to a task already has its cost folded into that task's price, so listing it
  separately would read as a double charge.
- **Why it matters:** staff logged an item, saw KES 0, and had no way to tell it would still
  be billed. This was a trust problem, not a cosmetic one.
- **Record impact:** 🟢 None — display only. **No bill was ever wrong**; only the rail was.

### ui: hide "Hospitalize / In-Patient" from the workflow header  —  no migration
- **What changed:** (user) the button is commented out, not deleted — `onHospitalize` stays
  wired end-to-end (props, mobile ⚠ menu, admit flow), so restoring the entry point is a
  one-line change. **Admission is still reachable** from the mobile ⚠ menu and the inpatient
  module; it has not been removed from the app.
- **Record impact:** 🟢 None.


### feat: structured TREATMENT PLAN on the inpatient chart  —  backend 132
- **What changed:** (user, 2026-08-04) the inpatient chart gains a **Treatment plan** panel:
  sections the clinic names itself — *Medication plan*, *Feeding plan*, anything — each
  holding planned items searched straight out of inventory (drugs, food, any consumable),
  with quantity, frequency, route and AM/MIDDAY/PM/NIGHT slots.
- **Free-text items are allowed** alongside catalogue ones, so "boiled chicken" is a valid
  plan line with no inventory row behind it.
- **⚠️ Labelled "Plan only · not billed" on the panel itself.** A screen listing drugs and
  quantities *looks* billable; nothing here charges or deducts stock. Administration stays on
  the MAR / consumables path, which is what reaches the bill.
- The original free-text `feedingInstructions` / `medicationInstructions` are **still shown**:
  132 copied them into sections verbatim, and an admission written before the structured plan
  must not look as though it lost its instructions.
- Read-only once discharged — the plan is part of the record.
- **Record impact:** 🟢 None — reads/writes the new plan tables only.


### flow: the follow-up reminder can be skipped — a visit that isn't ending shouldn't be gated  —  2026-08-04
- **What changed:** (user: "the flow is ruined by it … can we even avoid reminder till the
  visit is to close and here another encounter is about to start") `FinalizeReminderGate`
  was a STRICT gate — no reminder, no finalize, with a deceased patient the only bypass.
  It now offers **Skip for now**. The trigger case: coming off a surgery to take payment,
  where the visit immediately carries on into an inpatient stay with its own treatment and
  feeding plan — nothing is closing, so demanding "the next follow-up" interrupts the one
  thing the user came to do. Skip sends `null`, the same "finalize with no reminder"
  signal the deceased bypass already used, so every call site (visit detail, inpatient
  chart, grooming drawer, boarding stay) handles it with no plumbing. The amber banner
  stops claiming a reminder is required and says to skip when the visit is carrying on.
- **Record impact:** 🟢 None — skipping writes nothing; it just doesn't create a reminder.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** a skipped visit has **no follow-up reminder at all** — it will not
  appear on the Reminders page or drive a next appointment. That is the point, but it
  removes the safety net that made every finalized visit produce one, so a clinic relying
  on the gate for recall will now see gaps unless staff set them at discharge.

### feat: added services can be removed again; boarding + surgery match grooming  —  2026-08-04
- **What changed:** (user: "allow to remove too", "update like grooming", "this to the
  bottom")
  ① `AddCategoryService` chips can now be **taken off**: an "· Added" chip carries an ✕
  that deletes the task. It needs the task id, so callers pass a new optional `existing`
  ({id, name}) alongside `existingNames` — omit it and the chips stay add-only. Wired on
  the **grooming**, **surgery** and **boarding** pages. The API answers 409 when a task
  already carries work (a module record, logged consumables); that message is surfaced
  rather than a bare failure.
  ② the **boarding stay page uses the shared picker** instead of its own copy. The two had
  already drifted — the shared one also matches a service's `workflowScope`, boarding's
  only matched the category name, so some grooming services were pickable on one page and
  not the other. ~40 lines of duplicated state/handler deleted.
  ③ the **surgery record page goes one-column** like boarding and grooming: status,
  timing, complexity, notes format and Save Record run full width **below** the record
  instead of in a right rail.
- **Record impact:** 🔵 Low — removing a chip DELETES that visit task (and any charge it
  carried). It is a deliberate click on an explicit ✕, and the server refuses when work
  already exists on the task.
- **Data dependency:** None — `DELETE /appointments/:id/tasks/:taskId` is long live.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** removing a service removes its BILL LINE too. That is the point (it is
  how a mis-added service gets undone), but it is the first place in these pickers where a
  click destroys something — hence the 409 guard and the explicit ✕ rather than a
  click-the-chip-to-toggle.

### page: Financials restructured — one tab row, cards above it, filters on top, balance settles  —  2026-08-04
- **What changed:** (user, four items) on BOTH the client and patient profiles:
  ① the header's **Outstanding Balance** cell is a button — it opens Financials → Invoices,
  the view that can actually take the money — and says "click to settle" when something is
  owed. The **Current Balance** stat card does the same.
  ② the five **stat cards moved above the tab row**: they describe the account, so they now
  stay in view on every sub-view instead of living inside Overview.
  ③ **the two chip rows became one.** The sub-tabs (Overview · Bills · Invoices · Receipts ·
  Statements · Discounts & Credits) and the timeline's "Show" chips (Everything · Bills ·
  Invoices · Payments · Credits · Refunds) said the same words twice. One row now:
  **Overview · Bills · Invoices · Payments · Receipts · Credits · Refunds · Statements ·
  Discounts & Credits**. Payments became a real view (`ClientPaymentsTab only="payments"`);
  Credits and Refunds pin the timeline to that kind via the hub's new `kind` prop.
  ④ the **date picker + Filters sit at the very top**, above the cards, and Filters opens a
  **collapsible panel in the page flow** (theme card, From/To/min-amount/outstanding-only
  plus 30d/90d/YTD presets) instead of a floating popover. Filter state lifted out of the
  hub into the page (`useAccountFilters`).
- **Record impact:** 🟢 None — layout, navigation and read-side filtering only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** `ClientAccountHub` no longer renders its own stat cards or filter bar —
  a page mounting it must render `AccountStatCards` / `AccountFilterBar` itself and pass
  `filters`. Both profiles do; any new call site must too, or it gets a bare timeline.

### feat: assign staff to a SERVICE or PROCEDURE from the Visit team panel  —  backend 106+125
- **What changed:** (user, 2026-08-04) each encounter in the Visit team panel now lists its
  **services & procedures** with an optional staff picker, plus a **Via services** section
  showing who was credited through a service rather than added to the encounter directly.
- **One number, two routes in:** service/procedure attribution rolls up into the same
  encounter stats, so assigning the surgeon on the procedure credits that encounter without
  adding them twice. Kept visually distinct, and saving the encounter team never overwrites
  service-level attribution.
- **Optional by design** — a blank service is normal; the encounter team still covers it.
- **⚠️ Staff fees are INTERNAL and never billed** (rule from 106), so no money is shown.

### ui: boarding + inpatient care logs are now horizontal DAY TABS  —  no migration
- **What changed:** (user: "auto generate tabbed horizontal scrollable days plan … each
  coming under day 1, 2, 3") the care log rendered **every** day of the stay stacked
  vertically, so a two-week boarding was a wall of cards to scroll past just to reach today.
  It is now an auto-generated, horizontally scrollable strip of **Day 1 · Day 2 · Day 3 …**
  tabs, with only the selected day's entries (Fed AM / Fed PM / Walked / Meds / add entry)
  below it.
- Each tab carries a **dot** when something is recorded that day, so gaps stay visible
  without opening every day — the reconciliation property the stacked list existed for.
- Defaults to **Today** when the stay covers it, else the latest day.
- The full day list is still walked internally so `dayNo` and the **nights-based** rate stay
  correct for whichever day is shown — the final calendar day of a multi-day stay starts no
  new night and still shows stay KES 0, matching what the bill accrues.
- Applied to **both** the boarding stay page and the inpatient chart, which had the identical
  pattern.
- **Record impact:** 🟢 None — presentational.


### feat: clinical pages join the grouped permissions; the visit record goes read-only without the grant  —  2026-08-04
- **What changed:** (user) the catalog gains a **Clinical** group — Clinical records, Visits,
  Reminders, Inpatient, Boarding, Grooming, Surgery, Laboratory, Imaging — each with
  access-page + create/edit/delete, and all of it appears in the staff Permissions editor
  automatically (it renders whatever the catalog defines, grouped the way the sidebar reads).
- **The visit's clinical tabs go read-only** for anyone without `clinical:edit`. Rather than
  a new fence, this reuses the wizard's OWN `locked` mode — *"Navigate the steps to review"* —
  so a front-desk user can still read the whole record, step by step, and only editing is
  off. Its banner gained a `lockReason`: a permission lock says *"Read-only — clinical
  records"* instead of the billed lock's *"Visit closed & billed"*, which would have sent
  someone hunting a bug that isn't there. Emergency triage uses its existing `readOnly` prop
  for the same reason.
- **Page gating now actually bites.** The module check moved to the TOP of `App.canAccess`:
  `openViews` and the category-scope check both return `true` early, so a revoked clinical
  page would have opened anyway. Every preset still grants view on every module, so nothing
  changes until an owner takes one away.
- **Record impact:** 🟢 None — read-only gating.
- **Data dependency:** the backend's `requireModule` on the clinical write routes. Deploy
  together: FE-only leaves the writes open, BE-only shows controls that 403.
- **Rollback:** revert both commits together.
- ⚠️ **Still to do:** the module RECORD PANELS (vaccination, deworming, boarding care sheet,
  inpatient chart, surgery record) do not hide their own buttons yet — their writes are
  blocked server-side with a clear message, but the buttons still render for a read-only
  user. The visit workflow, the main clinical surface, is fully handled.

### feat: Visit team panel — see and reassign who worked the visit  —  backend 127
- **What changed:** (user, 2026-08-04) a **Visit team** panel fills the empty half of the
  visit's Follow-Up & Reminders tab: who **registered** the visit (front desk) plus, per
  encounter, who attended — with assign, remove and star-to-make-lead.
- **Per encounter, not per visit**, because that is the unit the work happened in: the
  groomer attended the groom, the vet the consult.
- Optimistic updates, reverted from the server response so a rejected save can't leave a
  phantom assignee. Read-only once the record locks — attribution is part of the record.
- **⚠️ Staff fees are INTERNAL and never billed** (rule from 106), so no money is shown.
- **Record impact:** 🟢 None — reads the existing attribution tables.

### ui: grooming record — actions and status pinned to a fixed bottom bar  —  no migration
- **What changed:** (user: "move the side panel down and fixed bottom … if many button some
  can open as menu") the bottom card on the grooming record page becomes a **fixed bottom
  action bar** (`components/clinic/shared/RecordActionBar.tsx`, reusable by the other module
  record pages). Status chips sit left, actions right, and anything past the inline limit
  collapses into a **More** menu so the bar never wraps into a second row.
- **Why:** on a long report you had to scroll past everything to change the status or jump to
  the visit.
- Offset by `--vh-sidebar-w` so it doesn't sit under the nav, with `env(safe-area-inset-bottom)`
  padding; `RecordActionBarSpacer` keeps the bar from covering the last of the content.
- The menu closes on outside click — a fixed menu left open while the page scrolls beneath
  reads as a stuck overlay.
- **Record impact:** 🟢 None — presentational.


### page: the pulse band follows the day picker; staff get their own band; attendance defaults to you  —  2026-08-04
- **The pulse band now follows the picker.** `ConversionPulse`, `CheckoutsCard` and
  `StaffTalliesCard` send the picked day to the server as `start`/`end`, which REPLACES the
  rolling 7-day window (backend change shipped with this). Pick a day and the band reports
  that day: the headline switches to the span's total for a multi-day pick (it used to show
  only the window's last day), the mini-trend relabels itself, "Checkouts" becomes releases
  expected inside the range, and staff activity says the range instead of "7 days".
  All three share one endpoint, so they share one window by construction.
- **Partner requests and the bills queue follow it too.** On **today** both stay the full
  work queue — backlog included, because a bill unapproved since Monday is exactly what an
  owner opens that card to find. Point the picker elsewhere and they narrow to that range.
- **Outstanding AR deliberately does NOT follow it** and now says "as of now" on the tile. A
  balance owed has no version for last Tuesday without replaying settlement history; a tile
  silently showing today's number under another date would just be wrong.
- **Staff get the analytics band they were missing.** New
  `components/clinic/dashboard/roles/StaffPulse.tsx` at the top of every role dashboard:
  my visits (assigned / clinic total), done + in progress, waiting on me, attended
  (encounters + service lines), and my internal fees — labelled *clinic cost, never billed*.
  Attendance comes from the same `staffTallies` rollup the owner's card uses, so the two can
  never disagree.
- **Attendance now defaults to the person doing the work:**
  - `NewVisitView` set lead staff to *the first VET in the clinic*. A second vet creating a
    visit silently attributed it to a colleague, and every staff tally inherited that. It now
    prefers **the logged-in user** when they are on the clinical staff list, falling back to
    the old order for a non-clinical user (front desk booking for someone else).
  - `AttendingStaffEditor` gains a one-tap **+ Add me** when you are not already on the line.
    It does not write by itself — a silent server write from a render would fight a second
    editor on the same visit.
- **Record impact:** 🔵 Low — no new writes, but visits created from now on carry the
  creator as lead clinician instead of the first vet, which is what staff tallies count.
- **Data dependency:** the backend's `start`/`end` params on `GET /summaries/conversions`.
  Deploy both together; without it the band ignores the picker (it degrades, it does not break).
- **Rollback:** revert; every param is additive.
- ⚠️ **Watch out:** three cards each call `/summaries/conversions` separately, so changing
  the day fires three identical requests. That predates this change (they were always three
  calls); it is now three calls *per range change*. Worth collapsing into one shared fetch if
  the endpoint ever gets slow.

### page: a day picker on every dashboard, for every role  —  2026-08-04
- **What changed:** (user) the date-range picker that used to sit on the old Clinic Today
  tab is back, and now every dashboard has one — owner/admin **and** the front office, vet,
  groomer and generic staff views. Same control as the Visits list. Defaults to today;
  clearing it snaps back to today; a range (not just a single day) works.
- **What follows the picker:** the work-in-progress strip, every stat tile derived from the
  day (visits, walk-ins, waiting, new clients, revenue, average bill, pending/awaiting/paid),
  the bills/awaiting/paid cards, and the reminders + appointments lists. Copy follows too —
  "Visits today" becomes "Visits", "Paid today" becomes "Paid", and the subtitles name the
  day, so a screen showing last Tuesday never claims to be today.
- **Deliberately NOT re-scoped:** the conversion-pulse band, patient checkouts, partner
  requests and staff activity. Those are server-computed over a fixed 7-day window
  (`/summaries/conversions`), so pointing them at an arbitrary day would need an API change,
  not a filter. Same for outstanding AR and stock alerts, which are "as of now" by nature.
- **Also fixed:** the generic staff dashboard picked today with `toISOString().slice(0,10)`
  — UTC — so a Nairobi evening (GMT+3) counted as *tomorrow's* appointments from 21:00. It
  now uses the same local-day comparison as everything else.
- **Record impact:** 🟢 None — filtering only.
- **Data dependency:** none new. A non-today selection reads `GET /reminders` (list) instead
  of `GET /reminders/today`, which cannot answer for another date; both already exist.
- **Rollback:** revert the commit.
- ⚠️ **Watch out:** the tiles filter the visits **already in DataContext**, which is the
  clinic's loaded working set — not a server query for that date. Go far enough back and the
  numbers thin out because those visits were never fetched, not because nothing happened.
  Finance & BI remains the authority for historical revenue.

### feat: grouped page permissions — "access page + create/edit/delete", the way the sidebar reads  —  2026-08-04
- **What changed:** (user) one permission vocabulary replacing two that never met. New
  `constants/modulePermissions.ts`: a grant is `module:action` — `procedures:view` (access
  the page) plus `create` / `edit` / `delete`, and `products:stock` for receiving and moving
  stock. Covers the **Inventory & Billables** group: Products · Services · Procedures ·
  Billables · Visit Workflows · Packages.
  Three rules hold it together: `:view` **is** the page grant (no second token list); any
  action grant **implies** `:view`; role presets are written in the same vocabulary.
- **Why it was needed:** `PAGE_ACCESS_ITEMS` (5 coarse `VIEW_*` tokens) was the only thing
  `App.canAccess` and the sidebar read, while `ALL_PERMISSIONS` (34 granular ids) had
  **3 call sites in the entire app** — so most of the staff permissions editor was a dead
  switch, and every page in this group returned `true` from `canAccess` regardless.
- **Where it bites:** `App.canAccess` + the sidebar now gate these views on `<module>:view`
  (a revoked page leaves the nav instead of sitting there and hitting "Access Restricted"),
  and the pages hide the actions you don't hold: Products (Add Item, Update, Set price,
  Receive/Adjust stock), Services (Add Service, add category), Procedures (New, edit,
  delete), Workflows (New, customise/fork, deactivate — on top of the plan gate), Packages
  and Service Bundles (New, edit, delete).
- **New editor:** `components/clinic/staff/ModulePermissionsEditor.tsx` on the staff
  Permissions tab — one row per page, one chip per action, four states: **from role**
  (seafoam) · **granted** (indigo) · **taken away** (rose) · off. Clicking a role-default
  chip DENIES it, stored as `-products:create`; the old editor silently refused to untick
  role defaults (its own comment: *"we need to track removed permissions differently"*).
  The flat catalog stays below as "Other permissions" for groups not yet migrated.
- **Record impact:** 🟢 None — reads/writes `users.customPermissions`, which already exists.
- **Data dependency:** backend `src/middleware/modulePermission.ts` must be deployed **with
  this** — it enforces the same grant ids on the API. FE-only would leave writes open;
  BE-only would show buttons that 403.
- **Rollback:** revert both commits together.
- ⚠️ **Watch out:** the role presets are duplicated in the backend middleware on purpose
  (`requireRole` expands STAFF to every job designation, so it cannot express these rules).
  Change one copy, change the other. Presets are **generous on view, strict on writes** — no
  clinic user loses a page, but procedures / packages / bundles / stock takes / transfers,
  which had no gate at all, become vet/pharmacy/owner work.

### page: the owner's dashboard first tab now uses the role-dashboard arrangement, with more stats  —  2026-08-04
- **What changed:** (user) full-access roles (owner / manager / admin) open the Dashboard's
  **Clinic Today** tab onto the same layout every other role already gets — *today's work in
  progress* strip → stat tiles → cards — instead of the day agenda. New
  `components/clinic/dashboard/roles/OwnerDashboard.tsx`.
  Because the owner is the one person who wants the day AND the money AND what needs
  chasing at a glance, the tile set is **twice as wide as the front desk's**: row 1 =
  visits today (in-progress · done), walk-ins, waiting to be seen, new clients, revenue
  today, month to date; row 2 = pending payments, outstanding AR, bills to action, average
  bill, reminders due (overdue count), stock alerts (out · low). Tiles deep-link to
  Visits / Clients / Billing / Reminders / Inventory.
  Cards: bills needing action · awaiting payment · paid today, then owner's-day checklist ·
  waiting to be seen, then the existing reminders / today's appointments / inventory-alerts
  lists. The clinic-wide bands are **kept**: conversion pulse, patient checkouts, partner
  requests and staff activity all still render (they are exported from `ClinicTodayView`).
- **What was replaced:** the `<ClinicTodayView>` day agenda + date range picker on that tab.
  Per the user it is **commented out in `App.tsx`, not deleted** — the component and its
  import are untouched, so putting it back is uncommenting one block.
- **Record impact:** 🟢 None — read-only dashboard; the day checklist is localStorage only.
- **Data dependency:** None new. Uses `GET /bills`, `GET /receivables/ageing`,
  `GET /reminders/today` and `GET /summaries/conversions` — all already live.
- **Rollback:** revert the commit, or swap the two blocks in `App.tsx` back.
- ⚠️ **Watch out:** *Month to date* and *Average bill* are derived from the visits already
  in DataContext, not from the ledger — they are a pulse, not the books. **Finance & BI**
  (tab 2) remains the authority on revenue.

### page: boarding care sheet reads as rounds; one column; rate inherits the clinic default  —  2026-08-03
- **What changed:** (user, three items)
  ① **Daily sheet = timed entries.** Each day is now ONE block listing its rounds —
  `08:12 · Fed AM · Walked · stool normal`, `13:40 · Meds`, `18:05 · Fed PM` — with an
  entry count and **+ Add entry** on the day. Multiple logs per day always saved fine, but
  each rendered as its own "Day 3" card, so three rounds looked like three days. Sorted by
  the log's own timestamp (`logDate`, which carries the chosen time; `createdAt` for rows
  written before back-dating existed).
  ② **One column.** The stay context / actions / checkout rail moves from a third of the
  width beside the care sheet to **full width underneath it**, on the boarding stay page
  and — same change — the grooming record page (its sticky side rail is gone too).
  ③ **Daily rate inherits.** The stay page falls back to the clinic's Billables →
  Default Daily Rate when the stay has none, for the per-day charge lines and the accrual,
  and the pricing editor pre-fills with it. The accrual says so: *"clinic default — save
  the price to pin it to this stay."*
- **Record impact:** 🟢 None — the rate fallback is display-only; nothing is written until
  you save the price.
- **Data dependency:** None. The server already copies the clinic rate onto a stay AT
  ADMIT; this covers stays admitted before the default was set.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the inherited rate is NOT stored on the stay. Checkout bills from
  `stay.dailyRate`, so a stay showing the amber "clinic default" note will bill **zero
  stay charge** until someone saves the price. That is why the note is there.

### fix: a typed portion no longer has to land on the stepper grid  —  2026-08-03
- **What changed:** (user) the portion input carried `step={0.1}` from the stepper, so the
  browser rejected anything off that grid — typing `0.06` (120 g of a 2 kg bag, a real cat
  meal) raised *"the two nearest valid values are 0 and 0.1"* and blocked the form. The
  input is now `step="any"`; the −/+ buttons still move in tenths and the ¼ ½ ¾ chips are
  unchanged.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### fix: the food picker hid stock the clinic actually holds  —  2026-08-03
- **What changed:** (user: "i know i have beef") the boarding/inpatient food search
  whitelisted items whose name or category matched `food|diet|kibble|feed|nutri` and
  **filtered everything else out**, so a clinic stocking "Beef chunks 1kg" under
  Consumables was told *"No food matching beef"* while holding exactly that. The search
  now covers **all** inventory and merely **sorts** food-looking items first; the
  keyword list was widened (meat, beef, chicken, fish, lamb, treat, biscuit, milk,
  formula, pellet, mash, hay) but only for ranking. Result rows show the item's category
  so an unusual pick is a visible choice, and the empty state no longer claims the item
  isn't food — it says nothing in inventory matches.
- **Record impact:** 🟢 None — search/display only. Picking still writes the same
  `inventoryItemId` + portion and derives the rate the same way.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### feat: feeding programs reach Pro AND Enterprise; portion is a quantity picker  —  2026-08-03
- **What changed:** (user: "pkg to be available to enterprise too", "in food obviously i
  would not use full bag, so add quantity picker")
  ① `capability:feeding-programs` is now in the admin feature catalog and has FEATURE_COPY,
  and **backend 131** grants it to Pro and Enterprise. It was gated in the UI and told the
  user "Available on Pro" while **no package carried the key at all** — so the checkbox was
  locked on every plan, Pro included. Upsell copy now names both plans.
  ② Portion / meal stops being a bare decimal box: −/+ steppers (0.1), quick **¼ ½ ¾ 1**
  chips, and a live **≈ N g** readout derived from the pack size in the item name
  (`… 2kg` → ¼ = 500 g). The rate is still `portion × unit price`, unchanged.
- **Record impact:** 🟢 in the frontend. Backend 131 is 🔵 — it appends one key to two plan
  rows.
- **Data dependency:** **131** must be applied or the checkbox stays locked (it fails soft:
  the card works, only the save-program tick is disabled).
- **Rollback:** revert the commit; to undo the grant,
  `array_remove(feature_keys, 'capability:feeding-programs')` on those rows.
- ⚠️ **Watch out:** the gram readout is parsed from the item NAME, so it appears only when
  the name carries a pack size. Absent, not guessed — the portion itself is still in the
  item's own unit, which is what gets billed.

### fix: YTD and lifetime are two figures; bigger client portrait  —  2026-08-03
- **What changed:** (user: "split them properly, YTD and lifetime separate")
  ① the client card's `Value (YTD)` tile had always printed `client.totalSpent`, which is
  LIFETIME — the label was simply wrong. The caption under the balance now reads
  **`X YTD · Y lifetime · N visits`**, with YTD computed from paid visits since 1 Jan.
  ② the patient header's single "Spend on this patient" becomes **Spend (YTD)** and
  **Spend (Lifetime)** — a 5-cell strip — both counting what was actually PAID on that
  patient's bills, not what was charged. ③ the client profile portrait grows from
  `w-14/16` to `w-24 sm:w-32`, matching the patient profile (portal "P" badge scaled).
- **Record impact:** 🟢 None — reads only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the two figures come from different sources by design — YTD is derived
  client-side from the visits/bills in view, lifetime is the server's `totalSpent`
  aggregate. They will not tie exactly if a payment sits outside the loaded window.

### ui: client card rebuilt — money leads, fewer boxes, today's visit + due reminder  —  2026-08-03
- **What changed:** (user: "too many boxes", "weak hierarchy", "general outlook n feel n
  can have most important data eg reminders, today's visit shown if exist")
  ① the three grey contact pills become plain icon lines. ② the six equal stat tiles
  become **one hierarchy**: the balance is the headline (2xl mono, rose when owed /
  emerald when settled) with lifetime + visit count as its caption; patients render as
  clickable **avatars** rather than a comma-joined string; Next Appt keeps its own column
  with last-visit and joined-on demoted to a meta line. ③ new chips show **Today · <pet>**
  when the client has a visit today and **Reminder <date> / Reminder overdue** for the
  soonest pending reminder across their patients — `remindersAPI.list({status:'PENDING'})`
  loaded once per view and grouped by pet, the same pattern the patients list uses.
- **Record impact:** 🟢 None — reads only.
- **Data dependency:** None. The reminder fetch is best-effort: if it fails the chips
  simply don't render and the rest of the card is unaffected.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** Value (YTD) is no longer its own tile — lifetime spend now sits in the
  caption under the balance, and is still `hasFullAccess`-gated.

### ui: patient card carries more, reminders move right; pet photos on the client profile  —  2026-08-03
- **What changed:** (user) ① the appointment + reminder chips move out of the left column
  into the **right** column, under the upcoming-visit badge — left is identity + owner,
  right is "what's due". ② the stats strip goes from 2 tiles to **4** — Weight · Visits ·
  Vaccines · Sex (with `·N` for neutered) — and a clinical-flag row appears under it when
  the patient has allergies, chronic conditions or staff health alerts (2 + 2 + 1 shown).
  ③ the client profile's two pet-card grids (Registered Pets, and the Pets tab) render
  `PetAvatar` instead of a hardcoded dog/cat emoji, matching the patients list.
- **Record impact:** 🟢 None.
- **Data dependency:** None — `vaccinationCount`, `gender`, `isNeutered`, `allergies`,
  `chronicConditions` and `healthAlerts` all ride on the existing patient payload.
- **Rollback:** revert the commit and rebuild.

### fix: "View product details" opened a BLANK PAGE — `inventoryAPI` was never imported  —  no migration
- **Root cause:** `InventoryView.tsx` calls `inventoryAPI.getItemAnalytics(...)` in the effect
  that runs when a product is opened, but **`inventoryAPI` is not in the file's import list**.
  Opening the details therefore threw a `ReferenceError` and React unmounted the tree — a
  blank page rather than an error, because the throw happens in an effect after render.
  `tsc` had been reporting it (`TS2552: Cannot find name 'inventoryAPI'`) among the repo's
  pre-existing errors. Fixed by importing it; the analytics panel now renders.
- **Also hardened** the three analytics dereferences that sat behind only an
  `itemAnalytics &&` truthiness check (`consumption.*`, `reorder.*`, `ledger.length`) plus
  two unguarded `clinic.currency` reads. A response missing any one key would blank the whole
  page instead of the one card it belongs to.
- **Record impact:** 🟢 None — client-side only.
- **Rollback:** revert; the details page goes blank again.

### feat: clinic-wide DEFAULT service charges, inherited by new products  —  no migration
- **What changed:** (user: "add these too and in products should pick values automatically")
  a **Default Service Charges** card in Clinic Management → Billables, beside Default Daily
  Rates — Service, Administration, Injection and Prescription. A **new** product's form opens
  pre-filled from them (`components/clinic/shared/serviceCharges.ts`).
- **⚠️ Deliberately does NOT re-price existing stock.** `metadata.fees` on an item is read and
  billed today, so a default that flowed into saved products would silently change what
  clients are charged from a settings screen. Editing a product reads its own saved fees;
  only creation inherits.
- An unset default stays `undefined` rather than `0` — a zero would look configured while
  billing nothing.
- **Storage:** localStorage, mirroring `visitFees.ts` (both move to a clinic settings column
  in the API phase).
- **Record impact:** 🟢 None — no API or data change.

### feat: open the in-progress visit straight from the patient profile  —  no migration
- **What changed:** (user: "if visit still open and not paid for allow to open from here") the
  pet snapshot gains `openVisit` (the unpaid visit in SCHEDULED / IN_PROGRESS /
  PENDING_PAYMENT), and the Clinical Snapshot panel turns the "Last visit" slot into a
  clickable **Visit in progress** when one exists.
- **Why it read "No visits yet" while the pet was under treatment with a balance:**
  `lastVisitAt` only matches **COMPLETED** visits. The open visit was in the data; nothing
  surfaced it, so the card was both wrong-looking and a dead end.
- **Record impact:** 🟢 None — additive read-only field.


### ui: patients list — real photos, two columns, tighter filter panel  —  2026-08-03
- **What changed:** (user) ① patient cards render `PetAvatar` instead of a hardcoded
  `species === 'Dog' ? '🐶' : '🐱'`, so an uploaded profile photo actually shows and a
  rabbit is no longer a cat; the chip grows from 40px to 44px (×1.4 inside PetAvatar).
  ② the card grid drops to **two columns** (`md:grid-cols-2`, was `xl:grid-cols-3`) —
  the third column clipped the owner / weight / visits block. ③ the "More filters"
  slide-out panel loses its empty band: `.stacked-filter-panel` padding-top 26→20px,
  margin-top −14→−16px, and the panel's own `pb-4 space-y-3` → `pb-2.5 space-y-2`.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** `.stacked-filter-panel` is shared with the **Clients** list, so its
  filter panel tightens by the same amount — intended, they are the same control.

### ui: patient header — bigger portrait, owner actions kept side by side  —  2026-08-03
- **What changed:** (user) the patient photo goes from `w-14/16` to `w-24 sm:w-32`, so it
  runs the height of the identity block instead of reading as a chip (deceased badge
  scaled with it). **Message owner** and **Book visit** are wrapped in their own flex
  group with `whitespace-nowrap`, so they stay on one line together instead of Book visit
  dropping to a second row whenever the owner name or phone runs long.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### ui: remove the "Billing & Invoice" collapse header from the Invoice tab  —  no migration
- **What changed:** (user, 2026-08-03: "remove this collapse feature from invoice") the
  collapsible `🧾 Billing & Invoice` bar at the top of the visit's Invoice tab is gone,
  along with its `invoiceCollapsed` state. The section now always renders.
- **Why:** the Invoice TAB already names the section, so the bar was a second title whose
  only function was to hide the entire contents of the tab you had just clicked into.
- **Record impact:** 🟢 None — presentational only, no API or data change.
- **Rollback:** restore the button and the `invoiceCollapsed` state.


### ui: admin Plans — "Livestock Plans" tab renamed "Farm Plans"  —  2026-08-03
- **What changed:** (user) the tab's buyers are FARM businesses (Smallholder/Farm/Estate),
  and "Livestock" also names the clinic add-on — same word, two products. Label only;
  the internal audience value stays LIVESTOCK, no data changes.
- **Record impact:** 🟢 None.
- **Rollback:** revert the commit and rebuild.


### fix: a fully-settled visit read PARTIAL and still offered "Settle Bill"  —  2026-08-03
- **What changed:** (user: "why is bill partial and payment is full") the account
  timeline derived a receivable's status from the VISIT's `isPaid` flag. On prod, visit
  #124 had invoice `INV-2026-000008` at **PAID**, a settlement covering the full
  KES 5,327 and a receipt reading "settled in full" — but `appointments.is_paid` was
  still `false`, so the row rendered **PARTIAL** beside its own PAID payment. New shared
  `isSettled()` (exported from `ClientAccountHub`) believes the money instead:
  `isPaid || (total > 0 && outstanding <= 0)`. Applied to the timeline status, the
  Bills row badge, and — importantly — `ClientPaymentsTab`'s open/selectable list, so a
  settled visit can no longer be ticked for collection. The visit's own **Settle Bill**
  button now also checks `reconciliationState.settled` (the server's verdict) rather
  than the flag alone.
- **Record impact:** 🟢 None by itself — but it CLOSES a path to a double charge.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** this is a display/guard fix, **not the root cause**. The backend
  settle path leaves `appointments.is_paid = false` (and the bill at `INVOICED`) when a
  bill is filled through its invoice, which also makes the server's own `collectable`
  flag true for a settled visit. One prod row is affected today
  (`select … from appointments a join settlements s … where a.is_paid = false having
  sum(amount_applied) >= total_cost` → 1). Owner: the revenue-cycle lane.

### page: Records lists every record type, always  —  2026-08-03
- **What changed:** (user: "add boarding and inpatient too") the Records sub-tab row is
  no longer conditional — **Grooming, Boarding and Inpatient** now always appear
  alongside All Visits, Clinical Records, Vaccinations and Deworming, each with its own
  empty state. This reverses 077's rule that a workflow tab only appears once the patient
  has such a record.
- **Record impact:** 🟢 None — reads only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the sub-tab row is now a fixed index of what a patient record CAN
  hold, so an empty Boarding tab is expected, not a bug. Grooming became unconditional
  too — it was on the same rule, and leaving it conditional would have kept the row
  changing shape between patients.

### page: admin Plans — Add-ons are CARDS with an "offer to" picker  —  2026-08-03
- **What changed:** (user, S1) the Add-ons tab drops the always-open plan editor for a
  card grid: each add-on shows name, price/cycle, an Active toggle, its key count, and
  **Offer to** chips (Clinic / Supplier / Client / Farm) that write `audiences` straight
  from the card — attach an add-on to an audience without opening anything. "Open editor"
  reveals the classic key/pricing editor per card; Delete guarded as before. The dead
  placeholder below the cards is gone.
- **Record impact:** 🟢 — audience/active toggles persist via the existing update API.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the clinic add-on PURCHASE flow exists (AI Assist); supplier/client/
  farm add-on purchase flows do not yet — offering to those audiences lists intent, and
  the supplier base-plan list now explicitly excludes add-ons (backend same day) so one
  can never be bought as a plan replacement.


### flow: "approve the bill on the visit" now takes you there and points at the button  —  2026-08-03
- **What changed:** (user) on Financials → Bills, the amber **"Approve the bill on the
  visit to invoice it"** chip is a button: it opens that visit **on its Bill tab** and
  pulses the bill's next action for **1.5s** so the eye lands on it. `VisitDetailView`
  gains `initialBottomTab` + `highlightBillAction` (nav params `bottomTab` /
  `highlightBillAction`), and `BillPanel` gains `highlightAction`, which rings and
  scrolls the action into view. The pulse targets **Generate invoice** when the bill is
  already approved and **Approve bill** when it is not — only one of the two is ever
  rendered, since they need opposite bill states.
- **Record impact:** 🟢 None — navigation and styling only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### flow: Bills tab before Invoices — the bill document, and where its invoice is generated  —  2026-08-03
- **What changed:** (user: "Bills tab b4 Invoice … and can generate its invoice there.
  on visit created dont show shit in invoices tab till bill generates it") Financials
  now reads **Overview · Bills · Invoices · Receipts · Statements · Discounts & Credits**
  on both the client and patient profiles. New `ClientBillsTab`: one row per visit with
  charges; opening a row renders the **bill document** in the same layout as the visit's
  Bill Review (BILL · number, status chip, the "backfilled from the visit record" warning,
  the Item/Kind/Qty/Unit/Line table and the total) with **Generate invoice** on it. The
  **Invoices** tab now lists invoice DOCUMENTS only — a visit that has merely accrued
  charges is a bill and stays out of it until the invoice is generated.
- **Record impact:** 🔵 Low — "Generate invoice" writes (`POST /visits/:id/invoice`), the
  same call the visit's Bill Review already makes. Opening a bill row calls
  `GET /visits/:id/bill`, which materializes a DRAFT bill when the visit has none.
- **Data dependency:** None — bills (100) and invoices (101) are long live.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** ① the Invoices tab is also the COLLECT flow, so an approved-but-not-
  invoiced bill can no longer be settled from there — generate its invoice on the Bills
  tab first (one click). That is the point of the chain, but it changes the front desk's
  shortest path. ② `GET /visits/:id/bill` is a write in disguise; it is called ONLY when
  a row is explicitly opened, never on list render. Keep it that way.

### page: admin Plans — ONE catalog, ONE api; tab bugs fixed  —  2026-08-03
- **What changed:** (user, S1; backend 113) the supplier api adapter is GONE — every tab
  drives the single `subscriptionPackagesAPI`, with supplier plans as audiences=['SUPPLIER']
  rows. Two live bugs fixed: ① the auto-select could grab an id from the OUTGOING tab's
  list during a tab switch and blank the editor — the selection now self-heals to the
  current tab's first package; ② the Client tab showed "NO PACKAGES" because the Client
  Portal package was tagged audience CLINIC (data fixed to CLIENT at deploy).
- **Record impact:** 🟢 None client-side.
- **Data dependency:** **Requires backend migration 113** — before it, the Supplier tab
  lists nothing (the unified api has no supplier rows yet).
- **Rollback:** revert the commit and rebuild (and revert 113's audience rows).


### page: patient Records is ONE tab; money vocabulary is Bill → Invoice → Payment → Receipt  —  2026-08-03
- **What changed:** (user) ① **Records** replaces the separate Medical Record / Grooming
  Record / Boarding Record tabs on the patient profile. Its sub-views are **All Visits ·
  Clinical Records · Vaccinations · Deworming · Grooming · Boarding · Inpatient** —
  Grooming/Boarding/Inpatient still only appear once the patient HAS one (077's rule).
  Two new sub-views: **Deworming** (`dewormingAPI.list({petId})` — product, dose, route,
  weight, batch, who gave it, next due with an overdue flag) and **Inpatient**
  (`inpatientAPI.list('all')` filtered to the pet — stay number, dates, cage, diagnosis,
  clinician, outcome, weights, and a link into the chart via new `onOpenInpatient`).
  Old deep links (`medical`, `vaccines`, `grooming`, `boarding`, `appointments`,
  `visits`) all resolve to Records on the right sub-view.
  ② **Naming follows the revenue-cycle chain.** The account timeline's `Charges` filter
  splits into **Bills** and **Invoices** (the rows already said BILL vs INVOICE; one chip
  folded them together). `Total Invoiced` → **Total Billed** (stat card + donut),
  `From N invoices` → `From N bills`, `N invoices` on a payment row → `N bills`,
  `New Invoice` → **New Bill**, and the Financials sub-tab `Invoices` → **Bills** on both
  the client and patient profiles.
- **Record impact:** 🟢 None — reads only.
- **Data dependency:** None (both endpoints already live; each sub-view fails soft to an
  empty list, so nothing else on the page breaks if one 403s).
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the `Bills` chip now filters `kind === 'BILL'` ONLY. A visit whose
  invoice document has been generated is an INVOICE row and answers to the Invoices chip
  — that is the point of the split, but it means `Bills` shows fewer rows than the old
  `Charges` did.

### page: admin Plans → Supplier tab is first-class — create works cleanly, no dead state  —  2026-08-03
- **What changed:** (user: "create/add supplier pkgs, i dont want this", S1) the amber
  "separate catalog / not a filter" disclaimer is gone (the tab creates/edits supplier
  packages like every other tab — where they live is an implementation detail); every tab
  now AUTO-SELECTS its first package so the "SELECT A PACKAGE" dead state never shows; the
  New Plan form on the Supplier tab hides the clinic-only Max Patients/Max Clients caps and
  defaults Currency to USD (all supplier plans are USD).
- **Record impact:** 🟢 None — the supplier create/update/delete API paths were already
  wired; this is presentation + defaults.
- **Rollback:** revert the commit and rebuild.


### page: Finance → Expenses — operating spend capture (backend 112)  —  2026-08-03
- **What changed:** (S1, user approved: expenses module before real P&L) new `ExpensesView`
  (`expenses` view id, Finance submenu): record rent/salaries/utilities/etc with category
  chips (+ free-text Other), amount, date, paid-via, description; period totals + by-category
  cards; list with delete. New `expensesAPI` (list/create/remove).
- **Record impact:** 🟢 None.
- **Data dependency:** **Requires backend migration 112** (`expenses` table) — the page 404s
  before it deploys.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** each write recomputes that day's summary snapshot server-side, so the
  BI dashboard's Total Expenses / profit / margin move immediately for that day.


### page: patient profile adopts the client-profile shell + a Financials tab  —  2026-08-03
- **What changed:** (user: "update patient profile details page to something like the
  clients page … but financials will be here") the patient profile header is now the
  same identity card as the client profile — round back button, round avatar (photo
  upload kept, deceased badge), name + species/deceased/alerts chips, a breed · sex ·
  age · weight · microchip meta row, last-visit + `PT-00005` id line, and an owner row
  (open client · call · message · book visit; orphaned patients say so). On the right
  sits the money strip: **Spend on this patient · Outstanding · Owner credit · Patient
  status**, with last-payment / preferred-method underneath. The pill tab bar becomes
  the underline tab bar; the old **Transactions** tab (a flat list of the owner's
  transactions, unfiltered by pet) becomes **Financials**, rendering `ClientAccountHub`
  scoped to this patient. `ClientAccountHub` gains optional `petId`/`petName`: it
  filters charges to the patient's visits and counts each payment only for the amount
  actually applied to those bills. `pet-profile?initialTab=transactions` still resolves.
  Financials carries the **same five sub-views as the client page** — Overview ·
  Invoices · Receipts · Statements · Discounts & Credits — each filtered to the
  patient: `ClientPaymentsTab` gains `petId` (bills by pet, payments/receipts by the
  visits they cover) and `ClientStatementTab` gains `petVisitIds` (rows filtered,
  running balance and totals RECOMPUTED over the kept rows). Discounts & credits are
  granted to the payer, so that sub-view says so and hands over to the owner's profile.
- **Record impact:** 🟢 None — read-only over `/clients/:id/billing` + `/credit`.
- **Data dependency:** None (endpoints already live; hub hides when there's no owner).
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** money strip + Financials tab are `FULL_ACCESS_ROLES`-only, and both
  read the OWNER's account — an orphaned patient shows the "no account to bill" empty
  state. Collection itself deliberately stays on the client profile (one payment can
  clear bills across several pets); quick actions there deep-link to it.

### feat: spec 7b phase 2 — Outpatient|Inpatient ON the Treatment step, plan carry, inpatient estimate  —  2026-08-03
- **What changed:** (user: "do them now", S1) ① the Treatment step opens with a **Treat
  as: Outpatient | Inpatient — admit** choice (vet clinical spec item 9). Outpatient
  records once on the journey ("Treatment plan: OUTPATIENT" — the Q3 default);
  Inpatient runs the existing PAY-GATED admit flow (settle first / flagged override).
  Already-hospitalized visits show an Inpatient badge. `StepProps` gains
  `onHospitalize` (passed through VisitWizard). ② **Treatment-plan carry:** admitting
  from a visit prefills the chart's Medication instructions from the visit's dispensed
  meds (drug ×qty — dose · route · frequency · duration), editable before saving.
  ③ the inpatient admit page gains the same **Stay estimate** card as boarding
  (rate × expected days + clinic-provided food/day) with pay-now-as-credit or
  pay-at-discharge.
- **Record impact:** 🟢 — outpatient choice writes a journey event; prepayment writes
  the standard advance transaction.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the estimate covers rate+food only — treatment costs accrue on the
  chart and settle at discharge (said on the card).

### ui: boarding day log — stool & appetite as visible chips  —  2026-08-03
- **What changed:** (user pattern: "not hidden by selection") the boarding care form and
  the per-day back-fill editor swap their Stool…/Appetite… dropdowns for chip rows
  (tap the active chip to clear). Same fields, same writes.
- **Record impact:** 🟢 None.
- **Rollback:** revert the commit and rebuild.


### flow: a BILL may not call itself an INVOICE before one is generated  —  2026-08-03
- **What changed:** (user, S1) ① client account timeline: visit charges with NO generated
  invoice document now render as **BILL** (cyan, ref "BILL · Visit #x"); only a real
  invoice doc shows INVOICE + its number. The Charges filter matches both. ② the visit
  workflow's billing tabs hide **Invoice + Receipt until the Bill has generated an
  invoice** (same predicate as BillBalanceCard: bill past its editable states, not VOID;
  `isPaid` keeps legacy pre-bill visits); a hidden selection falls back to the Bill tab.
- **Record impact:** 🟢 None — display/visibility only.
- **Rollback:** revert the commit and rebuild.

### feat: inventory — billable quantity ("KES 100 per 10 mL") + buy-vs-bill statement  —  2026-08-03
- **What changed:** (user, S1) the item form now states the chain explicitly: Units
  bought (e.g. Vials) → **Billed/sold in** (e.g. mL) → **mL in 1 Vial** (the
  load-bearing `packSize` bridge, finally labelled as what it is) → optional
  **Vials per pack** (new `metadata.packOf`, purchasing note only) → **Billable**
  toggle moved BELOW the statement → sale price entered **per billable quantity**:
  "KES [100] per [10] [mL]" (new `metadata.sellQty`). The DB `price` stays per single
  sell unit (entered ÷ sellQty), so every existing charge/stock path
  (`stockPerSellUnit`, consumables, QtyUnitControl) is untouched and correct.
  Margin/profit readouts compute per-unit. Editing an item re-multiplies for display.
- **Record impact:** 🟢 None — existing items default sellQty 1 and behave identically.
- **Data dependency:** None (metadata-only fields).
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** an entered price that doesn't divide evenly (100 per 30 mL →
  3.33/mL stored) re-displays as 99.90 — cosmetic rounding, charges follow the stored
  per-unit price. The injection fee stays FLAT per injection (per-mL already removed).


### fix: position:sticky works app-wide — <main> overflow-x-hidden → clip  —  2026-08-03
- **What changed:** (user: the inventory Order Summary rail scrolled away) `<main>`'s
  `overflow-x-hidden` made it the sticky containing block without being the scroller, so
  every `sticky` inside the app silently never engaged. Switched to `overflow-x-clip` —
  still cuts horizontal overflow, creates no scroll container. The Order Summary (and any
  other sticky rail) now pins while the form scrolls.
- **Record impact:** 🟢 None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** `overflow-x: clip` needs Safari 16+/Chrome 90+; older browsers ignore
  it (falls back to visible). Wide content must keep scrolling in its OWN containers
  (§0d rule) — which is already the house style.

### ui: stock form labels — "Units bought *", "<unit> (units) per pack (optional)"  —  2026-08-03
- **What changed:** (user) "Unit Type *" reads **Units bought** and the per-pack label
  gains "(units)" — e.g. "G (units) per pack (optional)".
- **Record impact:** 🟢 None.
- **Rollback:** revert the commit and rebuild.


### ui: inpatient chart — visible entry-kind chips, ONE rail card, slim header  —  2026-08-03
- **What changed:** (user, S1) ① the "Add to daily sheet" entry kind is a CHIP ROW now —
  all ten kinds (Treatment task → Shift handover) visible at once instead of hidden in a
  dropdown. ② The right rail's three cards (admission/actions · Complexity · Discharge)
  merged into ONE card with dividers. ③ The header banner slimmed to a compact bar
  (was a tall mostly-empty block).
- **Record impact:** 🟢 None — layout/input only, same writes.
- **Rollback:** revert the commit and rebuild.

### ui: inventory — injection fee is a flat per-injection amount (per-mL divisor hidden)  —  2026-08-03
- **What changed:** (user: "remove per ml ui, just comment") the "/ N mL" divisor input on
  the Injection Fee card is COMMENTED OUT, hint reads "Flat fee per injection", pricing
  summary drops the "/10mL" suffix. `injectionUnitMl` still persists (default 10), so
  re-enabling is uncommenting.
- **Record impact:** 🟢 None.
- **Rollback:** revert the commit (or just uncomment).


### page: client profile — one "Financials" tab, and no invoice before it exists  —  2026-08-03
- **What changed:** (user, 2026-08-03) Invoices / Payments / Receipts / Statements /
  Discounts & Credits were five top-level tabs for one subject — and the same words were
  repeated as filters inside Payments. They are now **sub-tabs of a single Financials tab**
  (Overview · Invoices · Receipts · Statements · Discounts & Credits), which removes the
  duplication at its source rather than restyling it.
- **An invoice is never shown before it exists.** The Invoices list previously included
  open visits badged "Not finalized" — inviting staff to treat a still-accruing visit as a
  payable document. The list is now restricted to visits that are **finalized and billed**
  (the server's own `collectable` signal, so the list and the collect flow agree by
  construction). Excluded visits are **counted in a note** — "N open visits not shown, an
  invoice is raised once the visit is finalized and billed" — rather than silently vanishing.
- **Record impact:** 🟢 None — filtering and navigation only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ℹ️ The "Finalize to settle" fallback added earlier is now **unreachable** and has been
  removed: every row in the list is finalized by definition.


### fix: client Payments — inner row no longer looks like a second tab bar  —  2026-08-03
- **What changed:** (user, 2026-08-03: "tab repetition") the account timeline's
  All/Invoices/Payments/Credits/Refunds row was styled as tabs directly beneath the client
  profile's own **Invoices / Payments / Receipts** tabs, so the same words appeared twice
  and the inner set read as broken navigation. They are **filters over the timeline**, not
  pages — now rendered as chips behind a "Show" label, with "All Transactions" → *Everything*
  and "Invoices" → *Charges* so no label collides with a real tab.
- **Record impact:** 🟢 None — identical behaviour, different affordance.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.


### component: a wizard step can put its action in the bottom bar — grooming Save moves there  —  2026-08-03
- **What changed:** (user, 2026-08-03: "move the Save report to the bottom bar") new
  `StepActionContext` lets a wizard step contribute a button to the wizard's fixed action
  bar. `GroomingPanel` uses it: inside the wizard the Save sits beside **Done → next**
  instead of at the bottom of its own card, where two competing action bars meant the save
  got missed. Outside the wizard (the standalone grooming page) there is no bar, so the
  in-card button stays — hence the `inWizard` prop rather than deleting it.
- **Record impact:** 🟢 None — same save, different placement.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ Registration is **keyed**, and a late unmount can only clear its OWN action — otherwise
  navigating between steps would blank the button the incoming step just registered.


### flow: running-bill rail — edit quantity and amount inline  —  2026-08-03
- **What changed:** (user, 2026-08-03) each line on the wizard's Running Bill now carries a
  small **qty** and **amount** box, saving on blur or Enter through the same
  `onUpdateTaskDetails` path the Bill tab uses. The Bill tab already allowed this and the
  rail did not, so correcting a price meant leaving the workflow. Read-only once the visit
  is billed.
- **Record impact:** 🔵 Low — writes the visit's task price/quantity, as the Bill tab does.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.


### page: "Shares & Partners" becomes its own visit tab  —  2026-08-03
- **What changed:** (user, 2026-08-03) the outsourcing surface — *Send a service to a
  partner clinic* plus the outsourced-jobs tracker — moves off the top of **Records &
  Reports** into its own **🤝 Shares & Partners** tab. It was pushing the actual reports
  (medical, grooming, boarding, meds) below the fold on every visit, including the
  majority that never involve a partner. Hidden on clinical-transfer visits, where the
  provider side has its own surface.
- **Record impact:** 🟢 None — the same panels, relocated.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.


### fix+feat: client identity — gender dropdown; save no longer 400s on date of birth  —  2026-08-03
- **What changed:** (user, S1) the Identity Profile editor gains a **Gender** dropdown
  (Male/Female/Other — the field existed on the record but had no input, walk-in
  registrations left it unset). The save 400 ("Invalid data provided") was the backend
  passing the date-only `dob` string straight into Prisma — fixed server-side (coerced,
  '' clears, invalid dates get a real message).
- **Record impact:** 🟢 None.
- **Data dependency:** pairs with backend `dob` coercion fix (same day) — saving a dob
  before that backend deploys still 400s.
- **Rollback:** revert the commit and rebuild.

### flow: Medical Report carries CLINICAL services only  —  2026-08-03
- **What changed:** (user, S1) "Services Rendered" on the Medical Report now excludes
  grooming/boarding-category lines — those live on their own per-encounter reports.
  A grooming-only visit shows no clinical services block at all.
- **Record impact:** 🟢 None — print/display only.
- **Rollback:** revert the commit and rebuild.


### flow: Records & Reports follows the visit's ENCOUNTERS  —  2026-08-03
- **What changed:** (user, S1) the report sub-tabs are per-encounter now: Medical Report
  shows when the visit has clinical content (vet-family/vaccination/deworming encounter),
  Grooming/Boarding Reports only when that work is on the visit, and **Meds & Consumables
  always** (nearly every visit has them). A grooming/boarding visit also DEFAULTS to its
  own report tab (until the user picks one). With invoice scopes already per encounter,
  a grooming encounter now carries its full chain: workflow → bill → GROOMING-scoped
  invoice → grooming report → receipt.
- **Record impact:** 🟢 None — tab visibility/default only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** reverses the earlier "Grooming/Boarding always show" decision —
  that was pre-encounters; the chips now say what work exists, so a missing tab reads
  as "not on this visit", not "lost".

### flow: boarding — food priced from inventory, Stay gets its own step, Pro feeding programs  —  2026-08-03
- **What changed:** (user, 2026-08-03) three boarding improvements:
  1. **Food comes from inventory.** The meal rate was typed from memory ("e.g. 250"), so
     the food charge had no relationship to the food actually issued or to stock.
     Clinic-provided food is now **searched from inventory** with a **portion per meal**,
     and `ratePerMeal` is **derived** as `portion × unit price`. Deliberately kept as the
     same output field, so the stay estimate that already multiplies
     `rate × meals/day × days` keeps working — this improves its inputs rather than
     duplicating the maths.
  2. **Boarding Stay is its own wizard step**, after Vet Check. Admitting a patient and
     running its daily care are different jobs and were sharing one screen.
  3. **"Create a feeding program for this patient"** checkbox, gated on
     `capability:feeding-programs` — shown locked with an upgrade line off-plan.
- **Record impact:** 🟢 None yet — the rate is computed client-side into the existing field.
- **Data dependency:** None. ⚠️ The feeding-program checkbox is **UI + entitlement only** —
  nothing persists a program yet; the backend for it is not built.
- **Rollback:** revert the commit and rebuild.
- ⚠️ `capability:feeding-programs` must be added to the Pro package's `featureKeys` or the
  checkbox stays locked for everyone.


### page: dashboard "Clinic" tab becomes Finance & Business Intelligence  —  2026-08-03
- **What changed:** (user, 2026-08-03) the dashboard's second tab is relabelled
  **Finance & BI** and now renders `ReportsAnalyticsView` itself, instead of mounting the
  wallet inline. The wallet keeps its own page, reached from that view's
  **Quick Action → Open wallet**.
- **Record impact:** 🟢 None — routing/labels only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.


### flow: pay-gated admission + up-front stay estimate (spec 7b, phase 1: boarding)  —  2026-08-03
- **What changed:** (user spec 7b Q1+Q2, S1) ① Onboard-to-boarding / Hospitalize now
  pay-gates: if the visit has an unsettled accrued bill, a modal requires **Settle bill
  now** (jumps into the existing settle flow) before admitting. Owner/manager can
  **override for a health danger** — requires a typed reason and writes a flagged
  `⚠ PAY-GATE OVERRIDDEN` journey event naming the amount, reason and who did it.
  ② The boarding admit page now shows a **Stay estimate** once expected pickup + rate
  are set — (rate × days) + (ratePerMeal × mealsPerDay × days, when the clinic provides
  billable food) — with the user's choice: **Pay at discharge** (default; stay accrues as
  today) or **Collect estimate now**, which records the amount as a client ADVANCE
  (banked credit) that the discharge collection draws automatically before asking for
  cash (the `useCredit` flow).
- **Record impact:** 🟢 — override writes a `visit_events` row; prepayment writes the
  same advance transaction the Payments tab records.
- **Data dependency:** None (advance + credit endpoints live).
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the estimate is a QUOTE, not a bill — nothing is invoiced at admit;
  actual accruals bill at discharge and the credit absorbs them. Inpatient admission has
  the pay-gate but no estimate card yet (its costing is treatment-driven, not per-day-rate).

### page: Wallet becomes its own page in the Finance & BI design, opened from Quick Action  —  2026-08-03
- **What changed:** (user, 2026-08-03) `ClinicWallet` gains the same shell as Finance &
  Business Intelligence — a real `PageHeader` (it had none) plus a 5-card KPI ribbon
  reading live figures: wallet float, money in, money out, net, average payment. It is
  reached from **F&BI → Quick Action → Open wallet**, and the dashboard's "Clinic" tab no
  longer renders it inline — that tab now points at the page, so the wallet has **one
  home** instead of two mounts that could drift.
- **Finance consolidation:** `finance`, `financial-overview` and `reports-analytics` all
  already resolve to the F&BI page (S1, earlier today); this removes the last duplicate
  finance surface.
- **Record impact:** 🟢 None — presentation and routing only; no wallet logic touched.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ℹ️ Type-check went 101 → **99**: dropping the duplicate mount removed two pre-existing
  errors. Baseline improves.
- ⚠️ Only the wallet's **shell** was restyled. Its 2,500 lines of transfer/reconciliation
  internals are untouched on purpose — that is live payment code and deserves its own pass.


### flow: boarding stay + inpatient chart EMBEDDED in the visit wizard  —  2026-08-03
- **What changed:** (user, S1) the Boarding Assessment and Hospital Admission wizard steps
  now carry the REAL module page below their gate-check — `BoardingStayPage` (care logs,
  feeding, consumables, day sheets) when `visit.boardingStayId` is set, `InpatientChartPage`
  (MAR, fluids, feeding, nursing/progress notes, discharge) when `visit.hospitalizationId`
  is set — same records the module pages read, one surface, mirroring how the grooming
  report card is already embedded. New `embedded` prop on both pages hides their page-level
  back link. No stay/chart yet → an amber hint pointing at the header's Onboard/Hospitalize
  action (creation stays where it was — the gate keeps living at creation).
- **Record impact:** 🟢 None — same APIs, new mount point.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the embed renders whole pages inside a wizard step — if either page
  ever regains root `p-*`/`mx-auto` chrome, it will double up inside the step (§0d).

### component: ONE boarding intake and ONE grooming intake — Admit and New Visit now identical  —  2026-08-03
- **What changed:** (user, 2026-08-03: "ui is not same when creating boarding from Admit and
  from new Visit. both must be exactly the same from now on. even grooming for both its
  pages.") New `BoardingIntakeFields` and `GroomingIntakeFields` render each service's
  intake **once**, and all four surfaces now use them — `AdmitBoardingModal`,
  `GroomingAdmitModal`, and the wizard's Boarding/Grooming gate checks.
- **What each door used to lose.** Boarding: Admit had kennel, daily rate, medication
  instructions and emergency contact; the wizard had temperament and belongings and used a
  *different* food control. Grooming: Admit had weight and temperament; the wizard had coat
  condition and the physical flags (fleas, wounds, ears, nails) that Admit never captured.
  Whichever door staff used decided what got recorded. Both now capture the union.
- **Record impact:** 🔵 Low — the modals now submit fields they previously dropped
  (belongings on boarding; coat + flags on grooming).
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Drop-off stays Admit-only** — the wizard's visit already carries its date/time. It is
  the one deliberate difference.
- ⚠️ **`temperament` is captured on boarding but NOT persisted** — `CreateBoardingPayload`
  has no column for it. The field is there and the UI matches; add the column before
  relying on the value.


### fix: role dashboards were UNREACHABLE — bespoke-dashboard roles now land on them  —  2026-08-03
- **What changed:** (S1, found live on prod with the kabivets.test accounts) the role
  dashboards S2 built (Front Office / Groomer / Vet) shipped invisible: the six roles they
  serve (FRONT_OFFICE, RECEPTIONIST, CASHIER, GROOMER, VET, VET_NURSE) lack the
  `VIEW_DASHBOARD` grant, so they landed on Visits with no Dashboard menu item. New
  exported `ROLE_DASHBOARD_ROLES` set (in `RoleDashboard.tsx`) is OR'd into the dashboard
  gate in three places: `App.getInitialView` (both branches — they now LAND on their
  dashboard), `App.canAccess`, and the Sidebar's perm filter (menu item shows). Every
  other role still requires the grant, and the owner stats page is untouched — the grant
  still protects clinic-wide numbers; a bespoke role dashboard is the user's own workspace.
- **Record impact:** 🟢 None — routing/visibility only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### flow: per-item service charges are finally billed; sell-unit qty picker; 3-way Add  —  2026-08-03
- **What changed:** (user, 2026-08-03) three things on the visit surface:
  1. **Injection / administration / prescription / service charges now actually bill.**
     Items carry these in `metadata.fees` — the product form and the CSV importer have
     always written them and **nothing ever read them**, so a vaccine with a KES 300
     injection fee configured billed only the vial. Picking an item now shows its charges
     as tick-chips (all on by default — the clinic set them up to be charged; untick to
     waive), the quoted price includes them before you press Add, and each ticked charge
     becomes **its own bill line**. New `VisitFeeLines` panel lists them with inline
     **edit and delete**, locking once the bill is approved.
  2. **Sell-unit qty picker** — the Medications qty field uses `QtyUnitControl`, offering
     the item's own units (Dose / Box / ½ Box) instead of a bare number, so a 25-dose vial
     can't be billed as a whole box by accident.
  3. **Running bill: Invoice → ＋ Add** with **Service · Consumable · Procedure**, in the
     same space. Consumables go through `consumablesAPI.log` — the same call the
     medications box uses — so stock moves by one code path, not two that can drift.
- **Record impact:** 🔵 Low — ticked charges add bill lines on save; nothing retroactive.
- **Data dependency:** None (`metadata.fees` already exists and was already populated).
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** fee lines are matched back by `category: 'Fees'` (or a name containing
  fee/charge). A hand-typed line called "Boarding fee" will therefore appear in the
  Service-charges panel — harmless, but that is why it is there.


### revert: transfer goes back to adding an ENCOUNTER, not a separate visit  —  2026-08-03
- **What changed:** (user, after review) the visit split is reversed. Transfer/add-encounter
  once again adds an encounter to the CURRENT visit instead of creating a linked one, and
  `LinkedVisitsStrip` is removed. The animal came in **once**, so one attendance stays one
  visit; separate billing is being solved where it belongs — **a bill per ENCOUNTER** —
  rather than by splitting the visit.
- **Why the split was wrong:** it inflated every visit count (Clinic Today, conversions,
  revenue-per-visit) with no good answer to whether a report should count visits or groups,
  and it needed a UI strip to reassemble what the model had split — the tell that the split
  was in the wrong place.
- **Also fixed by this revert:** transfer was inventing `groupVisitId: grp-<visitId>`.
  That column means "several **ANIMALS** registered in one go" and drives
  `GroupVisitPanel`'s **consolidated invoice** — the exact opposite of keeping encounter
  bills apart. It no longer writes it.
- **Record impact:** 🟢 None. Prod never ran it: 129 visits, **0 origin links**, and its 3
  real group visits (2, 7 and 2 animals — one visit each) are intact and untouched.
- **Data dependency:** none. Migration 120's columns stay in place but **dormant** —
  nullable, unwritten, and cheaper to leave than to drop.
- **Rollback:** revert the commit and rebuild.


### page: Financial Overview RETIRED — Reports & Analytics is the finance landing page  —  2026-08-03
- **What changed:** (user, S1) `financial-overview` and `finance` view ids now render
  `ReportsAnalyticsView` (redirect — every deep link still lands), the Finance submenu
  drops Financial Overview and gains **Receivables** (new `ReceivablesView`: PageHeader +
  the existing `ReceivablesPanel`, since AR ageing lived only inside the retired page);
  navbar titles updated. On the Reports page itself: **Compared-to is now a
  DateRangePicker** (explicit pick wins, clearing falls back to the equal-length previous
  window) and the KPI cards sit in a **3/2/2 grid** so money values stop truncating.
- **Record impact:** 🟢 None — routing/UI only.
- **Data dependency:** None.
- **Rollback:** revert the commits and rebuild.
- ⚠️ **Watch out:** `FinanceView.tsx` is now UNMOUNTED dead code (kept on disk this
  round to avoid churn against concurrent sessions) — delete it once nothing new
  wants salvaging from it. `ClinicStatistics`/wallet/PO panels it hosted live on
  elsewhere (`financial-core`, `payables`).

### flow: LINKED VISITS — transfer now starts a SEPARATE, billable visit  —  2026-08-02
- **What changed:** "Transfer / add encounter" no longer stacks an encounter row on the
  current visit. It **creates a new visit** for the same patient carrying
  `originVisitId` + link type (**ESCALATION** for hospitalization, **TRANSFER** otherwise)
  + the reason staff typed, copies the entry service onto it, groups it same-day via
  `groupVisitId`, and navigates there. New **`LinkedVisitsStrip`** on the visit page shows
  the origin, anything that came out of this visit, and same-day peers — **each with its
  own bill status**, which is the entire point: bill and get paid for the groom while
  boarding is still open.
- **Record impact:** 🟢 None to existing rows — it creates a new visit instead of mutating
  this one. Existing stacked visits keep rendering as they always did.
- **Data dependency:** Requires backend migration **120**.
- **Rollback:** revert the commit and rebuild.
- ⚠️ The strip renders **nothing** when a visit has no links, so single-encounter visits
  look exactly as before.
- ⚠️ VACCINATION transfers still add **no** service — picking the vaccine happens in the
  wizard step, so the bill can't auto-grab whichever vaccine sorts first.


### flow: "Transfer / add encounter" moves to the finalize & payment bar  —  2026-08-02
- **What changed:** (user, S2: "let transfer to another visit type happen at the end next
  to finalize or payment — not here any more") the picker is gone from the wizard header
  beside the workflow chip and now sits in the visit's fixed **Generate bill / Settle**
  bar, extracted as `AddEncounterSelect` (same taken-state rules, hidden once the visit is
  paid). At the top it read as a mid-consultation mode switch and invited stacking work
  onto an open visit; at the end it reads as the hand-off decision it actually is.
- **Record impact:** 🟢 None — same handler, same endpoint, different placement.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ℹ️ This is also the shape the linked-visits direction needs — see
  `backend/docs/LINKED_VISITS_ARCHITECTURE.md`, where this control becomes "start a linked
  visit" instead of stacking an encounter row on the same visit.


### page: role-based dashboards — Front Office / Groomer / Vet  —  2026-08-02
- **What changed:** (user, S2) non-full-access staff no longer all land on the same generic
  `StaffDashboard`. New `components/clinic/dashboard/roles/`:
  `RoleDashboard` (routes on the global `User.role`), `FrontOfficeDashboard`,
  `GroomerDashboard`, `VetDashboard`, a shared **`WorkInProgressStrip`** (boarding /
  inpatient / consultation / surgery / grooming, each with total-active-waiting-done) and
  `roleShared` (stat tiles, card shell, queue columns, goal bar, day checklist).
  FRONT_OFFICE/RECEPTIONIST/CASHIER → the money-and-queue desk view; GROOMER → grooming
  queue + own revenue; VET/VET_NURSE → patient queue, schedule, clinical alerts, quick
  actions. Every other role falls through to the existing `StaffDashboard` unchanged.
- **No new backend.** Everything derives from the visits/clients already in `DataContext`
  plus three existing reads (`billsAPI.list`, `receivablesAPI.arAgeing`, `remindersAPI.list`).
- **Record impact:** 🟢 None — read-only views.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** this is a UX **affordance, not a security boundary** — per
  `reference_role_gating_model` the API authorises on the GLOBAL `User.role` only, so
  routing a groomer to the grooming view does not stop their token reaching clinical
  endpoints. Do not treat these pages as enforcement.
- ⚠️ Day checklists are **localStorage-only and reset daily** (there is no tasks table, and
  inventing one to hold "sanitise the clippers" would be wrong). Anything that must
  survive belongs in Reminders.


### component: ONE shared `AdmissionGate` — wizard gate now identical to the admit pages  —  2026-08-02
- **What changed:** (user, S2: "still not same… make same same") new
  `components/clinic/shared/AdmissionGate.tsx` renders the gate once — amber "Admission
  gate — required" card, **intake weight**, the canonical 14 vaccines as **chips** (not a
  checkbox grid), and `GateVaccineRecommend` when nothing is on record. Wired into
  `AdmitBoardingModal` and the wizard's gate-check step (`EntrySteps`, new `gate` field
  kind), so the boarding-admission page and the wizard's Boarding Assessment are now the
  same markup rather than two lookalikes.
- **Prefill is keyed on the PET, not the visit** — deliberately, because boarding-after-
  grooming is a **separate visit**, not an encounter-type change, so anything stored on the
  visit could never cross. Weight copies from the pet's record when under 90 days old;
  vaccines auto-tick from the pet's ADMINISTERED records (with the given-date shown on the
  chip). Staff edits always win. That is what makes the gates fill each other.
- **Record impact:** 🟢 None — UI + prefill.
- **Data dependency:** None (pet timeline + pet weight already exist).
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** `vaccineKeyFor` and `fetchAdministeredVaccines` moved OUT of
  `EntrySteps` into `AdmissionGate` — import from there, don't re-add local copies; that
  duplication is exactly how the two gates drifted apart. The boarding modal also lost its
  private weight-copy effect (the shared gate owns it now).


### page: Reports & Analytics — shared date picker, 2:1 chart layout, grid-3 rows  —  2026-08-02
- **What changed:** (user, S2 — crossing into S1's billing lane) `ReportsAnalyticsView` now
  uses the app's shared **`DateRangePicker`** (same control as Visits/Clients/Inpatient)
  instead of its own range `<select>`; clearing it falls back to the This-Month default.
  The top row becomes **2:1** — Financial Performance and Cash Flow **stacked** in the left
  two-thirds, Business Health Score full-height on the right (three equal columns had
  squeezed both charts to a third of the width and crushed their axis labels). The two
  four-across card rows drop to **three across**, which also stops the department donut
  legend truncating to "I…", "S.", "C.".
- **Record impact:** 🟢 None — layout + an input control.
- **Data dependency:** None; the picked range feeds the same `from`/`to` the page already sent.
- **Rollback:** revert the commit and rebuild.


### fix: wizard gate check was behind the admission gates (vaccine list + recommend)  —  2026-08-02
- **What changed:** (user, S2: "this gate check is behind") the visit wizard's Gate Check
  carried its **own hardcoded 8 vaccines** while boarding/inpatient/grooming admit modals
  had long since moved to the canonical 14 in `constants/vaccines`. It now renders from
  that same list (+ Deworming, which is not a vaccine and stays appended), and gains the
  shared **`GateVaccineRecommend`** block — "no vaccination on record → recommend, client
  agreed → transfer to vet visit" — so the four gates cannot drift apart again.
- **Record impact:** 🟢 None — gate-check answers are wizard state.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the checklist KEYS changed to the canonical ones
  (`parvo`→`parvovirus`, `bordetella`→`kennelCough`, `lepto`→`leptospirosis`), and
  `vaccineKeyFor` was rewritten to match — **most-specific-first**, because `dhppl`
  contains `dhpp` and "feline leukemia" contains `leuk`. A gate check saved under the old
  keys will show those boxes unticked; re-tick and save.


### flow: Treatment step — 3-way vaccination search + sell price & stock before/after  —  2026-08-02
- **What changed:** (user, S2) on a **vaccination** visit the Procedures search box now
  searches all three things staff reach for — procedure **recipes**, vaccine **packages**
  (amber chip, applied via `vaccinePackagesAPI.apply` as one billed line) and a **single
  vaccine** off the shelf (green chip, dispensed via `consumablesAPI.log` so stock moves by
  the same one code path as the Medications box). Each is badged so a match reads as what
  it is. Separately, **Medications & Items Used** now shows the money and the shelf before
  you commit: `price/unit × qty = total`, plus `stock N → M`, turning rose when the
  quantity exceeds what is in stock.
- **Record impact:** 🟢 None — the add actions are the existing endpoints.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the packages/vaccines rows are vaccination-flow ONLY (`visitType` is
  VACCINATION or a vaccination-category task); a general vet visit keeps the plain
  procedure search.


### page: visit tabs reordered — Records & Reports before Follow-Up  —  2026-08-02
- **What changed:** (user, S2) visit workflow tabs now read **Clinical Workflow · Records &
  Reports · 🔔 Follow-Up & Reminders · Bill & Invoice**. Only the order changed; every tab
  is keyed by id, so deep links and the finalized-visit default landing are unaffected.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.


### page: client Payments/Invoices — real date-range + filters, per-row Settle  —  2026-08-02
- **What changed:** (user, S2) two dead controls made real. In `ClientAccountHub` the date
  chip was a **static label of the data's own span** and **Filters** only toasted "coming
  soon" — both now open a popover with 30-day/90-day/YTD presets, From/To date inputs, a
  minimum-amount field and an "outstanding only" toggle; the chip turns seafoam and shows
  the chosen range, Filters shows an active count, and the empty state says when nothing
  matches. In `ClientPaymentsTab` each unpaid invoice row gains a **Settle** button that
  selects just that invoice and scrolls to the collect bar (reusing the one collect flow —
  method, credit and allocation stay in one place).
- **Record impact:** 🟢 None — filtering is client-side; Settle drives the existing collect.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** a **NOT FINALIZED** visit shows "Finalize to settle" (routes to the
  visit) rather than Settle — the server refuses to collect a visit that isn't
  PENDING_PAYMENT/COMPLETED because its total can still change, so a Settle button there
  would only ever 400. That is also why the collect bar is hidden when nothing is
  finalized: with all rows unfinalized there was previously **no settle path at all**.


### page: Finance → Reports & Analytics — BI dashboard  —  2026-08-02
- **What changed:** (user reference screenshot, S1) new `ReportsAnalyticsView`
  (`reports-analytics` view id, Finance submenu entry): 7 KPI cards with vs-previous-period
  deltas, Financial Performance line chart + Cash Flow in/out chart (daily/weekly, recharts),
  derived Business Health Score gauge (6 star-rated dimensions), Revenue by Department +
  Payment Methods donuts, Top Veterinarians by revenue (lead-staff attribution, delta),
  Client Growth, Top-5 outstanding balances (AR ageing, call links), Upcoming Payables
  (supplier invoices by due date, Overdue/Due Soon/Upcoming chips), rules-derived Business
  Alerts & Insights, 30-day straight-line Forecast, and a Quick Reports strip (report
  generators are stubs that toast "coming soon"). Data: `/summaries` (+ compare window),
  new `/summaries/finance-bi`, `/transactions/ar-ageing`, `/suppliers/ap/*`, clinic wallet.
- **Record impact:** 🟢 None — read-only page.
- **Data dependency:** Graceful fallback — every source is wrapped; a missing
  `/summaries/finance-bi` (backend not yet deployed) just leaves those cards empty.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** health score + forecast are DERIVED client-side (straight-line daily
  averages) — they are estimates, labelled as such on the page.

### component: AppliedProcedurePanel — per-item qty × unit-price detail line  —  2026-08-02
- **What changed:** (S2, surgery-record polish) every product line in an applied procedure
  now shows a detail row — `qty unit × price`, plus whether stock is already deducted or
  reserves on finalize — visible even when the bill lock hides the edit controls.
- **Record impact:** 🟢 None.
- **Data dependency:** None (fields already in the consumables payload).
- **Rollback:** revert the commit and rebuild.

### page: clinic settings — owner self-serve clinic-email verification  —  2026-08-02
- **What changed:** (S2, §0 carry-over) the Branding tab's Email field now shows the
  verified/unverified chip + "Send code" → enter-OTP flow (reuses `ClinicEmailVerify` with
  a new `adminActions={false}` prop that hides admin Vouch/Clear). Informational only —
  never a gate. Backend now returns `emailVerified`/`emailVerifiedAt` on clinic reads.
- **Record impact:** 🟢 None.
- **Data dependency:** Backend commit exposing `emailVerified` on clinic transforms
  (same-day); column is 145, long live.
- **Rollback:** revert the commit and rebuild.

### component: visit bill action bar — spacer clears the bar; iOS safe-area  —  2026-08-02
- **What changed:** (S2, S8 leftover) the fixed Generate-Bill/Settle bar's content spacer
  grows `h-16` → `h-24 sm:h-20` (the bar is ~68px tall on desktop, so the last content row
  hid under it) and the bar gains safe-area bottom padding for the iPhone home indicator.
  Read-only audit same pass: task-price inputs gate on `!isFinalized`, bill lines on
  `bill.editable` — no leaks found.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### fix: boarding visit no longer gains a bogus "Vet Visit — clinical" chip from fee lines  —  2026-08-02
- **What changed:** (user bug report, S1) creating a BOARDING visit with an After-hours
  surcharge added a Vet Visit — clinical chip. Two-part fix: ① `NewVisitView` now stages
  visit-level fees (after-hours / walk-in) under the PRIMARY encounter's category on
  grooming/boarding visits instead of hard-coded 'Consultation'; ② `useVisitWizard`'s
  chip guards (`hasClinicalContent` + `hasConsultTask`) exclude fee lines by name
  (surcharge / call-out / house-call travel), so ALREADY-created visits lose the bogus
  chip too. House-call fee lines keep 'Consultation' — a house call is a vet visit.
- **Record impact:** 🟢 — new visits only; no rewrite of existing task categories.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the guards match fee lines by NAME — if the fee-line names in
  `NewVisitView` are ever renamed, keep the `isVisitFee` regex in `useVisitWizard` in step.

### flow: diagnostics search — no list before typing, procedures w/ type badge; procedure Type field  —  2026-08-02
- **What changed:** (S2, S8 leftover) `InlineServiceSearch` no longer lists anything until
  the user types (`suggestCategories` deprecated, kept for compile-compat) and can now offer
  procedure RECIPES alongside services — badged with the procedure's new **Type**
  (violet chip; picking one applies the whole recipe to the visit). DiagnosticsStep wires
  its search to all active templates; the procedure editor gains a **Type** input
  (datalist: Laboratory/Imaging/Surgery/Dental/Therapy/Vaccination/Deworming/Grooming/
  General, free text allowed); ProceduresView + TreatmentStep search show it.
- **Record impact:** 🟢 None.
- **Data dependency:** Requires backend migration **174** (`procedure_templates.type`) for
  the badge to persist; UI degrades to "Procedure" when null.
- **Rollback:** revert the commit and rebuild.

### page: Billing — "Plan Features" tab (clinic-facing "your plan", plan half only)  —  2026-08-02
- **What changed:** (S1, §0f #7) `BillingView` gains a **Plan Features** tab
  (`PlanFeaturesPanel`): plan summary (name, TRIAL/ACTIVE/LOCKED chip, add-on chips,
  grace-until note), "Included in your plan" grouped Modules/Capabilities/Services straight
  from the plan's `featureKeys` (trial/`*` shows the full catalog), and "Not in your plan"
  built from `FEATURE_COPY` with the tier that grants each item + an upgrade CTA that jumps
  to Current Billing. Billing is an ALWAYS_VIEW, so a LOCKED clinic can still see what
  renewing restores.
- **Record impact:** 🟢 None — read-only over the existing access payload.
- **Data dependency:** None (`GET /clinic-subscriptions/:id/access` already live).
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** deliberately NOT a per-staff permission matrix — the API gates on the
  global `User.role` only (`reference_role_gating_model`); do not add access claims per
  role here until the server enforces `clinicRole`/grants.

### page: client profile — Files tab goes live (phase 2)  —  2026-08-02
- **What changed:** (S2) `ClientFilesTab` is real: upload (images/PDF → R2 presigned flow,
  scope `client`, kind picker ID/Consent/Insurance/Doc/Photo/Other), card grid with image
  previews, open-in-new-tab, delete. New `clientsAPI.addAttachment/removeAttachment` +
  `ClientAttachment` type; `Client.attachments?` added.
- **Record impact:** 🟢 None.
- **Data dependency:** Requires backend migration **175** (`clients.attachments`) — but the
  tab degrades to the empty state if absent (list read is `?? []` server-side).
- **Rollback:** revert the commit and rebuild.

### flow: Collect — spend client credit ("Use credit" affordance)  —  2026-08-02
- **What changed:** (S1, §0 carry-over) the Collect bar in `ClientPaymentsTab` gains a
  **Use credit** toggle when the payment account holds money: credit is drawn BEFORE cash
  (oldest invoice first, mirroring the server), the Cash input's blank default becomes the
  post-credit due, per-row previews show each invoice's credit share, manual allocation
  caps/sums are computed against the post-credit cash, and a bill can be settled entirely
  from credit (0 cash). Over-tender is no longer blocked — the stale "client credit isn't
  supported yet" message is replaced with "surplus is saved as client credit", matching
  the server, which banks the surplus as unapplied money.
- **Record impact:** 🟢 — sends the existing `useCredit`/`amountTendered` fields on
  `POST /clients/:id/collect`; no new writes.
- **Data dependency:** None (backend `useCredit` + surplus-as-credit already live).
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** manual allocations describe the CASH split only — the server spreads
  credit itself; the FE mirrors that FIFO for the preview and caps each row at
  outstanding − credit share.

### flow: vaccination — administer & add vaccines on the wizard Treatment step  —  2026-08-02
- **What changed:** (user, S2) A vaccination flow's Treatment step now mounts the full
  `VaccinationPanel` (mark given, batch #, next-due + follow-up booking, **add a 2nd/3rd
  vaccine**) instead of only a read-only strip — two vaccines on one visit are two
  `VaccinationRecord`s on the SAME encounter (migration 172 refuses a duplicate VACCINATION
  encounter, by design). The Transfer/Add-encounter dropdown now also counts the active
  flow's entry as "taken", so a vaccination visit no longer offers adding VACCINATION again.
- **Record impact:** 🟢 None — new write surface for existing tables.
- **Data dependency:** None (172 already live).
- **Rollback:** revert the commit and rebuild.

### component: Bill & Balance — Invoice & receipts button only after the bill is generated  —  2026-08-02
- **What changed:** (user, S2) `BillBalanceCard` hides the "Invoice & receipts" button while
  the bill is still editable (DRAFT/PENDING_REVIEW) or VOID — it used to point at an empty
  tab and read as if an invoice existed.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### page: client profile — reference-design upgrade (header, underline tabs, Payments account hub)  —  2026-08-02
- **What changed:** (user reference screenshot, S1) `ClientProfileView` restyled: identity
  card with circular avatar, contact row, `CL-00000` id, client-type badge + star, and a
  financial strip (lifetime spend / outstanding / available credit / status + last & preferred
  payment) fed by `/clients/:id/billing` + `/credit`; tab bar is now underline-style with new
  top-level **Invoices**, **Receipts** (both reuse `ClientPaymentsTab` via a new `only` prop —
  collect flow, printable invoice rows, select-all and record-advance all kept), **Statements**
  (`/clients/:id/statement` table) and **Files** (placeholder) tabs. New `ClientAccountHub`
  renders the Payments tab: 5 stat cards, filterable account timeline (invoices + payments,
  load-more), donut account summary, payment-information card, quick-actions grid (Refund /
  Credit Note / Payment Plan / Email Statement are stubs that toast "coming soon").
- **Record impact:** 🟢 — read-only UI; the only writes are the existing collect/advance endpoints.
- **Data dependency:** None (billing/credit/statement endpoints all live; header falls back to
  `client.outstandingBalance` if billing fails).
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** tab id `transactions` still means Payments (deep links unchanged);
  Reminders & Appts + Medical History tabs moved to the end of the bar, not removed.

### frontend: encounter chips — fresh-row deletes, single-chip visibility, Vet Visit in the add dropdown  —  2026-08-02
- **What changed:** (user, visit 138) chip delete now matches against FRESHLY fetched
  encounter rows (the stale in-memory list orphaned row 119 — repaired on prod); the
  chips row renders from ONE entry up so a lone encounter is visible and deletable;
  the Transfer/Add dropdown offers "Vet Visit — consultation" on vaccination flows
  (encounterType VET_VISIT no longer wrongly marks it taken).
- **Record impact:** 🟢 (+ one orphan row deleted on prod).

### frontend: every workflow chip is deletable; deleting clears the matching visit type  —  2026-08-02
- **What changed:** (user, visit 138: "when i delete vet visit it doesn't go" + no × on
  the vaccination chip) All encounter chips now carry ×, including the first one — the
  visit can be emptied and re-picked via Transfer/Add (a primary encounter ROW is still
  refused server-side and surfaces as a toast). Deleting a visitType-driven chip
  (vaccination/deworming/emergency) also clears `visits.visit_type`, so resolution
  stops re-deriving the chip and it actually leaves.
- **Record impact:** 🟢 — visit_type nulled only on explicit chip delete.

### frontend: procedure details everywhere; vet chip only with a real consult  —  2026-08-02
- **What changed:** (user) Treatment step's Procedures Performed now mounts the full
  applied-procedure panel — every med, consumable and fee from the recipe, with qty
  edit / billable toggle / remove in place. Procedures page: clicking a CARD opens the
  procedure's details (editor); inner buttons no longer double-fire. Chip merge
  tightened: a merged "Vet Visit — clinical" chip needs an actual CONSULTATION
  service — an After-hours fee no longer staples a vet chip onto a direct vaccination.
- **Record impact:** 🟢.

### frontend: adding a Vaccination encounter no longer auto-picks a vaccine  —  2026-08-02
- **What changed:** (user) Transfer/Add-encounter injected the FIRST service in the
  category as the fee line — for Vaccination that billed whatever vaccine sorts first
  (Bordetella, 1,000) plus its scheduled record. Vaccination now adds only the
  encounter row/chip; the actual vaccine is chosen (and charged) in the vaccination
  step, per the standing "no service required to start a vaccination" rule.
- **Record impact:** 🟢.

### frontend: Time + Now on the main boarding care form  —  2026-08-02
- **What changed:** (user) the Log Today's Care form gains the same Time picker + Now
  button as the per-day editor — defaults to now, or pick a datetime to back-date the
  log AND the consumables logged beneath it (an amber "Back-dating to …" chip shows
  when set).
- **Record impact:** 🟢.

### frontend+api: receipt honours collect-time discount; stay & food pricing editable  —  2026-08-02
- **What changed:** (user, visit 133 + 135) The reconciliation/receipt now subtracts the
  collect-time discount (proportional per transaction on multi-invoice collects) —
  final amount, discount line, and balance read correctly instead of "balance 9 ·
  payment reversed". Boarding-stay page gains a visible **Stay & food pricing** block
  (daily rate, meals/day, rate/meal, provided-by-client) with an editor; saving
  re-prices the accrued Boarding/Food lines immediately (a 300-meals/day typo billed
  540,000 with nowhere to see or fix it). Transfer-visit tab order: Clinical Transfer →
  Records & Reports → Partner Bill & Receipt (bill/receipt last, records second-last).
- **Record impact:** 🟢 — read-path + idempotent re-pricing through the existing accrual.

### frontend+api: client Payments tab shows real invoices, select-all, printable view  —  2026-08-02
- **What changed:** (user) `/clients/:id/billing` rows now carry the visit's live
  invoice DOCUMENTS (number, split scope, status). The Payments tab renders them as
  chips on each row, adds a **Select all / Clear** button (one or many), and each row
  with an invoice expands ("Invoice ▾") into a **printable invoice document** — lines
  from the bill snapshot, totals, paid/outstanding, Print/download button. Settle
  stays as-is: tick rows and collect (auto FIFO from the tendered amount, or manual
  split).
- **Record impact:** 🟢 — read-path.

### frontend: adding an encounter row no longer hides legacy chips  —  2026-08-02
- **What changed:** (user, visit 137) on a legacy visit whose grooming/vet chips were
  TASK-derived (no encounter rows yet), adding the FIRST row (vaccination) switched the
  wizard to rows-only and every other chip vanished. Row entries and task-derived
  entries now MERGE (rows lead; vet-family dedupes to one chip), so nothing disappears
  and the vet-visit chip's × still removes its services.
- **Record impact:** 🟢 — render logic; no data was lost (rows are additive).

### frontend: send-to-partner rows say who resulted; money bar on Follow-Up tab  —  2026-08-02
- **What changed:** (user) the "Send a service to a partner clinic" rows no longer offer
  send on a service that's already handled: a completed partner job shows
  "✓ Resulted by: ‹partner›", an in-flight one shows "With ‹partner› · status", and a
  completed internal task shows "✓ Resulted by: Internal". The sticky money bar also
  renders on the Follow-Up & Reminders tab, labelled "Finalize visit & bill".
- **Record impact:** 🟢.

### frontend: Follow-Up tab bar reads "Finalize visit & bill"  —  2026-08-02
- **What changed:** (user) the sticky bar's generate button is labelled
  "Finalize visit & bill" on the Follow-Up & Reminders tab (same action).
- **Record impact:** 🟢.

### frontend: Admin → Plans — audiences are the source of truth; readable feature keys  —  2026-08-02
- **What changed:** (board §0f #5+#6, user decision) The "Offered to" chips now cover
  every non-supplier audience — Clinic, Freelancer, **Client (pet owner)** and **Farm
  (livestock)** were missing, which let a plan sit on a tab no buyer ever saw (live
  example: CLIENT PORTAL, audience CLINIC, 0 views attached, invisible to clients).
  Tabs remain filters over the same `audiences` field (placement and buyer visibility
  cannot diverge); the Supplier tab is labelled as the one exception (separate table).
  Views & Services toggles now lead with the human label from `FEATURE_COPY` with the
  raw key as secondary text — no more reading `VIEW:LABORATORY` cold.
- **Record impact:** 🟢 — UI; backend already accepted all five audiences.

### frontend: grooming invoice split + pay-together in the visit's settle modal  —  2026-08-02
- **What changed:** (user) Generate-invoice split ask now also triggers when the bill
  mixes grooming and clinical lines; while the bill stays open, "Invoice grooming" and
  "Invoice the stay" buttons issue each remaining scope's own document (scope chip
  shows Clinical/Grooming/Stay split). The settle modal gains a collapsible **"Other
  outstanding"** list of the client's unpaid invoices — tick any to pay together: ONE
  payment through the collect allocation engine covers this visit + the ticked ones
  (receipt per filled invoice, running combined total shown).
- **Record impact:** 🟢 — UI over existing endpoints.

### frontend: sticky bar offers Make payment once the bill is live  —  2026-08-02
- **What changed:** (user) with an APPROVED/INVOICED bill the bottom bar no longer
  offers "Generate bill" again — it becomes **Make payment** (opens the settle flow).
- **Record impact:** 🟢.

### frontend: invoice tab + sticky bar show the REAL bill  —  2026-08-02
- **What changed:** (user, visit 133) the legacy invoice document rendered only visit
  TASKS (X-Ray, 3,000) while the real bill carried consumables + custom lines (5,209,
  INV-2026-000006). When a live bill with lines exists: the invoice tab renders the
  bill's lines and total, the "Editing…" banner hides once the bill is past draft, and
  the sticky bottom bar shows the bill total/status instead of "not finalized 3,000".
  Task-derived editing remains for visits with no bill yet.
- **Record impact:** 🟢 — read-path UI.

### frontend: diagnosis can attach visit results as evidence  —  2026-08-02
- **What changed:** (user) The Diagnosis step's Confirmed Diagnosis card lists the
  visit's lab/imaging results — including partner-mirrored ones — as optional
  attachments ("can but not must"). Attaching stores a `{type,id,name}` ref in
  `data.diagnosis.evidenceRecords` and ticks the matching basis box.
- **Record impact:** 🟢 — additive key in consultation data.

### frontend: report shows diagnostic RESULTS; tracker labels  —  2026-08-02
- **What changed:** (user) The Medical Report's §4 Diagnostics now prints the visit's
  actual lab + imaging records (modality/panel, status, findings/notes, external
  source) — including partner-performed work mirrored onto a transfer visit; wizard
  prose alone left a completed X-ray reading "Not recorded". Outsourced-services
  tracker: the collapsed pin toggle is now a labelled "Track / Hide tracking" button
  and the item-type select gains a "What's moving" label + tooltip.
- **Record impact:** 🟢 — read-path UI.

### frontend: complete & send partner result from the imaging study page  —  2026-08-02
- **What changed:** (user) When an imaging study belongs to a visit we PROVIDE for a
  partner (accepted job on this provider visit, IMAGING category), the study page's
  side rail gains "Complete & send result to <clinic>" — completes the visit job,
  which mirrors the record back to the requester and queues the escrow payout. No
  round-trip to the jobs inbox.
- **Record impact:** 🟢 — UI; uses the existing job-completion endpoint.

### frontend: day editors — consumables + photo + record-as time with Now button  —  2026-08-02
- **What changed:** (user) Boarding day editor gains: inventory search + quantity
  (ConsumablePicker, rows recorded AS the chosen datetime), meal-photo upload, and a
  **Time** datetime picker with a **Now** button (defaults noon of that day) driving
  logDate and the consumable timestamps. Inpatient chart mirrors it: Add-to-daily-sheet
  gets a record-as Time + Now control with a "Back-filling…" chip, blank day rows get
  "✎ Fill this day" (pre-sets the time, scrolls to the form), and MAR/consumable
  logging carries the back-fill timestamp. Stock always moves at log time — only the
  record's date is historical.
- **Record impact:** 🟢 — UI + optional field on existing endpoints.

### frontend: complete diagnostics in place; avatars +40%  —  2026-08-02
- **What changed:** (user) Diagnostics request rows gain a **Complete** button — the
  clinic's plan may not include the full imaging/lab/surgery workflow pages, and a
  returned partner job left the local task stuck at "requested"; every request is now
  completable from the row (task → COMPLETED, hidden once paid). `PetAvatar` renders
  40% larger globally (all call sites scale together). Boarding care log: every day
  line opens a collapsible editor (same fields as Log today's care) — blank days
  back-fill via addLog with that logDate, existing lines PATCH in place — for stays
  recorded on paper.
- **Record impact:** 🟢 — UI; task status update uses the existing endpoint.

### frontend: partner requests reach B2B Stats + Clinic Today; staff tallies card  —  2026-08-02
- **What changed:** (user) The NEW cross-clinic visit-job system now surfaces beyond the
  Partners page: **B2B Stats tab** gains a "Partner Requests" band (total/incoming/
  outgoing/awaiting action + earned/paid from completed jobs, date-range filtered);
  **Clinic Today** gains a "Partner requests" card (incoming jobs awaiting price/accept,
  top 3, Open → Partners) and a "Staff activity · 7 days" card (§0f #4 — tallies BOTH
  visit_encounter_staff and visit_task_staff; fees labelled internal, never billed).
  Jobs inbox: the module-page shortcut (Imaging/Laboratory page) now hides until the
  provider visit has actually STARTED. Transfer-visit fixes (user, visit 134): App's
  cache-miss visit fetch dropped `visitType`/`encounterType` (mapper footgun) so a
  CLINICAL_TRANSFER visit rendered the full standard consultation — fields added;
  PatientRail gains `transferVisit` flag skipping pet snapshot/timeline calls (the
  shared patient lives at the requester clinic → "Pet not found" toasts); the
  Follow-Up & Reminders tab is hidden on transfer visits (requester's job); the
  movement tracker derives its stage from the logged events, so the provider now
  sees "Dispatched" highlighted and gets its "Mark received" action (the
  deprecated movement_stage mirror lagged/nulled provider-side). Tagline
  updated to "The operating system for veterinary practice." (index.html, seo.ts,
  landing).
- **Record impact:** 🟢 — UI + read-path only.

### frontend: boarding/inpatient per-day reconciliation sheet + daily costs  —  2026-08-02
- **What changed:** (user) Boarding care log and inpatient daily sheet now render EVERY
  calendar day of the stay, check-in→checkout (or today), newest first. A day with
  nothing logged shows its blank fields ("Fed AM: — · Stool: — …" / vitals/MAR/feeding
  dashes) with an amber "Nothing recorded" chip. Every day carries its charges — even
  zero: nights-based stay rate (final calendar day shows stay KES 0, matching the
  accrual) + that day's billable consumables as itemized rows. Purpose: manual
  reconciliation of a stay against its bill.
- **Record impact:** 🟢 — read-path UI; consumables fetched per visit.

### frontend: follow-up data split per encounter kind  —  2026-08-02
- **What changed:** (board §0f #3) the Follow Up step's professional judgments
  (currentOutcome, closeOutcome, outcomeNotes, carePlan, monitoring) now write to
  `data['followUp:<ENCOUNTER_TYPE>']` keyed on the selected encounter — the vet visit's
  outcome and the groom's outcome no longer stamp each other. Reminders stay SHARED at
  visit level (one animal, one owner — no double-messaging). Reads fall back to the
  legacy `data.followUp` slot (mandatory — old records must not look wiped);
  MedicalReport reads the vet-visit slot with the same fallback.
- **Record impact:** 🟢 — additive keys in `consultation_records.data`; legacy slot
  still read everywhere.

### frontend: boarding-stay page — one care card  —  2026-08-02
- **What changed:** (board §0f #2) Log Today's Care, the consumables search, and the
  care-log history merged into ONE card with dividers; consumables sit right under the
  meal-photo row instead of three scroll-lengths away. No API change.
- **Record impact:** 🟢 — layout only.

### frontend: ONE shared quantity+unit control (sell-unit drift fix)  —  2026-08-02
- **What changed:** new `QtyUnitControl` (components/clinic/shared) — canonical value in
  SELL units, unit choices DERIVED from packSize (sell ×1, ¼/½ stock, stock ×packSize),
  bounds ≥¼ unit and ≤ one purchase unit. Wired into: procedure editor item rows
  (price label now "Price / <sell unit>"), catalog service product chips (margin math
  now uses cost-per-SELL-unit — kills the KES −435 gloves lie), emergency billables
  chips, Add Service modal chips, and the visit-side applied-procedure line editor.
  Attach handlers now store the SELL unit label, not the stock unit.
- **Record impact:** 🟢 — UI only; stored quantities were already sell-unit denominated.

### frontend: gate-check expected discharge + patient-checkout dashboard  —  2026-08-02
- **What changed:** Inpatient admit modal gains an "Expected discharge" field (mirrors
  boarding's "Expected pickup"); inpatient chart header gets an inline editable
  "Release:" date chip. Clinic Today: Checkouts stat in the Conversion Pulse band
  (today / soon / overdue) + a "Patient checkouts" card listing due boarding pickups
  and inpatient discharges with a one-tap "Call reminder" (creates a FOLLOW_UP
  reminder due at the expected release time, phone in notes).
- **Record impact:** 🟢 — UI only; backend column is migration 173.

### page: client Payment Account + Collect lands on Payments; house dialog on Procedures  —  2026-08-02
- **What changed:**
  - The Clients-page **Collect** button now opens the client profile's **Payments tab**
    (was: Visits with unpaid filter).
  - The Payments tab gains a **Payment account** figure (the client's derived credit) and
    **+ Record advance**: amount + method, recorded via `POST /clients/:id/advance` —
    clients can pay ahead; the balance is drawn automatically on future collections.
  - Procedures delete confirm switched from the browser's native popup to the house
    dialog (`dialog.confirmDelete`).
- **Record impact:** 🟢 None beyond the advance transaction the user records.
- **Data dependency:** same-day backend deploy (`/clients/:id/advance`).
- **Rollback:** revert.

### page: wizard resolves from the SELECTED ENCOUNTER (172)  —  2026-08-02
- **What changed:** `useVisitWizard` now loads `GET /visits/:id/encounters` and derives
  the step sequence from the **selected encounter row** (its encounterType / visitType /
  templateId) instead of `appointments.visit_type`. Chips are the rows: switching selects
  a row; *Transfer/add encounter* now also **creates the row** (`POST /encounters`);
  removing an encounter also **deletes the row** (`DELETE /encounters/:id`) — fixing both
  reported bugs (clinical chip on a VACCINATION visit rendered the vaccination stepper;
  the chip's × removed nothing and it came straight back). Template resolution runs for
  the selected encounter's types, so a default template (clinic 3's `Vaccination (copy)`)
  can no longer hijack a clinical chip; a row's own `templateId` wins outright.
- **`resolveEntryPoint()` is KEPT as the fallback** whenever the encounter list is empty
  or the fetch fails — a failed fetch renders the legacy flow, never a blank workflow.
- **Record impact:** 🟢 None — rows were backfilled by 172; visits without rows use the
  fallback path unchanged.
- **Data dependency:** backend 172 + encounters API (already live on both stacks).
- **Rollback:** revert; chips go back to task-derived.


### feat: set a patient's photo from the pet profile  —  2026-08-02
- **What changed:** the profile header rendered `pet.species === 'Dog' ? '🐶' : '🐱'` — hardcoded,
  so an uploaded photo never appeared there **and every reptile, bird or rabbit showed as a cat**.
  It now renders `PetAvatar` (real photo, species emoji fallback) and clicking it opens a file
  picker: upload → R2 (`scope: 'pet'`) → `petsAPI.update({ avatarUrl })`.
- **Record impact:** 🔵 Low — writes `avatarUrl` on the pet the user chose.
- **Data dependency:** None new — the `pet` upload scope and `avatarUrl` both already existed.
- **Rollback:** revert the commit. Photos already uploaded stay on the pet and keep rendering
  everywhere else that uses `PetAvatar`.
- ⚠️ The header keeps a **local override** of the new URL so it updates the instant the upload
  finishes, rather than waiting for the parent's pet list to refetch. Navigating away and back
  reads the persisted value.
- ⚠️ Non-image files are rejected client-side; a failed upload leaves the previous photo intact.

### component: patient cards put the avatar left and the details beside it  —  2026-08-02
- **What changed:** the Linked Patient cards stacked avatar → name → species → owner vertically
  and centre-aligned, so a card was four lines tall to say "Rex, dog". Now the avatar sits left
  with name/species/owner stacked to its right, left-aligned. The Add-patient tile matches.
- **Record impact:** 🟢 None — layout only.
- **Data dependency:** None.
- **Rollback:** revert the commit.

### flow: one Track per visit, not one per outsourced service  —  2026-08-02

- **What changed:** every service row in the partner inbox carried its own **Track** button with
  its own movement stage, so a two-service visit showed *"Track"* and *"Track · dispatched"* side
  by side for **one animal making one trip** — two different answers to "where is this patient?".
  Tracking is now a single control on the visit group, driven by the first accepted job.
- **Record impact:** 🟢 None — display and interaction only; the tracker still writes through the
  same `VisitJobTracker`.
- **Data dependency:** None.
- **Rollback:** revert the commit.
- ⚠️ **`movementStage` is still stored PER JOB on the backend.** This makes the UI honest about
  the trip being one thing, but two jobs can still hold different stages in the database — the
  group now shows the first accepted job's. The real fix is moving movement to the visit; until
  then a stage advanced on one job won't visibly move the other.
- ⚠️ The open/closed state is keyed by `visitId`, so both services share one panel.

### page: Past requests section on Partners  —  2026-08-02
- **What changed:** declined partnership requests move out of the main Partnerships grid
  into a **Past requests** section below it — compact muted rows (partner, direction
  "They asked us / We asked them", date, Declined chip) — so history stays visible
  without mixing with live partnerships.
- **Record impact:** 🟢 None.
- **Rollback:** revert; declined cards mix back into the grid.

### page: partner jobs grouped by source visit; sidebar rename  —  2026-08-02
- **What changed:**
  - Partners → Jobs now shows **one card per requester visit** ("N services · one visit ·
    total"), with each outsourced service as a row inside (own status, negotiation,
    tracking, module-page link, complete) and **one Start/Continue-visit action** for the
    shared transfer visit — no more sibling services looking like unrelated jobs.
  - Sidebar group **"Billable Items" → "Inventory & Billables"**.
- **Record impact:** 🟢 None.
- **Rollback:** revert.

### page: split-invoice confirm + "Invoice the stay"  —  2026-08-02 (backend 170)
- **What changed:** on an APPROVED bill whose visit escalated into a boarding/inpatient
  stay, **Generate invoice** first asks: *"Do you want to split invoices for the
  encounters of this visit?"* — Split invoices the clinical work now (the stay keeps
  accruing on the open bill); declining produces one full invoice as before. A violet
  **Invoice the stay** button issues the stay's own document at discharge. Scope chips
  (Clinical split / Stay split) mark split documents. Transfer visits and multi-service
  single-visit referrals never see the prompt.
- **Record impact:** 🟢 None by itself — documents are generated on click.
- **Data dependency:** **backend migration 170** + same-day backend deploy.
- **Rollback:** revert; single full invoices only.

### fix: partnership page opened BLANK when reached from a transfer visit  —  2026-08-02
- **What changed:** `handshake-detail` resolved the handshake only from the Partners
  page's loaded store and rendered `null` on a miss — navigating straight from a transfer
  visit hit exactly that. New `HandshakeDetailPage` wrapper: loose id match against the
  store, then **fetch by id** on cache miss (spinner + not-found fallback with Back).
- **Record impact:** 🟢 None.
- **Rollback:** revert (restores the blank page).

### page: Continue visit, partnership nav from transfers, Partners theme pass  —  2026-08-01
- **What changed:**
  - Incoming job cards say **Continue visit** once the shared transfer visit is going
    (in progress, or a sibling job already shares it) — "Start visit" only for a fresh one.
  - Transfer visits gain **"About <clinic> & our partnership"** (banner + Clinical Transfer
    tab header) → the requester's handshake-detail page.
  - **Clinical Transfer tab is ONE card**: compact header, step list, labelled section
    divider, frameless jobs panel inside (`VisitJobsPanel frameless`).
  - **Partners theme pass** (user: "the theme is old"): HandshakeDetailView, ReferralsView,
    CreatePartnershipPage — fonts reduced (2xl/3xl → lg/sm), `rounded-3xl/2xl → xl`,
    paddings tightened.
- **Record impact:** 🟢 None.
- **Data dependency:** same-day backend deploy (shared transfer visits, providerVisitStatus).
- **Rollback:** revert.

### page: Clinic Today uses the house date-RANGE picker  —  2026-08-01
- **What changed:** the react-datepicker single-date field (buggy overlap in the header)
  is replaced by the same **DateRangePicker** the Visits list uses — defaults to
  today → today, clearing snaps back to today, and the agenda filters reminders /
  appointments / visits across the whole selected range.
- **Record impact:** 🟢 None.
- **Rollback:** revert.

### page: Conversion Pulse placement + themed date picker  —  2026-08-01
- **What changed:** the Clinic Today tab now reads **pulse band → date picker (defaults
  to today) → operational cards → day agenda** (`ClinicTodayView` owns the layout; the
  StaffDashboard cards pass through as children). The agenda's native browser date input
  became the house-themed `react-datepicker` (same control as AdvancedFilters).
- **Record impact:** 🟢 None.
- **Rollback:** revert.

### page: Conversion Pulse band on the Clinic Today dashboard  —  2026-08-01
- **What changed:** Clinic Today opens with a dark pine-gradient stats band (styled like
  the visit header card): **Visits today** (done/total), **Appointments → visits** and
  **Reminders → visits** conversion (x/y + %), **Cross-sell** (visits whose services span
  encounter families, with the top pair, e.g. "vet → grooming"), and a **7-day visits
  mini-trend**. Data from the new `GET /summaries/conversions` endpoint.
- **Record impact:** 🟢 None — read-only aggregation.
- **Data dependency:** same-day backend deploy (`/summaries/conversions`).
- **Rollback:** revert; the band disappears, cards unchanged.

### page: Clinical Transfer becomes a real tab (patient escrow flow)  —  2026-08-01
- **What changed:** on CLINICAL_TRANSFER visits the "🔁 Clinical transfer" **badge**
  (which read as an unclickable tab — same trap as the old Diagnostics badge) becomes a
  real **🔁 Clinical Transfer tab**: a step-by-step escrow guide (receive patient → work
  from the module page → send result [auto-copies the report back to the requester] →
  return patient) plus the jobs panel with the movement tracker. Explicitly states every
  step works **with or without payment** — the payout settles separately.
- **Record impact:** 🟢 None.
- **Data dependency:** same-day backend deploy (result mirror-back on complete/result-sent).
- **Rollback:** revert; the badge returns.

### page: clinic-issued pet Birth & Death certificates  —  2026-08-01
- **What changed:** the pet profile gains **📜 Birth certificate** (always) and **🕊️ Death
  certificate** (once the patient is marked deceased). Each opens a printable document
  (`PetCertificates.tsx`, via `printElementAsPdf`) modeled on the civil-registry
  certificates the user supplied: serial №, boxed field grid (entry no., name, species,
  breed, sex, dates, place), owner as informant, registering officer, certification
  paragraph, "given under the seal of", signature/stamp line and a legal note ("not proof
  of pedigree" / "not a civil-registration document"). Registry-only fields the record
  can't derive — cause of death, place, dam/sire — are editable inline before printing.
- **Record impact:** 🟢 None — a document compiled from the pet record; nothing written.
- **Data dependency:** none (uses existing `dob`, `dateOfDeath`, `isAlive`).
- **Rollback:** revert.

### page: real pet avatars everywhere + partner-transfer visits unmistakable in the list  —  2026-08-01
- **What changed:**
  - New shared **`PetAvatar`** (`components/clinic/shared/PetAvatar.tsx`): the pet's real
    profile photo wherever one exists (never the dicebear placeholder), species-emoji chip
    otherwise. Used in the **visits list** (desktop + mobile), the **New Visit patient
    picker** (both card styles) and the **visit detail header**.
  - The visit payload's embedded pet now carries `avatarUrl` (backend select + DataContext
    mapper + `Visit.pet` type) — essential on CLINICAL_TRANSFER visits where the shared
    patient is NOT in the local pets store.
  - **Visits list tells partner transfers apart**: violet **🔁 Partner Transfer / Shared
    patient** chips replace "Normal Visit · In-Clinic", plus a 🔁 corner badge on the avatar.
- **Record impact:** 🟢 None — display only.
- **Data dependency:** backend `0455bfa` (avatarUrl on visit pet selects), same deploy.
- **Rollback:** revert; emojis and identical-looking rows return.

### page: transfer visits open their module pages + Partner Bill & Receipt  —  2026-08-01
- **What changed:** on a CLINICAL_TRANSFER visit:
  - the banner gains **"Open <category> page"** buttons — one per module the transferred
    services belong to (lab, imaging, surgery, …), so multi-service transfers reach each page.
  - a new **🧾 Partner Bill & Receipt** tab replaces the suppressed Bill & Invoice: an
    invoice-style document whose **client is the requesting clinic** ("Bill to — client:
    ShiVets Clinic"), for *their* patient and *their* client (shown as context), itemised
    at the agreed job prices. Status: "Awaiting settlement" until the escrow payout runs,
    then "Paid" with the payout transaction as the receipt reference (TX-…). The pet owner
    is never billed here.
- **Record impact:** 🟢 None — a projection over visit jobs; nothing written.
- **Data dependency:** same-day backend deploy (payoutTransactionId on job payloads).
- **Rollback:** revert; billing stays fully suppressed on transfer visits.

### page: incoming jobs show the patient and gain "Start visit"  —  2026-08-01
- **What changed:** Partners → Jobs cards show the requester's patient
  (🐾 name · species, tagged "shared" on incoming). Incoming ACCEPTED/COMPLETED cards gain
  **Start visit** — opens the clinical-transfer visit at this clinic, creating it on demand
  for jobs accepted before the transfer-visit era (`ensureProviderVisit`).
- **Record impact:** 🟢 None (the backfill creates the same rows accept now creates).
- **Data dependency:** same-day backend deploy.
- **Rollback:** revert; jobs still open via "Open <category> page".

### page: incoming transfer jobs open their module page; shared-patient banner  —  2026-08-01
- **What changed:**
  - Partners → Jobs, incoming ACCEPTED/COMPLETED cards gain **"Open <category> page"** —
    navigates to the Lab / Imaging / Surgery module page filtered to the transfer visit
    (`openForAppointmentId`), where images and findings are worked. Pairs with the backend
    change that creates the module record on accept.
  - The CLINICAL_TRANSFER visit shows a violet banner: *clinical transfer from <clinic> —
    patient and owner details are shared for this visit only; they stay in the requesting
    clinic's records, not this clinic's patient list.*
- **Record impact:** 🟢 None.
- **Data dependency:** same-day backend deploy (module record on accept); 168/169 live.
- **Rollback:** revert; jobs are still workable from the transfer visit's Records tab.

### page: Running Bill "Add services" opens an inline search  —  2026-08-01
- **What changed:** on the visit wizard's Running Bill card, **Add services** now toggles
  an `InlineServiceSearch` right above the Add services / Invoice buttons (same control as
  the Diagnostics step) instead of jumping to the Add Services panel; the "Opens the Add
  Services panel" tooltip is gone. Falls back to the old panel when the inject context is
  absent. Picked services land in their own category on the bill, exactly like the
  Diagnostics-step search.
- **Record impact:** 🟢 None — same `injectService` path the wizard already used.
- **Data dependency:** none.
- **Rollback:** revert; the button opens the panel again.

### page: sent diagnostic requests show partner + progress dialog  —  2026-08-01
- **What changed:** once a Diagnostics-step request is sent to a partner, its "To partner"
  chip becomes **"partner name · status"** (negotiating / received / in progress / result
  sent / returned / completed). Clicking opens a dialog: who it went to, the price
  negotiation (accept/counter while open), the escrow **movement timeline**
  (`VisitJobTracker` — patient/sample/results between the clinics), and the payout state
  ("Partner paid" once the visit settles). Declined/cancelled jobs free the row to send
  again. New exported `OutsourcedJobChip` in `VisitOutsource.tsx`.
- **Record impact:** 🟢 None — reads the jobs the send already created.
- **Data dependency:** backend 168+169 (already live).
- **Rollback:** revert; the chip stays "To partner" and tracking lives on Records & Reports.

### page: stuck-payment banner is dismissible  —  2026-08-01
- **What changed:** the Billing & Subscription "payment has been pending since…" banner
  gains a **×**. Dismissal is remembered per payment (localStorage, keyed by the
  attempt's reference) — that payment stays closed, a NEW stuck payment still shows.
- **Record impact:** 🟢 None — display state only.
- **Data dependency:** none.
- **Rollback:** revert; the banner becomes permanent again.

### page + data-shape: partner page finished — per-request price negotiation, partner charges, payment measures  —  2026-08-01 (backend 169)
- **What changed:**
  - **Price is discussed on each request** (user: "each service is price discussed well").
    The outsource modal gains an editable price per partner (prefilled from the standing
    category rate when one exists); the partner **accepts or counters** — Accept/Counter
    controls on the visit jobs panel (both sides) and the Partners jobs inbox. Whoever
    didn't propose the current figure accepts it.
  - **Handshake page (Services):** each category row now shows **what the partner
    actually charges** (their catalog prices, clickable to use as your proposal); the
    negotiated category price is labelled as the *default for requests*.
  - **Handshake page (Relationship):** the Partnership Value card is now REAL money —
    settled cross-clinic payouts + owed-now accrual + in-flight jobs, with a
    **Settle now** sweep; plus **Payment measures** (per service / weekly / monthly /
    every N days). "Engangement Note" typo fixed.
- **Record impact:** 🟢 None on render; Settle-now writes the same payout transactions
  the per-service path always wrote, just in one sweep.
- **Data dependency:** **backend migration 169** + same-day backend deploy.
- **Rollback:** revert; old flow (pre-agreed category price required) resumes.

### page: "To partner" button on each diagnostic request row  —  2026-08-01
- **What changed:** the Diagnostics step's request rows (CT Scan, CBC, …) gain a violet
  **To partner** chip next to View result / Full page — opens the existing partner picker
  (partners with an agreed price for the category) and sends the request as a visit job.
  New `chip` variant on `OutsourceServiceButton`; hidden once the visit is paid. A journey
  event is emitted on send.
- **Record impact:** 🟢 None — same createJob path the Records-tab rows use.
- **Data dependency:** backend 168 (already live).
- **Rollback:** revert; the Records & Reports surface still offers the same action.

### fix + page: clinical workflow no longer vanishes on imaging; partner share re-homed  —  2026-08-01 (backend 168)
- **What changed:**
  1. **Bug:** `VisitDetailView` guessed "diagnostics-only" from task categories — a real
     consultation whose only staged service was imaging LOST its Clinical Workflow tab
     (and gained a "🔬 Diagnostics visit" badge that looks like a tab but never was one).
     Now keyed on the explicit `visitType === 'DIAGNOSTICS'` the backend stamps on visits
     auto-created from a lab/imaging record.
  2. **Partner share/request:** the per-service Outsource button + Outsourced-services
     panel lived in the RETIRED Categories & Services tab — the whole surface was
     unreachable (`SHOW_RETIRED_SERVICES_TAB = false`). Re-homed on **Records & Reports**:
     jobs panel + "Send a service to a partner clinic" rows (open visits, requester side).
  3. **CLINICAL_TRANSFER visits** (provider side, auto-created on job accept): violet
     "🔁 Clinical transfer" badge, no clinical wizard, **billing surface suppressed** —
     no Bill & Invoice tab, no Generate-bill/Take-payment (provider is paid via the job's
     escrow payout; billing the client here would double-charge them).
- **Record impact:** 🟢 None on existing rows. Legacy auto-created diagnostics visits
  (CONSULTATION + one lab/imaging task) simply regain the full tab set.
- **Data dependency:** **backend migration 168** (`DIAGNOSTICS`/`CLINICAL_TRANSFER` enum
  values + `visit_jobs.provider_visit_id`) and the same-day backend deploy.
- **Rollback:** revert; the enum values are additive and harmless if unused.

### fix: New Transfer crashed the inventory page on open  —  2026-08-01
- **What changed:** `StockTransfersPanel.openNew` stored the whole `inventoryAPI.getAll`
  envelope (`{ data, meta }`) in `stock` — it read `.items`, which that API never returns
  (every other caller reads `response.data.data`). The `sourceStock` useMemo then threw
  `stock.filter is not a function`, taking down the page the moment "New Transfer" was
  clicked. Hit live on prod. Now unwraps `.data` (`.items` kept as fallback) and guards
  with `Array.isArray`.
- **Record impact:** 🟢 None — read path only; no transfer could even be drafted before.
- **Data dependency:** none.
- **Rollback:** revert (restores the crash).

### fix: vaccinations show under Procedures Performed  —  2026-07-31
- **What changed:** the Treatment step's *Procedures Performed* listed only `ProcedureApplication`
  rows. A vaccination added on the vaccination page creates a **VaccinationRecord + a visit task**,
  never a ProcedureApplication — so the panel read as EMPTY while the running bill already carried
  the charge. Vaccinations on the visit are now listed there, read-only.
- **Record impact:** 🟢 None — one extra read; nothing written.
- **Data dependency:** None — `vaccinations.getByAppointment` already existed.
- **Rollback:** revert the commit.
- ⚠️ **The asymmetry this fixes:** the SAME vaccine showed or didn't depending on which door it
  came through — applied as a recipe it appeared, added on the vaccination page it vanished.
- ⚠️ **Read-only on purpose.** The vaccination page owns editing (batch, administered date,
  certificate), so these rows carry no × — removing one here would have to delete a clinical
  record and its certificate from a panel about billing lines.
- ⚠️ Best-effort fetch: a failure leaves the strip empty rather than blocking the consultation.

### fix: a client message from the notifications card no longer opens a white page  —  2026-07-31
- **What changed:** the notifications hover card sent client messages to the `messaging` route,
  whose handler did `if (!mc) return null` — a literal blank screen whenever the client wasn't in
  the already-loaded list. From a notification that is the COMMON case: the inbox surfaces clients
  the current page never fetched. The card now opens the **client's details page**, which loads the
  client itself and carries the Messaging Portal.
- **Record impact:** 🟢 None — navigation only.
- **Data dependency:** None.
- **Rollback:** revert the commit.
- ⚠️ The `messaging` route's blank render is fixed **at source** too: it now explains the client
  isn't loaded and offers a button through to their profile. Any other caller that hits that route
  with an unloaded client gets an explanation instead of a white page.

### flow: add a vaccination from the vaccination page when none was staged  —  2026-07-31
- **What changed:** the empty state offered only **"Generate from visit services"**, which
  produces nothing if the visit arrived with no vaccination service on it — a dead end that sent
  the vet back to the visit to add a service and return. The clinic's **vaccination recipes** are
  now searchable right there; picking one applies it to the visit and generates the records in
  one motion.
- **Record impact:** 🔵 Low — applying a recipe adds its tasks/products to the visit (and so to
  the bill), then creates the vaccination records.
- **Data dependency:** None new — uses the existing `procedureTemplates.apply` +
  `vaccinations.createFromAppointment`.
- **Rollback:** revert the commit; the empty state returns to the single button.
- ⚠️ **Two writes, not one.** `apply` puts the vaccine, consumables and fees on the VISIT; the
  record generation reads them back. If the second call fails the recipe is still applied — the
  page reloads, so the services are visible and "Generate from visit services" will finish the job.
- ⚠️ Only recipes whose category or name reads as vaccination/immunisation are offered, filtered
  by the patient's species. A recipe with no species set is treated as general and always offered.
- ⚠️ The control hides entirely when the clinic has no matching recipe, rather than showing an
  empty search — nothing to add is not a state worth a search box.

### flow: the visit's reminder opens inline instead of navigating away  —  2026-07-31
- **What changed:** "View reminder" on Follow-up & Reminders called `onNavigateToReminder`, which
  left the visit for the Reminders page to read one date. It now expands an inline panel showing
  title, service type, due date, status, notes, recurrence, and contacted/completed timestamps.
  If the reminder produced a booking, that visit is linked straight from the panel. "Open in
  Reminders" stays as a secondary link for anyone who actually wants the full page.
- **Record impact:** 🟢 None — display only.
- **Data dependency:** None, and **no extra request**: `visitReminder` is already in state, so
  the panel renders from data the view had loaded anyway.
- **Rollback:** revert the commit; the button navigates away again.
- ⚠️ It renders whatever is in `visitReminder` at that moment. Updating the reminder refreshes
  that state, so the panel follows — but a reminder changed in ANOTHER tab won't reflect until
  the visit reloads.

### component: delete confirms use the branded dialog, not the browser's  —  2026-07-31
- **What changed:** deleting an appointment booking used `window.confirm`, which renders as
  *"app.vethubcore.com says — Delete this appointment?"* — raw hostname, browser chrome, reads
  like a security warning rather than the product. Now uses the VHC `dialog.confirm` (logo,
  danger variant) and names the patient and client so it is obvious WHICH booking is going.
  The bill-line delete confirm added earlier today was switched to the same dialog.
- **Record impact:** 🟢 None — presentation of an existing confirmation.
- **Data dependency:** None.
- **Rollback:** revert the commit.
- ⚠️ `dialog.confirm` is async and returns a boolean — a caller that forgets to `await` gets a
  Promise, which is truthy, and the action fires with no confirmation at all.

### flow: the bill's add-item search covers consumables, not just services  —  2026-07-31
- **What changed:** the add-line search read the SERVICE catalogue only, so typing "glove" said
  *"No service matches — add glove as an Other line"* and asked for a price from memory, even
  though Gloves is stocked with a real sell price. Results are now two labelled groups —
  **Services** and **Consumables & stock** — and picking a stock item adds a `CONSUMABLE` line
  carrying its `inventoryItemId` and catalogue price. The Other-line fallback only appears when
  BOTH groups are empty.
- **Record impact:** 🔵 Low — adds a bill line referencing an inventory item.
- **Data dependency:** None; `BillLineInput.inventoryItemId` already existed.
- **Rollback:** revert the commit. Lines already added stay valid.
- ⚠️ **This BILLS the item, it does not DEDUCT it.** Stock moves when a consumable is logged
  against the visit (that creates the `VisitMedication` finalize reads); a line added straight to
  the bill has no such record, so the shelf is unchanged. Log it on the visit when the stock
  must move — otherwise the client is charged and the count still says you have it.
- ⚠️ On-hand quantity is shown in the result row, deliberately: billing an item the shelf hasn't
  got is worth seeing before it reaches the client's bill.

### page (admin): Close action on a subscription payment  —  2026-07-31
- **What changed:** Sub-Payments rows gain a third action, **Close**, beside Reconcile and
  Activate. It marks an attempt CANCELLED so the clinic stops being prompted to raise a support
  ticket about a payment that is never going to land. Confirms first, and states plainly that the
  clinic's current subscription is unaffected.
- **Record impact:** 🔵 Low — sets one attempt to CANCELLED via the API.
- **Data dependency:** **Requires the backend `/cancel` endpoint.** Without it the button 404s.
- **Rollback:** revert the commit.
- ⚠️ Disabled on rows already CANCELLED; the API refuses SUCCESS rows outright.

### page: the medical report groups systemic findings by title  —  2026-07-31
- **What changed:** the report printed every abnormality as one run-on sentence —
  `Abnormalities noted — Eyes: Retina: mild degeneration; Cornea: clear; Ears: …` — which
  nested "title: text" inside "system: findings" and was unreadable by the third system. The
  narrative now names the systems (*"Abnormalities noted on eyes and ears"*) and a grouped
  block prints each system with its findings on their own lines.
- **Record impact:** 🟢 None — rendering only, nothing written.
- **Data dependency:** None. Reads `entries` when present and falls back to the flat `findings`
  string otherwise, so it renders correctly against records from before titled findings.
- **Rollback:** revert the commit.
- ⚠️ **Detail is no longer duplicated.** The narrative deliberately stops listing the findings
  text because the block below carries it — reverting only this file while keeping the exam
  change leaves the report naming systems with no detail.
- ⚠️ A legacy untitled finding prints **bare, with no invented title.** It reads as one entry
  keyed `general`; labelling it "General" in print would assert something the vet never wrote.
- Custom clinic-added `normalAbnormal` fields get the same titled treatment via `factValue`,
  so a clinic-built system card doesn't print as a flat string beside the built-in ones.
- Each system block is `break-inside-avoid` so a system doesn't split across printed pages.

### component: systemic exam findings become a titled list  —  2026-07-31
- **What changed:** each body system had ONE free-text box, so every observation about an eye
  (retina, cornea, PLR, discharge) was mashed into a single string nothing could search or
  trend. A system now holds **any number of titled findings**. "Add description" reveals a row
  of title chips plus a free-text title box; picking one adds an inline row with its own text
  input. New shared `SystemFindingsCard`, used by BOTH the built-in examination step and the
  clinic-built workflow renderer, so custom workflows get it too.
- **Record impact:** 🔵 Low — new exams write an extra `entries` array. Existing records are
  read, never rewritten.
- **Data dependency:** **None, deliberately.** `findings` is still written as the flat string
  (`"Retina: mild degeneration; Cornea: clear"`), derived from the entries on every keystroke.
  `MedicalReport` and every other reader keep working untouched, and no migration is needed —
  wizard state is local.
- **Rollback:** revert. Entries written meanwhile are ignored by the old box, which still shows
  the flat string, so nothing is lost or unreadable.
- ⚠️ **Titles carry a stable `key`, not just a label** — `slugifyTitle('Pupils / PLR')` →
  `pupils-plr`. Free-typed titles would otherwise drift into "Retina" / "retina" / "Retinal
  exam" as three separate things and every cross-exam query would miss two. Same failure the
  category stable-keys work fixed in 069.
- ⚠️ **Chips are seeded per system, not learned.** A fresh clinic needs useful titles on the
  first exam, not after someone invents vocabulary. Twelve seeded lists (Eyes, Ears, Nose,
  Oral cavity, CVS, Respiratory, Abdomen, MSK, Skin & coat, Neuro, Reproductive, Lymph nodes);
  anything unrecognised falls back to a generic list.
- ⚠️ **Ticking Normal clears the findings** — an abnormal note under a Normal tick is a
  contradiction in the clinical record. Same as the old behaviour, now applied to the list.
- A pre-existing record with only the plain string renders as one entry titled **General**, so
  nothing looks lost and the vet can retitle it.

### flow: deleting a bill line asks before destroying recorded work  —  2026-07-31
- **What changed:** the bill's line delete now removes the service from the visit too, so a deleted
  charge stays deleted (it used to reappear on "rebuild from visit"). When the service already has
  work recorded, the API's 409 message — which names the records — becomes a `window.confirm`, and
  the delete is only retried with `force` if the user accepts.
- **Record impact:** 🔴 High — confirming deletes the visit task and cascades its module record.
- **Data dependency:** **Requires the matching backend change.** Against an older API the line still
  deletes but the task survives, i.e. the old resurrect-on-rebuild behaviour.
- **Rollback:** revert the commit.
- ⚠️ `billsAPI.removeLine` gained a `force` argument **before** `options` — a positional change. It
  is the only caller (BillPanel), but check any new call site.
- ⚠️ It now passes `showError: false`; BillPanel reports failures itself, so the 409 shows as a
  prompt rather than a toast the user cannot act on.

### page: "Visit Overview" becomes "Visit Workflow", and gains a Visit Details button  —  2026-07-31
- **What changed:** the workflow page's heading was **"Visit Overview"** — renamed to **"Visit
  Workflow"**, which is what it actually is. Added a right-aligned **Visit Details** button that
  mirrors the "Open Workflow" button on the details page, so the two views are a round trip instead
  of a one-way door. The header was already `justify-between` with an empty right slot.
- **Record impact:** 🟢 None — navigation and labels only.
- **Data dependency:** None.
- **Rollback:** revert the commit.
- New optional prop `onOpenDetails` on `VisitDetailView`, wired in `App.tsx` to
  `navigateTo('view-appointment')`. Optional, so the button simply doesn't render if unwired.
- Routes for reference: `appointment-detail` = Visit Workflow, `view-appointment` = Visit Details.

### flow: registering a visit with no service picked no longer invents one  —  2026-07-31
- **What changed:** a vet visit registered with **nothing picked** seeded a task from the catalog —
  `services.find(name includes 'consultation') || services[0]` — so the bill opened with a service
  the user never chose. On prod that was **"Behavioural Consultation" at KES 2,500**, picked purely
  because it sorts first in the Consultation category. Now the only thing that can seed a line is
  the clinic's **configured entry fee**; with none configured the visit is created with zero services.
- **Record impact:** 🔵 Low — new visits stop getting a phantom task. Existing visits are untouched.
- **Data dependency:** None. Pairs with the backend fix that lets `POST /appointments` accept
  `tasks: []` — without it, a service-less registration 400s.
- **Rollback:** revert the commit.
- ⚠️ **The configured entry fee no longer carries a catalog `serviceId`.** It is a fee, not a
  catalog service (same treatment as the house-call/walk-in extras), so procedure-recipe auto-apply
  will not trigger off it. That path only ever fired off a guessed service anyway.
- ⚠️ **Grooming/boarding still fall back to their category's first catalog service.** Those are
  gate-check encounters with **no service picker at all**, so removing the fallback would mean they
  never bill anything. Deliberately left — revisit if they get a picker.

### component: the signed-in email shows in the profile dropdown  —  2026-07-31
- **What changed:** the account menu now shows the signed-in user's email under their name and
  role.
- **Why:** display names collide — several accounts read "Admin" — and the name isn't what you
  log in with. The email is the one unambiguous answer to "who am I signed in as right now",
  which matters most on the admin and support accounts people switch between.
- **Record impact:** 🟢 None — display only.
- **Data dependency:** None. `user.email` already rides on the auth context.
- **Rollback:** revert the commit.
- ⚠️ Renders only when an email is present, and carries the full address in `title` — a long
  address truncates in an 18rem menu.

### page: Records & Reports goes full-width; the patient rail moves to Follow-Up & Reminders  —  2026-07-30
- **What changed:** Records & Reports now runs full width like the Bill tab, and the
  patient-context cards (Patient & Owner · Behaviour · Clinical Snapshot) move into the
  Follow-Up & Reminders tab beside the visit's reminder and the doctor's staged plan.
- **Why:** a medical report and a line-item table are both worse to read in a 70% column, and
  the rail was sitting mostly empty next to them. In the Follow-Up tab the same cards have
  something to sit alongside — patient history and behaviour are exactly what you want in view
  while deciding a follow-up.
- **Record impact:** 🟢 None — layout only.
- **Data dependency:** None.
- **Rollback:** revert the commit.
- ⚠️ **`patientRail` is still used by the WIZARD** (`sideRail`) — it is not dead code. Don't
  "clean it up" after seeing it disappear from Records.

### config: the repo stops tracking `node_modules` and `dist`  —  2026-07-30
- **What changed:** this repo had **no `.gitignore`** and tracked **27,410 `node_modules`
  files** plus the built `dist/` and stray `.DS_Store`s. Added a `.gitignore` (mirroring the
  backend's, plus `.vite/` and `.claude/`) and untracked those paths. Tracked files: 27,915 → **498**.
- **Record impact:** 🟢 None — index-only, no database and no runtime code touched.
- **Data dependency:** None.
- **Rollback:** `git revert` restores the index entries; nothing was deleted from disk.
- ⚠️ **Nothing consumes the committed `dist/`.** The Dockerfile builds it (`npm run build`) and
  `.dockerignore` already excluded both paths, so the committed copy was only ever stale. Vercel
  builds it too. `package-lock.json` stays tracked — `npm ci` needs it.
- ⚠️ **This is why `git add -A` has eaten work here 3×.** Every `npm install` or build dirtied
  thousands of paths, so real edits were invisible in `git status`. That noise is now gone.
- Other sessions with this repo open will see these deletions arrive on their next pull; the
  files stay on their disk, so no reinstall is needed.

### flow: the follow-up reminder moves off bill generation to just before the receipt  —  2026-07-30
- **What changed:** generating the bill no longer asks for a follow-up reminder — it finalizes
  directly. The reminder is asked ONCE, immediately before the receipt, at settle time.
- **Record impact:** 🟢 None — same reminder, asked at a different moment.
- **Data dependency:** None.
- **Rollback:** revert; `handleFinalize` still accepts `ReminderDraft | null`, so restoring a
  gate at finalize is passing a reminder again rather than rebuilding the path.
- ⚠️ **It no longer BLOCKS the payment.** The old gate refused to finalize without a reminder;
  the new step proceeds with the payment even if the vet cancels. Money must never wait on a
  clinical decision — that coupling is what made settling feel heavy.
- ⚠️ Only asked when the visit has no reminder, so a part payment doesn't re-ask every time.
- The unreachable finalize-gate dialog was **deleted**, not left mounted behind a flag nothing
  sets — an unreachable component that still type-checks is the dead-code trap this repo keeps
  paying for.

### page: "Take payment now" on an open visit  —  2026-07-30
- **What changed:** an open, unpaid visit now shows **Take payment now** in the header, which
  navigates to the Bill tab where the bill can be issued for pay-first and collected.
- **Why:** pay-first already worked end-to-end (verified on staging, 3/3 — payment accepted on
  an `IN_PROGRESS` visit, marked `prepaid`, left clinically open, no receipt for a deposit).
  It was simply **undiscoverable**: "Settle bill" only appears once the visit is finalized, so
  an open visit offered nothing and the working path sat behind a button called "Issue for
  pay-first" two tabs away. This is the missing signpost, not new machinery.
- **Record impact:** 🟢 None — it navigates; it cannot create a bill or take money by itself.
- **Data dependency:** None.
- ⚠️ **`billsAPI.get` is deliberately NOT called to decide the button.** That endpoint RAISES a
  draft bill as a side effect, so probing it for a label would create bills for every visit
  anyone opened.

### page: vaccination visit no longer requires a staged service to create  —  2026-07-30
- **What changed:** `NewVisitView` `isFormValid` no longer demands ≥1 staged service for a
  VACCINATION visit. The vaccine / package / procedure picker stays on the create form
  (now labelled "Optional — can be added in the visit"); the vaccine can instead be added
  later in the visit workflow. RETAIL keeps its requirement — an item sale with no items
  is nothing.
- **Record impact:** 🟢 None — a vaccination visit can now be created with zero tasks,
  which the backend already accepts (no length validation on `data.tasks`; the retired
  `assertServicesComplete` gate returns early on 0 tasks).
- **Data dependency:** none — no API or schema change.
- **Rollback:** revert the `categoriesValid` line.
- ⚠️ **Watch out:** a service-less vaccination visit gets NO seed service (vaccination
  is deliberately excluded from entry-fee seeding), so its bill starts at 0 until a
  vaccine is added in the workflow.

### page: inventory import template matches the Add Product form  —  2026-07-30
- **What changed:** the Import Data → Inventory CSV template (`utils/import/schemas.ts`
  `INVENTORY_SCHEMA`) grew from 10 to 28 columns so it mirrors the Add Product form:
  main category, product details (manufacturer / country of origin / storage /
  prescription-only / species), pack size, billable, reorder controls (max level /
  reorder qty / barcode), **cost & sale price per selected unit** (`cost_unit` /
  `sell_unit`), and the four **service charges** (service / administration / injection
  + injection mL / prescription). Column reference, preview validation and the sample
  rows all follow from the schema, so they picked the new fields up automatically.
- **Record impact:** 🟡 **Medium** in the same sense any import is — committing a file
  creates inventory rows in bulk. The template change itself rewrites nothing.
- **Data dependency:** backend `import.service.ts` update in the same-day backend commit
  (code-only, no migration — all columns already exist).
- **Rollback:** revert; old 10-column files remain valid since every new column is optional.
- ⚠️ **Watch out:** fees are **blank = not applied, number (incl. 0) = applied** — a
  column of zeros applies a zero fee to every imported product, it does not skip it.

### page + data-shape: catalog restructure — one product structure, supplier→clinic  —  2026-07-30
- **What changed:** the reference catalog, supplier listings and clinic stock now share ONE
  product structure, so a product's category / subcategories / units are set once and
  inherited rather than retyped at each hop.
  - New shared `components/shared/common/ProductStructureFields.tsx` — main category +
    ordered, drag-reorderable subcategories, the same controls the clinic Add-Stock form uses.
  - The **supplier product form** now carries that structure, plus **units per pack** and a
    **suggested resale price** clinics may inherit on PO receive.
  - `supplierProducts.api` types gained `metadata` / `packSize` / `suggestedSellPrice`.
- **Record impact:** 🔵 **Low** — a supplier saving a product now also writes its structure.
  No existing listing is rewritten until it is saved.
- **Data dependency:** **Requires migration 155**.
- **Rollback:** revert; the columns are nullable so listings simply carry no structure.
- ⚠️ **Watch out:** `InventoryView` still has its own INLINE copy of these controls. That is
  known and deliberate — it is a ~1,900-line component whose Add-Stock flow works, and
  refactoring it is a separate, testable change. When it moves over, **delete the inline
  block**; do not leave both live and drifting, which is the exact failure this structure
  exists to end.
- ⚠️ **Watch out:** `packSize` is never guessed. Blank means "sold as a single unit" — a wrong
  pack size is what bills a whole box as one tablet.

### page: Payables — the supplier A/P screen  —  2026-07-30
- **What changed:** new `payables` view (Suppliers & Orders → Payables) plus
  `services/modules/supplierAp.api.ts`. Completes the front end of the payable chain
  `PurchaseOrder → SupplierInvoice → SupplierPayment`.
  - Headline split: **Total owed · Invoiced · Received-not-billed (GRNI) · Overdue**. The
    GRNI column is the point of the screen — goods are in and we owe for them, but no
    document has arrived to pay against. Recording the invoice MOVES money between the two
    columns rather than adding to the total, and the copy says so.
  - Suppliers-owed list → per-supplier invoices + un-billed orders. Record an invoice
    (optionally against a received order, which prefills the unbilled amount), pay the
    supplier, void an invoice.
  - The pay modal **previews the allocation before the money is taken** — which invoice/order
    each part clears and what it leaves behind, invoices before GRNI, oldest first.
- **Record impact:** 🟢 None by itself — reads only. The actions it exposes write payments and
  invoices, which is their purpose.
- **Data dependency:** **Requires migration 159** (`supplier_invoices`). The summary tile
  works without it; per-supplier invoice lists need it.
- **Rollback:** revert; remove the `payables` menu entry and route.
- ⚠️ **Watch out:** every figure is derived server-side, so the screen re-reads both the
  summary and the balance after any write. Don't optimise that into a local mutation — a
  stale copy is the only way this screen could show a wrong balance.
- ⚠️ **Watch out:** the allocation shown in the pay modal is a **preview**. The server
  allocates authoritatively; if the two ever disagree, the server is right.
- ⚠️ A duplicate supplier-invoice number is refused by the server on purpose (paying one
  twice is the classic A/P loss). Surface the message — never retry it.

### feat: edit a procedure's copy on the visit, not your saved template  —  no migration
- **What changed:** an applied procedure can now be edited **for that visit only** — its name
  and stage labels — from the applied-procedure panel. Previously a vet adapting a protocol
  for one patient had two bad options: edit the clinic's master template (changing every
  future visit) or leave the checklist wrong.
  `procedure_applications.snapshot` has always frozen a per-visit copy; this is the first
  thing that writes to it. An edited copy carries an **"edited"** badge with the timestamp,
  so a mismatch against the clinic's recipe reads as a deliberate change, not a bug.
- **Record impact:** 🟢 None — writes only to that application's `snapshot`. The template,
  the bill lines and stock are untouched.
- **Migration / rollout:** code-only (`PATCH /procedure-templates/applications/:id`).
- **Rollback:** revert; the copy becomes read-only again.
- ⚠️ **Watch out — deliberately narrow.** Editing the copy does **not** add or delete bill
  lines. Money still moves through the existing endpoints (`materializeItem`, the consumable
  update/remove), so stock and totals stay under one set of rules. Quantities are edited on
  the line, not in the copy.
- ⚠️ **Watch out:** `snapshot` is JSONB, so the service function IS its schema — stage
  labels are trimmed and capped, the list is capped at 20, discount is range-checked, and
  item identity (id/name/kind/price) is **not** writable so the copy can still be reconciled
  against the generated lines.
- ⚠️ **Watch out:** locked once billed, the same gate every other application mutation uses.

### feat: a small inline service search, and no recipe picker at registration  —  no migration
User, 2026-07-29 (screenshots). Two changes, same principle: do the thing where you are.
- **"Add diagnostic service" is now a search box in the panel**, not the right-side Add
  Services drawer. Type, click a match, it's on the visit — the panel you were reading never
  leaves the screen. Whatever is picked lands in **its own category** (imaging adds imaging,
  laboratory adds laboratory), so one control serves every panel and the requests list the
  report is built from picks it up unchanged. The drawer still exists for browsing the whole
  catalogue by category; this is the fast path, not a replacement for browsing.
- **The "Procedure / recipe (optional)" picker is gone from visit registration.**
  Registration should capture who is being seen and why, not stage a protocol before anyone
  has looked at the patient. Recipes are still applied from the visit itself, and the backend
  still auto-applies one whose trigger service is added by name — so nothing is lost, it just
  happens after the clinical decision instead of before it.
- **Record impact:** 🟢 None — UI only. Adding a service goes through the same
  `onInjectTask` path as the drawer, unassigned on purpose (defaulting to the first staff
  member credits work to someone nobody picked).
- **Migration / rollout:** frontend only.
- **Rollback:** revert; the button and the picker come back.
- ⚠️ **Watch out — why a context and not a wizard prop.** `StepProps.injectService` is
  declared, but the plumbing that would forward it lives in `wizard/VisitWizard.tsx`, which
  another session had **uncommitted changes in**. Staging that file would have swept their
  in-flight work into this commit — the accident `SESSION_BOARD.md` rule 2 exists to prevent.
  `ServiceInjectContext` provides the callback from the VisitDetailView side instead. Fold it
  into `StepProps` when the wizard is next refactored.
- ℹ️ Removed with the picker: the `procedureTemplatesAPI.list()` call that ran on every
  registration mount and the species/category filter memo — that select was their only
  consumer.

### feat: Demo Requests page, and clinic email verification in admin  —  2026-07-29
- **Demo Requests** (Platform → Demo Requests). Leads from the public form, which previously
  went only to an inbox. Status tabs with counts (New / Contacted / Converted / Dismissed),
  search across name, email, clinic and phone, click-to-mail and click-to-call, an internal
  note per lead, and a stamp of **who** marked it contacted and **when** — the thing an
  inbox could never tell you.
- **Clinic email verification** on the admin clinic card. The email row now carries a
  **Verified / Unverified** badge with two ways to settle it: *Send code* (to the clinic's
  own address, then enter the 6 digits) or *Vouch* when support has phoned the practice —
  mirroring the bypass that already exists for user accounts. Verified rows can be cleared.
- **Record impact:** 🟢 None — new page + one control.
- **Migration / rollout:** needs backend 145 (clinic email) and 146 (demo requests).
- **Rollback:** revert the commit.
- ⚠️ **Watch out:** the Unverified badge is **not** a warning that anything is restricted.
  Nothing gates on it; its tooltip says so. It is distinct from the clinic's
  `verificationStatus` (business-document approval), which DOES gate portal visibility.

### feat: feeding times you can name — "Evening still owed", not "1 of 2"  —  migration 161
- **What changed:** a feeding plan can now define named slots (Morning 06:00, Evening 17:00).
  The plan card shows a chip per slot — green fed, red overdue, grey not due yet — and each
  chip is a one-tap log for that slot. The owner portal shows the same chips.
- **A slot only turns red once its time has passed.** An evening chip glowing red all
  morning is how an alert earns being ignored.
- **The plain "Log feed" button is unchanged** and still needs no slot picker: the server
  resolves which slot a ration filled at write time. The editor's "Times per day" becomes
  read-only once slots exist, because the count is derived from them.
- **Record impact:** 🟢 None — additive. A plan with no slots looks and behaves exactly as
  before, including the "1 of 2 fed today" line.
- **Migration / rollout:** needs backend migration **161**.
- **Rollback:** revert; plans fall back to the count-only card.
- ℹ️ Optional by design — a farm that never names its times never sees the feature.

### page: the mid-visit workflow picker is hidden  —  2026-07-29
- **What changed:** the workflow dropdown in the visit wizard header (Automatic / every
  preset) is commented out at the user's request. The workflow is already chosen at
  registration and resolved from the entry point, so switching mid-visit let staff re-point a
  half-filled consultation — and the list offered presets for entirely different encounter
  types (Grooming, Surgery, Boarding) on a vaccination visit.
- **Record impact:** 🟢 None — UI only.
- **Data dependency:** None.
- **Rollback:** uncomment the block; `setVisitTemplate` and the resolution logic are
  untouched, so nothing else has to change.
- ⚠️ **Watch out:** `pickableWorkflows` is deliberately still computed — the "Custom · <name>"
  chip beside it depends on it. Don't "clean it up".

### feat: the bill IS the finalize — and Categories & Services becomes Follow-Up & Reminders  —  no migration
User, 2026-07-29, with a screenshot. Four changes to the visit surface, all one idea:
**the bill already carries everything the visit produced**, so it should be the thing you
generate, not a thing you unlock.
- **Categories & Services no longer blocks finalize.** The button was `disabled` until
  every task was ticked, and clicking it bounced you to that tab with the unfinished ones
  highlighted. Both are gone. Finalize completes every task server-side in the same
  transaction anyway — ticking them first only ever changed *who* did the ticking. Staff now
  get a note ("3 services still open — they'll be completed when the bill is generated")
  instead of a refusal.
- **"Finalize → enable billing" is now "Generate bill".** Same action; the label stopped
  describing a gate and started describing what it does.
- **The Bill tab runs FULL WIDTH** — no right rail. Line items, quantities and prices are
  the wrong thing to read in a 70% column. Records & Reports keeps its 7/3 split.
- **Categories & Services → 🔔 Follow-Up & Reminders.** It now holds the visit's reminder,
  the follow-up visits created from it, and the doctor's staged follow-up plan.
- **Record impact:** 🟢 None — UI and gating only. No new writes.
- **Migration / rollout:** frontend + one backend change (the finalize guard). Deploy together.
- **Rollback:** revert both commits; the gate and the tab come back.
- ⚠️ **Watch out:** dropping the rail from the Bill tab would have taken the **Follow-up
  Plan card** with it — that card is the only place the doctor's staged plan becomes real
  reminders and a booked appointment. That is why the tab was repurposed rather than
  deleted: *"move anything reminder related or follow up visit to it"*.
- ⚠️ **Watch out:** the Follow-up Plan card was NOT copied. `PatientRail` gained an `only`
  prop (`'followup'` / `'context'`) and renders from **one** implementation — the card
  carries ~250 lines of plan/reminder/booking state that would have rotted the day it was
  duplicated. The rail now passes `only="context"`, the tab `only="followup"`.
- ⚠️ **Watch out:** the ~700-line Categories & Services render block is **kept in the file,
  dormant**, behind `SHOW_RETIRED_SERVICES_TAB = false`, not deleted. `workflowTab` can no
  longer be `'services'` — nothing sets it. Flip the flag to see it again.
- ℹ️ Tabs that used to land on Categories & Services now land on the **Bill**: a finalized
  visit opens there, service/consumable timeline events jump there, and diagnostic-only
  visits (which have no clinical wizard) start there.

### page: Admin → Plans — Lipana link toggle fixed, "Offered to" hidden for suppliers  —  2026-07-29
- **What changed:** two fixes in the package editor.
  1. 🐞 **The "Add a custom Lipana payment link" checkbox would not stay ticked.** `checked`
     read the URL VALUE (`!!url`), but ticking the box sets the url to `''` — and `!!''` is
     false, so the box redrew **unchecked while its own input appeared underneath**. It only
     ticked itself once you typed something. It now reflects whether the field is *enabled*
     (`!= null`), which is what the box actually means.
  2. **"Offered to" is hidden on the Supplier tab.** A supplier package is supplier-only by
     construction, so the control could only restate what the tab already decided — or set it
     WRONG, cross-listing a supplier plan onto clinic billing screens. `createPackage`
     already stamps the audience from the tab, so nothing is lost.
- **Record impact:** 🟢 None — UI only. No package rows change.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### component: the reconciliation slip is now a real, printable document  —  2026-07-29
- **What changed:** new `components/clinic/receipts/ReconciliationDocument.tsx` — one document
  that renders as a **RECEIPT** when the bill is filled and a **PAYMENT RECONCILIATION** slip
  when it is not, decided by the server, not by the UI. Full document: header + reference,
  patient/client, billed lines, final amount / paid / balance, every payment that landed, and
  a "this is not a receipt" notice on the slip. Prints via the house `printElementAsPdf`.
  Used by the visit's Receipt tab and the client-profile receipt modal (whose Print button
  previously did nothing). Replaces the interim `ReceiptOrSlip` panel, now deleted.
- **Record impact:** 🟢 None — read-only.
- **Data dependency:** **Requires migration 157** (`GET /visits/:id/reconciliation`).
  **Graceful fallback:** on any failure it renders "Payment record unavailable" rather than
  breaking the visit or the modal.
- **Rollback:** revert the commit and rebuild.
- 🐞 **Fixes two real bugs in the old receipt tab:**
  1. it was **disabled unless `isPaid`**, so a part-paid bill could never reach the very
     document the slip exists for;
  2. it printed **"Amount Paid = `visit.totalCost`"** — the visit's face value, not what was
     actually paid. Wrong whenever a bill is part paid, or filled for less than face value
     via a discount or write-off. Every figure now comes from the settlement rows.
- ⚠️ **Watch out:** the tab's label and its enabled state come from
  `GET /visits/:id/reconciliation`, fetched once per visit in `VisitDetailView` and passed
  into the document via `data` so the two don't both request it.

### fix: a vaccination follow-up now shows what was actually given  —  2026-07-29
- **What changed:** the follow-up step ("Previous Visit — Plan & Outcome") read only the
  wizard blob, so a follow-up to a **vaccination visit** showed *"nothing carried over"* —
  on precisely the visit type the step exists for. A vaccination's outcome lives in
  `vaccination_records`, not in wizard data.
  - It now also loads the prior visit's vaccinations and leads with them: what was given,
    when, and what is next due.
- **Record impact:** 🟢 None — read-only.
- **Rollback:** revert; the step falls back to wizard data only.
- ⚠️ **Watch out:** the fetch is **non-fatal** — if it fails the rest of the step still
  renders. A follow-up must not be blocked because one lookup failed.
- ⚠️ **Watch out:** vaccinations now count toward "carried over", so the empty state no
  longer fires when the only thing carried over is a dose.

### data-shape + component: a receipt is per FILLED BILL, and part payments get a slip  —  2026-07-29
- **What changed:** the receipts list now reads **final amount / paid / balance** instead of a
  single total, and names the bill a receipt is FOR (`visit #N`). New `ReceiptOrSlip`
  component on the visit's receipt document: a settled bill shows its receipt, a **part-paid
  one shows a reconciliation slip** that states outright it is not a receipt. Adds
  `invoicesAPI.receiptsForVisit` / `reconciliationForVisit` / `setDiscount`.
- **Record impact:** 🟢 None — reads only; the discount call is a new opt-in action.
- **Data dependency:** **Requires migration 157** for `amountPaid`/`balance`/`visitId` on a
  receipt. **Graceful fallback** otherwise: `amountPaid` is optional, so a pre-157 receipt
  renders its total alone, and `ReceiptOrSlip` renders nothing at all if the endpoint fails.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** `receipt` on a collect response is now **nullable** — a collection that
  only part-pays every bill issues none. `ClientPaymentsTab` already guarded this
  (`res.data?.receipt?.total ?? selectedTotal`); anything new must null-check.
- ⚠️ **Watch out:** the slip's `REC-` reference is deliberately **outside the receipt number
  series**. Don't "tidy" it into one — a receipt means the bill is settled, and the slip
  exists precisely because it isn't.

### fix: collect preview allocates against the remainder, not face value  —  2026-07-29
- **What changed:** the FIFO preview and the manual-split cap still used each invoice's
  **face value**, so on a part-paid invoice the preview offered money to a balance that was
  already cleared — and the manual input let you type more than was owed. Both now use
  `outstanding`. Completes the same fix already applied to the selected total.
- **Record impact:** 🟢 None — the server always allocated against the remainder; this was a
  display and input-bound disagreement.
- **Migration / rollout:** code-only, frontend deploy.
- **Rollback:** revert the commit.

### feat: book the vaccination follow-up, not just remind  —  2026-07-29
- **What changed:** an administered vaccination with a next-dose date now offers **"Also book
  the appointment"**. The reminder was already raised server-side (095); the booking half
  existed in the API (`bookFollowUp`) but nothing ever sent it.
- **Record impact:** 🔵 Low — creates a reminder and, on click, a booking.
- **Rollback:** revert; reminders still go out, bookings must be made by hand.
- ⚠️ **Watch out:** booking is **opt-in on purpose**. Auto-booking every next dose would fill
  a clinic's diary with appointments no owner has agreed to. `bookFollowUp` is an *action*,
  not a stored field — it is sent only on that click and must never ride along on unrelated
  patches.
- Also: the registration heading now reads *"Search & Select client and patient for this
  visit"*, which says what the box actually does.

### feat: sign up as a FARM business, not just a clinic  —  migration 160 (backend)
- **What changed:** step 2 of the signup wizard now asks what kind of business is
  registering — **veterinary clinic** or **farm** — and sends `accountType`. It is the only
  question in the wizard that changes what the account *is* (which plan catalogue it is
  offered, which app it lands in), so it is asked in plain words rather than buried as a
  checkbox. Every "Clinic X" label follows the choice, from one `orgWord`, so the wizard
  can't half-switch and ask a farmer for their clinic email.
- **The audience now comes from the ORG, not the role.** A farm business and a clinic are
  the same org row and both sign in as CLINIC_OWNER / STAFF, so `audiencesForRole` and
  `defaultAudienceForRole` take an optional org and return **livestock** for a farm —
  instead of the clinic nav, not alongside it (a farm has no patients or consultations).
  Both params are optional, so every existing caller is unchanged.
- **Record impact:** 🟢 None — new signups only. No existing account changes shape, and an
  org that never sends `accountType` is a clinic exactly as before.
- **Migration / rollout:** needs backend migration **160** deployed first; the flag is
  read-only in the UI.
- **Rollback:** revert; the wizard loses the choice and everyone signs up as a clinic.
- ⚠️ **Watch out — the field-mapper footgun, hit in FOUR places.** `isLivestock` had to be
  added to `AuthContext.extractAndCacheClinicData`, `ClinicContext.transformApiClinic` and
  both local `Clinic` interfaces, on top of the backend's `formatClinic`. Every one of them
  copies field by field, so any single omission would have left a farm org rendering the
  clinical sidebar after a refresh — silently, with the API returning the right value the
  whole time. Same class as the DataContext mapper bug.

### feat: workflow fields can read a live list  —  migration 141
- **What changed:** a `select` / `seg` / `checks` field in a clinic workflow can now read a
  **live list** — staff, species, breed, products, clients, suppliers — instead of options
  typed into the builder. Retyping a list that already exists is how a field drifts from the
  real data the moment staff or stock change.
  - The builder offers *"Where the choices come from"*: **Type my own list** (unchanged
    default) or a live source. Choosing a source hides the free-text list, so there is never
    a stale copy arguing with the live one.
  - Species and breed come from the clinic's **own patients**, not a reference table — an
    equine practice shouldn't scroll past "Hamster".
- **Record impact:** 🟢 None in the frontend. Migration 141 adds a nullable
  `form_fields.options_source` (🟢 there too — NULL keeps existing fields exactly as they are).
- **Data dependency:** migration **141**.
- **Rollback:** revert; fields fall back to their static `options`.
- ⚠️ **Watch out:** a live list **degrades to a plain text input** when it cannot resolve — a
  consultation must never be blocked by a lookup. An *empty* list counts as unresolved for
  this purpose: showing an empty dropdown a vet can't get past would be worse than free text.
- ⚠️ **Watch out:** sources are resolved **once per stage**, not per field — hooks can't run
  in a render loop, and two fields sharing a source shouldn't resolve twice.
- ⚠️ **Watch out:** `options_source` is a **column**, not new `field_type` values. `field_type`
  is a closed CHECK set, so every new lookup would otherwise mean a migration.

### fix: New Visit — clearer client step, baby-blue search, New Client gets its colour back  —  2026-07-29
- **What changed** on the New Visit screen's client block:
  - **"Add a client & their pet" → "Select client and patient."** It reads as the step it
    is — you usually pick an existing client, you don't add one.
  - **The search field is baby blue** (`sky`) instead of a seafoam tint, so the primary
    field on the screen is unmistakable; the search icon follows it.
  - **New Client regains its seafoam→cyan gradient.** It had been flattened to an outline
    in `07ef53a0` ("secondary to search — not a loud gradient"); with the field now blue
    the gradient no longer competes with it, so both read at once.
- **Record impact:** 🟢 None — copy and styling only.
- **Migration / rollout:** code-only, frontend deploy.
- **Rollback:** revert the commit.
  - **The `WORKFLOW` picker is hidden** (user confirmed "hide it"). **Commented out, not
    deleted:** the state behind it is still live — `workflowTemplateId: pickedTemplateId`
    remains in the submit payload, and with nothing setting it a visit resolves its
    workflow automatically, exactly as it did before the picker existed. Restoring it is
    uncommenting one block.
- ⚠️ **Watch out:** that picker is S4's "ADDITION 2", shipped days ago. It is hidden, not
  removed — if it is not coming back, S4 should delete it properly along with
  `pickedTemplateId` / `relevantWorkflows`, since they know what else reads them.

### ui: boarding and inpatient lists no longer overflow on a phone  —  2026-07-29
- **What changed:** the meta row on each stay/admission card wraps instead of overflowing.
  It was `justify-between` with two fixed spans and no wrap, so on a narrow screen the
  right-hand value — the **pickup date** on boarding, the **tasks/meds-due counts** on
  inpatient — was pushed off the card and simply unreadable.
  - Boarding's occupancy tiles also tighten on small screens (`p-3`/`text-2xl` below `sm`)
    rather than crowding their labels.
- **Record impact:** 🟢 None — layout only.
- **Rollback:** revert; the cards clip again on narrow screens.
- ⚠️ **Watch out:** the card grids were already responsive (`grid-cols-1 sm:2 lg:3`), which
  is why this read as "fine on mobile" at a glance. The breakage was *inside* the card, not
  in the grid.

### fix: Admin → Plans fits on screen — no scrolling between tabs and editor  —  2026-07-29
- **What changed:** the create-package form and the package editor were built at full size
  (`rounded-3xl p-6`, `py-2 text-sm` inputs), so the tab bar, the package list and the
  editor could not be on screen together — picking a plan meant scrolling up and down.
  ~30% denser: cards `p-6 → p-4` / `rounded-3xl → rounded-2xl`, inputs `py-2 text-sm →
  py-1.5 text-xs`. One `inputCls` drives both the create form and the editor, so shrinking
  it shrinks the whole page consistently.
- **Suppliers too** (per the request): the supplier package grid goes **3-up → 4-up** at
  `xl` with tighter gaps and card padding, matching the Clinic Plans density.
- **Record impact:** 🟢 None — spacing and type scale only. No field, value or API touched.
- **Migration / rollout:** code-only, frontend deploy.
- **Rollback:** revert the commit.
- ⚠️ **Watch out:** the Client and Livestock tabs render through the SAME
  `SubPackagesAdminPage`, so they inherit the new density automatically — check those two
  as well as Clinic when eyeballing it, not just the tab you opened.

### feat: use a deworming protocol on the deworming step  —  2026-07-29
- **What changed:** the deworming step now offers **"Use a deworming protocol…"**, filling
  the product and its stock link from a procedure recipe instead of retyping them. Mirrors
  the vaccination prefill shipped alongside it.
  - Lists only deworming recipes **for this patient's species**, and hides entirely when
    there are none — an empty picker is worse than no picker.
- **Record impact:** 🟢 None — fills the form; the record is still created explicitly.
- **Rollback:** revert; the control disappears, the inventory search is unaffected.
- ⚠️ **Watch out:** like the vaccination equivalent, taking a protocol **does not deduct**.
  Drawing stock stays the explicit act it already was on this step.

### fix: double-clicking Book created two visits  —  2026-07-29
- **What changed:** the visit-registration submit is now guarded. Both submit buttons were
  disabled only by `!isFormValid`, so a second click before the create resolved raised a
  **second visit** — duplicate clinical records for one patient, each with its own bill.
  Both buttons now disable while in flight and read *Creating…*.
- **Record impact:** 🟢 None — it prevents rows being created that never should have been.
- **Rollback:** revert; double-submit returns.
- ⚠️ **Watch out:** the block is a **ref**, not the state flag. Two clicks in the same tick
  would both pass a state check, because state updates are async — the ref is what actually
  stops the second one; the state only drives the label.
- ⚠️ **Watch out:** the guard is released only on a validation bail-out, deliberately **not**
  in a `finally`. On a real submit the view unmounts as the parent navigates away, and
  clearing it there would re-arm the button for the moment before unmount.

### feat: prefill a vaccine from a procedure/recipe  —  2026-07-29 (completes ADDITION 1)
- **What changed:** the vaccine section of a vaccination record now offers **"Prefill from a
  procedure…"**. A clinic's protocol already names the vaccine and the stock item it draws
  from; retyping that per record is how the recorded name drifts from the vial actually used.
  - Offers only vaccination recipes **for this patient's species** that actually carry a
    product line — a recipe with no vaccine has nothing to give.
  - Hidden entirely when there is nothing to offer.
- **Record impact:** 🟢 None — sets the vaccine name and the stock link on the record.
- **Rollback:** revert; the control disappears, the stock search is unaffected.
- ⚠️ **Watch out:** prefill deliberately **does not deduct**. Drawing a dose stays the
  explicit act it already was, so browsing recipes can never move inventory. Deduction
  remains the stock-search / settle path.

### feat: stock before → after on the vaccine picker  —  2026-07-29 (ADDITION 1)
- **What changed:** each row of the vaccine-stock picker now reads **`12 → 11 doses`** instead
  of just the current count, so the effect on inventory is visible at the point of choosing
  rather than discovered afterwards. The last dose is called out in amber.
- **Record impact:** 🟢 None — display only.
- **Rollback:** revert; the row shows the plain count again.
- ⚠️ **Watch out:** this is what **will** happen, not what has. A vaccination draws one dose,
  but the deduction happens when the record is stocked/settled — not at selection. Do not
  read this chip as proof stock moved.

### fix: settling a bill — search the invoices, and see what is actually owed  —  2026-07-29
- **What changed:** a clinic reported it is hard to settle a bill. Three things in the
  Payments tab:
  - **The selected total was wrong on part-paid invoices.** It summed each invoice's face
    value, not its remainder, so the figure staff read out to the client overstated what
    was due. The server had always allocated against the remainder — only the display
    disagreed. Now sums `outstanding`.
  - **A search box.** By patient (a client with two pets pays for one), by visit number, or
    type an amount to see everything owing at least that much — how someone holding cash
    actually looks for the bill it covers. The selection survives the search.
  - **Each invoice lists the payments that cleared it**, with amount applied per payment.
    An invoice fulfilled by three payments shows three; a part-paid one shows what is still
    owed with its face value underneath.
- **Record impact:** 🟢 None — display + a filter.
- **Migration / rollout:** code-only, needs the backend commit for `outstanding`/`payments`.
- **Rollback:** revert the commit.
- ⚠️ **Watch out:** this does NOT address the likeliest cause of "hard to settle" — an
  invoice is only collectable once the visit is finalized (`status` COMPLETED or
  PENDING_PAYMENT). Money cannot be taken against an open visit at all; that is what the
  pay-first flow is for. Confirm with the clinic which wall they hit before building more.

### feat: pick a procedure when registering a visit  —  2026-07-29
- **What changed:** the registration screen now offers **Procedure / recipe** alongside
  Workflow, completing ADDITION 2 ("pick a procedure OR a workflow"). Choosing one stages the
  whole protocol — fees, products, diagnostics — onto the visit instead of adding each line
  by hand.
  - Applied through the **same endpoint auto-apply uses**, so stock, billing and the
    deferred-deduction rules behave exactly as when the trigger service is added manually.
  - Filtered to the categories the visit covers **and the patient's species** — offering a
    rabbit protocol for a dog is worse than offering nothing.
- **Record impact:** 🔵 Low — applying a recipe creates visit task lines and a
  `procedure_applications` row. **No stock moves at registration**; deduction stays deferred
  to settle, as it is for auto-apply.
- **Data dependency:** none beyond the existing procedure templates.
- **Rollback:** revert; registration stops offering it, auto-apply is unaffected.
- ⚠️ **Watch out:** apply runs AFTER the visit exists and is deliberately **non-fatal** — the
  visit is already created, so a failed recipe must not lose it. Staff get a toast telling
  them to add it from the visit.

### feat: pick the workflow when registering a visit  —  2026-07-28
- **What changed:** the visit-registration screen now offers a **Workflow** picker, so a
  vaccination visit can be started on a specific workflow (e.g. `Vaccination (copy)`) instead
  of whatever automatic resolution would pick. The visit then opens on THAT workflow's stages.
  - The list is filtered by the same rule the server resolves by — a workflow claiming this
    encounter/visit type, or a general one — so it cannot offer something that would then be
    ignored. Clinic workflows are marked ★.
  - It only appears when there is **more than one** option; with nothing to choose between,
    a picker is noise.
  - Switching visit type clears a pick that no longer applies.
- **Record impact:** 🟢 None — the choice lands in `consultation_records.template_id`, which
  already existed.
- **Data dependency:** migrations 136/137 and the per-visit pin (both live).
- **Rollback:** revert; registration stops offering the choice, the wizard picker remains.
- ⚠️ **Watch out:** the visit does not exist when the choice is made, so it is stashed
  locally against the new id and adopted by the wizard on first open, which persists it
  properly and then **drops the stash** — otherwise a stale local value would keep
  overriding later changes.

### fix: creating a subscription package 400'd — region and currency were never sent  —  2026-07-28
- **What changed:** the Plans create form now carries **Region** and **Currency**, and sends
  them. The API requires both (*"name, region, currency, amount (or price) and billingCycle
  are required"*) and the payload never included them, so **every** create from this page
  failed with a 400.
- **Pre-existing, not a regression:** the payload lacked them before the add-ons/supplier
  refactor too. It only started being hit once every tab got a New button — before that the
  action was effectively unreachable on most tabs.
- **Record impact:** 🟢 None — it makes a create succeed that previously always failed.
- **Rollback:** revert; creating a package 400s again.
- ⚠️ **Watch out:** region + currency are half of the uniqueness key
  (`uq_clinic_packages_name_region_currency`), so two plans may share a name only if they
  differ on one of them. Defaults are AFRICA / KES, matching every package already on prod.

### fix: Bill & Balance moves to the Bill & Invoice tab, and goes live  —  2026-07-28
- **What changed:** two things were asked for and only the second was ever done. The card
  was collapsed by default, which stopped it misleading people without making it right.
  - **Moved.** It led the patient rail — a card about money in a column about the patient,
    and nowhere near the bill it describes. It is now `BillBalanceCard.tsx`, mounted above
    `BillPanel` in the Bill & Invoice tab. The rail (shared with the visit wizard) loses it.
  - **Live.** It read `visit.totalCost` and a pet snapshot fetched once at mount, so adding
    a bill line or fixing a quantity left it quoting a number that was no longer true.
    `BillPanel` now publishes the `Bill` it holds via `onBillChange` — every mutation
    already funnels through one `setBill`, so a single effect keeps subscribers exact — and
    `VisitDetailView` holds it for both. The client's outstanding balance is re-read when
    the bill's total or status moves, keyed on those values rather than object identity so
    a no-op save doesn't refetch.
  - While it was being rebuilt: it now separates **this visit's total**, **paid so far** and
    **due on this visit**, instead of one "KES 2,000 · unpaid" string that said nothing about
    part payments. A pre-bill visit is labelled as such rather than quietly showing the task sum.
- **Record impact:** 🟢 None — UI only, no API or schema change.
- **Migration / rollout:** code-only, frontend deploy.
- **Rollback:** revert the commit; the card returns to the rail as a snapshot.
- ⚠️ **Watch out:** the card is **gone from the visit wizard's rail**, which is what "move"
  means here — a vet mid-consultation no longer sees the client's outstanding balance in the
  side column. If that context turns out to be wanted during the clinical workflow, it needs
  its own decision, not a silent restore of a stale card.

### fix: the clinic switcher stops calling branches clinics  —  2026-07-28
- **What changed:** `ClinicContext` hands the switcher a **flat** list — every main clinic
  and every branch under it, side by side — and `ClinicSearchDropdown` counted that length.
  One practice with two branches read as **"All clinics (3)"**, and the list showed the three
  as equals with nothing to say which was a location of which.
  - Counts now come from mains only, with branches counted separately:
    `All · 1 clinic · 2 branches`. Same string on the select-all row ("Everywhere · …").
  - The list is ordered parent-then-its-branches, branches indented with a `BRANCH` tag
    whose tooltip names the parent. A branch whose parent isn't in the user's own list still
    renders (unnested) rather than disappearing.
  - Search keeps a matching parent's branches visible, and finds a branch by name even when
    the parent doesn't match — previously a branch search returned a bare row with no
    indication of what it belonged to.
  - The collapsed trigger already had a tooltip; the expanded one now does too, since the
    summary can outgrow the sidebar width.
- **Record impact:** 🟢 None — presentation only. Selection payloads and the
  `X-Clinic-Ids` header are unchanged, so scope behaviour is identical.
- **Migration / rollout:** code-only, frontend deploy.
- **Rollback:** revert the commit.
- ⚠️ **Watch out:** the dropdown still renders whenever there is more than one row, branches
  included — that is deliberate. A single clinic with branches genuinely needs a scope
  switcher; it just shouldn't claim to be three clinics.

### fix: a workflow can now REMOVE fields from a built-in stage  —  2026-07-28
- **What changed:** deleting a card or field from a clinic workflow had no effect on the
  visit. Removing *Systemic Examination* from a Vaccination copy still rendered it — plus
  body condition, pain score, resp rate, murmur and effort.
  - **Cause:** for a stage mapping to a built-in step, the wizard rendered the whole
    hardcoded component and appended only the template's *custom* fields. A template was
    therefore purely **additive**: you could add to a built-in stage but never remove from
    it. It looked like it worked because stage names, order and stepper labels *do* come
    from the template — only the bodies were hardcoded.
  - **Fix:** the wizard now passes the built-in step the set of field suffixes the template
    kept (`visibleFields`), and the step renders only those. A card whose fields are all
    gone disappears entirely.
  - Covered: Examination, History, Diagnosis and Assessment.
- **Record impact:** 🟢 None — rendering only. Answers already recorded are untouched and
  remain readable wherever they are displayed.
- **Data dependency:** none.
- **Rollback:** revert; templates go back to being additive-only.
- ⚠️ **Watch out:** the fix is deliberately NOT "render the template instead of the built-in
  step". Keeping the `Core` branch is what preserves the real medication table, diagnostic
  pickers and triage panel — dropping it would look correct in testing (the fields appear)
  while silently stripping those.
- ⚠️ **Watch out:** `visibleFields === undefined` means *no template governs this stage*, so
  everything renders. That is the permanent floor — the built-in flow with no template must
  behave exactly as it always has.
- ⚠️ **Watch out:** systemic-exam data stays keyed by **display label**, while visibility is
  keyed by registry **slug**. Re-keying the data here would orphan every existing record.
- **Not yet covered:** Diagnostics, Treatment, Communication and Follow-up still render their
  built-in bodies in full. Same mechanism, mechanical to extend.

### fix: attending staff wouldn't stick, and services picked their own staff member  —  2026-07-28
- **What changed:** two separate bugs on the visit service line, reported together.
  - **Attending staff "didn't save".** It always saved — the UI threw it away. `DataContext`'s
    task mapper never copied `attendance`, so the visit refresh that fires right after a
    successful `PUT .../staff` handed the panel back a task with no staff, and the row was
    gone on the next load. Same class as the field-mapper footgun that has bitten this
    mapper before. `AttendingStaffEditor` also read `attendance` into state once at mount and
    never again, so a list that arrived after first paint (the panel opens from the ⋯ menu
    before the visit has refetched) was ignored; it now resyncs on prop change, and skips the
    sync while a save is in flight so a slow refresh can't undo an optimistic edit.
  - **A staff member nobody chose.** Adding a service from the visit — both the Add Services
    drawer and the "add encounter" transfer — assigned `staffMembers[0]`, whoever happens to
    sort first in the clinic's staff list. That is an accountability record: the assignee is
    who the task board credits and the only person (besides the owner) allowed to tick the
    service complete. New lines are now created **unassigned** and show the amber "Assign…"
    prompt the select already had for that state.
- **Record impact:** 🟢 None — client mapper and defaults only.
- **Data dependency:** pairs with the backend commit that syncs `assigned_staff_id` to the
  starred (lead) attendee, so the assignee dropdown and the Attending Staff panel stop
  naming two different people on the same line.
- **Rollback:** revert; attendance goes back to vanishing on refresh.
- ⚠️ **Watch out:** unassigned services are now normal rather than impossible — the amber
  outline will show up on visits where it never used to. The New Visit wizard's
  `autoAssignStaff` is deliberately untouched: it resolves the chosen lead staff or a
  role match, not an arbitrary first row.

### fix: a clinic's own workflow now actually replaces the default  —  2026-07-28
- **What changed:** setting up a custom workflow is meant to replace the built-in one. It
  didn't, unless the workflow was a *fork*.
  - **Resolution:** a workflow built from scratch for VACCINATION lost to our shipped preset,
    because resolution returned a SYSTEM template as soon as no clinic template matched *by
    key* — before any clinic template that claimed the visit by encounter/visit type was
    considered. The clinic's templates are now one tier, evaluated first: a clinic workflow
    qualifies if it answers to the entry point **or** claims the visit.
  - **New "Always use this workflow" toggle** in the builder (`isDefault`). When on, matching
    visits open on it automatically — nobody picks it per visit. It outranks entry-key match,
    specificity and recency, because it is the clinic's explicit instruction.
- **Record impact:** 🟢 None — resolution and one boolean that already existed on the model.
- **Data dependency:** the backend ranking commit.
- **Rollback:** revert; forks still win, scratch-built workflows go back to losing.
- ⚠️ **Watch out:** a clinic workflow for *another* visit type must not hijack the visit —
  covered by a check. `npm run check:workflow` is now 35 cases.
- ⚠️ **Still open:** a custom workflow can ADD to a built-in stage but cannot REMOVE from it —
  the stage body is still the hardcoded component (`VisitWizard.tsx` Core branch). Deleting
  the Systemic Examination card from a template does not remove it from the visit. That is
  ADDITION 3 on the board, routed to another session.

### feat: tell a forked workflow when the original has moved on  —  2026-07-28
- **What changed:** a fork whose source has advanced now shows a **`vN available`** badge in
  Visit Workflows. Clicking it opens a review dialog and, if the clinic wants it, takes the
  source's current layout.
  - **Never automatic.** Silently rewriting a clinical form under a vet mid-use is exactly
    what forking exists to prevent, so the clinic is told and chooses.
  - Taking the update replaces the **layout only** — the workflow's name, plan gating and
    which visits it opens on are kept, so re-taking a preset cannot silently re-point which
    visits it claims.
  - The dialog states both directions: what taking it would **add**, and what you would
    **lose**, with the losing side highlighted when you have stages of your own.
- **Record impact:** 🟢 None. Consultations already recorded are untouched — they keep the
  layout they were captured under.
- **Data dependency:** backend `GET /workflow-templates/:id/upgrade` and
  `POST /:id/adopt-base`.
- **Rollback:** revert; the badge disappears and forks simply never mention their source.
- ⚠️ **Watch out:** the diff is **not a version changelog.** Only the source's *current*
  layout is stored, never the historical one at `base_version`, so what is shown is "how your
  copy differs from the source as it stands today". The dialog says that in as many words —
  do not shorten it to "what changed in the update", which would be false.
- ⚠️ **Watch out:** diffing is by **stable key**, not label. A renamed stage is the same
  stage; comparing labels would report it as removed-plus-added.

### feat: pick the workflow a visit uses; customised presets finally take effect  —  2026-07-27
- **What changed:** two halves of the same gap.
  - **Customising a preset now replaces the default.** Forking produced a copy keyed
    `custom.<slug>`, while resolution matched on `key === entryKey` — so a clinic's own
    Vaccination workflow could never win and the visit kept opening ours. A fork now answers
    to its ORIGIN's key. Customise Vaccination, and every vaccination visit opens your version.
  - **Per-visit switcher** in the wizard header: *Automatic* plus every workflow, clinic ones
    marked ★. Choosing one pins it to that visit and persists on the consultation record
    (`template_id`, unused since 137), so it survives a reload and follows the visit to
    another machine.
  - **Visible indicator**: when a visit is running the clinic's own workflow, a
    `Custom · <name>` chip appears, tooltipped *"Using custom <name> workflow — your clinic's
    version, not the VetHub default."* Nothing is shown on a shipped preset, where there is
    nothing to say.
- **Record impact:** 🟢 None — writes a column that already existed.
- **Data dependency:** the backend commit carrying `templateId` on GET/PUT `/visits/:id/workflow`
  and the fork-key matching.
- **Rollback:** revert; resolution returns to automatic-only.
- ⚠️ **Watch out:** `templateId` is written **only when the client sends it**, so an ordinary
  wizard autosave cannot clear a workflow staff deliberately chose. Keep that guard if you
  touch `saveWorkflow`.

### fix: visit services now carry their catalog id, so recipe auto-apply is reliable  —  2026-07-27
- **What changed:** every task the visit-registration screen builds now sends `serviceId`.
  Only **7 of 234** tasks on prod carried one, so the backend was almost always falling back
  to matching a procedure recipe's trigger service **by name** — meaning renaming a service
  silently stopped auto-apply, with no error anywhere.
  - Covers the main category picker, the vet-visit seed and the grooming/boarding seed.
  - Configured fee lines (house-call call-out, walk-in and after-hours surcharges, travel)
    explicitly send `undefined` — they are not catalog services and should carry no FK.
- **Record impact:** 🟢 None — new tasks simply store a column that was already there.
- **Data dependency:** none; the backend has always accepted and stored `serviceId`.
- **Rollback:** revert; matching falls back to names again.
- ⚠️ **Watch out:** the id is guarded by a **numeric check**. Staged items fall back to using
  the service NAME as their local id, and passing that as `serviceId` would be a bad foreign
  key — `catalogServiceId()` sends the value only when it is actually numeric.
- ⚠️ **Watch out:** this fixes new tasks only. The 227 existing prod tasks keep a null
  `service_id` and still match by name.

### feat: multi-staff attendance on visit services  —  2026-07-27
- **What changed:** a visit line can finally record everyone who performed it — surgeon,
  assistant, nurse — instead of a single `assignedStaffId`. `visit_task_staff` and its 178
  backfilled prod rows have existed since migration **106**; nothing read or wrote them.
  - Line ⋯ menu → **Attending staff**. The panel also appears on its own whenever a line
    already has attendees, so existing data surfaces without hunting for it.
  - One person can be marked **lead** (star); the first added becomes lead automatically.
  - Read-only once the visit is finalized or paid, matching the server.
- **Record impact:** 🟢 None — writes to a table that has existed since 106.
- **Data dependency:** the backend attendance commit (`PUT .../tasks/:taskId/staff` and
  `attendance` on every task payload).
- **Rollback:** revert; the rows stay, they simply stop being displayed.
- ⚠️ **Watch out:** **`fee` is INTERNAL clinic cost and never reaches the client's invoice.**
  Nothing in the UI sums it into a client-facing total, and it must stay that way — what a
  client pays does not change because a second nurse was present. Charging for an extra
  attendee remains an explicit FEE line.
- ⚠️ **Watch out (backend):** attendance had to be added to `transformTask` **and** all three
  task include sites **and** `updateAppointmentTask`'s return shape in one change. That
  function is what the Redis write-behind hash stores, so a relation included but not
  transformed returns an empty list on every cached read — the UI would silently blank its
  own staff list.

### feat: change the service on a visit line in place  —  2026-07-27
- **What changed:** a visit line's ⋯ menu gains **Change service** — swap Bordetella for
  Rabies without deleting the line. Delete-and-re-add lost the assigned staff, the price and
  any note on the card, which is why vets left wrong entries alone.
  - Rides the existing `PUT /appointments/:id/tasks/:taskId` (a swap *is* an edit of the
    line), so the write-behind hash, derived visit status and the bill stay consistent.
  - **Same-category only.** The picker offers nothing else, and the server refuses it —
    the category decides what the line means and which module record hangs off it.
  - Warnings come back from the server and are shown as non-blocking toasts.
- **Record impact:** 🟢 None structurally. A swap **writes a stock movement** when the old
  dose had been deducted (🔵 on `stock_movements` / item quantity) and clears `next_due_at`
  on the linked vaccination record.
- **Data dependency:** the backend swap commit. Without it the request falls through to a
  plain task update and the item does not change.
- **Rollback:** revert; the menu entry disappears and delete-and-re-add returns.
- ⚠️ **Watch out:** the next-dose date is **cleared, never carried over**. Rabies and
  Bordetella are not due at the same time, and `next_due_at` becomes a real reminder and
  booking (095) — carrying it would silently book the owner for the wrong follow-up. Staff
  must re-enter it; the UI says so and the server warns.
- ⚠️ **Watch out:** the new vial is **not** auto-deducted. The old dose goes back to stock
  and the new record starts un-deducted, exactly like a fresh one, so staff draw it
  explicitly rather than having stock move behind their back.

### ui: Billables and Visit Workflows move under Billable Items; Bills hidden  —  2026-07-27
- **What changed:** sidebar reorganisation so everything that becomes — or shapes — a charge
  sits in one group.
  - **Visit Workflows** moves from Clinic Management to **Billable Items**, beside Procedures.
  - **Billables** joins it: a new `clinic-billables` view that opens Clinic Settings straight
    on its Billables tab (daily rates + emergency billables), rather than leaving it buried
    as a tab under Clinic Management. Same pattern as the existing `supplier-branches` /
    `supplier-employees` deep links.
  - **Bills** is commented out of the nav at the user's request. The view is untouched and
    still routable — only the entry is withdrawn, so re-enabling it is uncommenting one line.
  - Both entries were added to the legacy *Inventory & Suppliers* group too, since
    non-`prod_test` clinics still render that layout.
- **Record impact:** 🟢 None — navigation only.
- **Data dependency:** none.
- **Rollback:** revert; Bills returns and both items go back to Clinic Management.
- ⚠️ **Watch out:** `clinic-billables` is deliberately absent from `VIEW_KEY`, so it inherits
  Clinic Settings' always-allowed behaviour rather than gaining a gate of its own.

### fix: grooming visits were rendering the house-call workflow  —  2026-07-27
- **What changed:** template resolution now follows the wizard's own entry point instead of
  competing with it, and the three remaining builder gaps are closed.
  - **The bug:** a GROOMING visit showed the house-call stepper. `standard`, `surgery` and
    `houseCall` all carry NULL encounter *and* visit type, so they tied at zero specificity
    and the most recently seeded row won. Resolution also ignored the manual workflow switch
    on a multi-encounter visit, the emergency override and `isHouseCall`. `useVisitWizard`
    now sends the `entryKey` it already resolved, which wins server-side, and re-resolves
    when staff switch workflow.
  - **`native` fields in mixed stages** no longer degrade to a placeholder. A built-in stage
    the clinic extended renders the real step — medication table, reminder rows, diagnostic
    pickers intact — with only the clinic's own questions appended beneath. Same two-tier
    split as the medical report.
  - **Catalog pickers** for `lab` / `imaging` / `service` / `product` replace the text
    fallback. They store `{ id, name }`, so the report prints the name and a later phase can
    turn the answer into a real order or bill line; products come from inventory, the rest
    from the service catalog narrowed by category.
  - **Species** is passed into resolution (`pet.species`), so a species-restricted workflow
    can finally match.
- **Record impact:** 🟢 None.
- **Data dependency:** backend commit adding `entryKey` to `/workflow-templates/resolve`.
  Deploy the backend first, or resolution silently falls back to tuple matching — i.e. the
  bug persists.
- **Rollback:** revert; the wizard falls back to the built-in entry points.
- ⚠️ **Watch out:** a SYSTEM preset with neither encounter nor visit type is no longer
  generically matchable — only `standard` is. `surgery` and `houseCall` are reached by rules
  no column expresses. A CLINIC template with neither is still generic.

### feat: Plans — Add-ons tab, and every tab uses one editor  —  2026-07-27
- **What changed:** Admin → Plans now behaves the same on every tab.
  - **New Add-ons tab.** A tier-0 package (AI Assist) layers OVER a plan rather than
    occupying a rung on the ladder, so it no longer sits in Clinic Plans beside Manager /
    Pro / Enterprise. Tier 0 is the marker: Clinic Plans excludes it, Add-ons shows only it.
  - **Supplier Plans uses the same editor as Clinic Plans** — pill selector plus
    Views & Services / Limits & Pricing — instead of its own card grid. Supplier plans live
    in a separate table behind a separate API, so an adapter picks the API by tab; the tabs
    now differ only by which catalog of keys they offer.
  - **Refresh + New on every tab** (labelled "New Add-on" on the Add-ons tab). They were
    previously rendered only for Clinic Plans.
- **Record impact:** 🟢 None — the frontend reads and writes existing rows.
- **Data dependency:** backend commit exposing `featureKeys` on supplier packages plus
  `POST /:id/features` and `DELETE /:id/features/:feature`. **Without it the Supplier tab's
  Views & Services panel cannot save** — the column existed since 108 but the admin API
  never exposed it.
- **Rollback:** revert both commits; the supplier card grid returns.
- ⚠️ **Watch out:** switching to/from the Supplier tab changes the TABLE being read, not
  just the filter, so the list is refetched and the selection cleared. `SupplierPackagesAdminPage`
  is now unreferenced — left in the tree deliberately rather than deleted, pending S1's review.

### feat: the workflow builder becomes a plan feature  —  backend migration 138
- **What changed:** three keys added to the clinic catalog and wired through the existing
  gating stack — `view:workflows` + `capability:workflow-builder` (Pro),
  `capability:workflow-share` (Enterprise).
  - `VIEW_KEY` now maps `workflows` / `workflow-builder`, so the sidebar prunes the entry
    and the route lock screen both work with no extra code.
  - "New workflow" is wrapped in `UpgradeGate`; Customise / Deactivate / Publish are hidden
    without the key; the builder page itself goes **read-only** rather than offering a Save
    button that would 403 on click.
  - `FEATURE_COPY` entries added so the upsell names the feature and the plan.
- **Record impact:** 🟢 None in the frontend. The migration appends keys to
  `clinic_subscription_packages.feature_keys` (🔵 there).
- **Data dependency:** backend **138**.
- **Rollback:** revert; every control returns to ungated.
- ⚠️ **Watch out:** a clinic that DOWNGRADES keeps consulting normally — its workflows still
  render in the wizard, they just become read-only. That is deliberate: the reads are
  ungated because the wizard calls `/resolve` on every consultation and the shipped presets
  ARE the built-in flow. Gating reads would break consultations for every clinic below Pro.

### feat: custom fields reach the medical report  —  2026-07-27
- **What changed:** `MedicalReport` now renders the questions a clinic added itself. Two
  tiers, deliberately:
  - **Core fields keep their hand-written narrative** — *"Velvet presented with vomiting of
    3-day duration"*. Nothing about the existing report changes.
  - **Clinic-added fields are reported as labelled facts** under the section they were laid
    out in, in the clinic's own order. There is no prose to generate for a question we have
    never seen, and inventing one would risk misstating a clinical finding.
  - **Stages a clinic invented outright** get their own titled section after the standard
    eight, in template order.
  - Values are normalised for print: a checklist becomes its ticked labels, a
    normal/abnormal card becomes its findings (or "Normal"), a list becomes a joined line.
    Anything empty is dropped rather than printed as a blank row.
- **Record impact:** 🟢 None — read-only rendering of what is already stored.
- **Data dependency:** backend **136**; the report reads the template from `useVisitWizard`,
  and without one it renders exactly as before.
- **Rollback:** revert; the report falls back to narratives only.
- ⚠️ **Watch out:** a section that previously printed "Not recorded." now prints custom facts
  if the clinic captured any — `has` was widened per section, so an empty narrative no longer
  suppresses a populated custom field.

### feat: Add-ons section on Billing + Base plan / Add-on toggle in Admin  —  2026-07-27
- **What changed:** AI Assist is now sold as an add-on, so the billing screen had to stop
  treating every package as a tier.
  - Add-ons are **filtered out of the Change Plan grid** and given their own section. An
    add-on is tier 0 with no limits — left in the grid it renders as a downgrade to
    nothing. The section states plainly that buying one doesn't change your subscription.
  - The buy button is **disabled without a base plan** ("Choose a plan first"), matching
    the server: an add-on grants nothing on its own.
  - Owned add-ons show **Active**, sourced from the same access endpoint the gate reads,
    so billing and entitlements can't disagree.
  - `fetchInfo()` now also refreshes plan access — every settle path funnels through it,
    so a freshly bought add-on can't stay invisible to the gate until reload.
  - Admin → Plans: any package can be flipped **Base plan / Add-on**.
- **Record impact:** 🟢 None.
- **Data dependency:** **Requires migration 112** and the `isAddon` field on
  `/stripe/info` (cache bumped v11).
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** adding a future add-on needs **no frontend change** — create the
  package and tick Add-on in Admin → Plans.


### feat: the visit wizard renders from a clinic's own workflow  —  2026-07-27
- **What changed:** When a visit resolves to a clinic-built workflow, the wizard now renders
  **that** — the clinic's stages, cards, field order and widths — instead of the hardcoded
  flow. New `TemplateStep` renderer; `useVisitWizard` resolves a template and derives the
  step sequence from it.
  - **The built-in flow remains the permanent floor.** No template, an API error, or a
    template with no populated stage → the wizard behaves exactly as it always has. This is
    why it can ship before any clinic has built anything.
  - **Same data shape.** A field keyed `<stage>.<leaf>` writes to `data[stage][leaf]`, so a
    core field in its native stage lands in the slot `MedicalReport.tsx` already reads —
    reports keep working untouched.
  - **A stage holding one built-in block IS that block.** Every shipped entry stage is
    seeded that way, so triage, the grooming report card and the gate-check forms keep their
    real components under a template instead of degrading to a placeholder.
  - `WizardStepId` widened with `(string & {})` so clinic stage slugs are valid, and every
    `STEP_DEFS[...]` lookup now falls back to the template's own label — an unguarded one
    would have thrown the moment a vet completed a custom stage.
- **Record impact:** 🟢 None — same `consultation_records` blob, same keys.
- **Data dependency:** backend **136** + seed (live on staging and prod), and **137** for
  `consultation_records.template_id`.
- **Rollback:** revert; the wizard falls back to the hardcoded entry points.
- ⚠️ **Watch out:** a *custom field of type `native`* inside an otherwise normal stage still
  renders as a labelled placeholder — only a whole stage that is a single native block gets
  the real component. Catalog-backed types (`lab`/`imaging`/`service`/`product`) fall back to
  a text input until P5 builds their pickers.
- ⚠️ **Watch out:** template resolution does not pass **species** yet, so a species-restricted
  template will not match. Harmless today (nothing ships one) but it silently narrows a
  clinic's intent — pass `pet.species` when the wizard has it.

### feat: Visit Workflow builder  —  2026-07-27
- **What changed:** Clinic Management → **Visit Workflows**. Clinics can build the form a
  vet actually fills in: add/rename/reorder stages, group questions into cards, and drag
  fields into position. New views `workflows` (list) and `workflow-builder` (editor),
  plus `workflowTemplatesAPI`.
  - **Search a field, or create it.** The picker searches the core registry and the
    clinic's own fields; anything missing is created inline as `custom.<slug>`. The key
    is permanent, the label is renamable — so renaming never detaches recorded answers.
  - **Shipped presets are read-only by design.** A clinic uses ours *live*, which is how
    our improvements reach everyone; "Customise a copy" forks an editable version that
    records which version it came from. Copying from the shared library forks too, so one
    clinic's later edits can never alter another clinic's live form.
  - **Layout stores order and width only** — array position is the order, `span` is grid
    columns. Deliberately no pixel coordinates: the wizard grids are responsive and stored
    positions would break on every other viewport.
  - The picker greys out a field whose **leaf key is already claimed in that stage**
    (`history.chiefComplaint` vs `custom.chiefComplaint`). Answers are stored
    `data[stage][leaf]`, so allowing both would let one silently overwrite the other. The
    API rejects it too — the UI just explains it before you hit save.
  - Built-in blocks (medication table, reminders, diagnostic requests, triage) are marked
    **Built-in**: positionable, not editable. They move stock, money and real records.
- **Record impact:** 🟢 None — no existing rows are read or rewritten.
- **Data dependency:** backend **migration 136** (`form_templates`, `form_fields`) applied
  AND `npm run db:seed-forms` run, or the lists are simply empty. The visit wizard does not
  read any of this yet — it still uses its hardcoded entry points.
- **Rollback:** revert the commit; the menu entry and both views disappear.
- ⚠️ **Watch out:** uses `@dnd-kit`, which was already a dependency but had **no other
  consumer in the codebase** — this is its first real use, so regressions here won't be
  caught by anything else.


### feat: Farm Settings + vet-officer picker  —  2026-07-27
- **What changed:** The last two livestock shells are now real.
  - **Farm Settings** (`livestock-settings`) leads with **care linkage** rather than
    burying it at the bottom of a form — who looks after a farm is what its setup is
    actually about. Registered clinic and attending vet are separate and independent: a
    farm can use our clinic, an outside vet officer, both, or neither.
  - **Vet-officer picker** groups two pools because they mean different things: our own
    clinic vets, and platform FREELANCERs — which is how a county vet officer exists on
    the platform. Searchable, with an explicit "self-managed" state so *no vet* reads as
    a deliberate choice rather than missing data. Backed by new
    `GET /livestock/vet-officers`, which returns a `kind` discriminator.
  - The Farms quick-add modal gets a compact grouped `<select>` for the same field.
  - Save is disabled until something changes; the draft resets on farm switch so edits
    can't leak between farms. Archive keeps history and is reversible via Restore + Save.
- **Record impact:** 🔵 Low — writes `linked_vet_user_id` / `linked_clinic_id` on the
  farm you edit.
- **Data dependency:** Requires migrations 109 + 152 (both live).
- **Rollback:** revert the commit and rebuild.


### flow: livestock is a MODE of the client portal, not a second portal  —  2026-07-27
- **What changed:** Farm owners get their livestock experience inside the existing portal,
  on the same login.
  - **`usePortalMode`** derives Pets vs Farm from what the account HOLDS
    (`/portal/me/holdings`), not from `clients.is_livestock` — a boolean can't express
    "has both", which is the common case for a smallholder with a dog and dairy cows.
    Server suggests on first visit; last-used is remembered in `localStorage`. A stored
    mode the account can no longer satisfy (farm sold, last pet removed) falls back rather
    than stranding them on empty nav.
  - **Nav follows the mode.** The Pets/Farm switcher renders ONLY for an account holding
    both, so a pet-only owner's portal is byte-for-byte what it was.
  - **`ClientFarms`** (`/client/farm`) leads with the two daily actions — one-tap **log a
    feed** (defaults to the plan's ration) and **record produce** — because most accounts
    have one farm and making them tap into it first would put navigation in front of the
    only thing they came to do. Herds and plots are read-only; the clinic maintains those.
  - **`/livestock`** is a brandable marketing entry that records FARM mode and hands off
    to `/client/farm`.
- **Record impact:** 🟢 None — plus feeding/produce rows the owner creates.
- **Data dependency:** Requires migrations 109 + 152 and the portal livestock endpoints.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** we deliberately did NOT build a second portal — one `User` spans many
  `Client` rows and a farm hangs off a Client exactly like a pet, so two portals would
  split one identity and then owe the user an account-linking flow.


### feat: VetHubCore Livestock — working module (Farms → Produce)  —  2026-07-27
- **What changed:** The livestock placeholder shells are replaced with real CRUD:
  - **Farms** — registered against an existing client (which flags them `is_livestock`,
    routing them to the livestock experience rather than the pet-owner portal); cards
    carry head-count and plot rollups.
  - **Herds & Flocks** — species, breed, head count, purpose, housing. Livestock is
    managed by GROUP, so a dairy herd of 40 is one row, not 40 patient records.
  - **Crop Plots** — crop, acreage, planted/expected-harvest dates, harvest-soon hint.
  - **Feeding** — plans per herd plus a **one-tap "Log feed"** that defaults to the plan's
    own ration (the common case is "fed the usual, now"); the modal is only for when the
    amount or time differs. Per-plan log history.
  - **Produce** — sub-tabbed schedules vs recorded yield. Recording rolls the schedule's
    next-due date forward, so the list stays a live "what's due" view.
  - **Dashboard** — head/plot/plan counts, produce due today or overdue, recent yield.
  - New `services/modules/livestock.api.ts`.
- **Record impact:** 🔵 Low — registering a farm sets `is_livestock` on that client.
- **Data dependency:** **Requires migrations 109 + 152.** Both live on prod + staging.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** lists update in place from the POST/PUT response (no refetch), per the
  house preference. **Farm Settings is still a placeholder**, and the farm↔vet-officer
  picker isn't exposed yet — `linkedVetUserId` exists and the API accepts it, but farms
  currently link to the creating clinic. Lane S6 on the session board tracks both.


### flow: gating extended to supplier, client and livestock audiences  —  2026-07-26
- **What changed:** Gating existed only for clinics. Now:
  - **Supplier** — `supplier:*` keys in `entitlements.ts` + `SUPPLIER_FEATURE_CATALOG`.
    `PlanAccessContext` picks its fetcher by role, so a SUPPLIER user's entitlements come
    from `supplier_subscriptions` (migration 108) instead of a clinic package — same
    shape, so `UpgradeGate` / `planAllows` work unchanged for both.
  - **Client** — `CLIENT_FEATURE_CATALOG`. Unlike the others these keys are **subscribed
    services** a pet owner buys (wellness / vaccination / deworming / grooming plans,
    priority booking, telehealth, home visits), not app modules.
  - **Livestock** — `livestock:*` keys + a fifth sidebar audience (farms, herds & flocks,
    crop plots, feeding, produce) routed to `LivestockPlaceholder` shells over the
    migration-109 tables.
  - **Admin → Plans** gains **Client** and **Livestock** tabs. All three non-supplier
    audiences share `clinic_subscription_packages`, distinguished by the `audiences` tag:
    the list scopes to the active tab, new plans are tagged with it, and each tab offers
    its own vocabulary via `CATALOG_FOR_AUDIENCE`.
- **Record impact:** 🟢 None (creating a plan now tags `audiences`, which was already
  a supported column).
- **Data dependency:** **Requires migrations 108 + 109** — applied to **staging only**
  at time of writing. Supplier gating reads `supplier_subscription_packages.feature_keys`,
  which prod does not yet have; `getAccessState` returns `[]` for a missing column, so a
  prod supplier would see a LOCKED plan. **Apply 108/109 to prod before deploying this.**
- **Rollback:** revert the commits and rebuild.
- ⚠️ **Watch out:** `PlanAccessProvider` had to move **inside** `SupplierProvider` in
  `index.tsx` — it now reads `mySupplier`, which wasn't in scope above it. Keep that
  nesting. Livestock pages are deliberately shells; lane S6 on the session board owns
  the build-out.

### ui: management pages flag a DEACTIVATED clinic/supplier  —  2026-07-26
- **What changed:** An admin could open Clinic Settings for a **deactivated** clinic and
  work through Identity, Branches, Personnel, Billing… with nothing anywhere saying the
  account was switched off — every tab looked and behaved like a live clinic.
  `ManagingSwitcher` (the shared "Managing [entity]" header control on every management
  page) now shows a red **Deactivated** pill beside the picker, and flags the entity in
  the dropdown options as `Name — deactivated`.
- **Record impact:** 🟢 None (indicator only).
- **Data dependency:** `clinic.isActive` / `supplier.isActive` — already on both contexts.
  The switcher's item mapper was **dropping** it, so it had to be carried through
  explicitly (same class of bug as the DataContext field-mapper footgun).
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** the pill is a **warning, not a lock** — settings still save on a
  deactivated clinic, which is intentional (an admin often fixes details *before*
  reactivating). Its tooltip says so: users can't sign in, changes still save.
- ⚠️ **Watch out:** it lands on **every** management page because the control is shared —
  that's the point, so nobody gets several tabs deep unaware, but it means a copy change
  here shows up app-wide.


### ui: supplier profile card names the main branch instead of "No branches"  —  2026-07-26
- **What changed:** The profile dropdown's **Active Branches** card showed
  **"No branches"** for any supplier without branch *rows* — reading as if nothing were
  active, where the clinic side names the clinic. A supplier always has a main location:
  itself. It now names the supplier with a **Main branch** sub-label, matching the clinic
  view's shape.
- **Record impact:** 🟢 None (label only).
- **Data dependency:** `SupplierContext.mySupplier` (already loaded).
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** `Navbar` now calls `useSupplier`, which **throws** outside a
  `SupplierProvider`. Verified safe — `index.tsx` wraps the whole app in it, above
  `SupplierBranchProvider` in `App.tsx`. Keep that ordering if either provider moves.


### fix: supplier order totals were labelled "$" on KES orders  —  2026-07-26
- **What changed:** `SupplierOrdersView` printed each total with a **hardcoded `$`**, so a
  KES 249,960 purchase order read as **$249,960** — a ~130× misstatement to anyone reading
  it as dollars. Now uses the **order's own `currency`** where it has one (what it was
  priced in, and what `SupplierOrderDetailView` already showed), falling back to the
  supplier in view: the admin-scoped one, else the signed-in supplier's, else `KES`.
- **Record impact:** 🟢 None (display only — no stored amount changes).
- **Data dependency:** `Supplier.currency` (already returned) and `PurchaseOrder.currency`
  where present.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** the list card was the only hardcoded `$` in the supplier area — the
  detail view, dashboard and wallet all already interpolate a `currency` variable. Worth
  grepping for a bare `$` before a number when adding money to any new view.

### fix: supplier scope had no way to apply a selection + Amber Alert now clears on stabilise  —  2026-07-26
- **Supplier picker (`SupplierSearchDropdown`).** Ticking a supplier changed the stored
  selection but **nothing refetched** — `onSelectAll` and single-pick both called
  `reload()`, the multi-select toggle didn't — and the **Apply** footer only rendered at
  `selectedIds.length > 1`. So selecting **one** supplier left the box purple, the orders
  list unchanged, and no button to commit it. Rebuilt on the **local-draft** pattern
  `ClinicSearchDropdown` already used: toggles live in the panel's own state, a persistent
  footer shows `N selected` with **Cancel** and **Apply**, and nothing touches the live
  scope until Apply. Empty draft = All suppliers, matching the backend convention.
- **Amber Alert clears immediately.** The bar polls every 45s, so stabilising a patient
  left it claiming "1 patient in emergency triage" for up to that long — the alert
  outliving the emergency, which is how staff learn to ignore it. Triage saves,
  discharge-to-vet-visit, and removing the Emergency encounter now broadcast a
  `vethub:triage-changed` window event that the bar re-polls on at once. The interval
  stays as the backstop for changes made in another tab or by another user.
- **Record impact:** 🟢 None (scope selection + a read-only alert).
- **Data dependency:** None.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** applying supplier scope still does a **full page reload** — that is
  the existing mechanism for re-sending the `X-Supplier-Id(s)` header, and is exactly why
  it can't fire per checkbox tick. The Apply button carries that in its tooltip.
- ⚠️ **Watch out:** a window event is intentionally used rather than a shared context —
  the bar lives outside the visit tree, so there are no props to thread. It does **not**
  cross tabs; the poll covers that.

### fix: removing the Emergency encounter left its service and charge on the bill  —  2026-07-26
- **What changed:** `handleDeleteEncounter` looks the entry key up in an `ENC` map and
  bails on a miss (`if (!enc) return`). **`emergency` was never in that map**, so removing
  the Emergency encounter was a silent no-op — the ✕ appeared to work while the
  "Emergency visit" service and its **KES 5,000** stayed on the bill. Added with keywords
  `emergen` / `triage`, so its services and their charges are deleted like every other
  encounter's.
  - The linked **triage record is deleted too**. Left behind it keeps the patient on the
    Emergency board — and now under the clinic-wide Amber Alert — for a workflow that is
    no longer part of the visit.
- **Record impact:** 🟡 Medium — deletes visit service rows, reduces `totalCost`, and
  deletes the `emergency_triage_records` row. Behind the existing danger confirm, which
  names the services and charges first. Blocked once the visit is finalized/paid, same as
  the other encounters.
- **Data dependency:** existing `DELETE /triage/records/:id` and the visit task delete.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** if the service deletion succeeds but the triage delete fails, the
  removal is **not** rolled back — the charge is already gone, so it warns and points at
  the Emergency board instead of leaving the bill wrong.
- ⚠️ **Watch out:** the match is by service **category keyword**, not a hard link. A
  service filed under an emergency category is removed with the encounter; one filed
  elsewhere is not. Same trade-off as grooming/boarding/vaccination.

### ui: "Start New Visit" leads the patient-card menu  —  2026-07-26
- **What changed:** The pet card's action menu opened with **View Patient**, and the only
  visit-ish entry was **Create Appointment** — which books for *later* via the booking
  modal. The walk-in case, by far the most common at reception, had no entry at all even
  though `PetsView` already received an `onNewAppointment` prop wired to the New Visit
  flow. **Start New Visit** is now the first item; Create Appointment stays for booking
  ahead.
- **Record impact:** 🟢 None (navigation).
- **Data dependency:** None — reuses the existing prop and `new-appointment` route with
  `initialPetId` / `initialClientId`.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** disabled for a deceased patient, matching the guard already on Create
  Appointment and New Reminder.

### feat: clinic-wide Amber Alert while a patient is in emergency triage + fix dead emergency card  —  2026-07-26
- **What changed:**
  - **Amber Alert bar.** A sticky amber strip rides above **every** page while any triage
    record is `IN_PROGRESS`, naming the patients, and removes itself once the last one is
    stabilised. The emergency board is a page you have to be *looking at*; a patient
    mid-triage shouldn't wait for someone to navigate there. One patient with a visit →
    the bar opens that visit directly; otherwise the board.
  - **Fixed a dead click.** A triage record's `appointment_id` is **nullable** — one can
    be raised on a patient before any visit exists — and the card's handler was
    `r.appointmentId && onOpenVisit?.(…)`, so those cards rendered a hover state and a
    chevron and then did *nothing*. Confirmed on prod: Kermit (record #8, `IN_PROGRESS`)
    plus two more with no visit. Those cards now start a visit for the patient, and carry
    a **"No visit — start one"** badge so they don't look identical to ones that navigate.
- **Record impact:** 🟢 None (read-only bar; the fix navigates, it doesn't write).
- **Data dependency:** existing `GET /triage/records?scope=board` — server-side that
  filter *is* `status = 'IN_PROGRESS'`, which is what makes the bar self-clearing.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** the bar polls every **45s** (plus on tab re-focus), so it can lag
  reality by up to that long — it is a safety net, not a realtime feed. A failed poll
  keeps the last known state rather than clearing, deliberately: a bar that vanishes on
  a network blip is worse than one that lingers. If it should be instant, the SSE stream
  (`vethub:stream`) is the right upgrade.
- ⚠️ **Watch out:** this is a persistent alert **bar**, not a re-theme of the whole app.
  Recolouring every surface would fight the plan/role theming already in place and make
  clinical status text harder to read; the bar is deliberately the loudest thing on the
  page instead.

### fix (admin): "Mark paid" on a support ticket — resolving one never settled the payment  —  2026-07-26
- **What changed:** A support ticket for a stuck payment had two actions:
  **Reconcile & resolve** (asks the provider) and **Resolve** (closes the ticket). When
  the provider can't confirm — the whole reason the clinic raised the ticket — reconcile
  correctly refused and the toast said *"use Manual-activate"*. **That button existed
  only on the Payments page**, so the instruction had nothing behind it and admins fell
  back to plain Resolve, which closes the ticket and leaves the payment `PENDING`. The
  clinic therefore still saw the stuck-payment banner and raised another ticket —
  observed on prod as **three resolved tickets against one still-pending KES 13 payment**.
  A **Mark paid** action now sits on the ticket itself: it manual-activates the linked
  attempt, then resolves the ticket with an audit note.
- **Why this fixes the invoice too:** the clinic's invoice list is a **projection of the
  payment attempts** — `INV-LIP-000010`'s `PENDING` badge *is* that attempt's status.
  There is no separate invoice row to sync; settling the attempt is what turns the
  invoice `PAID` and clears the banner.
- **Record impact:** 🟢 None in itself, but the action it triggers **provisions a real
  subscription** and flips an attempt to `SUCCESS`. Behind a confirm dialog, recorded as
  `paymentChannel='MANUAL'` with the admin id in `resultDesc`.
- **Data dependency:** existing `POST /admin/subscriptions/attempts/:provider/:reference/manual-activate`
  (SUPER_ADMIN only). No backend change.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** the button is deliberately shown **even on RESOLVED tickets** — a
  ticket closed without settling is exactly the state that needs it, and
  `manualActivate` is idempotent (a no-op on an attempt already `SUCCESS`). Three
  tickets pointing at the same reference is normal in that state; settling once fixes
  all of them.

### fix: a reminder kept offering "Book" after its appointment was created  —  2026-07-26
- **What changed:** Creating an appointment from a reminder left the reminder card
  looking untouched — still a live **Book** button, still counted as pending — so the
  obvious next action was to book it a second time. The card's action row tested only
  `bookedAppointmentId` (the **visit** link) and ignored the **booking** link, which the
  page had already computed for the "Appointment from reminder" chip beside it.
  - Booked reminders now show **View appointment** (violet, opens the booking) instead
    of Book. A reminder whose visit exists still shows **View visit**.
  - A **Booked** badge on the card, so it doesn't read like one still waiting.
  - Header counts split: `N to book · M booked` rather than lumping both into "pending".
- **Record impact:** 🟢 None (UI over data already fetched).
- **Data dependency:** None — `appointments.originReminderId` already exists and the
  page was already loading it.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** the reminder→booking map now **excludes `CANCELLED` / `NO_SHOW`**
  bookings. Without that, cancelling the appointment would leave the reminder looking
  handled forever with no way back to Book. `CONVERTED` deliberately still counts — it
  became a visit, so the reminder did its job.
- ⚠️ **Watch out:** reminder `status` is deliberately left `PENDING` when booked. Only
  the visit happening closes a reminder; booking is not completion. The distinction is
  carried in the UI, not the enum — if a future change wants it in the data, that needs
  a `BOOKED` value on `ReminderStatus` and an audit of every PENDING filter.

### fix: the double-entry guard warned about the reminder it was opened from  —  2026-07-26
- **What changed:** Booking a follow-up **from** a reminder showed
  "Already scheduled for this patient" listing **that same reminder** — the guard
  flagging the thing that opened the form. `UpcomingForPet` takes
  `excludeReminderId`, and `AppointmentCreateModal` passes its `originReminderId`.
- **Also:** the future-only window is now enforced through an explicit
  `Number.isFinite` check. It was already `>= startOfToday`, but an unparseable date
  produced an `Invalid Date` whose every comparison is `false` — so a malformed row
  silently vanished from the guard instead of being surfaced.
- **Verified against live staging data:** of 4 bookings and 5 pending reminders, the
  guard admits only Saffron's 27/07 `RESCHEDULED` booking and the future reminders —
  the three `CONVERTED` bookings (29/06, 03/07, 03/07) and the overdue `PENDING`
  reminders (02/07, 18/07) are all correctly excluded.
- **Record impact:** 🟢 None (read-only guard).
- **Data dependency:** None.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** the window is deliberately **start of today**, not *now* — something
  booked for 09:00 this morning is still a same-day duplicate risk when you book at
  14:00. `RESCHEDULED` is deliberately *not* excluded: it is a live future booking.
  `ReminderCreateModal` needs no equivalent fix — it hides the guard entirely when
  editing.

### component: plan cards list REAL entitlements, delta-style  —  2026-07-26
- **What changed:** `PlanCard` listed the free-text `features` column — marketing copy
  that had drifted from what the tier actually grants (Manager showed 4 bullets and
  "+15 more features" while holding 24 keys). Cards now build their list from
  **`featureKeys`** via `planHighlights()` + a new `KEY_LABEL` map in
  `services/entitlements.ts`, so the copy can't drift again.
  - Every tier inherits the one below, so listing shared basics made all three cards
    read **identically** (same first 5 bullets — useless on a pricing page). Each card
    now leads with its **delta**: *"Everything in Manager, plus: Laboratory, Imaging,
    Boarding, Grooming…"*. New `inheritsFrom` prop, fed from `BillingView` by picking
    the highest package below this one's tier.
  - Branches come from `maxBranches` (not a feature key) and are appended as
    "Unlimited branches" / "Up to N branches".
  - `'*'` renders "Every module included". Baseline keys every plan has
    (dashboard/staff/settings/import-data/billing) are filtered out as noise.
  - "+N more" is now a **toggle** (expand/collapse) instead of dead text.
  - Fixed the footnote that read "Subscriptions are billed monthly" directly under cards
    labelled Quarterly / 6 Months / Yearly.
- **Record impact:** 🟢 None.
- **Data dependency:** **Requires the matching backend change** — `/stripe/info` did not
  return `featureKeys` or `maxBranches` at all. Falls back to the legacy `features` array
  when `featureKeys` is absent, so shipping FE-first degrades rather than breaks.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** the backend packages payload is cached **30 min**; the cache key was
  bumped `v9 → v10` so the new fields appear immediately. Any future field added there
  needs the same bump or cards render stale/empty. Also: **Pro still lists "AI assist"**
  because migration 015 put the AI keys on tiers 2–3 and 107 didn't remove them — see
  the AI add-on note before launching that package.

### flow: subscription gating — shared entitlements, plan context, inline upgrade gate  —  2026-07-26
- **What changed:** Gating was one inline `VIEW_KEY` map + `planAllows` closure buried in
  `App.tsx`, covering 13 views. Extracted and extended:
  - **`services/entitlements.ts`** — the single source for `VIEW_KEY` (now ~40 route ids
    across every clinic module, sub-routes included so deep-links can't bypass),
    `ALWAYS_VIEWS`, `hasFeature`/`allowsView`, and `FEATURE_COPY` (label + which plan
    grants it, so prompts name the plan instead of just saying "upgrade").
  - **`contexts/PlanAccessContext.tsx`** — one fetch of `/clinic-subscriptions/:id/access`
    shared with the whole tree; `usePlanAccess()` / `useFeature(key)`. Mounted in
    `index.tsx` inside `ClinicProvider`. **Fails open** while loading or on error.
    `App.tsx` now consumes this instead of its own state + closure.
  - **`components/shared/common/UpgradeGate.tsx`** — wraps a control; renders children
    when entitled, otherwise replaces them with a dashed lock panel ("Image upload is on
    the Pro plan") and an Upgrade button. `variant="inline"` for toolbar slots. Wired
    into the 5 uploaders: Lab record, Lab list, Imaging record, Boarding meal photo,
    Surgery record.
  - `FEATURE_CATALOG` gains the 14 new view keys + a new **`capabilities`** bucket
    (`attachments`, `exports`, `client-portal`); the admin plan editor renders it as a
    third toggle grid and `CustomFeatures` counts it as catalog.
  - The 403 interceptor now distinguishes `PLAN_FEATURE_REQUIRED` from a role denial and
    offers "See plans" → Billing, rather than "ask a clinic owner for permission".
  - New `vethub:navigate` window event (mirrors the existing `vethub:stream`) so leaf
    components can reach Billing without a navigation prop threaded through the tree.
- **Record impact:** 🟢 None — read-only gating.
- **Data dependency:** **Requires migration 107.** Ship it first: it seeds the new keys
  onto the tiers. Without it, an ACTIVE clinic's `featureKeys` lacks every new key and
  the modules go dark. TRIAL clinics (`['*']`) are unaffected either way.
- **Rollback:** revert the commit and rebuild; the extra DB keys are harmless.
- ⚠️ **Watch out:** gating is **hide, not disable** in the sidebar (pre-existing
  behaviour) — a locked module simply isn't in the nav, so "the page vanished" is the
  expected report from a clinic that downgrades. `capability:*` keys gate a control
  *inside* an allowed page; a plan can grant Lab but not attachments, which is exactly
  what the new admin grid lets you configure.

### feat: attending staff on a procedure recipe + New Visit header trim  —  2026-07-26
- **What changed:**
  - **STAFF** joins the component chips. Picking it searches the **clinic's staff list**
    instead of the old free-text "Consultant" box, so a recipe records a real person.
  - **Several staff per procedure** — a surgeon, an assistant, a nurse. Staff already on
    the recipe are filtered out of the search rather than offered twice.
  - Each staff line takes a **role** ("Surgeon"/"Anaesthetist"), a **stage**, and an
    **internal fee** that pre-fills from that person's standing rate for the clinic.
  - Staff cost is shown in the summary **below the estimated total, outside it**, and
    labelled internal — it is not part of what the client pays.
  - **New Visit** header: the title said "Register Visit" over a "New Visit" subtitle;
    it now reads **New Visit**, matching the breadcrumb and nav. Title, icon and the
    step indicator are each a notch smaller.
- **Record impact:** 🟢 None (UI).
- **Data dependency:** backend **migration 106** — `STAFF` on `ProcItemType`,
  `procedure_template_items.staff_user_id`/`staff_fee`, `user_clinics.default_fee`
  (returned as `defaultFee` on the staff list). Ship the backend first: an older API
  rejects a `STAFF` component outright.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** `StaffContext` maps API users field-by-field, so `defaultFee` had to
  be added there explicitly — a field missing from that mapper is a field the app never
  sees, whatever the API returns. Its sessionStorage key was bumped **v3 → v4** so warm
  caches don't serve staff rows without the new field for 15 minutes.
- ⚠️ **Watch out:** `StepIndicator` is shared, but `NewVisitView` is currently its only
  consumer — a second consumer would inherit the smaller sizing.

### page: Billing & Subscription — 3-tab layout (billing / documents / tickets)  —  2026-07-26
- **What changed:** `BillingView` was one long scroll: plan cards, then Payment History,
  then a receipt modal, with "Report an issue" as a header button and no way to see a
  raised ticket again. It is now tabbed:
  1. **Current Billing** — trial banner, current plan card, plan usage, branch notice, Change Plan grid.
  2. **Invoices & Receipts** — sub-tabbed. *Invoices* lists every subscription charge
     (paid or not) with a printable invoice document; *Receipts* lists only settled
     charges with the existing receipt document. Payment History no longer lives under
     the plan cards.
  3. **Tickets** — new `SupportTicketsPanel` showing the clinic's raised payment tickets,
     their status (Open / In progress / Resolved), the admin's response notes, resolution
     timestamp, and a link to the uploaded payment proof.
  - New `InvoiceModal` (printable, mirrors `ReceiptModal`); document numbers are derived
    deterministically as `INV-<CHN>-<id>` / `RCP-<CHN>-<id>`.
  - Submitting the report-an-issue modal now lands the user on the Tickets tab.
  - The stale-pending-payment banner and error banner stay above the tabs, always visible.
- **Record impact:** 🟢 None — read-only surfaces over existing endpoints.
- **Data dependency:** None. `GET /subscriptions/tickets` (`supportTicketsAPI.listMine`)
  already existed and was unused by the frontend; requires migration **039**
  (`subscription_tickets`) to be live, which it is.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** there is **no subscription invoice table** in the backend — each
  payment attempt *is* the charge, so an "invoice" is rendered from its
  `PaymentHistoryRow`. If a real invoice entity is ever added, `docNo()` and
  `InvoiceModal` are the two places to repoint. Also: the payment/cancel modals are
  siblings of the tab panels, not inside them, so switching tabs mid-STK-push doesn't
  unmount the poller.

### feat: procedure editor — multi-select component types + All  —  2026-07-26
- **What changed:** The Add-component type chips (Service / Medication / Consumable /
  Lab / Imaging / Fee) were single-select, so building a recipe meant switching chip by
  chip. They now **toggle**, with an **All** chip that clears the selection — one search
  across everything ticked. All is the default, so the picker opens browsable instead of
  pre-filtered to Service.
  - The **Fee** form is no longer an either/or: it appears alongside the search whenever
    Fee is in the selection, so a recipe's fee and its items can be added in one pass.
  - Search placeholder adapts (services only / inventory only / both).
- **Record impact:** 🟢 None (editor UI; the saved recipe shape is unchanged).
- **Data dependency:** None.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** the component type used to come from whichever chip was active — with
  several selectable that no longer works, so each result now **resolves its own type**
  and shows it as a badge before you click. Services resolve Lab/Imaging from category
  keywords (the same rule the old pre-filter used). **Inventory carries no
  medication/consumable flag**, so that split is inferred from the category name
  (`suture`, `glove`, `syringe`, `dressing`, … ⇒ Consumable, else Medication). An item in
  an oddly-named category will land as Medication — the badge makes that visible before
  it is added, but the real fix is a type flag on `inventory_items`.

### feat: payment allocation in the client Payments tab (Revenue Cycle P3)  —  2026-07-26
- **What changed:** Collecting one payment across several invoices can now be split.
  - **Amount** field next to the method picker. Left blank it settles the selection in
    full, which is exactly what the tab did before — the new controls only appear once
    the amount is short of the total, so the common case is unchanged.
  - **Oldest first / Manual** toggle. Oldest-first previews the split inline (each
    selected row shows what it receives) so the allocation is visible *before* it is
    committed rather than being a surprise on the receipt. Manual gives each row its own
    input, with a live "still to allocate" / "over-allocated" readout that blocks the
    Collect button until the split adds up.
  - Rows that will keep a balance are badged **"X left"**, and the toast reports how many
    invoices settled in full versus how many were merely touched.
  - Over-tendering is refused with an explanation pointing at the real fix (select more
    invoices) — client credit doesn't exist yet.
- **Record impact:** 🟢 None (UI over an existing endpoint).
- **Data dependency:** backend **migration 105** (`settlements`) and the `amountTendered` /
  `allocations` inputs on `POST /clients/:id/collect`. Against an older backend the extra
  fields are ignored and the whole selection is settled in full — so ship the backend first.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** the FIFO preview is computed client-side to mirror the server's rule
  (oldest `date` first). If the server's ordering ever changes, this preview has to change
  with it or it will quietly disagree with the receipt.

### fix: "Invoice & receipts" opened the wrong tab  —  2026-07-25
- **What changed:** The rail's **Invoice & receipts** button still switched to
  `records` + the `invoice` inner tab — correct before the Bill/Records split, but
  since then the invoice lives under **Bill & Invoice**, so the button landed you on
  Records & Reports with nothing to show. Now targets `billing`.
  Bill & Balance is also **collapsed by default**: its figures are a snapshot that
  doesn't re-read as the bill is edited, so leaving it open invited staff to trust a
  stale number. The live figures are on the Bill tab.
- **Record impact:** 🟢 None (navigation + default UI state).
- **Data dependency:** None.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** the card is still a snapshot when expanded — it does not
  subscribe to bill changes. Making it live is the proper fix; collapsing it only
  stops it misleading by default.

### ui: units-per-pack label follows Unit Type  —  2026-07-25
- **What changed:** On the inventory item form, "Units per pack" now reads
  **"Capsules per pack"**, "Tablets per pack", etc., taking its noun from the chosen
  Unit Type, with the placeholder matching (`e.g. 30 Capsule per box`). Measures
  (mL, mg, g, kg, IU, cc) and words already ending in *s* are never pluralised.
- **Record impact:** 🟢 None (label only).
- **Data dependency:** None.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** this field is what the margin readout uses to convert cost→sale
  when the two are priced per different units, so the clearer label directly reduces
  the chance of a wrong margin.

### ui: Bill · Invoice · Receipt as three tabs inside Bill & Invoice  —  2026-07-25
- **What changed:** The Bill & Invoice tab now holds **three inner tabs — Bill,
  Invoice, Receipt** (Bill first and default). The bill panel used to sit stacked
  above the Invoice/Receipt strip, which made the tab scroll long and hid the
  invoice below the fold.
- **Record impact:** 🟢 None (layout only).
- **Data dependency:** None.
- **Rollback:** revert commit and rebuild.

### feat: Generate Invoice from the bill (Revenue Cycle P2)  —  2026-07-25
- **What changed:** The **Bills** queue gains an **Invoice** action on every APPROVED
  bill (hidden on any other status, so the invalid call never happens), and the
  visit's Bill panel gains a **Generate invoice** button plus an invoice strip
  showing number, total, collected and outstanding once one exists.
- **Record impact:** 🟢 None directly — generating writes an invoice row and flips the
  bill to INVOICED server-side.
- **Data dependency:** **Requires migration 101** and the `/invoices` +
  `/visits/:id/invoice` endpoints. Ship the backend first.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** the invoice is not editable by design. "Outstanding" is derived
  from what was collected **on the visit**, not allocated per invoice — exact
  per-invoice allocation arrives with settlements in P3.

### flow: Bill Review at End Encounter + Bills queue (Revenue Cycle P1)  —  2026-07-25
- **What changed:** The visit's `Records & Billing` tab splits in two: **Records &
  Reports** (medical report, grooming, boarding, meds & consumables) and **Bill &
  Invoice** (the bill, invoice, receipt). Grooming and Boarding tabs now always
  appear — a visit without that work shows **"No results"** instead of the tab
  vanishing. The inner tab resets when you switch, so you never land on a tab the
  new strip doesn't offer.
  - New **`BillPanel`** (replaces `EstimatePanel`): every line the encounter
    produced, with editable qty and unit price, delete, **Add item**, Approve, and
    Reopen. *Add item searches the service catalog* — pick a service and it fills
    the name/price, or type anything the catalog doesn't have and it lands as an
    **Other** line, so a forgotten charge is never blocked by the catalog.
  - **Approve locks the clinical record** (payment no longer does); Reopen unlocks.
  - New **Bills** page under Billable Items — the reception worklist.
- **Record impact:** 🟡 Medium — approving writes the lock state; backfill creates a
  bill per historic visit.
- **Data dependency:** **Requires migration 100** and the `/visits/:id/bill` +
  `/bills` endpoints. Ship the backend first — the panel 404s otherwise.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** the bill is raised lazily the first time the Bill tab is opened,
  not on every visit creation — so a visit nobody opened the bill on still has none,
  and falls back to the legacy payment-based lock.

### feat: live profit margin on the inventory item form  —  2026-07-25
- **What changed:** The add/edit item form's **Levels & Pricing** section now shows what
  the clinic actually makes, live as cost/sale are typed: profit per sale unit, markup
  % (on cost), margin % (of sale), and the profit on the quantity being added. Turns
  red and reads "Selling at a loss" when sale < cost.
  - **Handles mismatched units.** Cost and sale can be priced per *different* units
    (buy per bottle, sell per mL), where subtracting them is meaningless. When
    **units per pack** is set it converts (cost ÷ pack = cost per sale unit) and shows
    the working; when it isn't, it says which two units disagree and what to fill in,
    instead of printing a confidently wrong number.
  - Notes that the figure excludes the Service Charges below, since those are added on
    top at billing time.
- **Record impact:** 🟢 None (derived display; no new fields, no writes).
- **Data dependency:** None — `costPrice`, `price`, `costUnit`, `sellUnit`, `packSize`
  and `quantity` are all already on the form.
- **Rollback:** revert commit and rebuild.

### feat: delete a mistaken payment from the Payments tab  —  2026-07-25
- **What changed:** The client Payments tab gains a **Delete** (🗑) action beside Void
  on each settled payment, shown only to owner/manager/admin — mirroring the server's
  role gate so the button never appears to someone who'd get a 403. The confirm
  prompt states plainly that Void is the right tool for a real reversal and Delete is
  for a mistaken entry, and asks for a reason. Void's tooltip now says it "keeps the
  history" so the two are distinguishable at a glance.
- **Record impact:** 🔴 High — triggers irreversible server-side deletion of the
  payment, its receipt and its settlement links, and reopens every covered invoice.
- **Data dependency:** `DELETE /transactions/:id` (same-day backend change). The
  reason travels as a query param because the shared `del()` helper sends no body.
- **Rollback:** revert commit and rebuild.

### ui: Patients & Clients moved directly under Dashboard  —  2026-07-25
- **What changed:** Sidebar order for the Clinic section is now Dashboard → **Patients
  & Clients** → Reminders → Appointments → Visits → Emergency → Inpatient → … (it was
  sixth, below Emergency). Order only; no view ids, permissions or deep links changed.
- **Record impact:** 🟢 None (navigation order).
- **Data dependency:** None.
- **Rollback:** revert commit and rebuild.

### ui: de-duplicate the New Visit scheduling column  —  2026-07-25
- **What changed:** Three copies of the same information removed from the booking
  screen. (1) The selected date + time moved into the **Date & Time** card header,
  centred, replacing the "Selected Visit Time" card that sat under the picker saying
  the same thing. (2) The chosen time no longer echoes on the Time Slot row — the
  selected slot is already highlighted in the grid. (3) The lead vet was rendered
  **three times** in the right column (the picker, a confirmation card under it, and
  again in Team); the confirmation card is gone — the select shows name + role and
  Team carries the LEAD badge.
- **Record impact:** 🟢 None (presentation only).
- **Data dependency:** None.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** `DateTimePicker` no longer renders its own selection summary, so
  any other caller relying on it must show the selection in its own layout. Only
  NewVisitView uses it today.

### feat: create a service (with inventory attached) from both catalog surfaces  —  2026-07-25
- **What changed:** New shared `AddServiceModal` — name, category, description, default
  price, **plus attaching medicine/consumables at creation** (the same auto-bill &
  stock-deduct attachment the catalog row offers, with a live "bills at" total). The
  Billable Items → **Services** catalog page had no way to create a service at all; it
  now has an **Add Service** button beside Reload, and gained a **Service Bundles**
  section so category / service / bundle can all be created from one page. Clinic
  Settings → Categories & Services now opens the same shared modal instead of its own
  inline one, so both surfaces behave identically.
- **Record impact:** 🟢 None (creates a new service row; attachments write a per-clinic
  service override).
- **Data dependency:** None — `POST /services` and the override endpoint already exist.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** attachments are saved as a **second** call after the service is
  created (they live on the per-clinic override). If that call fails the service still
  exists — the modal says so and points at the catalog row rather than pretending the
  whole create failed.

### feat: client Payments tab — invoices, payments, receipts + multi-invoice collect  —  2026-07-25
- **What changed:** The client profile's Transactions tab is now **Payments** (id kept
  as `transactions` so existing deep links still land), rendering a new
  `ClientPaymentsTab` with three sub-views: **Invoices** (every visit bill, with paid /
  unpaid / not-finalized state), **Payments**, and **Receipts**. Tick several
  outstanding invoices → *Collect as one payment* settles them all with a single
  transaction and receipt; a payment covering more than one invoice is badged, and
  voiding it reopens every invoice it covered.
- **Record impact:** 🟡 Medium — collecting marks several visits paid at once; voiding
  reverts them to unpaid.
- **Data dependency:** **Requires migration 097** plus `GET /clients/:id/billing` and
  `POST /clients/:id/collect`. Ship the backend first — the tab 404s otherwise.
- **Rollback:** revert commit and rebuild.

### feat: per-line edit/delete on an applied procedure recipe  —  2026-07-25
- **What changed:** `AppliedProcedurePanel` generated product lines are now editable
  pre-settle: quantity input (blur/Enter to save), a Billed/Free toggle, and a delete
  button per line. Previously the expanded lines were read-only, so a recipe quoting
  2 sutures when 3 were used meant un-applying the whole procedure and rebuilding it
  by hand. Also: the visit's **Add Services** drawer and the Transfer/Add-encounter
  action now send `serviceId`, so recipe auto-apply matches on the trigger service ID
  instead of falling back to comparing service names (which breaks on any rename).
  `ApptTask.serviceId` added to the type.
- **Record impact:** 🟡 Medium — editing a line rewrites the consumable, its bill line
  and the visit total, and returns/takes stock for already-deducted lines. Only lines
  the user actively edits change.
- **Data dependency:** `PATCH /consumables/:id` must accept `quantity` (same-day
  backend change). Without it the quantity edit silently no-ops — billable toggle and
  delete work on the old backend.
- **Rollback:** revert commit and rebuild.

### flow: pay-first estimate panel on the visit  —  2026-07-25
- **What changed:** New `EstimatePanel` in the visit's **Records & Billing** tab.
  Build a quote from the visit's current services + reserved consumables, edit the
  lines, issue it to the client, then Collect — which opens the same Settle Bill
  modal used everywhere else. Once collected, the panel states plainly that the
  clinical record is **still open** and locks at finalize; after finalize it shows
  the reconciliation (quoted vs actual vs collected) and whether the client owes a
  balance or is owed a credit. `Visit.prepaid` added to the type and to BOTH
  appointment mappers (`DataContext` + `App.tsx`) — a field missing from the mapper
  is silently dropped.
- **Record impact:** 🟢 None directly; issuing/collecting writes estimate rows and
  flips `appointments.prepaid` via the backend.
- **Data dependency:** **Requires migration 096** (`visit_estimates`,
  `visit_estimate_items`, `appointments.prepaid`) and the `/visits/:id/estimate`
  endpoints. Ship the backend first — the panel 404s otherwise.
- **Rollback:** revert commit and rebuild.
- ⚠️ **Watch out:** the panel is the only surface that explains the decoupling
  ("paid, record still open"). If it's hidden on a visit, staff have no other
  in-app cue for why a paid visit is still editable.

### flow: follow-up visits open on the previous visit's plan  —  2026-07-25
- **What changed:** New wizard step `priorPlan` ("Previous Visit — Plan & Outcome"),
  now the FIRST step of the `followUp` entry point (before `reviewHistory`, which
  keeps capturing progress/compliance). It reads the PARENT visit's workflow blob
  (`GET /visits/:parentId/workflow` via `visit.parentAppointmentId`) and shows what
  the last visit ended with — outcome at consultation/close, outcome notes, diagnosis,
  treatment plan, staged reminders and requested home monitoring — then lets the vet
  tick off which carried-over care-plan items today closes out, and record why the
  patient is back. Closes the loop the originating wizard's last step opens.
- **Record impact:** 🟢 None (reads an existing record; writes only into this visit's
  own wizard blob).
- **Data dependency:** None — `consultation_records` and `visits.parent_appointment_id`
  already exist. Graceful fallback: an unlinked follow-up, or a parent whose follow-up
  step was left empty, renders an explanatory empty state and the editable fields.
- **Rollback:** revert commit and rebuild.

### feat: vaccination next-due date + follow-up scheduling  —  2026-07-25
- **What changed:** Each row in the visit's **Vaccination panel** gains a *Next dose
  due* date and a "Book the appointment too" tick; the standalone Vaccination record
  page gets the same field and prints the date on the certificate. Setting the date on
  a given dose schedules the owner's follow-up reminder server-side (and the booking
  when ticked); on a not-yet-given dose the panel says so and the reminder fires when
  it's marked Given.
- **Record impact:** 🟢 None on existing rows (writes a new optional column on records
  the user actively edits; creates new reminder/booking rows).
- **Data dependency:** **Requires migration 095** (`vaccination_records.next_due_at`)
  plus the `nextDueAt`/`bookFollowUp` handling in `POST`/`PUT /vaccinations`. Ship the
  backend first — the field reads as `null` and saves would drop it otherwise.
- **Rollback:** revert commit and rebuild.

### feat: clinic quick-add supplier in Supplier Hub  —  2026-07-25
- **What changed:** Non-admin clinic users now get an **Add Supplier** button in the
  Supplier Hub that opens a lightweight modal (name + phone/email, optional category)
  and posts to `POST /suppliers/quick-add`. Lets clinics onboard suppliers they buy
  from so they can raise POs immediately (PO custom items already allow ordering items
  not yet in the supplier's catalogue). Admins keep the full New Supplier modal.
- **Record impact:** 🟢 None (creates a new supplier row).
- **Data dependency:** backend `POST /suppliers/quick-add`.
- **Rollback:** revert commit.

### feat: per-service workflow scope in the catalog  —  2026-07-25
- **What changed:** In the Services catalog (`ClinicCatalogTab`, via the 📦 panel),
  each service now has a **"Shows in workflows"** chip picker — tag the workflow areas
  (categories) it should appear in, or leave empty for **General** (everywhere). The
  workflow service picker (`AddCategoryService`) now surfaces a service when its own
  category OR its `workflowScope` matches the step. Fixes "diagnostics list shows
  irrelevant services." Status on/off toggle already existed (per-clinic `enabled`).
- **Record impact:** 🟢 None (UI; writes the new optional override field).
- **Data dependency:** backend `clinic_service_overrides.workflow_scope` column.
- **Rollback:** revert commit.

### ui: Plans page Clinic/Supplier tabs · mobile visit tweaks  —  2026-07-25
- **What changed:** (1) Admin **Plans** page (`SubPackagesAdminPage`) now has a
  **Clinic Plans / Supplier Plans** tab strip; the supplier editor renders embedded
  under the Suppliers tab (via `SupplierPackagesAdminPage embedded`). Removed the
  separate "Supplier Plans" sidebar item (the `supplier-plans` route still works as a
  deep link). (2) New Visit (`NewVisitView`): encounter-type buttons are a 3-col grid
  that fits on mobile (was full-width stacked); client **search bar** made the primary
  element — seafoam tint, bold border, suffix search icon — and **New Client** toned to
  an outlined secondary so search dominates. **Deworming** removed from the vet-visit
  Visit-type chips (filtered from the row; the `VisitType` enum + deworming module are
  untouched).
- **Record impact:** 🟢 None (UI only).
- **Data dependency:** None.
- **Rollback:** revert commit.

### feat: PO sell price + supplier product edit fix  —  2026-07-24
- **What changed:** (1) Purchase-order form (`PurchaseOrderFormView`) — each line now
  has **Buy Price + Sell Price** with a live per-item cost/sale/profit (margin %)
  readout (adopts the stock-item form pattern). `sellPrice` is sent on create + update;
  catalog adds pre-fill a suggested sell = cost×1.3. On receive, the backend uses this
  as the inventory item's sell price. (2) **Fix:** supplier product edit/view bounced
  back to the list because `SupplierProductFormPage` read `res.data.product` but
  `GET /supplier-products/:id` returns the product directly in `data`; now reads
  `data.product ?? data`, and the whole product card is clickable to open.
- **Record impact:** 🟢 None (writes a new optional field on records the user edits).
- **Data dependency:** backend `PurchaseOrderItem.sellPrice` column (`sell_price`) —
  see backend changelog; without it, `sellPrice` is ignored server-side.
- **Rollback:** revert commit.

### feat: supplier plans admin editor + supplier dashboard ops + add-product one-card UI  —  2026-07-24
- **What changed:** (1) New admin **Supplier Plans** page (`SupplierPackagesAdminPage`,
  under Billing & Plans) — CRUD for the plans suppliers see on billing, via
  `/supplier-subscription-packages`. (2) Supplier dashboard gained onboarding checklist,
  plan + listing-quota tile, "Orders to fulfil", "Low/out-of-stock", and Best Sellers
  (own-supplier view only). (3) Add-Product form consolidated 4 cards → 1 card with
  dividers; inventory cards redesigned compact; added `mg` + medical units.
- **Record impact:** 🟢 None (new admin page over an existing table; UI only elsewhere).
- **Data dependency:** `supplier_subscription_packages` table (already live). Listing
  limit is parsed from plan feature text ("Up to N product listings") — no numeric column.
- **Rollback:** revert commit.

### page: legal pages (Terms / Privacy / Security) + wired-up marketing footer  —  2026-07-24
- **What changed:** New `LegalPage` component renders **Terms & Conditions**,
  **Privacy Policy**, and **Security** pages (drafted standard SaaS copy tailored to
  VetHubCore) as pre-auth `authView` screens, mirroring `PricingPage`. Deep-linkable
  via new `/terms`, `/privacy`, `/security` routes in `Router.tsx`. The landing-page
  **footer no longer has any dead `href="#"` links**: Platform links anchor to
  `#modules`, Marketplace → `#partners`/supplier-signup/pricing, Company → About
  (`#modules`), Careers (mailto), Contact (opens the demo/contact lead form), and
  Privacy/Terms/Security → the new legal pages. Added `onContact`/`onLegal` props to
  `LandingPage`. ⚠️ Legal copy is a working baseline, not a substitute for legal review.
- **Record impact:** 🟢 None (static marketing/legal UI only).
- **Data dependency:** None.
- **Rollback:** revert commit.

### fix(emergency): journey logs escalation · triage tab persists after discharge · fixed action footer  —  2026-07-24
- **What changed:** (1) **Escalate to Emergency** now writes a journey event (local
  wizard timeline + persisted `visit_events` via `addEvent`) — previously it flipped
  the visit type silently and nothing appeared on the patient journey. (2) The
  **Emergency Triage tab now persists after discharge**: the "Triage · closed"
  read-only tab was gated on an 'emergency'-category task existing, but consumables
  log under 'Consumables', so the trace was usually absent and the tab vanished —
  forcing a re-escalation to reach existing data. It now keys off the kept triage
  **record** itself. (3) The **Save Triage / Stabilized→Discharge** buttons are now
  a **fixed bottom footer** (like the consultation wizard), sidebar-offset, hidden
  on the read-only closed view.
- **Record impact:** 🟢 None (UI + one extra journey event on escalate).
- **Data dependency:** None.
- **Rollback:** revert commit.

### page: "Contact us for a demo" mode + admin public-signups toggle  —  2026-07-24
- **What changed:** New `PublicConfigProvider` reads `GET /public/config` once on load.
  When `signupsEnabled` is false, every "Create account" / "Start demo" CTA (plus the
  login "Sign up" link and a direct `/signup` link) opens a **Contact us for a demo**
  modal (name · clinic · email · phone · message → `POST /public/request-demo`) instead
  of the signup wizard; login stays enabled. Admin gets a **Public signups** switch at
  the top of Platform Settings. Safe default: signups ON if the config fetch fails.
  (Also ships the warm parallax landing-section backgrounds.)
- **Record impact:** 🟢 None (UI + a public lead form; the FE writes no records).
- **Data dependency:** backend `signups_enabled` column + `GET /public/config` +
  `POST /public/request-demo` (this batch's backend release) must be live.
- **Rollback:** revert commit.

### page: staff form — lock Clinic Owner role + accurate Page Access list  —  2026-07-24
- **What changed:** Editing a **Clinic Owner** now shows a locked notice instead of
  the role picker — ownership can't be re-picked here (admin clinic-transfer only),
  and `CLINIC_OWNER` is no longer a selectable chip for anyone. **Page Access** now
  lists only the sections the app actually gates (audited against `canAccess`):
  Dashboard, Finance, **Partners** (was mislabeled "Referrals"), Clinic Management,
  Suppliers. The dead **Inventory** and **Purchase Orders** toggles were removed —
  those pages are open to every clinic user, so the switches did nothing. Role
  page-access presets updated to match.
- **Record impact:** 🟢 None (UI + which coarse tokens are offered).
- **Data dependency:** None.
- **Rollback:** revert commit.

### page: Emergency Protocol Billables — show attached-consumable amounts + Bills-at total  —  2026-07-24
- **What changed:** Each attached-consumable chip now shows its amount (qty × the
  product's sell price), and each intervention shows a "Consumables … · Bills at …"
  total (fee + consumables). Previously the chips showed only name/qty/unit with no
  money, so the product amounts weren't tallied. Amount = the same price the triage
  auto-log bills at. (A KES 0 amount means that product has no sell price set under
  Products.)
- **Record impact:** 🟢 None (display only).
- **Data dependency:** None.
- **Rollback:** revert commit.

### page: Service Catalog — attach medicine/consumables to a service (📦)  —  2026-07-24
- **What changed:** Each row in the Service Catalog (Clinic Settings → Categories
  & Services / Billable Items → Services) gets a **box button** that opens an
  inline inventory search (mirrors the Emergency-Billables pattern). Add products
  as chips with an editable qty + unit; the row then shows **"Service + products
  = Bills at"** and the **owner product margin** — i.e. the price updates as
  quantities are added. Saved per-row via `upsertOverride({ products })`. When
  the service is later added to a visit, the attached products travel with it,
  tally into the line, deduct stock at settle, and land in the patient's medical
  report.
- **Record impact:** 🟢 None (UI; products stored per-clinic on the service
  override).
- **Data dependency:** backend migration **094** (`clinic_service_overrides.products`
  JSONB) + the `addTaskToAppointment` auto-attach + `generateFromAppointment`
  medical-record wiring must be live.
- **Rollback:** revert commit.

### page: staff form consolidated + expanded roles/permissions; product Add-Stock redesign  —  2026-07-23
- **What changed (staff):** The staff registration/edit view is now a **single
  card** (identity · contact · assignment · access · certifications) instead of
  four stacked cards. The role picker is expanded into grouped chips covering the
  ten new operational roles (Vet Nurse, Front Office, Receptionist, Cashier,
  Pharmacy, Lab Tech, Groomer, Kennel, Driver, Accountant) plus Manager/Vet/
  Viewer. Owners can set **Page Access** (coarse `VIEW_*`) and **Permissions**
  (granular, role defaults locked on) inline via grid-4 compact chips — picking a
  role reseeds a sensible page preset. Directory filter tabs + all role badges
  now use a shared `constants/roles.ts` catalog (labels + colours). StaffProfile
  permissions tab tightened to grid-4 chips.
- **What changed (products):** Add-Stock main category is a **Medicine /
  Consumables** toggle; subcategories are added via dropdown-or-type with an
  unlimited, **drag-to-reorder** chip list. The confusing Form/Units-pack fields
  are simplified (form auto-derives from unit type; units-per-pack is optional);
  the unit list is reordered with **mL in slot 2**; cost and sale prices each get
  their own unit selector. New **service-charge** checkboxes (service /
  administration / injection [KES + mL per shot, default 300/10mL] / prescription)
  reveal amount fields. The summary aside shows a **live P&L** (buy cost, sale
  value, profit/loss, margin %) on the quantity being added.
- **Record impact:** 🟢 None (UI; new fields are optional).
- **Data dependency:** backend migration **092** (`user_role` values) + **093**
  (`inventory_items.metadata` JSONB) must be live. Product metadata is sent on
  create/update; staff role writes require the new enum values on the DB.
- **Rollback:** revert commit.

### page: management Billing tabs = the full billing pages; procedure picker fixes  —  2026-07-21
- **What changed:** Clinic Settings' "Treasury" tab is renamed **Billing** and
  now embeds the full Billing & Subscription page (pending-payment banner,
  active-plan card, plan usage, change plan) instead of its own reduced plan
  cards — one page, two entry points. Supplier management's "Subscription"
  tab likewise becomes **Billing** and renders the full SupplierBillingView
  (side card removed). Procedure editor: component pickers are now browsable
  (focusing the search lists the first matches; LAB/IMAGING pre-filter by
  category) and inventory force-loads on open, so pickers are never empty
  when Stock Manager wasn't visited first.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert commit.

### flow: Billable Items taxonomy rolled out to all clinics  —  2026-07-21
- **What changed:** the `prod_test` gate on the M4 sidebar taxonomy is
  removed — every clinic now sees BILLABLE ITEMS (Products / Services /
  Procedures / Packages) + Suppliers & Orders instead of the classic
  Inventory & Suppliers group. View ids and deep links unchanged.
- **Record impact:** 🟢 None — presentation only.
- **Data dependency:** None.
- **Rollback:** restore the prodTest condition in Sidebar.tsx SectionBlock.

### page: Billable Items sidebar taxonomy + sectioned inventory form (M4)  —  2026-07-21
- **What changed:** clinics flagged `prod_test` see the classic Inventory &
  Suppliers group replaced by **BILLABLE ITEMS** (Products = Stock Manager ·
  Services = catalog page · Procedures · Packages = Vaccine Packages +
  Service Bundles under tabs) plus a **Suppliers & Orders** rump (Purchase
  Orders, Supplier Hub). All internal view ids unchanged; old deep links
  (`vaccine-packages`, `service-bundles`) keep working; non-prod_test clinics
  see no change. New views: `PackagesView` (tab wrapper), `ServicesCatalogPage`
  (reuses ClinicCatalogTab). The Add/Edit inventory item form gains numbered
  section headers (1 Basic Information · 2 Clinical & Regulatory · 3 Stock &
  Batch · 4 Levels & Pricing) and, when editing, a read-only **"Used in N
  procedure recipes"** chip list.
- **Record impact:** 🟢 None.
- **Data dependency:** None (`clinics.prod_test` exists since migration 054).
- **Rollback:** revert commit.
- ⚠️ **Watch out:** the taxonomy is gated per clinic — flip `prod_test` on a
  pilot clinic from the admin panel to see it.

### page: supplier Add/Edit Product restyled into sections + listing preview  —  2026-07-21
- **What changed:** the flat supplier product form becomes numbered section
  cards (1 Basic Information · 2 Pricing w/ live margin % · 3 Stock & Ordering
  · 4 Provenance & Details) with a sticky **Listing preview** rail showing the
  product exactly as clinics will see it (image, name, category ·
  manufacturer · country, buy/sell, stock, availability chip). Breadcrumb now
  reads "Add Product" instead of the raw SUPPLIER-PRODUCT-NEW slug (plus
  proper labels for the other unmapped views).
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert commit.

### flow: applied-procedure panel on visit + surgery pages (M3)  —  2026-07-21
- **What changed:** new shared `AppliedProcedurePanel` renders each procedure
  recipe applied to a visit as a stage checklist (✓ when a stage's lines are
  complete, expandable to the generated bill lines w/ batch chips), amber
  skipped-item warnings, a violet "Recommended — tick what was performed" row
  that materializes optional diagnostics, a weight/flags **Re-evaluate**
  re-quote, un-apply (pre-settle), and a manual "Apply a procedure recipe…"
  selector. Mounted on `SurgeryRecordPage` (scoped to the record's service)
  and the visit page's Categories & Services tab (all applications).
  All service-add paths now send `serviceId` (AddCategoryService, boarding/
  inpatient grooming pickers, Book & Start staged services) so recipe
  auto-apply matches by id instead of the name fallback.
- **Record impact:** 🟢 None.
- **Data dependency:** backend M1 (migration 084, deployed) + the
  `serviceId`-in-applications payload shipped with this wave's backend.
- **Rollback:** revert commit.

### component: supplier product provenance + inventory mockup parity  —  2026-07-21
- **What changed:** supplier Add/Edit Product gains Manufacturer, Country of
  Origin and a product image upload (R2, ≤2MB); supplier product cards show the
  image + manufacturer · country line. Clinic Add/Edit Inventory Item gains
  Country of Origin, Storage Conditions (select) and a Prescription Only toggle
  — matching the design mockups. Provenance flows clinic-side automatically
  when receiving a PO.
- **Record impact:** 🟢 None.
- **Data dependency:** Requires backend migration 085. Graceful fallback —
  fields render blank until it ships.
- **Rollback:** revert commit.

### page: Procedures — recipe builder UI (M2 of Billable Items wave)  —  2026-07-21
- **What changed:** new sidebar item **Procedures** (Inventory & Suppliers
  group) with two views: `ProceduresView` (recipe cards: component counts by
  type, rules badge, trigger service, est. total, activate/deactivate,
  "Start from Spay example" seeding) and `ProcedureEditorPage` — 5 tabs
  matching the design mockups (Details w/ trigger-service picker · Components
  w/ type-filtered rows, service/inventory/fee pickers, qty basis
  fixed/per-kg/manual, billable / deducts-stock / recommended toggles, stage
  assignment · Rules & Pricing w/ condition+effect editor and an
  example-patient quote tester hitting `/preview` · Protocol Workflow w/ stage
  editor + vertical checklist preview · Summary) plus a sticky Cost & Price
  rail. New `procedureTemplatesAPI` module wraps `/procedure-templates`.
- **Record impact:** 🟢 None — recipes only affect visits when applied.
- **Data dependency:** Requires backend migration 084 (deployed 2026-07-21).
- **Rollback:** revert commit; templates already created remain in the DB.

### component: inventory product image + manufacturer, batch backtrace on usage lines  —  2026-07-21
- **What changed:** Add/Edit inventory item gains a product image upload
  (R2 presigned PUT via `uploadsAPI`, ≤2MB, thumbnail + remove) and a
  Manufacturer field; stock cards show the thumbnail + manufacturer.
  Everywhere a product usage renders — ConsumablePicker lines (surgery/
  inpatient/boarding/grooming/visit service cards) and the visit Medications
  tab — the line now shows an amber **Batch NNN** chip plus supplier and
  manufacturer, so any administered item backtraces batch → supplier →
  manufacturer.
- **Record impact:** 🟢 None.
- **Data dependency:** Requires backend migration 084 (`manufacturer`/
  `image_url` columns + enriched consumables list payload). Graceful fallback
  — fields render blank until the backend ships.
- **Rollback:** revert commit.

### flow: landing page no longer bounces to /login on stale tokens  —  2026-07-20
- **What changed:** visiting `/` with expired tokens left over from an old
  session no longer redirects to `/login` after ~1.5s. The 401 interceptor's
  public-path list now includes `/` (the marketing landing page), so a failed
  background session-restore just clears the dead token and stays on landing.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert commit.

### component: lab/imaging lock chip moves into the banner  —  2026-07-19
- **What changed:** the "🔒 Bill settled — locked" chip on Lab and Imaging
  record pages moves from the Markers/Images section header into the top
  banner next to the status chip (matching the boarding/inpatient/surgery
  banners), with the "💰 Billed — awaiting payment" variant when finalized
  but unpaid.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert commit.

### component: inpatient/boarding/surgery pages match Lab chrome  —  2026-07-19
- (follow-up) On mobile the banner chips (Checked out / Discharged /
  Billed / Bill settled) wrap BELOW the patient info inside the same card
  instead of squeezing the name column; desktop keeps them top-right.
- **What changed:** the Inpatient chart, Boarding stay and Surgery record
  pages swap the boxy square back button for the Lab/Imaging-style minimal
  back link ("← Inpatient" etc.), and their banners now show the linked
  visit's billing state — "💰 Billed — awaiting payment" once finalized,
  "🔒 Bill settled — locked" once paid — like the Lab page's lock chip.
- **Record impact:** 🟢 None.
- **Data dependency:** None (billing.status already in payloads).
- **Rollback:** revert commit.

### component: wizard footer floats at screen bottom on mobile  —  2026-07-19
- **What changed:** the clinical wizard's footer nav (back step · Reset draft ·
  Complete & next / Complete workflow) floats FIXED at the viewport bottom on
  every screen size. Sticky was inert on desktop (ancestor overflow), so the
  bar is pinned with measured left/width matching the wizard card's column
  (ResizeObserver keeps it aligned on sidebar collapse/resize); mobile spans
  edge-to-edge. A spacer keeps the last step content clear.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert commit.

### fix: service-card ⋯ menu clipped + bottom Add-service removed  —  2026-07-19
- **What changed:** the service card's ⋯ options menu now renders through a
  portal (fixed-position, anchored to the button) — the Services container's
  overflow-hidden was clipping "Delete service". The dashed bottom "Add
  service" row is removed (the header Add Service button remains).
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert commit.

### component: vaccination page shows package origin per record  —  2026-07-19
- **What changed:** package-expanded vaccination records (backend change of
  same date) show "📦 <package> package" on the record card, a 📦 marker on
  the sibling tab, and "Part of the <package> package" on the certificate.
- **Record impact:** 🟢 None.
- **Data dependency:** Backend migration 082.
- **Rollback:** revert commit.

### component: register-visit vaccine chips slimmed  —  2026-07-19
- **What changed:** vaccine + package choice chips on Register Visit are
  smaller (px-2.5/py-1.5, text-[10px], gap-1.5, thin border) so they pack
  several per row instead of sprawling one-to-a-line. Packages and single
  vaccines now share ONE wrap flow — 📦 package chips lead, 💉 vaccines
  continue in the same rows (package chip compacted to a single line).
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert commit.

### feature: diagnostics-only visit workflow, portal Reminders/Appointments/Visits + Invoices/Receipts  —  2026-07-19
- **What changed:** (1) Visits auto-created by "New lab/imaging" (all tasks in
  Laboratory/Imaging) skip the clinical wizard — tabs are just Categories &
  Services + Records & Billing, with a "🔬 Diagnostics visit" chip that turns
  "📥 External diagnostics" when any linked record is external. (2) Portal
  page renamed "Appointments & Visits" with THREE tabs — Reminders (from the
  clinic, per pet) · Appointments (the only thing a client creates; requests
  awaiting clinic confirmation) · Visits (clinic-run) — booking lands on the
  Appointments tab. (3) Portal Invoices page gains Invoices | Receipts tabs:
  finalized unpaid visits show payable "Due now", not-started/in-progress
  visits show an "Awaiting charges" chip, paid ones move to Receipts.
- **Record impact:** 🟢 None.
- **Data dependency:** Backend getMyInvoices change of the same date.
- **Rollback:** revert commit.

### fix: returning users bounced to /login (broken token refresh)  —  2026-07-19
- **What changed:** two stacked bugs made every return visit after access-token
  expiry land on /login: `authAPI.refreshToken()` sent NO body while the
  backend requires `{ refreshToken }` (refresh always 400'd), and nothing
  attempted a refresh on 401 anyway — the interceptor cleared the session and
  hard-redirected immediately. Now: the refresh call sends the stored refresh
  token, and the response interceptor does a SINGLE-FLIGHT refresh + one retry
  of the failed request before ever treating the session as expired. A failing
  refresh call itself never toasts/redirects (its awaiting callers handle it).
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert commit.

### fix: WhatsApp link preview image  —  2026-07-19
- **What changed:** `og-image` recompressed 309KB PNG → 95KB JPEG
  (`og-image.jpg?v=3`) — WhatsApp silently drops preview images over ~300KB.
  All og:/twitter: image tags updated. NOTE: WhatsApp caches previews per URL
  on its servers; test with a query-string variant (e.g. `/?wa=1`) or wait for
  their cache to expire.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert commit.

### component: service card mobile reflow  —  2026-07-19
- **What changed:** service cards on visits: the service name now owns line 1
  (checkbox + full-width name); the assignee select + amount move to line 2 —
  no more squeezing on mobile. The Images chip moved into the ⋯ options menu
  (with its count badge; Share/Delete stay below it, hidden once the visit
  completes while Images stays viewable). Card + container x-padding trimmed
  slightly on mobile.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert commit.

### component: Grooming + Boarding clinic specialties for partner service scoping  —  2026-07-19
- **What changed:** `CLINIC_SPECIALTIES` gains **Grooming** and **Boarding**
  (In-patient already existed) — named exactly like the service categories so
  negotiated handshake prices match `task.category` on outsourcing. Flows
  automatically to: Clinic Management → Clinical Specialties chips (clinics
  declare them), Create Partnership filter + service permissions, the
  partnership edit modal, handshake Services/negotiated pricing (OPEN access
  includes them), and the per-service "Share to partner" matching.
- **Record impact:** 🟢 None — `clinics.specialties` is a free string array;
  backend already passes any values through.
- **Data dependency:** None.
- **Rollback:** revert commit.

### component: partners mobile UI, no duplicate pairings, mobile escalation menu  —  2026-07-19
- **What changed:** (1) Handshake detail "Partnership Flow" stacks vertically
  on mobile (arrow rotates down) so requester/receiver names no longer truncate
  to one letter; details heading scaled down. (2) Create Partnership: a clinic
  you already have a PENDING/ACCEPTED handshake with (either direction) shows
  a "Partnered/Pending · view" badge and selecting it OPENS the existing
  partnership instead of creating a duplicate. (3) Visit wizard on mobile:
  "🏥 Hospitalize / In-Patient" + "Escalate to Emergency" collapse into a
  dropdown behind a red Siren icon button (desktop keeps full buttons).
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert commit.

### feature: live notifications over SSE (clinic app + portal)  —  2026-07-18
- **What changed:** new `services/eventStream.ts` opens an EventSource to the
  backend's SSE stream (`/stream` for staff via DataContext, `/portal/me/stream`
  for the portal via ClientPortalContext). Staff: instant toasts for new portal
  messages + booking requests; events re-broadcast as `vethub:stream` window
  CustomEvents — the client chat thread refreshes live (poll kept as fallback)
  and the Appointments page refetches on new requests. Portal: new-message
  toast + thread refresh, and booking status changes (confirmed/rescheduled/
  cancelled) update the Visits list instantly.
- **Record impact:** 🟢 None.
- **Data dependency:** Backend SSE endpoints of the same date.
- **Rollback:** revert commit (polling still works).

### component: service card — ⋯ options menu, price top-right, abbreviated assignee; emergency header → triage  —  2026-07-18
- **What changed:** On visit service cards: Share-to-partner + Delete moved
  into a "⋯" options menu that sits as the LAST item on the Items/Notes/Images
  row; the price is now the card's top-right anchor; the assigned-staff select
  shows the surname with abbreviated other names ("J.K. Mwaura") when
  collapsed so it no longer collides with the price on mobile. The EMERGENCY
  services category header now jumps to the Emergency Triage tab
  ("Open triage") like module categories open their pages.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert commit.

### component: vaccination page — stock search, sibling tabs; emergency triage gate; struck-through discounts  —  2026-07-18
- **What changed:** (1) Vaccination record page: each record's editor gains a
  "Vaccine stock" search over the clinic inventory — picking an item deducts
  one dose (`POST /vaccinations/:id/apply-stock`) and fills the batch number;
  once deducted it shows a green "dose deducted · batch" chip. With 2+ vaccines
  on the visit (e.g. a package) a tab strip switches between them (lab-page
  pattern). (2) Emergency visits: "🚨 Emergency Triage" is the FIRST workflow
  tab (and the landing tab); the Clinical Workflow is blurred behind an
  overlay ("Go to Emergency Triage") until the patient is stabilized —
  stabilized state rehydrates on reopen. (3) Billing: when a discount applies,
  the discounted amount leads and the original total shows struck through
  (invoice tab + settle modal).
- **Record impact:** 🟢 None.
- **Data dependency:** Backend migration 081 (auto via db push).
- **Rollback:** revert commit.

### portal: booking requests shown as "awaiting clinic confirmation"  —  2026-07-18
- **What changed:** portal "Book a visit" now files an appointment REQUEST the
  clinic confirms (backend change). The Visits list renders pending requests
  (REQUESTED/CONFIRMED/RESCHEDULED tones) as non-clickable rows with an
  "Awaiting clinic confirmation" hint; the dashboard next-visit card routes
  booking rows to the Visits list instead of a (nonexistent) visit detail.
- **Record impact:** 🟢 None.
- **Data dependency:** Backend commit of the same date.
- **Rollback:** revert commit.

### component: admin Top Clinics ranking → clinic detail  —  2026-07-18
- **What changed:** clinic names in the admin "Top clinics · by clients"
  ranking are clickable — straight into the AdminClinicDetailPage
  (Overview/Users/Branches/Partners), same as the clinic cards below.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### component: Appointments — Today chip + converted sink below  —  2026-07-18
- **What changed:** one-tap "Today" filter chip beside the date-range picker
  (tap again to clear), and the list now sorts actionable bookings
  (Requested/Confirmed/Rescheduled) first, CONVERTED below them, and
  Cancelled/No-show last — soonest scheduled first within each band.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### fix: date consistency across dashboard/appointments/reminders  —  2026-07-18
- **What changed:** (1) ClinicStatistics had its own `toISOString` range
  helper — the actual source of the 2-appts/2-reminders/3-visits phantom
  counts (range silently widened one day into the past); now `localYMD`.
  Same fix applied to Appointment-create default date/Now button, Pharmacy
  log range defaults, and FinalizeReminderGate. (2) Appointments (bookings)
  page gains a DATE-RANGE filter on scheduled date — so its list can be
  compared against the dashboard windows. (3) Booking from a reminder whose
  due date is date-only (00:00 UTC) now defaults to 09:00 local instead of
  the 03:00 EAT artifact.
- **Record impact:** 🟢 None — display/derivation only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### flow: Imaging mirrors the lab treatment + incoming shared work + dashboard count fix  —  2026-07-18
- **What changed:** (1) Imaging new-study form gets the page treatment
  (sky/cyan hero) + the EXTERNAL direction toggle (send-out = IN_PROGRESS,
  partner completes the shared study; results-received as before) + awaiting/
  done badges. (2) Lab + Imaging lists label records shared TO this clinic
  with a violet "📥 From {clinic}" badge — the receiving clinic works them in
  its own flow; Lab gains an "📥 Incoming" filter chip. (3) Dashboard
  statistics date range now uses LOCAL calendar dates (new `localYMD`) —
  toISOString shifted "Jul 18" to "Jul 17" (UTC), pulling in yesterday's
  snapshot and showing 3 visits where the list correctly showed 1.
- **Record impact:** 🟢 None.
- **Data dependency:** backend clinicName + imaging status (same deploy).
- **Rollback:** revert the commit and rebuild.

### page: New Lab record — page treatment + send-out vs received  —  2026-07-18
- **What changed:** the New-lab form gets the gate-page treatment (back link
  + emerald/teal hero mirroring the lab record page, card sections). EXTERNAL
  source gains a DIRECTION toggle: "📤 Sending out" (record starts ORDERED,
  shared with the picked partner clinic who fills the results into the same
  record — hint explains results appear in place; button says "Send to
  partner") vs "📥 Results received" (RESULTED at save, as before). List
  badges now distinguish: Internal · amber "Sent to X · awaiting" · indigo
  "External · X ✓" once results land.
- **Record impact:** 🟢 None — status was already supported server-side.
- **Data dependency:** None (partner share via existing recordSharingAPI).
- **Rollback:** revert the commit and rebuild.

### page: Inpatient admission → full in-app page (gate parity)  —  2026-07-18
- **What changed:** `AdmitInpatientModal` converted from a full-screen
  takeover into an in-theme, in-flow PAGE like the boarding/grooming gates:
  back link, red/rose gradient hero, white card sections on `.field-*`
  classes. Callers (InpatientView, VisitDetailView 🏥 escalation) render it
  in place via early return. Gate parity added: owner "(J.K. Surname)" on the
  patient chip, weight copy (<3 months, labelled), and the vaccine
  recommend-and-transfer escape with journey attribution + Vaccination tasks
  on client agreement.
- **Record impact:** 🟢 None — same admit call; extra tasks/events only on
  newly created admissions when staff use the recommend flow.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### component: green "P" avatar badge for active portal clients  —  2026-07-18
- **What changed:** clients with an ACTIVE portal account (logged in within
  30 days) show a small green "P" badge overlaying their avatar — on the
  Clients list rows and the client profile header.
- **Record impact:** 🟢 None.
- **Data dependency:** portalStatus on client payloads (already live).
- **Rollback:** revert the commit and rebuild.

### component: Broadcasts — portal-account audience options  —  2026-07-18
- **What changed:** audience picker gains "💻 With portal account" and
  "⚡ Active portal users (30 days)" — the live recipient count previews the
  narrowed audience before sending; opt-outs/unsubscribes stay excluded as
  always.
- **Record impact:** 🟢 None.
- **Data dependency:** backend portal audience (same deploy).
- **Rollback:** revert the commit and rebuild.

### component: stacked Risk & Credit filters (Clients) + stacked A–Z (Patients)  —  2026-07-18
- **What changed:** new stacked-card filter pattern (`stacked-filter-primary`/
  `stacked-filter-panel` in index.css): the primary filter bar lifts ~10px and
  the less-used filters slide out from UNDERNEATH it. Clients list gains a
  "Risk & credit filters" panel — With-outstanding-balance toggle, min
  amount-spent input, client-type chips (💀→👑) + Clear; filtering is local
  over the loaded list using the new `outstandingBalance` field (mapper
  updated). Patients list moves its A–Z alphabet row into the same stacked
  "More filters" panel.
- **Record impact:** 🟢 None.
- **Data dependency:** backend outstandingBalance on client list (same
  deploy); degrades to 0 (filter just matches nothing) before it.
- **Rollback:** revert the commit and rebuild.

### flow: Register Visit — vaccine chips + layout polish  —  2026-07-18
- **What changed:** (1) Vaccination visits stage vaccines via BIG toggle
  chips (name + price, ✓ when staged) instead of the "+ ADD SERVICE" dropdown;
  active vaccine PACKAGES appear as violet chips showing the item count and
  package price — one tap stages the package as a single line. (2) Encounter
  type buttons are ~50% wider (min-w 9rem, centered). (3) The auto timing
  pill sits far right and reads slightly faded (info, not input).
- **Record impact:** 🟢 None.
- **Data dependency:** None (packages via existing vaccine-packages API).
- **Rollback:** revert the commit and rebuild.

### flow: Register Visit refinements  —  2026-07-18
- **What changed:** (1) Visit-type picker trimmed to Vaccination /
  Consultation / Emergency / Follow-up (Routine Consultation + Routine Check
  commented out of VISIT_TYPES — enum values stay valid for legacy rows).
  (2) The "Working hours / After-hours · auto" timing chip is a status pill,
  no longer clickable — it's auto-detected from clinic hours. (3) Follow-up
  REQUIRES pairing with the older visit ("Follow-up to which visit?") —
  booking blocks with a toast otherwise. (4) "Book & Start Visit"/"Book only"
  collapsed into ONE button driven by a "Start visit immediately" switch,
  remembered per browser (localStorage vethub.bookStartNow.v1, default on).
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### flow: pet transfer (portal + staff) & reminders/appts type tabs  —  2026-07-18
- **What changed:** (1) Portal pet profile: "Transfer clinic" hero action →
  ClinicFinder modal + note; pending state shows a chip + a card with Cancel;
  copy explains records stay until the old clinic approves sharing. (2) Staff
  Partners page: new "Patient transfers" panel — accept/decline incoming
  transfers, request records after accepting, and approve/decline record
  requests when you're the origin clinic. (3) Reminders & Appts tab (pet +
  client profiles): every card now carries a Reminder/Appt type chip and a
  second tab group filters Both / Reminders / Appointments.
- **Record impact:** 🔵 Low — accepting a transfer moves the patient to your
  clinic (by design).
- **Data dependency:** backend migration 080 + /pet-transfers routes (same
  deploy).
- **Rollback:** revert the commit and rebuild.

### page: admin All Protection  —  2026-07-18
- **What changed:** new admin sidebar item + page: summary tiles (owners with
  debt, total outstanding, debt-jumpers, multi-clinic owners), filters ("with
  outstanding balance", "debt-jumpers only"), and one expandable row per owner
  identity showing each clinic's outstanding, spend, last visit, client type
  and risk score. Debt-jumpers highlighted.
- **Record impact:** 🟢 None.
- **Data dependency:** backend GET /admin/protection (same deploy).
- **Rollback:** revert the commit and rebuild.

### page: Partner Tiers — tiered-partners table  —  2026-07-18
- **What changed:** below "Assign a tier": a table of every partner carrying
  a tier (name, type, tier chip in its color, rank, active status) with a
  per-row "Remove tier" action. Refreshes together with the tier counts.
- **Record impact:** 🟢 None (remove = the existing assign-null call).
- **Data dependency:** backend /admin/partner-types/assignments (same deploy).
- **Rollback:** revert the commit and rebuild.

### flow: admission-gate upgrades (weight copy + vaccine recommendation)  —  2026-07-18
- **What changed:** grooming + boarding gates: (1) intake weight prefills
  from the pet record when it's <3 months old, labelled "copied from record —
  confirm on the scale". (2) When the vaccination check is unknown/none the
  gate no longer hard-blocks: staff pick RECOMMENDED vaccines (shared
  `GateVaccineRecommend`); with "Client agreed — transfer to vet visit for
  vaccination" the selected vaccines join the visit as Vaccination tasks
  (grooming: in the create payload; boarding: addTask on the stay's visit).
  Either way a journey event logs the gate + vaccines + decision — the server
  stamps the recommending user (later stats). (3) Nested cards slimmed on
  mobile (GroomingPanel sections + record page frame).
- **Record impact:** 🟢 None — new tasks/events only on newly created visits.
- **Data dependency:** backend pet.updatedAt (same deploy) for the copy rule;
  degrades to no-prefill without it.
- **Rollback:** revert the commit and rebuild.

### component: client profile portal chip (Active / Dormant + Wake)  —  2026-07-18
- **What changed:** the "Invite to portal" button moved OUT of the name row
  into a status row below it. It's now state-aware: no account → Invite to
  portal; account + recent login → green "Portal · Active" chip; dormant →
  amber chip + "Wake client" (sends the backend nudge email). DataContext
  mapper copies `portalStatus`/`portalLastLoginAt` (mapper footgun).
- **Record impact:** 🟢 None.
- **Data dependency:** backend portalStatus + /clients/:id/wake (same deploy).
- **Rollback:** revert the commit and rebuild.

### component: UX fix batch (mobile + navigation)  —  2026-07-18
- **What changed:** (1) Portal request-appointment modal: body scrolls within
  88dvh so the submit button is always reachable on phones. (2) Client-profile
  patient cards: age/weight no longer double their units ("3 months yrs" →
  "3 months"), Sex row added. (3) Floating Ask-AI button commented out (was
  overlapping content everywhere). (4) Surgery list search+status stack
  one-per-row on mobile. (5) Grooming/Boarding admission: selected patient
  chip shows the owner as "(J.K. Lusisa)" to confirm the right client.
  (6) Landing: partner cards drop the tier badge (tier = ranking only) and
  the testimonials headline/quotes now span clinics, suppliers, pet owners
  and freelancers. (7) Emergency board cards open the visit directly on its
  TRIAGE tab (new `openTriage` nav param → `autoOpenTriage` prop).
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### component: group Settle-all gets the real settle experience  —  2026-07-18
- **What changed:** the group "Settle all" modal's bare 4-button method grid
  is replaced with the single-bill settle UX: a "Settle into" wallet picker
  (clinic wallets w/ balances + Main badge, Cash off-wallet option; wallet
  type derives the payment method) and a Confirm-payment button showing the
  combined total. Sends `walletId` to settle-group so money routes into the
  chosen wallet. (Discounts stay per-bill on the individual settle modal.)
- **Record impact:** 🟢 None.
- **Data dependency:** backend settle-group walletId (same deploy).
- **Rollback:** revert the commit and rebuild.

### component: per-service consumables picker inlines into the Items panel  —  2026-07-18
- **What changed:** "Add item from inventory" on a visit service card no
  longer opens a centered modal — the ConsumablePicker (search, qty/billable,
  packages, logged lines) expands INLINE inside the Items section and the
  button toggles to "Done adding items". The section's plain item rows hide
  while the picker is open (it lists the same lines with richer controls).
- **Record impact:** 🟢 None — same dispense/billing flow, different container.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### component: C-paw loader on remaining module pages  —  2026-07-17
- **What changed:** the branded C-paw `LoadingSpinner` replaces generic
  Loader2/RefreshCw spinners on the page-level loading states of Emergency,
  Inpatient, Boarding, Surgery, Laboratory, Imaging, Vaccine Packages,
  Service Bundles, Pharmacy (dispensing log) and Billing — matching the
  already-migrated Patients/Clients/Inventory/Finance/Transactions pages.
  (ClinicWallet keeps its shaped pulse-skeleton; views with no fetch of
  their own — Grooming, Petshop, Partners, Staff, B2B — have no loader.)
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### component: Reminder cards — bottom-aligned actions + overflow menu  —  2026-07-17
- **What changed:** reminder cards are flex columns with the action row pinned
  to the bottom (`mt-auto`) so Book buttons align across a grid row; the
  mark-done ✓ and dismiss ✕ icon buttons moved into a ⋯ dropdown (opens
  upward, click-away closes). Phone/contacted toggle stays inline.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### component: Reminders — no booking actions on handled cards  —  2026-07-17
- **What changed:** "Create appointment" and "Attach existing" links now show
  only on PENDING reminders — dismissed/completed cards keep just their
  history links (Originating visit / Visit from reminder).
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### component: Reminders list — uncompleted always on top  —  2026-07-17
- **What changed:** RemindersView sorts client-side too: PENDING reminders
  first ordered by nearest due date (today up top), handled ones after in
  the same date order — regardless of scope tab or search.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### component: Add-pet breed dropdown + pet-hero mobile fit  —  2026-07-16
- **What changed:** (1) Add-pet "Breed" is now a dropdown fed by the public
  global breed catalog (`GET /breeds`, filtered by the chosen species), with
  an "Other…" escape to free text; species without catalog breeds keep the
  text input. (2) Pet-profile hero: meta text gets an 11rem minimum so the
  badge/certificate actions wrap to their own row on phones instead of
  crushing the text to a word per line.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### component: portal settings clinic-logo fallback  —  2026-07-16
- **What changed:** the My-clinics tile put whatever `clinic.logo` holds into
  an `<img src>` — ShiVets' logo is the emoji 🐱, so it rendered a broken
  image with alt text bleeding out. New `ClinicLogo`: emoji strings render as
  text, URLs get an onError fallback, everything else falls back to the icon.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### component: portal mobile hero fix + topnav wordmark  —  2026-07-16
- **What changed:** hero quick actions were showing BOTH variants on mobile
  (Tailwind `hidden` lost to `.cp-btn`'s own display on specificity) and
  crushed the greeting — visibility now lives on wrapper divs, so mobile gets
  only the two compact round icon buttons top-right and the greeting keeps the
  card. Topnav "Pet Portal" tag removed — wordmark is just VetHubCore.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### flow: two-way platform messaging + portal branding/mobile fixes  —  2026-07-16
- **What changed:** (1) Client profile "Messaging" tab is now a LIVE two-way
  chat with the pet owner (`ClientPlatformThread`): owner bubbles left, clinic
  replies right (sender name shown), 20s poll, auto marks owner messages read;
  replies land in the owner's portal Messages chat. Replaces the local-only
  `store.messages` list that never saw portal messages. Broadcast button kept.
  (2) Portal topnav brand = "VetHubCore" + the C-paw `BrandMark` on the coral
  tile. (3) Mobile hero fit: Book-a-visit / Message-clinic collapse to compact
  round icon buttons at the top of the hero on small screens. (4) Pets page
  header shows ONE action — Add clinic before a clinic is connected, Add pet
  after (more clinics via Settings → Advanced).
- **Record impact:** 🟢 None.
- **Data dependency:** backend `/api/v1/messages` routes (same deploy).
- **Rollback:** revert the commit and rebuild.

### flow: portal "Add pet"  —  2026-07-16
- **What changed:** pet owners can register a pet from the portal Pets page
  (header button + empty-state CTA + dashboard card): name/species/breed/sex/
  dob/weight, clinic picker only when connected to >1 clinic. The pet lands
  as a patient at that clinic; the list updates from the POST response
  (no refetch).
- **Record impact:** 🟢 None — creates a new pet row.
- **Data dependency:** backend `POST /portal/me/pets`.
- **Rollback:** revert the commit and rebuild.

### page: client-portal upgrade wave (dashboard · pet profile · visit detail · chat · settings · memories)  —  2026-07-16
- **What changed:** (1) Home = hero banner w/ pet avatar strip + quick actions,
  care-reminders card, unpaid-invoice callout, pets overview, "ask your clinic
  to add your pets" empty state. (2) NEW pet profile PAGE `/client/pets/:petId`
  (replaces the records modal): pill tabs Overview (health timeline) /
  Vaccinations (due badges + printable certificate) / Medical / Surgeries /
  Grooming & Boarding / Memories (photo+video gallery w/ upload, 30-cap).
  (3) NEW visit detail `/client/appointments/:id`: services+bill, journey
  timeline from visit_events, owner cancel + reschedule request. (4) Visits
  page gained a Reminders tab (due/handled, "Booked →" converted-visit link).
  (5) Messages = chat threads per clinic, day separators, sticky composer,
  auto mark-read. (6) NEW settings `/client/settings` via topnav avatar;
  change/add clinic AND sign-out live behind an "Advanced" disclosure
  (topnav sign-out button removed by design).
- **Record impact:** 🟢 None — UI; cancel/reschedule/memories write via new
  owner-scoped portal endpoints.
- **Data dependency:** backend commit 97cc70e (portal expansion + migration
  079). Memories upload stays dark until R2 STORAGE_* is configured.
- **Rollback:** revert the commit and rebuild.

### page: client-portal chrome upgrade (topnav + nav rail)  —  2026-07-16
- **What changed:** (1) Pet-portal topnav upgraded from a flat white bar to a
  pine gradient with coral glow — gradient logo mark, "Pet Portal" wordmark
  tag, coral avatar chip, frosted sign-out button. (2) Desktop sidebar became
  an elevated card rail: icon tiles (seafoam→coral on hover), coral gradient
  active pill, inverted badges, plus a "Time for a check-up?" promo card
  linking to the Visits booking flow. (3) Mobile bottom tabs get a coral
  active indicator bar. All via new `cp-topnav`/`cp-rail`/`cp-rail-promo`/
  `cp-tab` classes scoped under `.client-portal`. (4) Landing "Works
  everywhere" tablet screenshot refreshed to the current Register Visit page.
- **Record impact:** 🟢 None — styling/markup only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### page: admin clinic detail as a page + supplier drill-down links  —  2026-07-16
- **What changed:** (1) new `AdminClinicDetailPage` (nav `admin-clinic-detail`,
  param `clinicId`) replaces the tabbed clinic detail MODAL on the admin
  Clinics page — pine hero banner, Overview/Users/Branches/Partners tabs,
  side-rail Edit + Activate/Deactivate (with branch-scope choice). Clinic
  name-click navigates there; the modal remains only as a fallback for
  call-sites without `onNavigate`. (2) Supplier Super View "Top Suppliers"
  names now open the existing `supplier-detail` PAGE (new `onOpenSupplier`
  prop wired in App).
- **Record impact:** 🟢 None — read-only views; status toggle unchanged
  (same `PATCH /clinics/:id/status`).
- **Data dependency:** None (uses existing `GET /clinics/:id` +
  `/clinics/:id/admin-details`).
- **Rollback:** revert the commit and rebuild.

### page: Boarding + Grooming admit gates → full in-app pages  —  2026-07-16
- **What changed:** `AdmitBoardingModal` and `GroomingAdmitModal` converted
  from full-screen takeovers into in-theme, in-flow PAGES (sidebar +
  breadcrumb stay visible): back link, gradient hero banner (amber/orange for
  boarding, fuchsia/pink for grooming — matching their record pages), white
  card sections, and all inputs on the standard `.field-*` classes. Callers
  (`BoardingView`, `GroomingView`, `VisitDetailView` "Onboard to Boarding")
  now render them in place of their content while open. Same props + logic.
- **Record impact:** 🟢 None — restyle/relayout only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### component: Visits list filter bar wraps on tablet  —  2026-07-16
- **What changed:** the Visits list toolbar's second row (date range · status ·
  List/Calendar · New Visit · refresh) now wraps (`sm:flex-wrap`) instead of
  overflowing off-screen at tablet widths.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### config: landing device screenshots refreshed  —  2026-07-16
- **What changed:** `assets/device-desktop.png` (Register Visit on MacBook) and
  `assets/device-mobile.png` (Register Visit on iPhone) replaced with current
  product shots; new `assets/device-desktop-grooming.png` added (unused yet).
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### page: admin Clinics — branches on cards + tabbed drill-down  —  2026-07-16
- **What changed:** admin Clinics page: (1) cards of clinics WITH branches
  show a "Branches" chip row (first 3 names + "+N more"). (2) The clinic
  detail modal (click a clinic name) is wider and TABBED: Overview (existing
  facts) + Users / Branches / Partners tables (counts in the tab labels) —
  users with role/status/joined, branches with city/subdomain/status,
  partnerships with direction/services/status. Data from the new
  `GET /clinics/:id/admin-details` (SUPER_ADMIN/MERCHANT_ADMIN).
- **Record impact:** 🟢 None — read-only.
- **Data dependency:** backend admin-details endpoint (same day).
- **Rollback:** revert the commit and rebuild.

### page: testimonials become a gallery carousel  —  2026-07-16
- **What changed:** the landing "Quiet confidence" quotes are a centre-mode
  carousel: active card centred, previous/next cards peeking at the edges
  (real cards faded/scaled — no skeleton scaffolding), auto-advance every 7s,
  pause on hover, dots + clicking a peeked card navigate. Also fixed the
  literal "&mdash;" rendering in the multi-site quote (real em dash).
  EXPANDED to 8 quotes and a SEAMLESS endless loop: three copies on the
  track, invisible snap-back after passing a set's edge — no empty edges at
  the ends, auto-scrolls and repeats forever.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### page: landing partner cards — real clinic logos + brand-colour gradients  —  2026-07-16
- **What changed:** the "Trusted clinics on VetHubCore" cards now render the
  clinic's REAL logo (uploaded logos are data: URLs — the old check only
  accepted http, so everyone got the paw placeholder) and each card carries a
  soft gradient of the clinic's own primary→secondary colours (border tinted
  to match; logo tile is a solid gradient of the same pair). Emoji-logo
  clinics keep the emoji on their branded tile.
- **Record impact:** 🟢 None.
- **Data dependency:** backend featured-clinics payload must carry
  primaryColor/secondaryColor (same day) — falls back to VetHub pine/spruce.
- **Rollback:** revert the commit and rebuild.

### flow: add category services from the grooming + surgery pages  —  2026-07-16
- **What changed:** new shared `AddCategoryService` picker (same pattern as
  the boarding page's grooming picker): the grooming report card gets
  "＋ Add grooming service" (side rail) and the surgery record page gets
  "＋ Add procedure" (under the tabs). Picks from the catalog's category
  services (price shown, one-instance-per-service guard with green "Added"
  tags, + Custom fallback), adds the task to the linked visit's bill — the
  category trigger auto-creates the module record, so the new service/
  procedure appears on the page (new surgery tab) immediately. Hidden once
  the visit is locked/billed.
- **Record impact:** 🔵 Low — adds service tasks to the open visit (user
  action).
- **Data dependency:** None (task-add trigger already creates records).
- **Rollback:** revert the commit and rebuild.

### flow: Back works from record pages (transient forwards replace, not push)  —  2026-07-15
- **What changed:** Back looked dead on surgery-record / boarding-stay /
  inpatient-chart when reached from a visit: the module LIST page pushed onto
  the stack, auto-forwarded to the record, and pressing Back remounted the
  list whose deep-link ref had reset — instantly re-forwarding to the record.
  `navigateTo` now takes a `replace` option (with history.replaceState) and
  every transient auto-forward (surgery/boarding/inpatient deep-links +
  legacy openStayId/openHospId forwards) REPLACES the list hop — Back returns
  to where the user actually came from (the visit). Direct list navigation
  from the sidebar still pushes normally.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### flow: surgery status persists on click + progress strip on the visit  —  2026-07-15
- **What changed:** (1) SurgeryRecordPage status buttons now SAVE immediately
  (with the auto-stamped started/ended times) — a status was local-only until
  "Save record", so switching sibling tabs refetched and silently reverted
  Completed back to In progress. (2) The clinical workflow shows a slim
  "🔪 Surgery" progress row INSIDE the wizard, right under the step strip —
  one chip per procedure with its live status (pending / in progress /
  completed), clicking opens the Surgery page for the visit. No more
  navigating away just to check how the procedures are going.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### flow: Journey events navigate + closed-triage ABCDE browsable  —  2026-07-14
- **What changed:** (1) events in the 🧭 Journey drawer are now clickable —
  each jumps to where it happened: step milestones open that wizard step,
  billing/payment events open Records & Billing, triage/emergency events open
  the Triage tab (live or closed), service/encounter changes open Categories
  & Services; default = clinical workflow. (2) The read-only closed triage is
  now BROWSABLE: the ABCDE primary-survey circles and the prev/next section
  buttons stay clickable (pure view navigation) inside the otherwise inert
  panel.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### flow: grooming-only visits stay grooming-only + encounter chips deletable  —  2026-07-14
- **What changed:** (1) the "Vet Visit — clinical" workflow chip is no longer
  offered unconditionally: it appears only when the visit HAS clinical
  content (VET_VISIT encounter or non-module service categories) — a
  grooming-only visit runs the grooming flow alone (its vet-check step
  covers the clinical basics); a STALE workflow override to a no-longer-
  offered flow now falls back to the visit's real flow (fixes grooming
  visits stuck on "Standard Consultation"). (2) Non-primary encounter chips
  get a ✕: removing an encounter shows a CONFIRMATION box listing the
  services/charges it will delete, then deletes those tasks off the bill
  (linked module records cascade), logs a journey event. Primary encounter
  not removable; boarding with a live stay must go via the stay; hidden once
  finalized/paid.
- **Record impact:** 🔵 Low — encounter removal deletes that encounter's
  service tasks (user-confirmed, pre-finalize only).
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### page: Imaging record page tabbed + completed locks to view-only  —  2026-07-14
- **What changed:** ImagingRecordPage now mirrors the lab page: (1) every
  imaging study on the SAME visit renders as a TAB (modality · body part +
  status chip; internal currentId, prop record stays fallback). (2) A
  COMPLETED study locks to view-only — upload/remove/date/save and per-image +
  findings inputs disable — with an "✏️ Edit study" reopen (→ In progress +
  journey event on the visit), mirroring the lab "Edit result". Once the
  visit is BILLED the record freezes for good (existing bill-lock; reopen
  hidden).
- **Record impact:** 🟢 None.
- **Data dependency:** None (imagingAPI.list already filters by
  appointmentId).
- **Rollback:** revert the commit and rebuild.

### flow: stabilized emergency keeps triage viewable (closed)  —  2026-07-14
- **What changed:** a visit that started as EMERGENCY and was stabilized
  ("discharge to vet visit" de-escalates it to CONSULTATION) no longer loses
  its Triage tab. When the de-escalated visit still has emergency traces
  (emergency-category service) and a kept triage record, a "🚨 Triage ·
  closed" tab renders the full triage panel READ-ONLY ("🔒 Closed — view
  only" badge, inputs inert) — the emergency's medical/legal history stays
  reviewable, but the closed triage can't be edited.
- **Record impact:** 🟢 None.
- **Data dependency:** None (triage records were already kept on discharge).
- **Rollback:** revert the commit and rebuild.

### flow: bill-lock now disables lab/imaging INPUTS too  —  2026-07-14
- **What changed:** follow-up to the bill-lock: on a billed visit the lab
  page's marker fields/flag select, add/remove marker, attachment upload +
  delete, and notes textarea now actually disable (first pass only hid the
  Save/Edit buttons — fields still accepted typing). Imaging page same:
  image upload dropzone, per-image remove/description/diagnosis, and the
  findings textarea disable. Viewing (attachments, image lightbox) untouched.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### flow: billed visit locks lab/imaging record pages  —  2026-07-14
- **What changed:** LabRecordPage + ImagingRecordPage read the visit's
  billing state off the record payload (`appointment.status`/`isPaid`): once
  billed, the "Edit result" reopen, Save buttons, result/study date inputs
  and the status control disable, replaced by a "🔒 Bill settled — locked"
  chip — everything stays readable. Pairs with the backend
  `assertRecordEditable` guard (same day) covering grooming too.
- **Record impact:** 🟢 None.
- **Data dependency:** backend must ship first for the payload fields
  (page degrades gracefully — controls just stay enabled, server rejects).
- **Rollback:** revert the commit and rebuild.

### page: Surgery record is a full-page workflow  —  2026-07-13
- **What changed:** `SurgeryRecordPage` (`surgery-record` route) replaces the
  SurgeryView edit drawer. Two-column layout (clinical narrative + images and
  consumables left; status/timing/complexity/actions right). Multiple
  surgeries on the SAME visit render as TABS (status chip per tab, like the
  lab page). A COMPLETED record LOCKS — fields become read-only detail blocks
  (respecting the paragraph/bullets format), complexity/timing/status render
  as saved values, image add/remove and consumables hide — with a discreet
  "Reopen to edit" (→ IN_PROGRESS). Reopen is allowed only UNTIL the visit is
  finalized — once billed (PENDING_PAYMENT/COMPLETED or paid) the record is
  frozen for good ("Bill finalized — record locked"; server guard too).
  Surgery list rows and visit deep links (`openForAppointmentId`) forward to
  the page; `surgery-record` joins the open staff views.
- **Record impact:** 🟢 None — same endpoints as the drawer.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### flow: guided finalize + staff-assignment persistence  —  2026-07-13
- **What changed:** (1) API client now invalidates cached GETs of a resource
  after any successful mutation on it (`client.ts`) — root cause of task
  staff assignments "removing themselves": the 30s client cache served the
  pre-mutation list on refetch and DataContext rebuilt the old value. (2) The
  Assign dropdown keeps the CURRENT assignee as an option even when the
  VET/STAFF/OWNER role filter excludes them (e.g. a manager) — previously the
  select silently fell back to "Assign…". (3) Finalize with unfinished
  services no longer errors: staff land on Categories & Services with the
  pending service cards highlighted amber (auto-scroll to the first, warning
  toast, highlight clears on completion or after 10s). All complete → the
  reminder gate opens as the create/adjust prompt.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### flow: stay day-count = calendar dates + check-out shown on stay page  —  2026-07-13
- **What changed:** boarding/inpatient day math now counts CALENDAR DATES
  (EAT) between check-in and check-out — new `calendarDaysBetween` in
  `dateFormatter.ts`, mirroring the backend's `computeNights`. Applied to the
  "Day N" badges (BoardingView, InpatientView, BoardingStayPage), the accruing
  previews (BoardingStayPage, InpatientChartPage — labels now "N days"), and
  checked-out summaries now show the full range: stay facts grid gets
  Check-in + Check-out (replacing the moot "Expected pickup"), Status shows
  "Checked out · N days", and both checkout/discharge cards show
  "check-in → check-out · N days".
- **Record impact:** 🟢 None — display + preview math; billing is server-side.
- **Data dependency:** pairs with the backend `computeNights` calendar-date
  change (same day) — previews match bills only once both are deployed.
- **Rollback:** revert the commit and rebuild.

### flow: Finalize gate checks server task state first  —  2026-07-13
- **What changed:** "Finalize → enable billing" (and the grooming/summary
  finalize entry points) now verify EVERY task is COMPLETED on the SERVER
  before opening the reminder gate (`openFinalizeGate` in VisitDetailView,
  cache-bypassed getById). If something's still pending server-side (stale /
  optimistic local list), staff get one specific toast listing the pending
  services and the local task statuses resync — no more filling the reminder
  form into a 400. The finalize catch also stops double-toasting the raw
  "status code 400" (the API layer already shows the server message) and
  closes the gate on the pending-services 400.
- **Record impact:** 🟢 None.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### page: staff access audit — visit/client detail pages open, groups inherit gates  —  2026-07-12
- **What changed:** `canAccess` audit of every view id. (1) Per-visit /
  per-client detail pages are now OPEN staff views: `boarding-stay`,
  `inpatient-chart`, `vaccinations`, `edit-client`, `messaging` — visits are
  open to every staffer, so records of a visit they're working always open;
  "Restrict to assigned categories" gates only the module LIST pages (as its
  toggle text says). (2) Fall-through fixes: `vaccine-packages` joins the
  open inventory group; `staff-new`/`staff-edit` join the clinic-mgmt gate;
  `handshake-detail`/`create-partnership` inherit the referrals gate.
  Platform-admin and subscription views stay full-access-only.
- **Record impact:** 🟢 None — client-side view gating only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### page: staff access to boarding-stay / inpatient-chart pages  —  2026-07-12
- **What changed:** `canAccess` now maps the full-page module details to their
  parent module's category gate (`boarding-stay`→`boarding`,
  `inpatient-chart`→`inpatient`). STAFF (and other non-full-access roles) hit
  "Access Restricted" on these pages after the drawer→page conversions — the
  new view ids fell through to the full-access-only default. Category-scoped
  staff get them only with the matching category assigned, mirroring the
  sidebar.
- **Record impact:** 🟢 None — client-side view gating only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### flow: Boarding + Grooming gate checks share data  —  2026-07-11
- **What changed:** on a visit carrying BOTH Boarding Admission and Grooming
  workflows, whichever assessment gate check is filled first seeds the other
  (temperament, vaccination status, verified-vaccines checklist + their
  given-dates) — copied once in `useVisitWizard`, staff edits stand after
  that; a journey event records the pre-fill. Shared steps (vet check,
  communication, follow-up) already used one data slice.
- **Record impact:** 🟢 None — wizard state only (`consultation_records`
  blob via the existing workflow endpoints).
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### page: Boarding stay is a full page  —  2026-07-11
- **What changed:** `BoardingStayDrawer` → `BoardingStayPage` (`boarding-stay`
  route) — same conversion as the inpatient chart. Two-column layout: care
  logging + care log + consumables on the left; stay facts, Open-visit /
  Add-grooming / Share actions, vaccine gate, instructions and checkout on the
  right. Boarding list cards, visit Boarding chips and legacy `openStayId`
  deep links all navigate to the page; drawer removed. Grooming services
  already added to the linked visit are listed on the page ("Grooming on this
  visit", each row + a header link jump to the Grooming page), deletable
  pre-completion (server still locks settled bills), and each catalog service
  can only be added once (picker chip flips to a green "Added" tag).
- **Record impact:** 🟢 None — UI only, same endpoints as the drawer.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### page: Health Alerts editing + Reminders & Appts tabs  —  2026-07-09
- **What changed:** (1) Pet profile Health Alerts card is editable — staff add
  alert chips (input + Add) and remove them on hover; saved to
  `pets.healthAlerts`. (2) New "Reminders & Appts" tab on BOTH the pet and
  client profiles (`RemindersApptsTab` shared component): one chronological
  list of reminders + appointment bookings, filter chips Today & Future
  (default) / Past / All, in-place detail modal with Mark-done + Delete.
  (3) The Appt/Reminder badges on Patients-list cards are clickable → open
  that pet's Reminders & Appts tab. Records & Billing "Record" tab folded into
  the per-workflow report tabs; Follow-up Plan created items deletable.
- **Record impact:** 🔵 Low — health-alert edits write `pets.health_alerts`.
- **Data dependency:** Requires backend migration 078 (applied to staging +
  prod 2026-07-09); reminders/bookings endpoints already live.
- **Rollback:** revert the commit and rebuild.

### page: Client profile record grids + clinical-record deep link  —  2026-07-09
- **What changed:** Client profile Medical History and Transactions tabs render
  as responsive 3-column grids. A medical-history card is clickable → opens the
  pet's Clinical Records sub-tab scrolled to that visit (highlighted with a
  seafoam ring, `initialVisitId` nav param). Clinical Records now lists EVERY
  concluded visit (grooming/boarding-only included) and each card shows all
  three workflow sections — Medical Record / Grooming / Boarding — with blank
  ones reading "No service done". Both profile sidebars (client: spending +
  activity + notes; pet: owner + medical notes + preferences + behaviour +
  alerts) merged into one card with seafoam dividers.
- **Record impact:** 🟢 None — UI only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### page: Client + Pet profile header/summary compaction  —  2026-07-09
- **What changed:** Both profile headers restructured — the tab bar now sits on
  its own full-width row BELOW the identity row, tabs stretch to fill
  (`flex-1`). Client Summary's top cluster (stats · upcoming quick-access ·
  Identity Profile incl. Metadata + Risk & Credit) merged into ONE card with
  seafoam accent dividers (`divide-seafoam/25`); vertical paddings/margins
  tightened across the overview (both columns). Pet profile "Subject Owner"
  card is now clickable → opens the client profile (`onViewOwner` prop wired
  in `App.tsx`).
- **Record impact:** 🟢 None — UI layout only.
- **Data dependency:** None.
- **Rollback:** revert the commit and rebuild.

### page: Visit & billing restructure — 3 encounter types, toggles, group visits, records tabs, billing upgrades — 2026-07-07
- **What changed:** The big visit/billing restructure:
  1. **Register Visit + booking modal**: exactly THREE encounter chips (Vet
     Visit / Grooming / Boarding). The Vet Visit "Visit type" row is now
     Vaccination · Routine Consultation · Routine Check · Consultation ·
     Emergency · Follow-up (`VISIT_TYPES` in `types.ts`). Picking Vaccination
     restores the vaccine picker (services staged, no auto-seed).
     Hospitalization is no longer a type — a red **Hospitalize / In-Patient**
     toggle escalates any vet visit (admission gate check + linked
     hospitalization via `onboardInpatient`).
  2. **House Call + Walk-in are standalone side-by-side toggles** next to the
     Timing (working-hours) controls, available for ALL three encounter types;
     House Call keeps its trip-distance charge and disables Walk-in.
  3. **Group Visit toggle** (vet visits): multi-select the client's animals —
     visits are created sequentially, one per animal, sharing a
     `groupVisitId`. New `GroupVisitPanel` on the visit shows per-animal
     workflow progress (complete vs pending, jump links) + a printable
     **consolidated group invoice**; each patient keeps its own editable
     invoice.
  4. **Wizard flows**: grooming and boarding both gained a mandatory **Vet
     Check** step (fit-for-service, temp/weight, observations, sign-off) before
     care; new `routineCheck` entry point; vaccination flow resolves from
     `visitType` too; a linked hospitalization routes to the admission flow.
     Boarding assessment keeps belongings + feeding schedule (now persisted to
     the stay server-side).
  5. **Patient records tabs** (`PetProfileView`): restructured into
     conditional **Medical Record** (All Visits · Clinical Records ·
     Vaccinations — with vaccination record + certificate/passport access),
     **Grooming Record** and **Boarding Record** tabs — grooming/boarding tabs
     only appear when that history exists; a multi-workflow visit shows under
     each matching tab. Boarding tab lists stays (belongings, feeding) with a
     printable **Boarding Report**; grooming visits get a printable **Grooming
     Report** (per-workflow reports, never merged).
  6. **Billing**: invoice panel is now collapsible; **previous outstanding
     balance** carries forward onto the invoice (toggleable, with a combined
     total-due row); **Add discount** stages a negative Adjustment line
     pre-finalize; **Edit invoice** reopens a finalized unpaid bill;
     Transactions view gained **Export Invoices** (accounting-ready CSV, one
     row per line item). Mid-visit encounter transfers now also log a
     server-side `transfer` journey event (conversion tracking).
- **Record impact:** 🟢 None — new/optional fields and projections; discounts
  are ordinary negative bill lines (same pattern as the grooming discount).
- **Data dependency:** backend migration **077** (`visit_type` enum values
  `VACCINATION`/`ROUTINE_CHECK`, `appointments.group_visit_id`,
  `boarding_stays.belongings`) + the new `/visits/group`, `/visits/outstanding`,
  `/visits/export/invoices`, `/visits/:id/events` endpoints. Deploy backend
  first; without 077 a Vaccination/Routine-Check visit save fails at the DB
  enum.

### page: Vaccination panel in the visit + Boarding/In-patient chip admit-for-visit — 2026-07-06
- **What changed:** New `VaccinationPanel` (mirrors `GroomingPanel`) renders in a
  visit's Record tab for any visit with vaccination tasks: one row per vaccine
  record, a **Given/Scheduled** toggle (syncs the visit task by `taskId`), a
  batch # field, remove, and an **add-a-vaccine** box (pick from the standard
  list or type a custom one) — custom adds are badged **"Added this visit"** in
  teal. Records are shared with the standalone Vaccination page, so a vaccine
  given in either place shows in both. `vaccinations.api` gains `taskId`/
  `isCustom` + `remove()`. Also: the visit's **Boarding**/**In-patient** module
  chips now open the Admit modal prefilled with the visit's pet + appointment
  when no stay/hospitalization exists yet (previously did nothing).
- **Record impact:** 🟢 None (frontend).
- **Data dependency:** backend `vaccination_records.task_id` + `is_custom`
  (migration 076) and `DELETE /vaccinations/:id` — must be live; the panel
  degrades to name-overlap sync if `task_id` is absent.

### page: Clinic working hours editor + auto after-hours on New Visit — 2026-07-06
- **What changed:** Clinic Management → **Billables** gains a **Working Hours**
  card (`WorkingHoursEditor`) — per-weekday open/close times with a Closed
  toggle, saved to `clinics.workingHours`. New Visit now **auto-derives the
  After-hours flag** from those hours whenever the visit date/time changes:
  outside the day's window (or a closed day) flips to 🌙 After-hours · auto.
  Staff can still tap to override; a visit at a different time re-derives.
  Shared helper `components/clinic/shared/workingHours.ts` (`computeAfterHours`,
  day types/labels, defaults). No config ⇒ the manual switch behaves as before.
- **Record impact:** 🟢 None (frontend).
- **Data dependency:** backend `clinics.working_hours` (migration 075) — must be
  live for hours to persist; degrades to the manual switch if absent.

### page: Laboratory record → full page (was drawer) + inline result viewing in wizard — 2026-07-03
- **What changed:** clicking a lab record on the Laboratory page now opens
  `LabRecordPage` — a full-page detail replacing `LabDrawer`: editable
  **markers & results table** (results usually land after the ORDERED record
  is created), result date, attachment preview grid, notes with format
  toggle, and a side rail with the standard record controls (status, share,
  open visit) + metadata. Deep-links from a visit's category header open the
  full page. First of the "special pages" moving from drawer → full page
  (imaging/dental next). Also: the wizard's Diagnostics step gains a **View
  result** toggle per request — lazily loads the pet's lab + imaging records,
  matches by `taskId` (visit-level fallback) and renders markers/findings/
  images inline.
- **Record impact:** 🟢 None — reads existing records; result editing uses the
  existing `labAPI.update`.
- **Data dependency:** none.
- **Rollback:** revert the commit and rebuild (`LabDrawer.tsx` still in tree).

### page: Register Visit — House Call + Hospitalization encounter chips, Date & Time in main column — 2026-07-02
- **What changed:** the Encounter Type row gains **🚗 House Call** and
  **🏥 Hospitalization/In-Patient** chips. UI-level pseudo-encounters: House
  Call maps to `VET_VISIT + isHouseCall`, Hospitalization to `VET_VISIT +
  visitType INPATIENT + onboardInpatient` (auto-admits via the existing flow) —
  the encounter enum gains real values in the DB phase. The old House Call
  toggle (right rail) and the "Onboard to In-patient" checkbox are gone. The
  "Workflow runs inside the visit" info card is removed; the **Date & Time
  picker moved into its slot** in the main column (walk-in shows an
  "arriving now" chip); the right rail keeps Lead Staff, summaries and Book.
  Vet visits show a "Staged Services" card only when module flows pre-staged
  services.
- **Record impact:** 🟢 None.
- **Data dependency:** none — maps onto existing columns.
- **Rollback:** revert the commit and rebuild.

### page: Register Visit — 2-char search, Walk-in → New Client + arrival chip — 2026-07-02
- **What changed:** client/patient search now triggers at **2 characters**
  (local filter + debounced API fallback; placeholder updated). The **Walk-in**
  button is renamed **New Client** (same inline client+pet quick-create modal,
  now titled "New Client") — walk-in is no longer a client concept. Instead, a
  **🚶 Walk-in** toggle chip joins the Visit Type row as an arrival mode that
  combines with any visit type; it's sent as `isWalkIn` in the create payload.
- **Record impact:** 🟢 None.
- **Data dependency:** Graceful — the backend create endpoint ignores
  `isWalkIn` until the arrival-mode column ships (planned for the wizard's
  API phase).
- **Rollback:** revert the commit and rebuild.

### page: Register Visit — vet visits drop the "Visit Workflow" picker — 2026-07-02
- **What changed:** for `VET_VISIT` encounters, `NewVisitView` no longer shows
  the service-category card picker ("Visit Workflow") — the clinical wizard on
  the visit now owns the workflow, driven by the visit type. Registration is
  just Client & Pet → Schedule (2-step indicator). An info card explains the
  flow the visit will open in. Since the backend requires ≥1 task on create,
  a service-less vet visit is auto-seeded with its entry-point fee from the
  catalog (Emergency service for EMERGENCY, else Consultation) assigned to the
  lead staff. Grooming/boarding/vaccination keep the service picker (they are
  service-driven bookings). Pre-staged services (module-page / booking flows)
  still render and submit.
- **Record impact:** 🟢 None — new visits only.
- **Data dependency:** none (uses the existing seeded catalog; falls back to a
  0-priced "Consultation" task if the category is missing).
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** clinics whose catalog lacks a Consultation/Emergency
  service get a KES 0 seed line — price it during the visit.

### flow: Dynamic Visit Workflow wizard + Patient Journey (UI-only phase) — 2026-07-02
- **What changed:** new `components/clinic/appointments/wizard/` module — the
  entry-point-driven clinical wizard from the Dynamic Visit Workflow PRD. The
  visit's `(encounterType, visitType, isHouseCall, surgery-task)` resolves a
  **Visit Entry Point** (`entryPoints.ts` config map) which decides the step
  sequence: Standard Consultation (History → Examination → Assessment →
  Diagnostics → Diagnosis → Treatment → Communication → Follow-up), Emergency
  (Triage & Stabilization first, embedding the existing `EmergencyTriagePanel`),
  Vaccination, Surgery, Hospital Admission, Follow-up Review, House Call,
  Grooming and Boarding. `VisitDetailView` gains a **Clinical Workflow** tab
  (default for non-finalized visits) and a **🧭 Journey** button on every tab
  opening the **Patient Journey** drawer — a per-visit timestamped event feed
  also shown live as a collapsible sidebar inside the wizard. A running-bill
  rail mirrors the visit's real service line-items.
- **Record impact:** 🟢 None — UI only. Wizard drafts + journey events persist
  to `localStorage` (`vethub.visitWizard.v1.<visitId>`); **no API calls** are
  made by the new surfaces (the embedded emergency triage panel keeps its
  existing `triageAPI` behaviour).
- **Data dependency:** none (this phase). The backend `visit_events` +
  `ConsultationRecord` tables replace the localStorage seam in the wiring phase.
- **Rollback:** revert the commit and rebuild.
- ⚠️ **Watch out:** drafts are per-browser (localStorage) — two machines don't
  see each other's wizard progress until the backend lands. Default tab for
  non-finalized visits changed from Services (Triage for emergencies) to
  Clinical Workflow.

### ui: DateRangePicker redesigned (calendar + quick ranges, anchored below trigger) — 2026-06-29
- **What changed:** `components/shared/common/DateRangePicker.tsx` rebuilt to a
  Grafana-style range picker: a month calendar (prev/next, range highlight with
  dark endpoints + gray in-range bar), a quick-range column (Last 30 min … Last
  30 days), editable **Start/End** `YYYY-MM-DD HH:mm` inputs, a timezone label
  (browser tz + GMT offset), and a blue **Apply** that commits the draft. The
  popover now anchors **directly below the trigger** with an upward caret, and
  flips to right-aligned when the trigger sits in the right half of the viewport
  so it never spills off-screen. Public API is unchanged — same
  `value`/`onChange`/`className`/`buttonClassName`, same `DateRange` `{start,end}`
  output (start at 00:00, end at 23:59), so all ~13 consumers work untouched.
- **Record impact:** 🟢 None — UI only.
- **Data dependency:** none.

### feature: inventory add-item supports equipment/food units + multi-scope clinic badges — 2026-06-29
- **What changed:** (1) Inventory → Add item **unit** dropdown now also offers
  equipment/food units (Piece, Pair, Set, Pack, Roll, Tube, Bag, Can, Pouch,
  Block, Tub, Kg, Grams, Litres, mL) and always includes the current value, so a
  unit chosen from the reference-catalog typeahead renders even if not preset.
  Category dropdown already merges live `/drugs/categories`, so the new catalog
  categories (equipment/food) appear automatically. (2) New reusable
  `ScopeClinicBadge` (cyan Building2 pill, auto-hidden when ≤1 clinic in scope)
  added to Clients, Patients, Visits, and Transactions lists + dashboard
  Statistics/Wallets so multi-clinic scope shows the owning clinic name.
- **Record impact:** 🟢 None — UI only; reads existing fields.
- **Data dependency:** the expanded reference catalog (equipment/tools/food) needs
  the backend **`npm run db:seed-drugs`** seed run (backend CHANGELOG → "Reference
  Catalog expanded"). Until then the typeahead just returns the existing medicines.

### feature: admin verification + business-doc upload (clinics + suppliers) — 2026-06-03
- **What changed:** Clinic owners and suppliers get a **Verification** tab in
  their management views to upload business documents (vet/business license,
  registration, owner ID front+back) with an in-browser **image cropper**
  (`react-easy-crop`, new dep) and PDF passthrough. A new platform-admin
  **Verification** queue (`admin-verifications`) lists clinics/suppliers, shows
  their docs (image/PDF preview), and lets an admin approve (→ verified) or
  reject (with reason). New: `verificationAPI`, `DocumentUploader`,
  `VerificationPanel`, `VerificationQueuePage`, `uploadsAPI.uploadBlob`,
  `services/utils/cropImage.ts`; `clinic-doc`/`supplier-doc` upload scopes.
- **Record impact:** 🟢 None on the frontend itself — it reads/writes via the
  verification endpoints. New signups are TEMP_ACTIVE (full trial access) until
  an admin verifies; only FULL clinics appear in the pet-owner portal directory.
- **Data dependency:** backend **migration 013** (verification columns + enums +
  `business_documents`) must be live, and `/api/v1/.../verification` +
  `/admin/verifications` routes deployed. See backend CHANGELOG.
- **Rollback:** revert the frontend commit + rebuild; the Verification tabs and
  admin page stop rendering. No data to undo.

### feature: pet-owner portal — separate client-facing app at /client — 2026-06-02
- **What changed:** A whole new client-facing portal mounted at `/client/*`, a
  warmer ("clienty") variant of the brand, sharing the same build/deploy and
  `AuthContext` as the staff app but rendering a separate tree (`ClientApp`).
  Pet owners can self-sign-up (with clinic search / use-my-location discovery)
  or accept a staff invite, then view pet medical + vaccination records, request
  appointments, message their clinic, and pay invoices (M-Pesa STK with live
  status polling; card via redirect when the gateway returns a URL). A logged-in
  `CLIENT` is redirected from staff routes into the portal. New: `clientPortalAPI`,
  `ClientPortalContext`, `components/client/*`, `.client-portal` theme in
  `index.css`, and `clientsAPI.inviteToPortal` for staff.
- **Record impact:** 🟢 None — new pages/components only. Reads/writes go through
  the ownership-scoped `/portal/*` endpoints; no staff records change shape.
- **Data dependency:** backend migration **012** must be live (`clients.user_id`
  + `message_channel = 'portal'`) and the `/api/v1/portal/*` routes deployed.
  See backend CHANGELOG.
- **Rollback:** revert the frontend commit and rebuild; `/client/*` simply stops
  resolving. No data to undo.

### fix: tour no longer races to the end on owner/client-dependent steps — 2026-05-31
- **What changed:** Pet & appointment tour steps that only render AFTER the user
  picks an owner/client (`pet-form-name`, `appointment-services`) were `optional`,
  so the overlay couldn't find them and auto-skipped each in ~1.2s → the tour
  raced to the end. New `awaitInteraction` step flag: the overlay goes
  **non-blocking** (clicks pass through so the user can actually select an owner),
  shows a "make the selection above" hint, and **waits up to 3 min** for the field
  to appear, then highlights it. Auto-skips only if the user never acts.
- **Record impact:** 🟢 None — UI/UX only.
- **Data dependency:** None.
- **Rollback:** revert the frontend commit and rebuild.

### fix: Treasury tab shows honest sub price + cycle (matches Billing) — 2026-05-31
- **What changed:** The clinic-settings Treasury tab showed the package's base
  price with a hard-coded `/mo` (e.g. "KES 20.00/mo"), while the Billing page
  showed the actual subscription price + real cycle ("KES 32 / 3 months"). Treasury
  now uses the subscription's own `billingCycle` and the matching per-cycle option
  price (falling back to package price), with the same cycle labels as Billing, so
  the two screens agree. Also exposes `billingCycle` on the getActive mapping.
- **Record impact:** 🟢 None — display-only; reads existing fields.
- **Data dependency:** Uses `billingOptions` already on the package payload and
  `sub.billingCycle` from `/stripe/info`. No new API.
- **Rollback:** revert the frontend commit and rebuild.

### fix: receipt tab false "Transaction ID missing" — 2026-05-31
- **What changed:** The DataContext appointment mapper rebuilt each appointment
  field-by-field and **dropped `transactionId`/`receiptNumber`**, so the receipt
  tab's `!appointment.transactionId` banner always fired on paid visits even when
  the transaction was correctly linked. Mapper now carries both fields through.
  (Pairs with backend commit that includes the settled-transaction id in the list
  payload + smarter regenerate.)
- **Record impact:** 🟢 None — display-only mapping fix.
- **Data dependency:** Requires the backend list payload to include `transactionId`
  (shipped alongside). Evict `cache:appointments:*` once after deploy.
- **Rollback:** revert the frontend commit and rebuild.

### page: "has vaccinations" filter on Clients + Pets lists — 2026-05-31
- **What changed:** Added a filter option to the existing filter dropdown on both
  the Clients list ("With Vaccinated Pets") and Pets list ("With Vaccination
  Records"). Pets filter keeps pets whose `vaccinationCount > 0`; Clients filter
  keeps clients who own at least one such pet (matched by `pet.ownerId`).
- **Record impact:** 🟢 None — read-only client-side filtering over already-loaded
  list data. No writes.
- **Data dependency:** None — uses `vaccinationCount` already returned by the
  pets list endpoint (`pet._count.vaccinationRecords`) and `ownerId`. No new API.
- **Rollback:** revert the frontend commit and rebuild.

### page+flow: admin broadcasts + real OTP password reset — 2026-05-30
- **What changed:** Two pieces backed by the new backend email feature.
  - **Broadcasts page** (`BroadcastView`, under Clinic → Broadcasts) — managers/
    owners compose a one-off email to the clinic's opted-in clients, pick the
    audience (all or by client type), see a live recipient count, and view a
    recent-campaign history. New `broadcasts.api` + `BROADCASTS` endpoints.
  - **OTP password reset** — `VerifyOTPPage` now calls `POST /auth/verify-reset-otp`
    against a real per-email code instead of the hard-coded `VHC26` master OTP;
    "Resend Code" re-triggers `/auth/forgot-password`.
- **Record impact:** 🟢 None on the frontend itself — it composes/sends; the
  backend does the writes (broadcast row, per-client message, opt-out flips).
- **Data dependency:** **Requires backend migration 036** (`clients.email_opt_in`/
  `unsubscribed_at` + `broadcasts` table) **and** `RESEND_API_KEY` set on the
  API. Ship after the migration is applied — until then sends return a clear
  "Email is not configured" / no-recipients error rather than failing silently.
- **Rollback:** revert the frontend commit and rebuild.
- ⚠️ **Watch out:** the OTP page no longer accepts `VHC26` — without a live
  backend OTP (Redis + Resend) there is no bypass, so verify the API is
  configured before relying on the reset flow in an env.

### page: client profile identity-card relayout — 2026-05-29
- **What changed:** Reorganized the Identity Profile card on the Client Profile
  page. The single tall left-hand field list + short right-hand Metadata box
  (which left a large empty void) is replaced by a responsive multi-column field
  grid (`sm:2 / xl:3` columns, Coordinates spanning the full row) and a
  full-width horizontal Metadata stat band (6 tiles). Same fields and values,
  better space usage and readability.
- **Record impact:** 🟢 None — pure layout/markup, no data reads or writes changed.
- **Data dependency:** None — same fields as before.
- **Rollback:** revert the frontend commit and rebuild.

### flow: product tour expansion + overlay robustness — 2026-05-29
- **What changed:** Grew the guided tours (client 4→9 steps, pet 5→7, appointment
  4→7) with `data-tour` anchors on more fields; implemented `optional`-step
  auto-skip + `waitMs` settle delay and fixed the overlay's `setTimeout` cleanup.
- **Record impact:** 🟢 None — UI only. Tour completion is stored in browser
  `localStorage`, never the database.
- **Data dependency:** None.
- **Rollback:** revert the frontend commit and rebuild. Shipped to prod + staging.

---

## Pages with a backend data dependency

Reference map of pages that read/write columns added by backend migrations. If
you touch one of these pages, confirm the migration is live in the target
environment first (see `vet-hub-enterprise-backend/CHANGELOG.md`).

| Page / view | Fields used | Needs backend | Behaviour if missing |
|-------------|-------------|---------------|----------------------|
| `RegisterClientView` / `EditClientView` (GPS map) | client `lat` / `lng`, clinic `latitude` / `longitude` | clinic coords = migration **009** (live); client lat/lng = **pending** | Client coords: graceful fallback (`null`) until the pending column lands. |
| `RegisterPetView` / `EditPetModal` (identity & lifecycle) | `color`, `markings`, `isNeutered`, `passportPhotoUrl`, `isAlive`, `dateOfDeath` | migration **025** | `P2022` on save if 025 not applied — apply first. |
| Client name fields (`title`/`firstName`/`secondName`/`surname`) | name-split columns | **pending** (still on legacy `name`) | API computes a display `name`; the split inputs need the pending name-split migration before they persist separately. |
| Appointment booking (services, estimate) | `appointment_tasks.service_id`, `medications` | migrations **013**, **007** (live) | None — already applied. |
| Payments / billing pages | gateway configs, provider refs, billing options | migrations **008**, **019**, **027**, **029** | Feature stays dark until the relevant gateway migration is live. |

---

## Maintaining this file

- Add the entry in the same change that ships the page.
- Always fill in **Data dependency** — it's the field that prevents shipping a
  page ahead of its backend column.
- If a page change implies a backend schema change, add the matching entry to
  `vet-hub-enterprise-backend/CHANGELOG.md` too, and cross-reference it.
