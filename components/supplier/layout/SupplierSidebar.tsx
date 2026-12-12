import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import SupplierBranchDropdown from './SupplierBranchDropdown';
import { usePlanAccess } from '../../../contexts/PlanAccessContext';
import { planLabel, hasFeature, VIEW_KEY } from '../../../services/entitlements';
import ClinicLogo from '../../clinic/clinic-mgmt/ClinicLogo';
import { useSupplier } from '../../../contexts/SupplierContext';
import {
  Lock,
  LayoutDashboard,
  Package,
  Receipt,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Sun,
  Moon,
  ShoppingCart,
  Building2,
  CreditCard,
  Settings2,
  Upload,
  Store,
  GitBranch,
  Users,
  MessageCircle,
} from 'lucide-react';

/**
 * Every view that lives UNDER Management. One list so the group's highlight,
 * its open-by-default state and its children can never disagree — they used to
 * be three separate inline arrays, and `supplier-billing` was missing from the
 * one that decided whether the group starts open.
 */
const MANAGEMENT_VIEWS = [
  'supplier-management', 'supplier-settings', 'supplier-billing',
  'supplier-branches', 'supplier-employees', 'supplier-employee-profile',
];

interface SupplierSidebarProps {
  activeView: string;
  setView: (view: string) => void;
  isCollapsed: boolean;
  setIsCollapsed: (val: boolean) => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (val: boolean) => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

const SupplierSidebar: React.FC<SupplierSidebarProps> = ({
  activeView,
  setView,
  isCollapsed,
  setIsCollapsed,
  isMobileOpen,
  setIsMobileOpen,
  isDarkMode,
  toggleDarkMode
}) => {
  const { user } = useAuth();
  /**
   * ⚠️ `SupplierContext.mySupplier` FIRST, `user.supplier` only as the floor.
   *
   * Saving Appearance calls `applySupplierUpdate`, which refreshes
   * `mySupplier` — it does NOT touch the AuthContext user, whose `supplier`
   * blob is whatever the login payload carried. Reading auth alone is why the
   * picked icon never reached this sidebar (user, 2026-09-12), and the name
   * had the same staleness after any rename.
   */
  const { mySupplier } = useSupplier();
  const liveSupplier: any = mySupplier ?? (user?.supplier as any);
  const supplierName = liveSupplier?.name || 'Supplier Portal';
  /**
   * The plan, under the shop name — the same place the clinic sidebar puts it
   * (`headerSubtitle` in sidebar/Sidebar.tsx). A supplier could previously only
   * find out what they were paying for by opening Billing; the word "Supplier
   * Portal" sat here instead, which told them nothing they did not know.
   */
  const { access } = usePlanAccess();
  const plan = planLabel(access);
  const navigate = useNavigate();
  /**
   * The till is a ROUTE, not one of App.tsx's string views, so it cannot go
   * through `setView` like everything else here. It was reachable only by
   * typing /pos, which meant the shop staff it was built for could not find it.
   */
  const openTill = () => navigate('/pos');
  const [hoveredItemTop, setHoveredItemTop] = useState<number>(0);
  const [activeHoverId, setActiveHoverId] = useState<string | null>(null);
  const [analyticsOpen, setAnalyticsOpen] = useState(activeView === 'supplier-analytics' || activeView === 'supplier-transactions');
  const [managementOpen, setManagementOpen] = useState(
    MANAGEMENT_VIEWS.includes(activeView)
  );
  const hoverTimeoutRef = useRef<number | null>(null);

  /**
   * Every main view carries its own key, so the sidebar follows the catalogue
   * instead of a hand-kept list. Analytics and Import Products were never
   * gated at all — Analytics had a key nobody checked, Import had no key —
   * so a Starter supplier could open both and only discover the plan didn't
   * cover them when something failed further in.
   *
   * Dashboard is never locked: locking the landing view leaves an account
   * with nowhere to be.
   */
  const lockedView = (id: string) => {
    if (id === 'supplier-dashboard') return false;
    const key = VIEW_KEY[id];
    return !!key && !hasFeature(access, key);
  };

  // Only an owner or manager sees the whole portal. A cashier, salesperson or driver is shown just the pages
  // their role may open (user, 2026-12-12: a cashier was hit by 'Permission needed' on every page).
  const staffRole = (user as any)?.supplierRole as string | undefined;
  const isManagerRole = !staffRole || ['OWNER', 'MANAGER'].includes(String(staffRole));
  const STAFF_HIDDEN = ['supplier-dashboard', 'supplier-analytics', 'supplier-shop', 'supplier-import'];

  const mainItems = [
    { id: 'supplier-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    // Community, directly under Dashboard as on the clinic side (user, 2026-12-12). Not locked: the
    // page itself keeps the rule: a subscription (view:community / Community Access) reads it for good,
    // anyone else is shown it for 15 seconds, then sent back to work.
    { id: 'community', label: 'Community', icon: MessageCircle },
    // Staff (cashier, sales, driver) see their OWN takings; owners and managers have the dashboard and analytics.
    ...(!( !(user as any)?.supplierRole || ['OWNER', 'MANAGER'].includes(String((user as any).supplierRole)) ) ? [{ id: 'supplier-my-sales', label: 'My sales', icon: Receipt }] : []),
    { id: 'supplier-products', label: 'Products', icon: Package },
    // 322 — the public shop page. Owner and managers only: it edits what the
    // public sees, and the settings API refuses anyone else.
    ...(!(user as any)?.supplierRole || ['OWNER', 'MANAGER'].includes(String((user as any).supplierRole))
      ? [{ id: 'supplier-shop', label: 'Shop page', icon: Store }]
      : []),
    { id: 'supplier-inventory', label: 'Inventory', icon: ShoppingCart },
    { id: 'supplier-orders', label: 'Orders', icon: Receipt },
    // Analytics is a dropdown of two pages (user, 2026-12-12): Business intelligence and All transactions.
    { id: 'supplier-analytics', label: 'Analytics', icon: BarChart3, children: [
      { id: 'supplier-analytics', label: 'Business intelligence', icon: BarChart3 },
      { id: 'supplier-transactions', label: 'All transactions', icon: Receipt },
    ] as { id: string; label: string; icon: React.FC<any> }[] },
    // ⚠️ A SUPPLIER-role user renders THIS sidebar, never the shared one in
    // `sidebar/menus.ts`. `SUPPLIER_ITEMS` there only applies when an ADMIN
    // switches to the supplier audience, so an entry added only to that list
    // is invisible to every actual supplier (2026-08-05).
    { id: 'supplier-import', label: 'Import Products', icon: Upload },
  ].filter((it: any) => isManagerRole || !STAFF_HIDDEN.includes(it.id));

  /**
   * Management children — the same shape the clinic and admin sidebars use:
   * every section of the account is its own sidebar entry, not a tab you can
   * only reach by landing on Account first.
   *
   * Branches and Personnel ARE tabs of `SupplierManagementView`; App.tsx
   * already routes `supplier-branches` / `supplier-employees` straight to them
   * with `initialTab`, so nothing new is needed server-side — they were simply
   * never listed here (user, 2026-09-12).
   */
  /**
   * ⚠️ PRUNED BY SUPPLIER ROLE, not just listed.
   *
   * `GET /supplier-employees` is `requireSupplierRole(['MANAGER'])` — OWNER
   * passes, MANAGER passes, a CASHIER or DRIVER gets a 403. Listing Personnel
   * unconditionally put a nav item in front of staff that answers "Permission
   * needed · Insufficient permissions" (user, 2026-09-12, on the demo cashier).
   * A permission the account does not have is not something to sell — it is
   * something to leave out; that is the difference between this and a PLAN
   * lock, which we always show and price (`UpgradeGate`).
   *
   * Branches is deliberately NOT pruned: only the WRITES on that router carry
   * `manage`, so a cashier can legitimately read the branch list.
   */
  // `supplierRole` is not on the `User` type yet (App.tsx casts the same way
  // for SupplierInventoryView's `canManage`); the value is on the payload.
  const supplierRole = (user as any)?.supplierRole as string | undefined;
  const canManageStaff = !supplierRole || ['OWNER', 'MANAGER'].includes(String(supplierRole));

  /**
   * Branches is a plan capability. It stays VISIBLE and locked rather than
   * disappearing: a supplier who cannot find the feature concludes it does not
   * exist, where one who can see it locked knows what upgrading buys. Clicking
   * goes to Billing — the place that answers the question the lock raises.
   */
  const canUseBranches = hasFeature(access, 'supplier:branches');

  const managementSubItems = [
    { id: 'supplier-management', label: 'Account', icon: Building2 },
    { id: 'supplier-branches', label: 'Branches', icon: GitBranch, locked: !canUseBranches },
    ...(canManageStaff ? [{ id: 'supplier-employees', label: 'Personnel', icon: Users }] : []),
    { id: 'supplier-billing', label: 'Billing', icon: CreditCard },
  ];

  const isManagementActive = MANAGEMENT_VIEWS.includes(activeView);

  const handleMouseEnter = (e: React.MouseEvent, itemId: string) => {
    if (!isCollapsed || isMobileOpen) return;
    if (hoverTimeoutRef.current) {
      window.clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    setHoveredItemTop(rect.top);
    setActiveHoverId(itemId);
  };

  const handleMouseLeave = () => {
    if (!isCollapsed || isMobileOpen) return;
    hoverTimeoutRef.current = window.setTimeout(() => {
      setActiveHoverId(null);
    }, 200);
  };

  const sidebarBg = isDarkMode ? 'bg-zinc-950' : 'bg-mist';

  const NavItem = ({ item }: { item: { id: string; label: string; icon: React.FC<any> } }) => {
    const isActive = activeView === item.id || (item.id === 'supplier-employees' && activeView === 'supplier-employee-profile');
    const isHovered = activeHoverId === item.id;
    const locked = lockedView(item.id);
    return (
      <div
        className="relative group/menuitem"
        onMouseEnter={(e) => handleMouseEnter(e, item.id)}
        onMouseLeave={handleMouseLeave}
      >
        <button
          // A locked row is a signpost, not a dead end — Billing is where the
          // question it raises gets answered.
          onClick={() => { setView(locked ? 'supplier-billing' : item.id); setIsMobileOpen(false); }}
          title={locked ? `${item.label} — available on a higher plan` : undefined}
          className={`w-full flex items-center gap-3 p-3 rounded-xl text-[9px] font-black transition-all relative group/btn ${
            isActive
              ? 'bg-seafoam text-white shadow-lg shadow-seafoam/20'
              : locked
              ? 'text-pine/25 dark:text-zinc-600 hover:text-seafoam hover:bg-white/40 dark:hover:bg-white/5'
              : 'text-pine/60 dark:text-zinc-500 hover:text-seafoam hover:bg-white/40 dark:hover:bg-white/5'
          }`}
        >
          <item.icon size={16} className="shrink-0 transition-transform group-hover/btn:scale-110" />
          {(!isCollapsed || isMobileOpen) && (
            <span className="uppercase tracking-widest truncate flex-1 text-left">{item.label}</span>
          )}
          {locked && (!isCollapsed || isMobileOpen) && <Lock size={11} className="shrink-0 opacity-70" />}
        </button>
        {isCollapsed && !isMobileOpen && isHovered && (
          <div
            className="fixed z-[200] animate-in fade-in slide-in-from-left-2 duration-150 flex items-center"
            style={{ top: hoveredItemTop + 8, left: 70 }}
            onMouseEnter={() => { if (hoverTimeoutRef.current) window.clearTimeout(hoverTimeoutRef.current); }}
            onMouseLeave={handleMouseLeave}
          >
            <div className="w-4 h-8" />
            <div className="px-3 py-2 bg-pine text-white text-[8px] font-black uppercase tracking-[0.2em] rounded-lg shadow-2xl border border-white/10 whitespace-nowrap flex items-center relative">
              <div className="absolute -left-1 w-2 h-2 bg-pine rotate-45 border-l border-b border-white/10"></div>
              {item.label}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 md:hidden z-[90] animate-in fade-in duration-300"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <aside className={`${sidebarBg} flex flex-col h-screen fixed left-0 top-0 z-[100] transition-all duration-500 ease-in-out border-r border-seafoam/20 dark:border-zinc-800 shadow-xl
        w-64 ${isCollapsed ? 'md:w-20' : 'md:w-64'}
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden md:flex absolute -right-3 top-10 w-6 h-6 bg-seafoam rounded-full items-center justify-center text-white border-2 border-white dark:border-zinc-950 shadow-xl hover:scale-110 transition-transform z-[110]"
        >
          {isCollapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
        </button>

        {/* Logo — THE SUPPLIER'S OWN, not a hardcoded factory.
            The Quick Icon picker on Account → Appearance writes `logoUrl`, and
            the profile preview beside it updated while this stayed 🏭 forever
            (user, 2026-09-12: *"sidebar didnt update the logo avatar"*). It is
            read from `user.supplier` — which `applySupplierUpdate` refreshes on
            save — so the pick lands here without a reload.
            `ClinicLogo` is misnamed for this use but is exactly the right
            renderer: it decides emoji-vs-<img> from the value and falls back on
            a broken image. */}
        <div className="p-5 flex items-center gap-3 border-b border-seafoam/10 dark:border-zinc-800 h-20 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-white dark:bg-zinc-900 flex items-center justify-center text-lg shadow-lg shrink-0 overflow-hidden">
            <ClinicLogo logo={liveSupplier?.logoUrl} fallback="🏭" />
          </div>
          {(!isCollapsed || isMobileOpen) && (
            <div className="animate-in fade-in slide-in-from-left-2 overflow-hidden min-w-0">
              <h1 className="text-pine dark:text-zinc-100 font-black text-base tracking-tighter leading-none uppercase truncate">{supplierName}</h1>
              <p
                className={`text-[7px] font-black uppercase tracking-widest mt-0.5 truncate ${
                  plan.tone === 'warn'
                    ? 'text-red-500'
                    : plan.tone === 'trial'
                      ? 'text-amber-600 dark:text-amber-500'
                      : 'text-seafoam/70 dark:text-zinc-500'
                }`}
                title={plan.text}
              >
                {plan.text}
              </p>
            </div>
          )}
        </div>

        {/* BRANCH SCOPE — between the header and the nav, exactly where the
            clinic and admin sidebars put their own scope picker.
            ⚠️ A SUPPLIER-role user renders THIS sidebar, never the shared one
            (see the note on `mainItems` above), so the shared
            `SupplierSearchDropdown` mounted in `sidebar/Sidebar.tsx` never
            reached an actual supplier — they had only the full-screen "Switch
            Branch" takeover off the top nav. */}
        {isManagerRole && <SupplierBranchDropdown isCollapsed={isCollapsed && !isMobileOpen} />}

        {/* Navigation */}
        <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto custom-scrollbar">
          {/* The till, above everything else and styled as a door rather than a
              tab — it leaves the portal for a full-screen app, and for a
              cashier it is the only thing on this list they need. */}
          <div
            className="relative group/menuitem mb-3"
            onMouseEnter={(e) => handleMouseEnter(e, '__till')}
            onMouseLeave={handleMouseLeave}
          >
            <button
              onClick={openTill}
              className="w-full flex items-center gap-3 p-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all bg-pine text-white hover:opacity-90 dark:bg-zinc-100 dark:text-pine shadow-lg shadow-pine/20"
            >
              <Store size={16} className="shrink-0" />
              {(!isCollapsed || isMobileOpen) && <span className="flex-1 text-left">Open till</span>}
            </button>
            {isCollapsed && !isMobileOpen && activeHoverId === '__till' && (
              <div
                className="fixed z-[200] animate-in fade-in slide-in-from-left-2 duration-150 flex items-center"
                style={{ top: hoveredItemTop + 8, left: 70 }}
                onMouseEnter={() => { if (hoverTimeoutRef.current) window.clearTimeout(hoverTimeoutRef.current); }}
                onMouseLeave={handleMouseLeave}
              >
                <div className="w-4 h-8" />
                <div className="px-3 py-2 bg-pine text-white text-[8px] font-black uppercase tracking-[0.2em] rounded-lg shadow-2xl border border-white/10 whitespace-nowrap relative">
                  <div className="absolute -left-1 w-2 h-2 bg-pine rotate-45 border-l border-b border-white/10"></div>
                  Open till
                </div>
              </div>
            )}
          </div>

          {/* Main nav items */}
          {mainItems.map((item: any) => {
            if (!item.children) return <NavItem key={item.id} item={item} />;
            const groupActive = item.children.some((c: any) => c.id === activeView);
            const locked = lockedView(item.id);
            const expanded = !isCollapsed || isMobileOpen;
            return (
              <div key={item.id}>
                <button
                  onClick={() => {
                    if (locked) { setView('supplier-billing'); setIsMobileOpen(false); return; }
                    if (!expanded) { setView(item.children[0].id); return; }
                    const opening = !analyticsOpen;
                    setAnalyticsOpen(opening);
                    if (opening && !groupActive) setView(item.children[0].id);
                  }}
                  title={locked ? `${item.label} — available on a higher plan` : item.label}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl text-[9px] font-black transition-all ${
                    groupActive && (!analyticsOpen || !expanded)
                      ? 'bg-seafoam text-white shadow-lg shadow-seafoam/20'
                      : locked ? 'text-pine/25 dark:text-zinc-600 hover:text-seafoam hover:bg-white/40 dark:hover:bg-white/5'
                      : 'text-pine/60 dark:text-zinc-500 hover:text-seafoam hover:bg-white/40 dark:hover:bg-white/5'
                  }`}
                >
                  <item.icon size={16} className="shrink-0" />
                  {expanded && <span className="uppercase tracking-widest truncate flex-1 text-left">{item.label}</span>}
                  {locked && expanded && <Lock size={11} className="shrink-0 opacity-70" />}
                  {expanded && !locked && <ChevronDown size={12} className={`shrink-0 transition-transform duration-300 ${analyticsOpen ? 'rotate-180' : ''}`} />}
                </button>
                {expanded && analyticsOpen && !locked && (
                  <div className="ml-4 mt-1 mb-1 space-y-0.5 border-l-2 border-seafoam/20 dark:border-zinc-700 pl-3">
                    {item.children.map((c: any) => (
                      <button
                        key={c.id}
                        onClick={() => { setView(c.id); setIsMobileOpen(false); }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${
                          activeView === c.id ? 'bg-seafoam text-white shadow-md shadow-seafoam/20' : 'text-pine/50 dark:text-zinc-500 hover:text-seafoam hover:bg-white/40 dark:hover:bg-white/5'
                        }`}
                      >
                        <c.icon size={13} className="shrink-0" />
                        <span className="flex-1 text-left">{c.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Supplier Management dropdown — owner and manager only */}
          {isManagerRole && <div className={`pt-3 mt-2 border-t border-seafoam/10 dark:border-zinc-800`}>
            {(!isCollapsed || isMobileOpen) && (
              <p className="px-3 mb-1 text-[7px] font-black uppercase tracking-[0.3em] text-pine/30 dark:text-zinc-600">Management</p>
            )}

            {/* Dropdown trigger */}
            <div
              className="relative group/menuitem"
              onMouseEnter={(e) => (isCollapsed && !isMobileOpen) && handleMouseEnter(e, '__management')}
              onMouseLeave={handleMouseLeave}
            >
              <button
                onClick={() => {
                  if (isCollapsed && !isMobileOpen) {
                    setView(managementSubItems[0].id);
                    return;
                  }
                  /**
                   * Opening a group NAVIGATES to its first item as well as
                   * expanding it (user, 2026-08-23: *"not opening first menu in
                   * sidebar menu"*). Clicking "Management" used to do nothing
                   * but reveal two children, so reaching Account — the thing
                   * the group is mostly for — always took two clicks.
                   *
                   * ⚠️ Only on the way OPEN. Collapsing a group you are already
                   * inside must not fire a navigation, or closing the tray
                   * would yank you off the page you are reading.
                   */
                  const opening = !managementOpen;
                  setManagementOpen(opening);
                  if (opening && !isManagementActive) {
                    setView(managementSubItems[0].id);
                    setIsMobileOpen(false);
                  }
                }}
                className={`w-full flex items-center gap-3 p-3 rounded-xl text-[9px] font-black transition-all group/btn ${
                  isManagementActive
                    ? 'bg-seafoam/10 text-seafoam dark:text-seafoam'
                    : 'text-pine/60 dark:text-zinc-500 hover:text-seafoam hover:bg-white/40 dark:hover:bg-white/5'
                }`}
              >
                <Settings2 size={16} className="shrink-0 transition-transform group-hover/btn:scale-110" />
                {(!isCollapsed || isMobileOpen) && (
                  <>
                    <span className="uppercase tracking-widest flex-1 text-left">Management</span>
                    <ChevronDown
                      size={12}
                      className={`shrink-0 transition-transform duration-300 ${managementOpen ? 'rotate-180' : ''}`}
                    />
                  </>
                )}
              </button>

              {/* Collapsed tooltip */}
              {isCollapsed && !isMobileOpen && activeHoverId === '__management' && (
                <div
                  className="fixed z-[200] animate-in fade-in slide-in-from-left-2 duration-150 flex items-center"
                  style={{ top: hoveredItemTop + 8, left: 70 }}
                  onMouseEnter={() => { if (hoverTimeoutRef.current) window.clearTimeout(hoverTimeoutRef.current); }}
                  onMouseLeave={handleMouseLeave}
                >
                  <div className="w-4 h-8" />
                  <div className="px-3 py-2 bg-pine text-white text-[8px] font-black uppercase tracking-[0.2em] rounded-lg shadow-2xl border border-white/10 whitespace-nowrap relative">
                    <div className="absolute -left-1 w-2 h-2 bg-pine rotate-45 border-l border-b border-white/10"></div>
                    Management
                  </div>
                </div>
              )}
            </div>

            {/* Sub-items (expanded only) */}
            {(!isCollapsed || isMobileOpen) && managementOpen && (
              <div className="ml-4 mt-1 space-y-0.5 border-l-2 border-seafoam/20 dark:border-zinc-700 pl-3 animate-in slide-in-from-top-2 duration-200">
                {managementSubItems.map(item => {
                  const isActive = activeView === item.id;
                  const locked = !!(item as any).locked;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        // A locked row is a signpost, not a dead end.
                        setView(locked ? 'supplier-billing' : item.id);
                        setIsMobileOpen(false);
                      }}
                      title={locked ? 'Multiple branches — available on a higher plan' : undefined}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${
                        isActive
                          ? 'bg-seafoam text-white shadow-md shadow-seafoam/20'
                          : locked
                          ? 'text-pine/30 dark:text-zinc-600 hover:text-seafoam hover:bg-white/40 dark:hover:bg-white/5'
                          : 'text-pine/50 dark:text-zinc-500 hover:text-seafoam hover:bg-white/40 dark:hover:bg-white/5'
                      }`}
                    >
                      <item.icon size={13} className="shrink-0" />
                      <span className="flex-1 text-left">{item.label}</span>
                      {locked && <Lock size={10} className="shrink-0 opacity-70" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>}
        </nav>

        {/* Dark Mode Toggle */}
        <div className="p-4 border-t border-seafoam/10 dark:border-zinc-800 shrink-0">
          <div className={`flex items-center bg-white/40 dark:bg-zinc-900/40 rounded-xl border border-seafoam/5 transition-all p-1 gap-1 ${(isCollapsed && !isMobileOpen) ? 'flex-col' : 'justify-between'}`}>
            <button onClick={toggleDarkMode} className={`flex-1 p-2 rounded-lg transition-all flex items-center justify-center ${!isDarkMode ? 'bg-seafoam text-white shadow-md' : 'text-pine/30 dark:text-mist/30 hover:text-pine'}`}>
              <div className="relative group/tool">
                <Sun size={(isCollapsed && !isMobileOpen) ? 12 : 14} />
                {(isCollapsed && !isMobileOpen) && (
                  <div className="fixed left-20 ml-2 px-2 py-1 bg-pine text-white text-[7px] font-black uppercase tracking-widest rounded opacity-0 group-hover/tool:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-[300]">Light Mode</div>
                )}
              </div>
            </button>
            <button onClick={toggleDarkMode} className={`flex-1 p-2 rounded-lg transition-all flex items-center justify-center ${isDarkMode ? 'bg-seafoam text-white shadow-md' : 'text-pine/30 dark:text-mist/30 hover:text-pine'}`}>
              <div className="relative group/tool">
                <Moon size={(isCollapsed && !isMobileOpen) ? 12 : 14} />
                {(isCollapsed && !isMobileOpen) && (
                  <div className="fixed left-20 ml-2 px-2 py-1 bg-pine text-white text-[7px] font-black uppercase tracking-widest rounded opacity-0 group-hover/tool:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-[300]">Dark Mode</div>
                )}
              </div>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default SupplierSidebar;
