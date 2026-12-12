import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, BarChart3, Boxes, Check, CheckCircle2, Clock, DollarSign, Edit, Eye, EyeOff, Globe, LayoutGrid, ListChecks, Package as PackageIcon, Plus, Power, ShoppingCart, Star, Table as TableIcon, Trash2, TrendingUp, Truck, Wallet, XCircle,
  Store,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  Legend
} from 'recharts';
import { useAuth } from '../../../contexts/AuthContext';
import { useSupplierBranch } from '../../../contexts/SupplierBranchContext';
import SupplierSearchDropdown from '../../shared/layout/sidebar/SupplierSearchDropdown';
import { supplierProductsAPI } from '../../../services/modules/supplierProducts.api';
import { supplierOrdersAPI } from '../../../services/modules/supplierOrders.api';
import { supplierBiAPI, type SupplierBiReport } from '../../../services/modules/supplierBi.api';
import { supplierPosAPI, type PosTotals } from '../../../services/modules/supplierPos.api';
import { supplierSubscriptionAPI, type SupplierSubscription } from '../../../services/modules/supplierSubscription.api';
import { suppliersAPI, CreateSupplierData } from '../../../services/modules/suppliers.api';
import { toast } from '../../../services/utils/toast';
import { dialog } from '../../../services';
import type { PurchaseOrder } from '../../../services/modules/purchaseOrders.api';
import type { SupplierProduct } from '../../../services/modules/supplierProducts.api';
import type { Supplier } from '../../../services/modules/suppliers.api';
import { DateRangePicker, DateRange } from '../../shared/common/DateRangePicker';
import SupplierWallet from '../billing/SupplierWallet';

type Tab = 'overview' | 'wallet' | 'directory';

