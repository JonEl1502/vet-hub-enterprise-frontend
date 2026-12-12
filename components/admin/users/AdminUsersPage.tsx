import React, { useEffect, useMemo, useState } from 'react';
import { friendlyAvatar, newAvatar } from '../../../utils/avatar';
import { MailCheck, Loader2, RefreshCw, Search, Mail, Building2, Store, Clock, Shield, KeyRound, X, Eye, EyeOff, Users, Pencil } from 'lucide-react';
import { usersAPI, clinicsAPI, toast, dialog } from '../../../services';
import type {
  AdminUserRow as ApiUser,
  AdminUserType,
  AdminUserCounts,
} from '../../../services/modules/users.api';
import { useAuth } from '../../../contexts/AuthContext';
import StatusToggle from '../../shared/common/StatusToggle';
import LoadingSpinner from '../../shared/common/LoadingSpinner';
import AdminPageHeader from '../shared/AdminPageHeader';
import EditUserDialog from '../shared/EditUserDialog';

const ROLE_OPTIONS = [
  'ALL', 'SUPER_ADMIN', 'MERCHANT_ADMIN', 'SALES_REP', 'CLINIC_OWNER', 'CLINIC_MANAGER',
  'CLINIC_VIEWER', 'VET', 'STAFF', 'VET_NURSE', 'FRONT_OFFICE', 'RECEPTIONIST',
  'CASHIER', 'PHARMACIST', 'LAB_TECH', 'GROOMER', 'KENNEL_ATTENDANT', 'DRIVER',
  'ACCOUNTANT', 'FREELANCER', 'SUPPLIER', 'CLIENT',
];

/**
 * User-type groups.
 *
 * `staff` — everyone who works ON the system — is the DEFAULT, because this page
 * is where an admin goes to find a vet or a receptionist, and pet owners
 * outnumber them by an order of magnitude. The list is capped at 500 rows, so
 * with clients mixed in the staff are not merely buried, they are off the end of
 * the query entirely.
 *
 * Hiding rows by default is a real cost, so it is paid openly: every tab carries
 * its live count, straight from the database, and Clients is one click away.
 */
const USER_TYPES: Array<{ key: AdminUserType; label: string }> = [
  { key: 'staff', label: 'Staff & partners' },
  { key: 'platform', label: 'Platform' },
  { key: 'clinic', label: 'Clinic' },
  { key: 'supplier', label: 'Supplier' },
  { key: 'freelancer', label: 'Freelancer' },
  { key: 'client', label: 'Clients' },
  { key: 'all', label: 'Everyone' },
];

const roleBadge = (role: string) => {
  const base = 'px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest border ';
  switch (role) {
    case 'SUPER_ADMIN':
    case 'MERCHANT_ADMIN': return base + 'bg-purple-500/10 text-purple-500 border-purple-500/20';
    case 'CLINIC_OWNER': return base + 'bg-seafoam/10 text-seafoam border-seafoam/20';
    case 'CLINIC_MANAGER': return base + 'bg-cyan-500/10 text-cyan-600 border-cyan-500/20';
    case 'VET': return base + 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20';
    case 'FREELANCER': return base + 'bg-amber-500/10 text-amber-600 border-amber-500/20';
    case 'SUPPLIER': return base + 'bg-orange-500/10 text-orange-600 border-orange-500/20';
    default: return base + 'bg-slate-500/10 text-slate-500 border-slate-200';
  }
};