const STATUS_COLORS: Record<string, string> = {
  DRAFT: '#94a3b8',
  SUBMITTED: '#f59e0b',
  APPROVED: '#3b82f6',
  ORDERED: '#a855f7',
  PARTIALLY_RECEIVED: '#06b6d4',
  RECEIVED: '#10b981',
  COMPLETED: '#22c55e',
  CANCELLED: '#ef4444',
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  APPROVED: 'Approved',
  ORDERED: 'Ordered',
  PARTIALLY_RECEIVED: 'Partially Received',
  RECEIVED: 'Received',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

// ── Dashboard building blocks (redesign, user 2026-11-12: "each card its own
// colour", better spacing and graphics) ──────────────────────────────────────

const CHART_COLORS = ['#1f7a52', '#F2A41C', '#6366f1', '#0ea5e9', '#ec4899', '#14b8a6', '#a855f7', '#f97316'];

const money = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compact = (n: number) => Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(n);

type KpiTone = 'pine' | 'ocean' | 'gold' | 'violet';
const KPI_TONES: Record<KpiTone, { bg: string; text: string; sub: string; chip: string; spark: string }> = {
  pine:   { bg: 'bg-gradient-to-br from-[#0f3d29] via-[#144E35] to-[#1f7a52]', text: 'text-white',     sub: 'text-emerald-100/80', chip: 'bg-white/15 text-white',        spark: '#a7f3d0' },
  ocean:  { bg: 'bg-gradient-to-br from-[#0c4a6e] via-[#0369a1] to-[#0ea5e9]', text: 'text-white',     sub: 'text-sky-100/80',     chip: 'bg-white/15 text-white',        spark: '#bae6fd' },
  gold:   { bg: 'bg-gradient-to-br from-[#F2A41C] via-[#f59e0b] to-[#fbbf24]', text: 'text-[#3d2a05]', sub: 'text-[#3d2a05]/70',   chip: 'bg-white/30 text-[#3d2a05]',    spark: '#fff7ed' },
  violet: { bg: 'bg-gradient-to-br from-[#4c1d95] via-[#6d28d9] to-[#a855f7]', text: 'text-white',     sub: 'text-violet-100/80',  chip: 'bg-white/15 text-white',        spark: '#ddd6fe' },
};

const KpiCard: React.FC<{
  tone: KpiTone; icon: React.FC<any>; label: string; value: string; currency: string; foot: string;
  spark?: { month: string; revenue: number }[];
}> = ({ tone, icon: Icon, label, value, currency, foot, spark }) => {
  const t = KPI_TONES[tone];
  const hasSpark = !!spark && spark.some(s => s.revenue > 0);
  return (
    <div className={`relative overflow-hidden rounded-3xl p-6 shadow-lg shadow-slate-900/10 ${t.bg} ${t.text} min-h-[168px] flex flex-col`}>
      {/* Decorative rings */}
      <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
      <div className="absolute -right-2 -bottom-16 w-32 h-32 rounded-full bg-white/5" />
      <Icon className="absolute right-5 bottom-5 opacity-[0.12]" size={72} strokeWidth={1.5} />
      <div className="relative flex items-center justify-between">
        <p className={`text-[11px] font-black uppercase tracking-[0.14em] ${t.sub}`}>{label}</p>
        <span className={`w-9 h-9 rounded-xl grid place-items-center ${t.chip}`}><Icon size={17} /></span>
      </div>
      <p className="relative mt-4 leading-none">
        <span className={`text-[13px] font-black mr-1.5 ${t.sub}`}>{currency}</span>
        <span className="text-[28px] font-black tracking-tight tabular-nums">{value}</span>
      </p>
      <p className={`relative mt-2 text-[11px] font-semibold ${t.sub}`}>{foot}</p>
      {hasSpark && (
        <div className="relative mt-auto -mx-2 -mb-2 pt-3 h-12">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={spark} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
              <Area type="monotone" dataKey="revenue" stroke={t.spark} strokeWidth={2} fill={t.spark} fillOpacity={0.18} dot={false} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

/** A product / count card: a short title and one big number, in the same card style as the revenue card. */
const InsightCard: React.FC<{
  tone: KpiTone; icon: React.FC<any>; label: string; title: string; value: string; currency?: string; foot: string; onClick?: () => void;
}> = ({ tone, icon: Icon, label, title, value, currency, foot, onClick }) => {
  const t = KPI_TONES[tone];
  return (
    <button onClick={onClick} className={`relative overflow-hidden rounded-3xl p-6 shadow-lg shadow-slate-900/10 text-left ${t.bg} ${t.text} min-h-[168px] flex flex-col ${onClick ? 'hover:brightness-105 transition' : 'cursor-default'}`}>
      <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
      <Icon className="absolute right-5 bottom-5 opacity-[0.12]" size={72} strokeWidth={1.5} />
      <div className="relative flex items-center justify-between w-full">
        <p className={`text-[11px] font-black uppercase tracking-[0.14em] ${t.sub}`}>{label}</p>
        <span className={`w-9 h-9 rounded-xl grid place-items-center ${t.chip}`}><Icon size={17} /></span>
      </div>
      <p className="relative mt-3 text-[15px] font-black leading-snug line-clamp-2 min-h-[2.5rem]">{title}</p>
      <p className="relative mt-1 leading-none">
        {currency && <span className={`text-[12px] font-black mr-1.5 ${t.sub}`}>{currency}</span>}
        <span className="text-[24px] font-black tracking-tight tabular-nums">{value}</span>
      </p>
      <p className={`relative mt-2 text-[11px] font-semibold ${t.sub}`}>{foot}</p>
    </button>
  );
};

type SoftTone = 'violet' | 'emerald' | 'sky' | 'rose' | 'amber' | 'pine' | 'indigo';
const SOFT_TONES: Record<SoftTone, { tile: string; icon: string; num: string }> = {
  violet:  { tile: 'bg-violet-50 dark:bg-violet-500/10 border-violet-100 dark:border-violet-500/20',   icon: 'bg-violet-500 text-white',  num: 'text-violet-700 dark:text-violet-300' },
  emerald: { tile: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-100 dark:border-emerald-500/20', icon: 'bg-emerald-600 text-white', num: 'text-emerald-700 dark:text-emerald-300' },
  sky:     { tile: 'bg-sky-50 dark:bg-sky-500/10 border-sky-100 dark:border-sky-500/20',               icon: 'bg-sky-500 text-white',     num: 'text-sky-700 dark:text-sky-300' },
  rose:    { tile: 'bg-rose-50 dark:bg-rose-500/10 border-rose-100 dark:border-rose-500/20',           icon: 'bg-rose-500 text-white',    num: 'text-rose-700 dark:text-rose-300' },
  amber:   { tile: 'bg-amber-50 dark:bg-amber-500/10 border-amber-100 dark:border-amber-500/20',       icon: 'bg-amber-500 text-white',   num: 'text-amber-700 dark:text-amber-300' },
  pine:    { tile: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-100 dark:border-emerald-500/20', icon: 'bg-[#144E35] text-white',  num: 'text-[#144E35] dark:text-emerald-300' },
  indigo:  { tile: 'bg-indigo-50 dark:bg-indigo-500/10 border-indigo-100 dark:border-indigo-500/20',   icon: 'bg-indigo-500 text-white',  num: 'text-indigo-700 dark:text-indigo-300' },
};

const StatTile: React.FC<{ tone: SoftTone; icon: React.FC<any>; label: string; value: number; onClick?: () => void }> = ({ tone, icon: Icon, label, value, onClick }) => {
  const t = SOFT_TONES[tone];
  return (
    <button onClick={onClick} className={`group text-left rounded-2xl border p-5 flex items-center gap-4 transition-all hover:-translate-y-0.5 hover:shadow-md ${t.tile}`}>
      <span className={`w-12 h-12 rounded-2xl grid place-items-center shadow-sm shrink-0 ${t.icon}`}><Icon size={20} /></span>
      <span className="min-w-0">
        <span className={`block text-[28px] font-black leading-none tabular-nums ${t.num}`}>{value}</span>
        <span className="block mt-1.5 text-[11px] leading-tight font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">{label}</span>
      </span>
    </button>
  );
};

const Panel: React.FC<{
  tone: SoftTone; icon: React.FC<any>; title: string; count?: number; action?: React.ReactNode; className?: string; children: React.ReactNode;
}> = ({ tone, icon: Icon, title, count, action, className = '', children }) => {
  const t = SOFT_TONES[tone];
  return (
    <div className={`bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-3xl p-6 shadow-sm ${className}`}>
      <div className="flex items-center gap-3 mb-5">
        <span className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${t.icon}`}><Icon size={16} /></span>
        <h2 className="text-[15px] font-black tracking-tight text-pine dark:text-zinc-100">{title}</h2>
        {count !== undefined && (
          <span className={`text-[11px] font-black px-2 py-0.5 rounded-full border ${t.tile} ${t.num}`}>{count}</span>
        )}
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {children}
    </div>
  );
};

const EmptyState: React.FC<{ tone: SoftTone; icon: React.FC<any>; title: string; text: string }> = ({ tone, icon: Icon, title, text }) => {
  const t = SOFT_TONES[tone];
  return (
    <div className="flex flex-col items-center text-center py-8">
      <div className={`relative w-16 h-16 rounded-full grid place-items-center border ${t.tile}`}>
        <span className={`absolute inset-2 rounded-full opacity-20 ${t.icon}`} />
        <Icon size={24} className={`relative ${t.num}`} />
      </div>
      <p className="mt-3 text-[13px] font-black text-pine dark:text-zinc-100">{title}</p>
      <p className="mt-1 text-[12px] text-slate-400 dark:text-zinc-500 max-w-[240px]">{text}</p>
    </div>
  );
};

interface SupplierDashboardProps {
  setView?: (view: string, params?: any) => void;
}

const SupplierDashboard: React.FC<SupplierDashboardProps> = ({ setView }) => {
  const { user } = useAuth();
  const { branches, activeBranchIds } = useSupplierBranch();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [dateRange, setDateRange] = useState<DateRange | null>(null);
  /** The sales report for the picked dates: revenue, series, best and lowest sellers, expiring stock. */
  const [bi, setBi] = useState<SupplierBiReport | null>(null);
  const [biLocked, setBiLocked] = useState(false);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [products, setProducts] = useState<SupplierProduct[]>([]);
  const [subscription, setSubscription] = useState<SupplierSubscription | null>(null);
  /**
   * Over-the-counter takings from the till. Without these the dashboard read
   * clinic orders only and showed KES 0.00 on a day the till took KES 10,890
   * (user, 2026-11-12). Null = not loaded / not allowed (cashier, admin).
   */
  const [till, setTill] = useState<PosTotals | null>(null);
  const [allSuppliers, setAllSuppliers] = useState<Supplier[]>([]);
  // Admin Suppliers-directory tab: cards vs table.
  const [supplierDirView, setSupplierDirView] = useState<'cards' | 'table'>('cards');
  const [loading, setLoading] = useState(true);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const initialFetchDone = useRef(false);

  const role = user?.role;
  const isAdmin = role === 'SUPER_ADMIN' || role === 'MERCHANT_ADMIN';
  // Setup is an owner/manager job — see the onboarding card below.
  const supplierRole = (user as any)?.supplierRole as string | undefined;
  const canSetUp = !supplierRole || ['OWNER', 'MANAGER'].includes(String(supplierRole));
  // Wallet is the owner's alone (user, 2026-11-12). No supplierRole = the
  // account that created the supplier, i.e. the owner (same rule as above).
  const isSupplierOwner = !supplierRole || String(supplierRole) === 'OWNER';
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState<CreateSupplierData>({
    name: '',
    category: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    isActive: true,
    userEmail: '',
    userPassword: '',
    userName: '',
  });

  // The list of supplier IDs the admin has narrowed to. Empty array means
  // "all suppliers" — the X-Supplier-Id(s) header is omitted by the axios
  // interceptor and the backend returns aggregate data.
  const selectedSupplierIds = useMemo<string[]>(() => {
    try {
      const raw = localStorage.getItem('selectedSupplierIds');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }, []);

  const fetchData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      // For admins, also fetch the supplier roster so we can render the
      // platform-wide KPI cards regardless of current scope.
      // Bypass the 5-min axios cache on getMyOrders/getMyProducts — the
      // dashboard's KPIs (active orders, pending income, etc.) need to
      // reflect newly-created orders and stock changes immediately, not
      // 5 minutes later when the cache TTL expires.
      const ordersPromise = supplierOrdersAPI.getMyOrders({
        limit: 1000,
        supplierBranchIds: activeBranchIds.length > 0 ? activeBranchIds : undefined,
      }, { cache: false });
      const productsPromise = supplierProductsAPI.getMyProducts({ limit: 1000 }, { cache: false });
      const suppliersPromise = isAdmin
        ? suppliersAPI.getAll({ limit: 500 } as any)
        : Promise.resolve(null as any);
      // A supplier's own active subscription powers the onboarding checklist,
      // listing-quota tile, and plan status. Admins skip it (no single supplier).
      const subscriptionPromise = (!isAdmin && user?.supplier?.id)
        ? supplierSubscriptionAPI.getActive(String(user.supplier.id)).catch(() => null)
        : Promise.resolve(null as any);

      const tillPromise = (!isAdmin && user?.supplier?.id)
        ? supplierPosAPI.getTotals({ silent: true, showError: false } as any).catch(() => null)
        : Promise.resolve(null as any);

      const [ordersRes, productsRes, suppliersRes, subRes, tillRes] = await Promise.all([
        ordersPromise,
        productsPromise,
        suppliersPromise,
        subscriptionPromise,
        tillPromise,
      ]);
      setTill(tillRes && (tillRes as any).success ? (tillRes as any).data : null);
      setOrders(ordersRes.data.data || []);
      setProducts(productsRes.data.data || []);
      if (suppliersRes) {
        setAllSuppliers((suppliersRes.data?.data || suppliersRes.data?.suppliers || []) as Supplier[]);
      }
      if (subRes && (subRes as any).success) {
        setSubscription((subRes as any).data?.subscription ?? null);
      }
    } catch (err: any) {
      toast.error('Failed to load supplier data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Suppliers fetch for their own data; admins fetch even without a
    // user.supplier link.
    if (user?.supplier || isAdmin) {
      const silent = initialFetchDone.current;
      initialFetchDone.current = true;
      fetchData(silent);
    }
  }, [user, activeBranchIds, isAdmin]);

  // Admin supplier-card actions (mirror admin clinic cards).
  const handleToggleSupplierStatus = async (s: any) => {
    const next = (s as any).isActive === false;
    try {
      await suppliersAPI.update(Number(s.id), { isActive: next });
      setAllSuppliers((prev) => prev.map((x: any) => (String(x.id) === String(s.id) ? { ...x, isActive: next } : x)));
      toast.success(`Supplier ${next ? 'activated' : 'deactivated'}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update supplier status');
    }
  };

  const handleDeleteSupplier = async (s: any) => {
    const ok = await dialog.confirmDelete({
      title: 'Delete Supplier',
      message: 'This will permanently remove the supplier and all related data. This action cannot be undone.',
      entityName: s.name,
    });
    if (!ok) return;
    try {
      await suppliersAPI.delete(Number(s.id));
      setAllSuppliers((prev) => prev.filter((x: any) => String(x.id) !== String(s.id)));
      toast.success('Supplier deleted successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete supplier');
    }
  };

  // Filtered orders by active branches + date range
  // Everything on this page follows the date picker. It opens on today (the platform
  // admin's view keeps its all-time default).
  useEffect(() => {
    if (isAdmin) return;
    const end = new Date(); end.setHours(23, 59, 59, 999);
    // Always opens on TODAY (user, 2026-12-12); the picker widens it.
    const start = new Date(); start.setHours(0, 0, 0, 0);
    setDateRange((cur) => cur ?? { start, end });
  }, [isAdmin]);
  const rangeKey = `${dateRange?.start?.getTime() ?? ''}-${dateRange?.end?.getTime() ?? ''}`;
  useEffect(() => {
    if (isAdmin) return;
    let live = true;
    const to = dateRange?.end ? new Date(dateRange.end) : new Date();
    to.setHours(23, 59, 59, 999);
    const from = dateRange?.start ? new Date(dateRange.start) : new Date(to.getTime() - 3650 * 86_400_000);
    from.setHours(0, 0, 0, 0);
    supplierBiAPI.report({ from: from.toISOString(), to: to.toISOString(), branchIds: activeBranchIds.length ? activeBranchIds.map(String) : undefined }, { silent: true })
      .then((r: any) => {
        if (!live) return;
        if (r.status === 403) { setBiLocked(true); setBi(null); return; }
        setBiLocked(false);
        if (r.success && r.data) setBi(r.data);
      })
      .catch(() => { /* the cards fall back to orders-only figures */ });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, rangeKey, activeBranchIds.join(',')]);
  const filteredOrders = useMemo(() => {
    return orders.filter((o: any) => {
      if (dateRange?.start) {
        const d = new Date(o.createdAt || 0);
        if (d < dateRange.start) return false;
      }
      if (dateRange?.end) {
        const d = new Date(o.createdAt || 0);
        const end = new Date(dateRange.end); end.setHours(23, 59, 59, 999);
        if (d > end) return false;
      }
      return true;
    });
  }, [orders, activeBranchIds, branches, dateRange]);

  /**
   * Till takings, cut the same way the orders are: by the dashboard's date
   * range when one is picked, all time when not. Days are YYYY-MM-DD in the
   * shop's zone, compared as strings against the range's local dates.
   */
  const dayKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const tillStats = useMemo(() => {
    const days = till?.days ?? [];
    const now = new Date();
    const today = dayKey(now);
    const thisMonth = today.slice(0, 7);
    const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonth = dayKey(lm).slice(0, 7);
    const from = dateRange?.start ? dayKey(new Date(dateRange.start)) : null;
    const to = dateRange?.end ? dayKey(new Date(dateRange.end)) : null;
    const sum = (rows: typeof days) => rows.reduce((n, r) => n + r.total, 0);
    const cnt = (rows: typeof days) => rows.reduce((n, r) => n + r.count, 0);
    const inRange = from || to ? days.filter((r) => (!from || r.day >= from) && (!to || r.day <= to)) : null;
    const todayRows = days.filter((r) => r.day === today);
    return {
      range: inRange ? sum(inRange) : (till?.allTime.total ?? 0),
      rangeCount: inRange ? cnt(inRange) : (till?.allTime.count ?? 0),
      today: sum(todayRows),
      todayCount: cnt(todayRows),
      thisMonth: sum(days.filter((r) => r.day.startsWith(thisMonth))),
      lastMonth: sum(days.filter((r) => r.day.startsWith(lastMonth))),
      byMonth: (key: string) => sum(days.filter((r) => r.day.startsWith(key))),
    };
  }, [till, dateRange]);

  // Stats derived from filteredOrders + the till
  const stats = useMemo(() => {
    const active = filteredOrders.filter(o =>
      ['SUBMITTED', 'APPROVED', 'ORDERED', 'PARTIALLY_RECEIVED'].includes(o.status)
    );
    const completed = filteredOrders.filter(o => ['RECEIVED', 'COMPLETED'].includes(o.status));
    const cancelled = filteredOrders.filter(o => o.status === 'CANCELLED');
    const totalRevenue = completed.reduce(
      (sum, o) => sum + parseFloat((o as any).totalAmount?.toString() || '0'),
      0
    );
    const pendingPayments = active.reduce(
      (sum, o) => sum + parseFloat((o as any).totalAmount?.toString() || '0'),
      0
    );
    // Revenue this month
    const now = new Date();
    const revenueThisMonth = completed
      .filter(o => {
        const d = new Date((o as any).createdAt || 0);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((sum, o) => sum + parseFloat((o as any).totalAmount?.toString() || '0'), 0);
    // Revenue last month
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const revenueLastMonth = completed
      .filter(o => {
        const d = new Date((o as any).createdAt || 0);
        return d.getMonth() === lastMonth.getMonth() && d.getFullYear() === lastMonth.getFullYear();
      })
      .reduce((sum, o) => sum + parseFloat((o as any).totalAmount?.toString() || '0'), 0);
    const avgOrderValue = completed.length > 0 ? totalRevenue / completed.length : 0;
    // Orders completed today, to sit beside the till's today.
    const todayKey = dayKey(now);
    const ordersToday = completed
      .filter(o => dayKey(new Date((o as any).createdAt || 0)) === todayKey)
      .reduce((sum, o) => sum + parseFloat((o as any).totalAmount?.toString() || '0'), 0);
    const allThisMonth = revenueThisMonth + tillStats.thisMonth;
    const allLastMonth = revenueLastMonth + tillStats.lastMonth;
    const monthGrowth = allLastMonth > 0
      ? ((allThisMonth - allLastMonth) / allLastMonth) * 100
      : null;
    return {
      ordersRevenue: totalRevenue,
      tillRevenue: tillStats.range,
      totalRevenue: totalRevenue + tillStats.range,
      ordersThisMonth: revenueThisMonth,
      tillThisMonth: tillStats.thisMonth,
      todayRevenue: ordersToday + tillStats.today,
      tillToday: tillStats.today,
      tillTodayCount: tillStats.todayCount,
      ordersToday,
      completedSales: completed.length + tillStats.rangeCount,
      pendingPayments,
      totalProducts: products.length,
      activeOrders: active.length,
      completedOrders: completed.length,
      cancelledOrders: cancelled.length,
      revenueThisMonth: allThisMonth,
      revenueLastMonth: allLastMonth,
      avgOrderValue,
      monthGrowth,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredOrders, products, tillStats]);

  // Revenue by month for last 6 months
  const revenueByMonth = useMemo(() => {
    const months: Record<string, number> = {};
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toLocaleString('default', { month: 'short', year: '2-digit' });
      months[key] = 0;
    }
    filteredOrders.forEach(o => {
      if (!['RECEIVED', 'COMPLETED'].includes(o.status)) return;
      const d = new Date((o as any).createdAt || Date.now());
      const key = d.toLocaleString('default', { month: 'short', year: '2-digit' });
      if (key in months) {
        months[key] += parseFloat((o as any).totalAmount?.toString() || '0');
      }
    });
    // ...plus the till's takings for the same months.
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toLocaleString('default', { month: 'short', year: '2-digit' });
      months[key] += tillStats.byMonth(dayKey(d).slice(0, 7));
    }
    return Object.entries(months).map(([month, revenue]) => ({ month, revenue }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredOrders, tillStats]);
  // The revenue line: the sales report's own buckets (days, or months for long ranges) when we have it.
  const chartData = useMemo(() => {
    if (isAdmin || !bi) return revenueByMonth;
    return bi.series.points.map((pt) => ({
      month: new Date(pt.bucket).toLocaleDateString(undefined, bi.series.grain === 'month' ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' }),
      revenue: pt.total,
    }));
  }, [isAdmin, bi, revenueByMonth]);

  // Orders by status for PieChart
  const ordersByStatus = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredOrders.forEach(o => {
      counts[o.status] = (counts[o.status] || 0) + 1;
    });
    return Object.entries(counts).map(([status, count]) => ({
      name: STATUS_LABELS[status] || status,
      value: count,
      color: STATUS_COLORS[status] || '#94a3b8',
    }));
  }, [filteredOrders]);

  // Top ordering branches
  const topBranches = useMemo(() => {
    const totals: Record<string, { name: string; total: number }> = {};
    filteredOrders.forEach((o: any) => {
      if (!o.clinic) return;
      const id = String(o.clinic.id);
      if (!totals[id]) totals[id] = { name: o.clinic.name, total: 0 };
      totals[id].total += parseFloat(o.totalAmount?.toString() || '0');
    });
    return Object.values(totals)
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [filteredOrders]);

  // Products by … (category, animal, stock, price, maker, unit, visibility).
  const [productsBy, setProductsBy] = useState<'category' | 'animal' | 'stock' | 'price' | 'maker' | 'unit' | 'visibility'>('category');
  const productsByData = useMemo(() => {
    const counts: Record<string, number> = {};
    const bump = (k: string) => { counts[k] = (counts[k] || 0) + 1; };
    products.forEach((p: any) => {
      switch (productsBy) {
        case 'animal': {
          const sp: string[] = Array.isArray(p.metadata?.species) ? p.metadata.species : [];
          if (sp.length === 0) bump('Any animal'); else sp.forEach(bump);
          break;
        }
        case 'stock': {
          const q = Number(p.stockQty ?? 0), low = Number(p.lowStockThreshold ?? 0);
          bump(q <= 0 ? 'Out of stock' : q <= low ? 'Low stock' : 'In stock');
          break;
        }
        case 'price': {
          const v = Number(p.unitPrice ?? 0);
          bump(v < 500 ? 'Under 500' : v < 2000 ? '500 – 1,999' : v < 5000 ? '2,000 – 4,999' : '5,000 and over');
          break;
        }
        case 'maker': bump((p.manufacturer || '').trim() || 'Not set'); break;
        case 'unit': bump(p.unit || 'each'); break;
        case 'visibility': bump(p.isAvailable === false ? 'Hidden from clinics' : 'Shown to clinics'); break;
        default: bump(p.category || 'Uncategorised');
      }
    });
    let rows = Object.entries(counts).map(([category, count]) => ({ category, count }));
    if (productsBy === 'price') {
      const order = ['Under 500', '500 – 1,999', '2,000 – 4,999', '5,000 and over'];
      rows.sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
    } else if (productsBy === 'stock') {
      const order = ['In stock', 'Low stock', 'Out of stock'];
      rows.sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
    } else {
      rows.sort((a, b) => b.count - a.count);
      if (productsBy === 'maker' && rows.length > 9) {
        const rest = rows.slice(8).reduce((n, r2) => n + r2.count, 0);
        rows = [...rows.slice(0, 8), { category: 'Other makers', count: rest }];
      }
    }
    return rows;
  }, [products, productsBy]);
  const productsByCategory = productsByData;
  const PRODUCTS_BY_LABEL: Record<string, string> = {
    category: 'Category', animal: 'Animal', stock: 'Stock level', price: 'Price band', maker: 'Maker', unit: 'Sold by', visibility: 'Shown or hidden',
  };

  // Admin-only platform metrics. Computed from the suppliers roster + the
  // currently-scoped orders/products. When the admin has narrowed to one or
  // a few suppliers, "in scope" reflects that; "All Suppliers" cards still
  // count the full roster.
  //
  // IMPORTANT: this useMemo must live above the early `if (loading)` return
  // below — otherwise the hook count differs between the loading and loaded
  // renders and React throws #310 ("Rendered more hooks than during the
  // previous render").
  const adminStats = useMemo(() => {
    if (!isAdmin) return null;
    const total = allSuppliers.length;
    const active = allSuppliers.filter(s => (s as any).isActive !== false).length;
    const inactive = total - active;
    const inScope = selectedSupplierIds.length === 0
      ? allSuppliers
      : allSuppliers.filter(s => selectedSupplierIds.includes(String(s.id)));

    // Orders + products are already scoped (header-driven). Group by
    // supplier so we can rank top suppliers by order count regardless of
    // currency mix.
    const ordersBySupplier: Record<string, { id: string; name: string; count: number; revenue: number; currency: string }> = {};
    orders.forEach((o: any) => {
      const sId = String(o.supplierId || o.supplier?.id || 'unknown');
      const sName = o.supplier?.name || 'Unknown supplier';
      const sCurrency = o.supplier?.currency || o.currency || 'KES';
      if (!ordersBySupplier[sId]) {
        ordersBySupplier[sId] = { id: sId, name: sName, count: 0, revenue: 0, currency: sCurrency };
      }
      ordersBySupplier[sId].count += 1;
      if (['RECEIVED', 'COMPLETED'].includes(o.status)) {
        ordersBySupplier[sId].revenue += parseFloat(o.totalAmount?.toString() || '0');
      }
    });
    const topByCount = Object.values(ordersBySupplier)
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    return { total, active, inactive, inScope, topByCount };
  }, [isAdmin, allSuppliers, orders, selectedSupplierIds]);

  // ── Supplier-facing operational data (own dashboard, not admin) ───────────

  // Orders awaiting the supplier's action, newest first.
  const incomingOrders = useMemo(() => {
    const ACTIVE = ['SUBMITTED', 'APPROVED', 'ORDERED', 'PARTIALLY_RECEIVED'];
    return filteredOrders
      .filter(o => ACTIVE.includes(o.status))
      .sort((a, b) => new Date((b as any).createdAt || 0).getTime() - new Date((a as any).createdAt || 0).getTime());
  }, [filteredOrders]);

  // The supplier's own products at or below their low-stock threshold.
  const lowStockProducts = useMemo(() => {
    return products
      .map(p => ({ p, qty: p.stockQty ?? 0, threshold: p.lowStockThreshold ?? 10 }))
      .filter(x => x.qty <= x.threshold)
      .sort((a, b) => a.qty - b.qty);
  }, [products]);

  // Best sellers by units sold, from received/completed order line items.
  // Falls back to empty when the order payload carries no items.
  const bestSellers = useMemo(() => {
    const acc: Record<string, { name: string; units: number; revenue: number }> = {};
    filteredOrders.forEach((o: any) => {
      if (!['RECEIVED', 'COMPLETED'].includes(o.status)) return;
      (o.items || []).forEach((it: any) => {
        const key = String(it.supplierProductId || it.name);
        if (!acc[key]) acc[key] = { name: it.name, units: 0, revenue: 0 };
        acc[key].units += Number(it.quantity) || 0;
        acc[key].revenue += Number(it.totalPrice) || 0;
      });
    });
    return Object.values(acc).sort((a, b) => b.units - a.units).slice(0, 5);
  }, [filteredOrders]);

  // Listing quota parsed from the plan's feature copy ("... 100 product listings").
  const listingInfo = useMemo(() => {
    const feats = subscription?.package?.features || [];
    let limit: number | null = null;
    let unlimited = false;
    for (const f of feats) {
      if (/unlimited/i.test(f) && /listing/i.test(f)) { unlimited = true; break; }
      const m = f.match(/([\d,]+)\s*(?:product\s*)?listings/i);
      if (m) { limit = parseInt(m[1].replace(/,/g, ''), 10); break; }
    }
    return { limit, unlimited, used: products.length };
  }, [subscription, products.length]);

  // Onboarding checklist — hidden once every step is done.
  /**
   * Setup steps.
   *
   * ⚠️ "Subscribe to a plan" USED to be step one. It is gone because the plan
   * banner above now owns that decision, and having both meant "subscribe"
   * shouted twice on one screen for a single action.
   *
   * ⚠️ EVERY STEP MUST BE ONE THE VIEWER CAN DO.
   *
   * "Receive your first order" was here and is now gone (user, 2026-09-12:
   * *"do we need this?"*). It is a MILESTONE, not an action — nothing the
   * supplier clicks makes it happen, which a previous pass already noticed and
   * patched by removing its CTA. But it stayed in the DENOMINATOR, so a shop
   * that had finished everything it could possibly do still read "1 of 2 done"
   * and carried a setup card forever, waiting on a stranger. A checklist you
   * cannot finish is not a checklist, it is a nag.
   *
   * What replaced it is the setup that actually stops a listing from selling
   * well, and that the supplier CAN act on: stock behind the catalogue, and a
   * brand on the documents the clinic receives.
   */
  const onboarding = useMemo(() => {
    const steps = [
      {
        key: 'prod',
        label: 'Add your first product',
        desc: 'List what you sell so clinics can find and order it.',
        done: products.length > 0,
        cta: 'Add product',
        view: 'supplier-product-new',
        altCta: 'or import a price list',
        altView: 'supplier-import',
      },
      {
        key: 'brand',
        label: 'Add your logo and colours',
        desc: 'They go on every order, invoice and receipt a clinic gets from you.',
        done: !!(user?.supplier as any)?.logoUrl,
        cta: 'Set up branding',
        view: 'supplier-management',
      },
      {
        key: 'stock',
        label: 'Put stock behind your listings',
        desc: 'A clinic that orders what you cannot ship does not order twice.',
        done: branches.length > 0,
        cta: 'Open stockroom',
        view: 'supplier-inventory',
      },
    ];
    return { steps, complete: steps.every(s => s.done), doneCount: steps.filter(s => s.done).length };
  }, [products.length, branches.length, (user?.supplier as any)?.logoUrl]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-32 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-28 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const currency = (user?.supplier as any)?.currency || 'KES';

  const tabs: { id: Tab; label: string; icon: React.FC<any> }[] = [
    { id: 'overview',  label: isAdmin ? 'Charts' : 'Overview', icon: BarChart3 },
    // Admin-only: a directory (cards/table) of every supplier in scope.
    ...(isAdmin ? [{ id: 'directory' as Tab, label: 'Suppliers', icon: LayoutGrid }] : []),
    { id: 'wallet',    label: 'Wallet',    icon: Wallet     },
  ];

  return (
    <div className="space-y-5">
      {/* ── Admin: Platform overview ─────────────────────────────────────
          Visible only to SUPER_ADMIN / MERCHANT_ADMIN. Provides a top-level
          read of the supplier landscape and a Create CTA. The rest of the
          dashboard below adapts automatically to the current X-Supplier
          scope (one, many, or all). */}
      {isAdmin && adminStats && (
        <div className="space-y-4">
          {/* Header row */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-seafoam text-[10px] font-black uppercase tracking-[0.3em]">Platform · Suppliers</p>
              <h1 className="text-2xl sm:text-3xl font-black text-pine dark:text-zinc-100 tracking-tight">
                {selectedSupplierIds.length === 0
                  ? 'All Suppliers'
                  : selectedSupplierIds.length === 1
                    ? (adminStats.inScope[0]?.name || 'Selected supplier')
                    : `${selectedSupplierIds.length} suppliers in scope`}
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                {selectedSupplierIds.length === 0
                  ? 'Showing aggregated metrics across every supplier on the platform.'
                  : 'Use the search dropdown to widen or narrow this view.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 justify-end">
              {/* Search & scope: all suppliers, one, or several (user,
                  2026-10-28). Same scope as the sidebar switcher. */}
              <SupplierSearchDropdown isCollapsed={false} variant="page" />
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-pine dark:bg-zinc-100 text-white dark:text-pine rounded-xl text-[10px] font-black uppercase tracking-widest hover:opacity-90 transition-all shadow-sm"
              >
                <Plus size={13} /> New Supplier
              </button>
            </div>
          </div>

          {/* KPI cards — count-based, currency-agnostic so they hold up across
              mixed-currency suppliers */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-white dark:bg-zinc-900 border-2 border-blue-500/20 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-black text-slate-500 dark:text-zinc-500 uppercase tracking-wider">Total</p>
                <Truck size={14} className="text-blue-500" />
              </div>
              <p className="text-2xl font-black text-pine dark:text-zinc-100">{adminStats.total}</p>
            </div>
            <div className="bg-white dark:bg-zinc-900 border-2 border-emerald-500/20 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-black text-slate-500 dark:text-zinc-500 uppercase tracking-wider">Active</p>
                <CheckCircle2 size={14} className="text-emerald-500" />
              </div>
              <p className="text-2xl font-black text-pine dark:text-zinc-100">{adminStats.active}</p>
            </div>
            <div className="bg-white dark:bg-zinc-900 border-2 border-red-500/20 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-black text-slate-500 dark:text-zinc-500 uppercase tracking-wider">Inactive</p>
                <XCircle size={14} className="text-red-500" />
              </div>
              <p className="text-2xl font-black text-pine dark:text-zinc-100">{adminStats.inactive}</p>
            </div>
            <div className="bg-white dark:bg-zinc-900 border-2 border-purple-500/20 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-black text-slate-500 dark:text-zinc-500 uppercase tracking-wider">Products</p>
                <PackageIcon size={14} className="text-purple-500" />
              </div>
              <p className="text-2xl font-black text-pine dark:text-zinc-100">{products.length}</p>
            </div>
            <div className="bg-white dark:bg-zinc-900 border-2 border-amber-500/20 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-black text-slate-500 dark:text-zinc-500 uppercase tracking-wider">Orders</p>
                <Activity size={14} className="text-amber-500" />
              </div>
              <p className="text-2xl font-black text-pine dark:text-zinc-100">{orders.length}</p>
            </div>
          </div>

          {/* Top suppliers + In-scope list — moved into the Suppliers tab;
              kept here (disabled) for reference. */}
          {false && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
              <h2 className="text-sm font-black text-pine dark:text-zinc-100 uppercase tracking-tight mb-3">
                Top Suppliers · By Order Count
              </h2>
              {adminStats.topByCount.length === 0 ? (
                <p className="text-slate-400 dark:text-zinc-600 text-xs text-center py-6">No order activity in scope</p>
              ) : (
                <div className="space-y-1.5">
                  {adminStats.topByCount.map((s, i) => {
                    const max = Math.max(...adminStats.topByCount.map(t => t.count));
                    const pct = max > 0 ? (s.count / max) * 100 : 0;
                    return (
                      <button
                        key={s.id}
                        onClick={() => {
                          try {
                            localStorage.setItem('selectedSupplierIds', JSON.stringify([s.id]));
                          } catch {}
                          if (typeof window !== 'undefined') window.location.reload();
                        }}
                        className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-zinc-800 transition-all text-left"
                      >
                        <span className="w-5 text-[10px] font-black text-slate-400">{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-pine dark:text-zinc-100 truncate">{s.name}</p>
                          <div className="h-1 bg-slate-100 dark:bg-zinc-800 rounded-full mt-1 overflow-hidden">
                            <div className="h-full bg-seafoam" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                        <span className="text-[10px] font-black text-slate-500 dark:text-zinc-400 tabular-nums">
                          {s.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-black text-pine dark:text-zinc-100 uppercase tracking-tight">Suppliers in Scope</h2>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{adminStats.inScope.length}</span>
              </div>
              {adminStats.inScope.length === 0 ? (
                <p className="text-slate-400 dark:text-zinc-600 text-xs text-center py-6">No suppliers found</p>
              ) : (
                <div className="space-y-1 max-h-[280px] overflow-y-auto pr-1">
                  {adminStats.inScope.slice(0, 50).map(s => (
                    <button
                      key={String(s.id)}
                      onClick={() => {
                        try {
                          localStorage.setItem('selectedSupplierIds', JSON.stringify([String(s.id)]));
                        } catch {}
                        if (typeof window !== 'undefined') window.location.reload();
                      }}
                      className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-zinc-800 transition-all text-left"
                    >
                      <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-pine dark:text-zinc-100 font-black text-[10px] flex-shrink-0">
                        {(s.name || 'S').charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-pine dark:text-zinc-100 truncate">{s.name}</p>
                        {(s as any).category && (
                          <p className="text-[9px] font-bold uppercase tracking-widest text-seafoam truncate">
                            {(s as any).category}
                          </p>
                        )}
                      </div>
                      {(s as any).isActive === false ? (
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-red-500/10 text-red-500">Off</span>
                      ) : (
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500">On</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          )}

          {/* Currency caveat for cross-supplier views */}
          {selectedSupplierIds.length !== 1 && (
            <div className="flex items-start gap-2 px-3 py-2 bg-amber-500/5 border border-amber-500/20 rounded-lg text-[10px] text-amber-700 dark:text-amber-400">
              <Globe size={12} className="flex-shrink-0 mt-0.5" />
              <span>
                Aggregated revenue figures below mix per-supplier currencies — narrow to a single supplier in the context switcher for currency-accurate totals.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Admin keeps tabs: it has a Suppliers directory as well as charts and wallet. */}
      {isAdmin && (
      <div className="overflow-x-auto -mx-1 px-1">
        <div className="flex gap-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-1.5 shadow-sm min-w-max sm:min-w-0">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-pine dark:bg-zinc-100 text-white dark:text-pine shadow-sm'
                  : 'text-slate-500 dark:text-zinc-500 hover:text-pine dark:hover:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800'
              }`}
            >
              <tab.icon size={13} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      )}

      {/* Supplier toolbar (user, 2026-11-12): no tabs, no plan banner, no
          listings strip. Date range starts the page; Wallet sits at the far
          end and only the supplier's OWNER sees it. The plan lock still shows
          on the locked sidebar items. */}
      {!isAdmin && (
        // Sticks under the top bar while the page scrolls (user, 2026-12-12), so the
        // date range and the Wallet button stay in reach.
        <div className="sticky top-16 z-30 -mx-2 px-2 py-2 bg-[#f4f6f8]/95 dark:bg-zinc-950/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
          {activeTab === 'wallet' ? (
            <button
              onClick={() => setActiveTab('overview')}
              className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl text-[11px] font-black uppercase tracking-wider text-pine dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors shadow-sm"
            >
              <ArrowLeft size={14} /> Dashboard
            </button>
          ) : (
            <DateRangePicker value={dateRange} onChange={setDateRange} className="w-full sm:w-auto" buttonClassName="w-full sm:min-w-[340px] justify-between" />
          )}
          {isSupplierOwner && activeTab !== 'wallet' && (
            <button
              onClick={() => setActiveTab('wallet')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-br from-[#144E35] to-[#1f7a52] text-white text-[11px] font-black uppercase tracking-wider shadow-md shadow-emerald-900/20 hover:brightness-110 transition-all"
            >
              <Wallet size={15} /> Wallet
            </button>
          )}
        </div>
      )}

      {/* Overview */}
      {activeTab === 'overview' && (
      <div className="space-y-6">
          {isAdmin && <DateRangePicker value={dateRange} onChange={setDateRange} />}

          {/* Money row. A supplier's cards all follow the date picker (except stock expiry, which
              is about the shelf, not the dates). The platform admin keeps the original four. */}
          {!isAdmin ? (() => {
            const rev = bi ? bi.headline.revenue : stats.totalRevenue;
            const allTime = (till?.allTime.total ?? 0) + orders.filter((o: any) => ['RECEIVED', 'COMPLETED'].includes(o.status)).reduce((n: number, o: any) => n + Number(o.totalAmount || 0), 0);
            const d = bi?.headline.revenueDelta;
            const best = bi?.products.byRevenue?.[0] ?? null;
            const low = bi?.products.lowestByRevenue?.[0] ?? null;
            const exp = bi?.stock.expiring ?? [];
            const expValue = exp.reduce((n, e) => n + (e.value || 0), 0);
            const soonest = exp.length ? Math.min(...exp.map((e) => e.daysLeft)) : null;
            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                <KpiCard
                  tone="pine" icon={DollarSign} label="Revenue · this range"
                  value={money(rev)} currency={currency}
                  foot={`${d != null ? `${d >= 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(1)}% vs the period before · ` : ''}All time ${currency} ${money(allTime)}`}
                  spark={bi ? bi.series.points.map((pt) => ({ month: pt.bucket, revenue: pt.total })) : revenueByMonth}
                />
                <InsightCard
                  tone="ocean" icon={TrendingUp} label="Best performer"
                  title={best ? best.name : biLocked ? 'Included with Supplier Pro' : 'No sales in this range'}
                  value={best ? money(best.revenue) : '—'} currency={best ? currency : undefined}
                  foot={best ? `${best.units.toLocaleString()} sold${best.category ? ` · ${best.category}` : ''}` : 'Pick a longer range'}
                  onClick={biLocked ? () => setView?.('supplier-billing') : () => setView?.('supplier-analytics')}
                />
                <InsightCard
                  tone="gold" icon={AlertTriangle} label="Lowest performer"
                  title={low ? low.name : biLocked ? 'Included with Supplier Pro' : 'No sales in this range'}
                  value={low ? money(low.revenue) : '—'} currency={low ? currency : undefined}
                  foot={low ? `${low.units.toLocaleString()} sold${low.category ? ` · ${low.category}` : ''}` : 'Pick a longer range'}
                  onClick={() => setView?.('supplier-analytics')}
                />
                <InsightCard
                  tone="violet" icon={Clock} label="Expiring soon"
                  title={exp.length ? `${exp.length} batch${exp.length === 1 ? '' : 'es'} within 90 days` : biLocked ? 'Included with Supplier Pro' : 'Nothing expiring soon'}
                  value={exp.length ? money(expValue) : '—'} currency={exp.length ? currency : undefined}
                  foot={soonest != null ? `Soonest in ${soonest} day${soonest === 1 ? '' : 's'} · not date-filtered` : 'Stock on the shelf, not date-filtered'}
                  onClick={() => setView?.('supplier-inventory')}
                />
              </div>
            );
          })() : (
          <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            <KpiCard
              tone="pine" icon={DollarSign} label="Total revenue"
              value={money(stats.totalRevenue)} currency={currency}
              foot={till
                ? `${dateRange ? 'This range' : 'All time'} · till ${money(stats.tillRevenue)} + orders ${money(stats.ordersRevenue)}`
                : `${dateRange ? 'This range' : 'All time'} · completed orders`}
              spark={revenueByMonth}
            />
            <KpiCard
              tone="ocean" icon={TrendingUp} label="This month"
              value={money(stats.revenueThisMonth)} currency={currency}
              foot={stats.monthGrowth !== null
                ? `${stats.monthGrowth >= 0 ? '▲' : '▼'} ${Math.abs(stats.monthGrowth).toFixed(1)}% vs last month`
                : 'No sales last month to compare'}
              spark={revenueByMonth}
            />
            <KpiCard
              tone="gold" icon={Clock} label="Pending income"
              value={money(stats.pendingPayments)} currency={currency}
              foot={`${stats.activeOrders} active order${stats.activeOrders !== 1 ? 's' : ''}`}
            />
            {till ? (
              /* Today — the number an agrovet owner opens the dashboard for.
                 Replaces "Avg order value" for a shop with a till; a shop
                 with clinic orders only still gets the average. */
              <KpiCard
                tone="violet" icon={Activity} label="Today"
                value={money(stats.todayRevenue)} currency={currency}
                foot={`${stats.tillTodayCount} till sale${stats.tillTodayCount === 1 ? '' : 's'}${stats.ordersToday > 0 ? ` + orders ${money(stats.ordersToday)}` : ''}`}
              />
            ) : (
              <KpiCard
                tone="violet" icon={Activity} label="Avg order value"
                value={money(stats.avgOrderValue)} currency={currency}
                foot="Per completed order"
              />
            )}
          </div>
          </>
          )}

          {/* Count tiles — tinted, each its own colour */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <StatTile tone="violet" icon={ShoppingCart} label="Active orders" value={stats.activeOrders} onClick={() => setView?.('supplier-orders')} />
            <StatTile tone="emerald" icon={CheckCircle2} label={till ? 'Completed sales' : 'Completed'} value={till ? stats.completedSales : stats.completedOrders} onClick={() => setView?.('supplier-orders')} />
            <StatTile tone="sky" icon={PackageIcon} label="Products" value={stats.totalProducts} onClick={() => setView?.('supplier-products')} />
            <StatTile tone="rose" icon={XCircle} label="Cancelled" value={stats.cancelledOrders} onClick={() => setView?.('supplier-orders')} />
          </div>

          {/* Needs attention — orders to fulfil + low stock (supplier's own view) */}
          {!isAdmin && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <Panel
                className="lg:col-span-2" tone="emerald" icon={ShoppingCart} title="Orders to fulfil" count={incomingOrders.length}
                action={<button onClick={() => setView?.('supplier-orders')} className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-0.5">All <ArrowRight size={11} /></button>}
              >
                {incomingOrders.length === 0 ? (
                  <EmptyState tone="emerald" icon={Truck} title="No orders waiting" text="New clinic orders land here first." />
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {incomingOrders.slice(0, 5).map((o: any) => (
                      <button key={o.id} onClick={() => setView?.('supplier-orders', { orderId: String(o.id) })} className="w-full flex items-center gap-3 py-3 px-2 -mx-2 text-left rounded-xl hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 grid place-items-center text-emerald-700 dark:text-emerald-400 text-xs font-black shrink-0">
                          {(o.clinic?.name || 'C').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-bold text-pine dark:text-zinc-100 truncate">{o.clinic?.name || o.orderNumber}</p>
                          <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate">{o.orderNumber} · {new Date(o.createdAt).toLocaleDateString()}</p>
                        </div>
                        <span className="text-[13px] font-black text-pine dark:text-zinc-100 tabular-nums shrink-0">{currency} {Number(o.totalAmount || 0).toLocaleString()}</span>
                        <span className="text-[9px] font-black uppercase px-2 py-1 rounded-full shrink-0" style={{ backgroundColor: `${STATUS_COLORS[o.status] || '#94a3b8'}1a`, color: STATUS_COLORS[o.status] || '#94a3b8' }}>
                          {STATUS_LABELS[o.status] || o.status}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </Panel>

              <Panel tone="amber" icon={AlertTriangle} title="Low / out of stock" count={lowStockProducts.length}>
                {lowStockProducts.length === 0 ? (
                  <EmptyState tone="amber" icon={Boxes} title="All well stocked" text="Products at or below their low-stock level show here." />
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {lowStockProducts.slice(0, 5).map(({ p, qty, threshold }) => (
                      <button key={p.id} onClick={() => setView?.('supplier-product-edit', { productId: String(p.id) })} className="w-full py-3 px-2 -mx-2 text-left rounded-xl hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors">
                        <div className="flex items-center gap-2">
                          <p className="text-[13px] font-bold text-pine dark:text-zinc-100 truncate flex-1">{p.name}</p>
                          <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-full shrink-0 ${qty === 0 ? 'bg-red-500/10 text-red-500' : 'bg-amber-500/10 text-amber-600'}`}>
                            {qty === 0 ? 'Out' : `${qty} left`}
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-full mt-2 overflow-hidden">
                          <div className={`h-full rounded-full ${qty === 0 ? 'bg-red-500' : 'bg-amber-400'}`} style={{ width: `${Math.max(4, Math.min(100, (qty / Math.max(1, threshold)) * 100))}%` }} />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </Panel>
            </div>
          )}

          {/* Revenue trend */}
          <Panel
            tone="pine" icon={TrendingUp} title={isAdmin ? 'Revenue · last 6 months' : 'Revenue · picked dates'}
            action={<span className="text-[13px] font-black text-pine dark:text-zinc-100 tabular-nums">{currency} {money(chartData.reduce((s, m) => s + m.revenue, 0))}</span>}
          >
            <div className="relative">
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="supRevFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1f7a52" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#F2A41C" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="supRevStroke" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#144E35" />
                      <stop offset="100%" stopColor="#2fa36b" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="4 6" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={compact} width={48} allowDecimals={false} />
                  <Tooltip
                    cursor={{ stroke: '#1f7a52', strokeDasharray: '4 4' }}
                    formatter={(v: any) => [`${currency} ${money(Number(v))}`, 'Revenue']}
                    contentStyle={{ borderRadius: '14px', fontSize: '12px', border: 'none', boxShadow: '0 10px 30px rgba(15,23,42,0.12)' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="url(#supRevStroke)" strokeWidth={3} fill="url(#supRevFill)" dot={{ r: 4, fill: '#fff', stroke: '#1f7a52', strokeWidth: 2 }} activeDot={{ r: 6, fill: '#F2A41C', stroke: '#fff', strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
              {chartData.every(m => m.revenue === 0) && (
                <div className="absolute inset-0 grid place-items-center pointer-events-none">
                  <p className="px-4 py-2 rounded-full bg-white/90 dark:bg-zinc-900/90 text-[12px] font-bold text-slate-500 dark:text-zinc-400 shadow-sm">
                    No sales in these dates yet
                  </p>
                </div>
              )}
            </div>
          </Panel>

          {/* Orders by status + top clinics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Panel tone="violet" icon={BarChart3} title="Orders by status">
              {ordersByStatus.length === 0 ? (
                <EmptyState tone="violet" icon={BarChart3} title="No orders yet" text="Each order's stage shows here as a ring." />
              ) : (
                <div className="relative">
                  <ResponsiveContainer width="100%" height={230}>
                    <PieChart>
                      <Pie data={ordersByStatus} cx="50%" cy="45%" innerRadius={62} outerRadius={90} paddingAngle={3} cornerRadius={6} dataKey="value" stroke="none">
                        {ordersByStatus.map((entry, i) => (<Cell key={i} fill={entry.color} />))}
                      </Pie>
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
                      <Tooltip formatter={(v: any, name) => [v, name]} contentStyle={{ borderRadius: '14px', fontSize: '12px', border: 'none', boxShadow: '0 10px 30px rgba(15,23,42,0.12)' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute left-0 right-0 top-[45%] -translate-y-1/2 text-center pointer-events-none">
                    <p className="text-2xl font-black text-pine dark:text-zinc-100 leading-none">{filteredOrders.length}</p>
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mt-1">orders</p>
                  </div>
                </div>
              )}
            </Panel>

            <Panel tone="sky" icon={Star} title="Top ordering clinics">
              {topBranches.length === 0 ? (
                <EmptyState tone="sky" icon={Star} title="No clinic orders yet" text="Your best customers rank here by spend." />
              ) : (
                <div className="space-y-3.5 pt-1">
                  {topBranches.map((b, i) => {
                    const max = Math.max(...topBranches.map(x => x.total));
                    const pct = max > 0 ? (b.total / max) * 100 : 0;
                    return (
                      <div key={i}>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <p className="text-[13px] font-bold text-pine dark:text-zinc-100 truncate">{b.name}</p>
                          <p className="text-[12px] font-black text-slate-500 dark:text-zinc-400 tabular-nums shrink-0">{currency} {money(b.total)}</p>
                        </div>
                        <div className="h-2.5 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${CHART_COLORS[i % CHART_COLORS.length]}, ${CHART_COLORS[(i + 1) % CHART_COLORS.length]})` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>
          </div>

          {/* Performance by branch (user, 2026-12-12): shown for every supplier, with one branch it is simply the same figure. */}
          {!isAdmin && bi && bi.branches.length > 0 && (
            <Panel tone="emerald" icon={Store} title="Performance by branch" count={bi.branches.length}>
              <div className="space-y-3.5 pt-1">
                {(() => {
                  const rows = [...bi.branches].sort((a, b) => b.revenue - a.revenue);
                  const max = Math.max(...rows.map((x) => x.revenue), 1);
                  return rows.map((b, i) => (
                    <div key={b.branchId}>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <p className="text-[13px] font-bold text-pine dark:text-zinc-100 truncate">{b.name}</p>
                        <p className="text-[12px] font-black text-slate-500 dark:text-zinc-400 tabular-nums shrink-0">
                          {currency} {money(b.revenue)} <span className="font-bold text-slate-400">· {b.sales} sales · {Math.round(b.marginPct)}% margin</span>
                        </p>
                      </div>
                      <div className="h-2.5 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${(b.revenue / max) * 100}%`, background: CHART_COLORS[i % CHART_COLORS.length] }} />
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </Panel>
          )}

          {/* Products by category */}
          {productsByCategory.length > 0 && (
            <Panel
              tone="indigo"
              icon={PackageIcon}
              title={`Products by ${PRODUCTS_BY_LABEL[productsBy].toLowerCase()}`}
              count={products.length}
              action={
                <select
                  value={productsBy}
                  onChange={(e) => setProductsBy(e.target.value as any)}
                  aria-label="Group products by"
                  className="text-[12px] font-bold rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-pine dark:text-zinc-100 px-3 py-2 outline-none focus:ring-2 focus:ring-seafoam/20"
                >
                  {Object.entries(PRODUCTS_BY_LABEL).map(([k, l]) => <option key={k} value={k}>By {l.toLowerCase()}</option>)}
                </select>
              }
            >
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={productsByCategory} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid vertical={false} strokeDasharray="4 6" stroke="#e2e8f0" />
                  <XAxis dataKey="category" tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} width={32} />
                  <Tooltip cursor={{ fill: 'rgba(99,102,241,0.06)' }} contentStyle={{ borderRadius: '14px', fontSize: '12px', border: 'none', boxShadow: '0 10px 30px rgba(15,23,42,0.12)' }} />
                  <Bar dataKey="count" name="Products" radius={[8, 8, 0, 0]} maxBarSize={48}>
                    {productsByCategory.map((_, i) => (<Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Panel>
          )}

          {/* Best sellers — by units sold, from completed order line items */}
          {!isAdmin && bestSellers.length > 0 && (
            <Panel tone="amber" icon={Star} title="Best sellers">
              <div className="space-y-3">
                {bestSellers.map((b, i) => {
                  const max = Math.max(...bestSellers.map(x => x.units));
                  const pct = max > 0 ? (b.units / max) * 100 : 0;
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <span className={`w-7 h-7 rounded-lg grid place-items-center text-[11px] font-black shrink-0 ${i === 0 ? 'bg-amber-400 text-white' : 'bg-amber-50 dark:bg-amber-500/10 text-amber-600'}`}>{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[13px] font-bold text-pine dark:text-zinc-100 truncate">{b.name}</p>
                          <p className="text-[11px] font-black text-slate-500 dark:text-zinc-400 shrink-0 tabular-nums">{b.units} sold · {currency} {b.revenue.toLocaleString()}</p>
                        </div>
                        <div className="h-2 bg-slate-100 dark:bg-zinc-800 rounded-full mt-1.5 overflow-hidden">
                          <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          )}
        </div>
      )}

      {/* Wallet */}
      {activeTab === 'wallet' && (isAdmin || isSupplierOwner) && (() => {
        // Suppliers see their own wallet. Admins see the wallet of whichever
        // supplier they've narrowed to in the switcher; if "All" or multi,
        // we show a prompt instead of mixing wallets across currencies.
        const adminSingle = isAdmin && selectedSupplierIds.length === 1
          ? allSuppliers.find(s => String(s.id) === selectedSupplierIds[0])
          : null;
        const supplierForWallet = user?.supplier || adminSingle;
        if (supplierForWallet) {
          return <SupplierWallet supplier={supplierForWallet as any} />;
        }
        return (
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-12 text-center">
            <Wallet size={40} className="mx-auto mb-4 text-slate-300 dark:text-zinc-600" />
            <p className="text-sm font-bold text-slate-500 dark:text-zinc-400">
              {isAdmin
                ? 'Pick a single supplier in the context switcher to view its wallet'
                : 'Supplier profile not found'}
            </p>
          </div>
        );
      })()}

      {/* Suppliers directory (admin) — cards / table of every supplier */}
      {activeTab === 'directory' && isAdmin && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{allSuppliers.length} supplier{allSuppliers.length === 1 ? '' : 's'}</p>
            <div className="flex bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-1 shrink-0">
              {([['cards', LayoutGrid], ['table', TableIcon]] as const).map(([v, Icon]) => (
                <button key={v} onClick={() => setSupplierDirView(v)} title={v === 'cards' ? 'Card view' : 'Table view'} className={`px-3 py-2 rounded-lg transition-all ${supplierDirView === v ? 'bg-seafoam text-white' : 'text-slate-400 hover:text-pine'}`}><Icon size={15} /></button>
              ))}
            </div>
          </div>
          {allSuppliers.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-10 text-center text-sm text-slate-400">No suppliers yet.</div>
          ) : supplierDirView === 'cards' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {allSuppliers.map((s: any) => (
                <div key={s.id} onClick={() => setView?.('admin-supplier-detail', { supplierId: String(s.id) })}
                  className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm text-left hover:border-seafoam/50 hover:shadow-md transition-all flex flex-col h-full cursor-pointer">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-pine dark:text-zinc-100 truncate">{s.name}</span>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleToggleSupplierStatus(s); }}
                      title={s.isActive !== false ? 'Deactivate supplier' : 'Activate supplier'}
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[9px] font-black uppercase transition-all hover:opacity-80 ${s.isActive !== false ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}
                    >{s.isActive !== false ? 'Active' : 'Inactive'}</button>
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1 truncate">{s.category || 'Uncategorised'}</p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1.5 truncate">{s.contactEmail || s.email || s.phone || '—'}</p>
                  <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 pt-4 mt-auto border-t border-slate-200 dark:border-zinc-800">
                    <button
                      onClick={() => setView?.('admin-supplier-detail', { supplierId: String(s.id) })}
                      className="flex-1 px-3 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 rounded-lg transition-all text-sm font-bold flex items-center justify-center gap-2"
                    >
                      <Edit size={14} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleToggleSupplierStatus(s)}
                      className={`flex-1 px-3 py-2 rounded-lg transition-all text-sm font-bold flex items-center justify-center gap-2 ${
                        s.isActive !== false
                          ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-600'
                          : 'bg-green-500/10 hover:bg-green-500/20 text-green-600'
                      }`}
                    >
                      <Power size={14} />
                      {s.isActive !== false ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => handleDeleteSupplier(s)}
                      className="flex-1 px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-lg transition-all text-sm font-bold flex items-center justify-center gap-2"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[9px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100 dark:border-zinc-800">
                      <th className="px-4 py-3">Supplier</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Contact</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allSuppliers.map((s: any) => (
                      <tr key={s.id} onClick={() => setView?.('admin-supplier-detail', { supplierId: String(s.id) })} className="border-b border-slate-50 dark:border-zinc-800/50 hover:bg-slate-50 dark:hover:bg-zinc-800/40 cursor-pointer transition-colors">
                        <td className="px-4 py-3 font-bold text-pine dark:text-zinc-100 truncate max-w-[200px]">{s.name}</td>
                        <td className="px-4 py-3 text-slate-500 dark:text-zinc-400">{s.category || '—'}</td>
                        <td className="px-4 py-3 text-slate-500 dark:text-zinc-400 truncate max-w-[200px]">{s.contactEmail || s.email || s.phone || '—'}</td>
                        <td className="px-4 py-3"><span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-black ${s.isActive !== false ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>{s.isActive !== false ? 'Active' : 'Inactive'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Supplier modal — admin-only */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-black text-pine dark:text-zinc-100">Create Supplier</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg transition-all"
                aria-label="Close"
              >
                <Plus size={18} className="rotate-45" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!createForm.name || !createForm.category || !createForm.contactEmail) {
                  toast.error('Name, category, and contact email are required');
                  return;
                }
                setCreating(true);
                try {
                  const payload: CreateSupplierData = {
                    name: createForm.name.trim(),
                    category: createForm.category.trim(),
                    contactEmail: createForm.contactEmail.trim(),
                    contactPhone: createForm.contactPhone?.trim() || undefined,
                    address: createForm.address?.trim() || undefined,
                    isActive: createForm.isActive,
                    userEmail: createForm.userEmail?.trim() || undefined,
                    userPassword: createForm.userPassword || undefined,
                    userName: createForm.userName?.trim() || undefined,
                  };
                  const res = await suppliersAPI.create(payload);
                  if (res.success) {
                    toast.success(`Supplier "${createForm.name}" created`);
                    setShowCreateModal(false);
                    setCreateForm({
                      name: '', category: '', contactEmail: '', contactPhone: '',
                      address: '', isActive: true,
                      userEmail: '', userPassword: '', userName: '',
                    });
                    // Re-fetch the supplier roster so the new one appears in the
                    // platform-overview cards immediately.
                    fetchData(true);
                  }
                } catch (err: any) {
                  toast.error(err?.response?.data?.message || 'Failed to create supplier');
                } finally {
                  setCreating(false);
                }
              }}
              className="p-6 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[9px] font-black text-seafoam uppercase tracking-widest">Business Name *</label>
                  <input
                    type="text"
                    value={createForm.name}
                    onChange={e => setCreateForm({ ...createForm, name: e.target.value })}
                    required
                    className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm text-pine dark:text-zinc-100 font-medium outline-none focus:ring-2 focus:ring-seafoam/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-seafoam uppercase tracking-widest">Category *</label>
                  <input
                    type="text"
                    value={createForm.category}
                    onChange={e => setCreateForm({ ...createForm, category: e.target.value })}
                    placeholder="Pharmaceuticals, Equipment…"
                    required
                    className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm text-pine dark:text-zinc-100 font-medium outline-none focus:ring-2 focus:ring-seafoam/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-seafoam uppercase tracking-widest">Contact Email *</label>
                  <input
                    type="email"
                    value={createForm.contactEmail}
                    onChange={e => setCreateForm({ ...createForm, contactEmail: e.target.value })}
                    required
                    className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm text-pine dark:text-zinc-100 font-medium outline-none focus:ring-2 focus:ring-seafoam/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-seafoam uppercase tracking-widest">Contact Phone</label>
                  <input
                    type="tel"
                    value={createForm.contactPhone || ''}
                    onChange={e => setCreateForm({ ...createForm, contactPhone: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm text-pine dark:text-zinc-100 font-medium outline-none focus:ring-2 focus:ring-seafoam/20"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[9px] font-black text-seafoam uppercase tracking-widest">Address</label>
                  <input
                    type="text"
                    value={createForm.address || ''}
                    onChange={e => setCreateForm({ ...createForm, address: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm text-pine dark:text-zinc-100 font-medium outline-none focus:ring-2 focus:ring-seafoam/20"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-zinc-800 pt-4">
                <p className="text-[9px] font-black text-slate-500 dark:text-zinc-400 uppercase tracking-widest mb-2">Owner Account (optional)</p>
                <p className="text-[10px] text-slate-400 mb-3">Provide credentials to also create a SUPPLIER login. Skip to create the supplier without an associated user.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-seafoam uppercase tracking-widest">Owner Name</label>
                    <input
                      type="text"
                      value={createForm.userName || ''}
                      onChange={e => setCreateForm({ ...createForm, userName: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm text-pine dark:text-zinc-100 font-medium outline-none focus:ring-2 focus:ring-seafoam/20"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-seafoam uppercase tracking-widest">Login Email</label>
                    <input
                      type="email"
                      value={createForm.userEmail || ''}
                      onChange={e => setCreateForm({ ...createForm, userEmail: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm text-pine dark:text-zinc-100 font-medium outline-none focus:ring-2 focus:ring-seafoam/20"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[9px] font-black text-seafoam uppercase tracking-widest">Password</label>
                    <div className="relative">
                      <input
                        type={showCreatePassword ? 'text' : 'password'}
                        value={createForm.userPassword || ''}
                        onChange={e => setCreateForm({ ...createForm, userPassword: e.target.value })}
                        autoComplete="new-password"
                        className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg pl-3 pr-10 py-2 text-sm text-pine dark:text-zinc-100 font-medium outline-none focus:ring-2 focus:ring-seafoam/20"
                      />
                      <button type="button" onClick={() => setShowCreatePassword((v) => !v)} aria-label={showCreatePassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-pine dark:hover:text-zinc-200 transition-colors">
                        {showCreatePassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-6 py-3 bg-slate-100 dark:bg-zinc-800 text-pine dark:text-zinc-100 rounded-xl font-bold text-sm hover:bg-slate-200 dark:hover:bg-zinc-700 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 px-6 py-3 bg-pine dark:bg-zinc-100 text-white dark:text-pine rounded-xl font-bold text-sm shadow-lg hover:shadow-xl transition-all disabled:opacity-60"
                >
                  {creating ? 'Creating…' : 'Create Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupplierDashboard;