const AdminUsersPage: React.FC<{ onNavigate?: (view: string, params?: any) => void }> = ({ onNavigate }) => {
  const { user } = useAuth();
  const currentUserId = user ? Number(user.id) : undefined;

  const [users, setUsers] = useState<ApiUser[]>([]);
  const [clinics, setClinics] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);

  const [search, setSearch] = useState('');
  const [clinicId, setClinicId] = useState<string>('');
  const [role, setRole] = useState<string>('ALL');
  const [userType, setUserType] = useState<AdminUserType>('staff');
  const [counts, setCounts] = useState<AdminUserCounts | null>(null);
  const [truncated, setTruncated] = useState(false);
  // Mirrors the server's cap so the banner can never quote a stale number.
  const [rowLimit, setRowLimit] = useState<number | null>(null);
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all');

  // Set-password modal state
  const [editUser, setEditUser] = useState<ApiUser | null>(null);
  const [pwUser, setPwUser] = useState<ApiUser | null>(null);
  const [pwValue, setPwValue] = useState('');
  const [pwShow, setPwShow] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);

  const submitPassword = async () => {
    if (!pwUser) return;
    if (pwValue.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setPwSaving(true);
    try {
      const res = await usersAPI.setPassword(pwUser.id, pwValue);
      if (res.success) {
        toast.success(`Password updated for ${pwUser.name || pwUser.email}`);
        setPwUser(null); setPwValue(''); setPwShow(false);
      }
    } catch (e: any) {
      toast.error(e?.message || 'Failed to set password');
    } finally {
      setPwSaving(false);
    }
  };

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await usersAPI.adminList({
        search: search.trim() || undefined,
        clinicId: clinicId || undefined,
        role: role !== 'ALL' ? role : undefined,
        userType,
        status: status !== 'all' ? status : undefined,
      });
      if (res.success && res.data?.users) {
        setUsers(res.data.users);
        setCounts(res.data.counts ?? null);
        setTruncated(!!res.data.truncated);
        setRowLimit(res.data.limit ?? null);
      } else setError('Could not load users.');
    } catch (e: any) {
      setError(e?.message || 'Could not load users.');
    } finally {
      setLoading(false);
    }
  };

  // Reload whenever a filter changes (search is debounced).
  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, clinicId, role, userType, status]);

  useEffect(() => {
    clinicsAPI.getAll()
      .then((res: any) => {
        const c = (res?.data?.clinics ?? res?.clinics ?? []).map((x: any) => ({ id: String(x.id), name: x.name }));
        setClinics(c);
      })
      .catch(() => {});
  }, []);

  const clinicName = useMemo(() => {
    const map = new Map(clinics.map(c => [c.id, c.name]));
    return (id: string) => map.get(id) || `#${id}`;
  }, [clinics]);

  const toggleStatus = async (u: ApiUser, next: boolean) => {
    setSavingId(u.id);
    try {
      await usersAPI.update(u.id, { isActive: next } as any);
      toast.success(next ? 'User activated' : 'User deactivated');
      await load();
    } catch (e: any) {
      toast.error(e?.message || 'Failed to update status');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-5 pb-20">
      <div className="mb-4">
        <AdminPageHeader
          title="Users"
          subtitle="Every account across VetHubCore — activate or deactivate access"
          icon={Users}
          actions={
            <button
              onClick={load}
              disabled={loading}
              className="compact-button bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-pine dark:text-zinc-100 flex items-center gap-1.5"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Reload
            </button>
          }
        />
      </div>

      {/* User-type tabs — the filter that makes this page usable at all */}
      <div className="flex flex-wrap items-center gap-1.5 mb-3">
        {USER_TYPES.map(t => {
          const n = counts ? counts[t.key] : undefined;
          const on = userType === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setUserType(t.key)}
              className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${
                on
                  ? 'bg-pine dark:bg-zinc-100 text-white dark:text-pine border-transparent shadow-md'
                  : 'bg-white dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 border-slate-200 dark:border-zinc-800 hover:text-pine dark:hover:text-zinc-100'
              }`}
            >
              {t.label}
              {n !== undefined && (
                <span className={`ml-1.5 tabular-nums ${on ? 'opacity-70' : 'opacity-50'}`}>{n}</span>
              )}
            </button>
          );
        })}
      </div>
      {userType !== 'all' && counts && (
        <p className="mb-3 text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest">
          Showing {USER_TYPES.find(t => t.key === userType)?.label} &middot;{' '}
          {counts.all - counts[userType]} other user{counts.all - counts[userType] === 1 ? '' : 's'} hidden by this filter
        </p>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-4">
        <div className="relative md:col-span-2">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-seafoam" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="field-input w-full pl-9"
          />
        </div>
        <select value={clinicId} onChange={e => setClinicId(e.target.value)} className="field-select">
          <option value="">All clinics</option>
          {clinics.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={role} onChange={e => setRole(e.target.value)} className="field-select">
          {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r === 'ALL' ? 'All roles' : r.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      {/* Status segmented filter */}
      <div className="inline-flex bg-slate-100 dark:bg-zinc-900 p-1 rounded-2xl border border-slate-200 dark:border-zinc-800 mb-4">
        {(['all', 'active', 'inactive'] as const).map(s => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`px-5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${status === s ? 'bg-seafoam text-white shadow-md shadow-seafoam/20' : 'text-slate-600 dark:text-zinc-300 hover:text-pine'}`}
          >
            {s}
          </button>
        ))}
      </div>

      {error && <div className="p-3 mb-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-semibold">{error}</div>}

      {/* The row cap bit. Say so — a full-looking page that silently dropped
          rows is worse than a shorter one that admits it. */}
      {truncated && (
        <div className="p-3 mb-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 rounded-xl text-[11px] font-bold text-amber-700 dark:text-amber-300">
          Showing the {rowLimit ?? 100} most recent matches only. Narrow the type, clinic or search to see the rest.
        </div>
      )}

      {loading && users.length === 0 ? (
        <LoadingSpinner contentArea message="Loading..." />
      ) : users.length === 0 ? (
        <div className="py-16 text-center space-y-2">
          <p className="text-sm font-bold text-slate-500">No users match these filters.</p>
          {counts && userType !== 'all' && counts.all > 0 && (
            <button
              onClick={() => setUserType('all')}
              className="text-[10px] font-black uppercase tracking-widest text-seafoam hover:underline"
            >
              Search all {counts.all} users instead
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {users.map(u => (
            <div key={u.id} className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img src={friendlyAvatar((u as any).avatar || u.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.email}`)} alt="" className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-zinc-800 shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-black text-pine dark:text-zinc-100 truncate">{u.name || u.email}</h3>
                    <span className={roleBadge(u.role)}>{u.role.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 mt-1 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1"><Mail size={10} /> {u.email}</span>
                    {/* 326 — each org is a link to its admin page. */}
                    {(u.clinicIds || []).slice(0, 3).map((id) => (
                      <button key={`c${id}`} type="button" onClick={() => onNavigate?.('admin-clinic-detail', { clinicId: id })}
                        className="flex items-center gap-1 text-seafoam hover:underline">
                        <Building2 size={10} /> {clinicName(id)}
                      </button>
                    ))}
                    {(u.clinicIds?.length ?? 0) > 3 && <span>+{u.clinicIds!.length - 3} clinics</span>}
                    {((u as any).suppliers || []).map((sp: { id: string; name: string; role: string }) => (
                      <button key={`s${sp.id}`} type="button" onClick={() => onNavigate?.('admin-supplier-detail', { supplierId: sp.id })}
                        className="flex items-center gap-1 text-orange-600 hover:underline">
                        <Store size={10} /> {sp.name}<span className="text-slate-400 lowercase">· {sp.role.replace(/_/g, ' ')}</span>
                      </button>
                    ))}
                    <span className="flex items-center gap-1 text-slate-400" title="Last sign-in">
                      <Clock size={10} /> {(u as any).lastLoginAt ? new Date((u as any).lastLoginAt).toLocaleDateString('en-GB') : 'Never signed in'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="shrink-0 flex items-center gap-2">
                <button
                  onClick={async () => {
                    const next = !(u.emailVerified ?? true);
                    const ok = next || await dialog.confirm({
                      title: 'Revoke verification?',
                      message: `${u.email} will be held on the verification screen until they enter a new code.`,
                      confirmLabel: 'Revoke', variant: 'warning',
                    });
                    if (!ok) return;
                    const res = await usersAPI.setEmailVerified(u.id, next);
                    if (res.success) { toast.success(next ? 'Marked verified' : 'Verification revoked'); load(); }
                  }}
                  title={(u.emailVerified ?? true) ? 'Verified — click to revoke' : 'Not verified — click to vouch for this account'}
                  className={`p-2 rounded-lg border transition-colors ${
                    (u.emailVerified ?? true)
                      ? 'border-emerald-200 dark:border-emerald-900 text-emerald-600 hover:border-emerald-400'
                      : 'border-amber-200 dark:border-amber-900 text-amber-600 hover:border-amber-400'
                  }`}
                >
                  <MailCheck size={14} />
                </button>
                <button
                  onClick={() => setEditUser(u)}
                  title="Edit account"
                  className="p-2 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-500 hover:text-pine dark:hover:text-zinc-100 hover:border-pine/40 transition-colors"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => { setPwUser(u); setPwValue(''); setPwShow(false); }}
                  title="Set password"
                  className="p-2 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-500 hover:text-pine dark:hover:text-zinc-100 hover:border-pine/40 transition-colors"
                >
                  <KeyRound size={14} />
                </button>
                {u.id === currentUserId ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest bg-slate-100 dark:bg-zinc-800 text-slate-400">
                    <Shield size={11} /> You
                  </span>
                ) : (
                  <StatusToggle
                    isActive={u.isActive}
                    entityName={u.name || u.email}
                    entityKind="user"
                    disabled={savingId === u.id}
                    onToggle={(next) => toggleStatus(u, next)}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 294 — the shared editor. Same component the clinic's Users tab mounts. */}
      {editUser && (
        <EditUserDialog
          user={editUser}
          clinics={clinics}
          currentUserId={currentUserId}
          onClose={() => setEditUser(null)}
          // Refetch rather than patching the row in place: a role or clinic
          // change moves the account between the active FILTERS, and a locally
          // merged row would sit in a list it no longer belongs to.
          onSaved={() => load()}
        />
      )}

      {/* Set-password modal */}
      {pwUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setPwUser(null)} />
          <div className="relative w-full max-w-sm bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-pine/10 dark:bg-pine/20 flex items-center justify-center text-pine dark:text-seafoam"><KeyRound size={18} /></div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-black text-pine dark:text-zinc-100">Set password</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">{pwUser.name || pwUser.email}</p>
              </div>
              <button onClick={() => setPwUser(null)} className="text-slate-400 hover:text-pine dark:hover:text-zinc-100"><X size={16} /></button>
            </div>
            <div>
              <label className="field-label">New password</label>
              <div className="relative">
                <input
                  type={pwShow ? 'text' : 'password'}
                  value={pwValue}
                  onChange={(e) => setPwValue(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') submitPassword(); }}
                  placeholder="At least 6 characters"
                  autoFocus
                  className="field-input pr-10"
                />
                <button type="button" onClick={() => setPwShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-pine dark:hover:text-zinc-200">
                  {pwShow ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="field-help">The user signs in with this password immediately. It stays valid until changed.</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setPwUser(null)} className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800">Cancel</button>
              <button onClick={submitPassword} disabled={pwSaving || pwValue.length < 6} className="flex-1 py-2.5 rounded-xl bg-pine text-white text-xs font-black uppercase tracking-widest hover:opacity-95 disabled:opacity-50">
                {pwSaving ? 'Saving…' : 'Set password'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsersPage;
