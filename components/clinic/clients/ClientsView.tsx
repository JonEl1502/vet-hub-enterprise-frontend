
import CardLayoutToggle, { useCardLayout } from '../../../components/shared/common/CardLayoutToggle';
import { friendlyAvatar, newAvatar } from '../../../utils/avatar';
import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ApptStatus, Client, FULL_ACCESS_ROLES, UserRole } from '../../../types';
import { Transaction } from '../../../services/modules/transactions.api';
import { Search, PawPrint, User, Phone, Mail, Edit, Trash2, RefreshCw, Calendar, X, Loader2, Filter, ChevronDown, AlertTriangle, ArrowRightLeft, Building2, UserX, UserCheck, MapPin, CreditCard, MessageCircle, BellRing, Lock } from 'lucide-react';
import { clientLivestockAPI } from '../../../services/modules/clientLivestock.api';
import LoadingSpinner from '../../shared/common/LoadingSpinner';
import DuplicateClientsModal from './DuplicateClientsModal';
import TransferClinicModal from '../clinic-mgmt/TransferClinicModal';
import { useData } from '../../../contexts/DataContext';
import WalkInModal from './WalkInModal';
import { Zap } from 'lucide-react';
import { clientsAPI, remindersAPI, toast } from '../../../services';
import { dialog } from '../../../services/utils/dialog';
import { useRememberedState, forgetRememberedState } from '../../../hooks/useScrollMemory';
import type { Reminder } from '../../../services';
import PetAvatar from '../shared/PetAvatar';
import { useAuth } from '../../../contexts/AuthContext';
import { useClinic } from '../../../contexts/ClinicContext';
import { formatDate, formatTime } from '../../../services/utils/dateFormatter';
import { PaginationMeta } from '../../../services/types/pagination';
import Pagination from '../../shared/common/Pagination';
import DateRangePicker, { DateRange } from '../../shared/common/DateRangePicker';
import ScopeClinicBadge from '../../shared/common/ScopeClinicBadge';
import { SEARCH_MIN_CHARS } from '../../../constants/search';

interface ClientsViewProps {
  transactions: Transaction[];
  onViewClient: (id: number) => void;
  onViewFinance: (clientId: number) => void;
  /** Open the client and raise their carried-over balance there. */
  onActualiseClient?: (clientId: number) => void;
  /** Open the client's Reminders tab with this reminder expanded. */
  onViewReminder?: (clientId: number, reminderId: string) => void;
  onRegisterClient: () => void;
  onAddPetForClient: (id: number) => void;
  onPrebookAppointment: (clientId: number, petId: number) => void;
  onEditClient?: (id: number) => void;
  onDeleteClient?: (id: number) => void;
  onViewPet?: (id: number) => void;
  onViewClientPets?: (clientId: number) => void;
}

const ClientsView: React.FC<ClientsViewProps> = ({ transactions, onViewClient, onViewFinance, onActualiseClient, onViewReminder, onRegisterClient, onAddPetForClient, onPrebookAppointment, onEditClient, onDeleteClient, onViewPet, onViewClientPets }) => {
  const cardLayout = useCardLayout('clients');
  const [searchQuery, setSearchQuery] = useState('');
  const { clients, pets, appointments, totals, isLoadingClients, isLoadingPets, refreshClients, ensureClients, ensurePets, ensureAppointments, clientStatus, setClientStatus } = useData();
  useEffect(() => { ensureClients(); ensurePets(); ensureAppointments(); }, [ensureClients, ensurePets, ensureAppointments]);
  const { user } = useAuth();
  const { clinics } = useClinic();
  const clinicNameById = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of clinics) m.set(String(c.id), c.name);
    return m;
  }, [clinics]);
  const hasFullAccess = FULL_ACCESS_ROLES.includes((user?.role as UserRole));

  const [dateRange, setDateRange] = useState<DateRange | null>(null);
  // Survives leaving for a client and pressing Back — landing on page 1 after
  // every record is what makes a 2,244-row list unworkable.
  const [currentPage, setCurrentPage] = useRememberedState('clients:page', 1);
  const [showDuplicates, setShowDuplicates] = useState(false);
  const [showWalkIn, setShowWalkIn] = useState(false);
  /**
   * 100 PER PAGE BY DEFAULT (user, 2026-08-24: "i want it to start here at 100").
   *
   * 10 was chosen when a clinic had tens of records. Westlands Paws has 4,171
   * patients — 418 pages of ten — so the default made the list unusable for
   * exactly the clinics with enough data to need it. Not persisted, so this
   * moves everyone at once rather than only new sessions.
   */
  const [itemsPerPage, setItemsPerPage] = useState(100);
  const [transferTarget, setTransferTarget] = useState<Client | null>(null);
  // id of the client whose brought-forward balance is mid-flight (212)
  const [actualising, setActualising] = useState<string | null>(null);

  /**
   * Turn a brought-forward balance into a real invoice.
   *
   * Confirmed first, deliberately: this CREATES a financial document the client
   * can be chased for. The server is idempotent, so a double press is safe, but
   * the person pressing should still know what they are doing.
   */
  /**
   * From the LIST, Actualise takes you to the client FIRST and asks there.
   *
   * Confirming over a grid of cards means deciding to bill someone while their
   * record is a 200px tile — you cannot see what they already owe, what they
   * were invoiced, or whether this is even the right person. The profile has
   * all of that, and it is where the resulting invoice lands anyway.
   */
  const handleActualise = async (client: any) => {
    onActualiseClient?.(client.id);
  };

  // Kept for the profile's own button (see ClientProfileView) — the list no
  // longer confirms in place.
  const handleActualiseInline = async (client: any) => {
    const amount = Number(client.legacyBalance ?? 0);
    const cur = client.currency || 'KES';
    const src = client.legacyBalanceSource || 'the previous system';
    const ok = await dialog.confirm({
      title: 'Raise this carried-over balance?',
      message:
        `${cur} ${amount.toLocaleString()} carried over from ${src}.\n\n` +
        `${client.name} will owe this in VetHub and it will appear in reports and ageing. ` +
        `An invoice raised in error has to be voided — it cannot be undone from here.`,
      confirmLabel: `Raise ${cur} ${amount.toLocaleString()}`,
      variant: 'warning',
    });
    if (!ok) return;
    setActualising(String(client.id));
    try {
      const res: any = await clientsAPI.actualiseLegacyBalance(client.id);
      const num = res?.data?.invoiceNumber || res?.invoiceNumber;
      await refreshClients();
      toast.success(num ? `Invoice ${num} raised` : 'Invoice raised');
      // Land on the document we just created rather than leaving them on a
      // list where the only visible change is a button disappearing.
      onViewFinance(client.id);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Could not raise the invoice');
    } finally {
      setActualising(null);
    }
  };

  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'MERCHANT_ADMIN';

  type ClientFilter = 'all' | 'upcoming' | 'pastCount' | 'hasVaccines' | 'hasPets' | 'noPets';
  const [clientFilter, setClientFilter] = useState<ClientFilter>('all');
  const [pastCountMin, setPastCountMin] = useState<number>(3);
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);
  const [pastCountDialogOpen, setPastCountDialogOpen] = useState(false);
  const [pastCountInput, setPastCountInput] = useState<string>('3');
  const filterContainerRef = React.useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (filterContainerRef.current && !filterContainerRef.current.contains(e.target as Node)) {
        setFilterDropdownOpen(false);
      }
    };
    if (filterDropdownOpen) document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [filterDropdownOpen]);

  const [apiClientResults, setApiClientResults] = useState<Client[]>([]);
  const [isSearchingApi, setIsSearchingApi] = useState(false);
  // A–Z alphabet filter (matches any word of the name; '#' = non-letter start).
  const [letterFilter, setLetterFilter] = useState<string | null>(null);
  /**
   * Which name the A–Z row applies to (user, 2026-08-17). Both is right for
   * someone who does not know which name a client was filed under; a single
   * field is right for anyone reading the list as an alphabetical register.
   */
  const [letterField, setLetterField] = useState<'both' | 'first' | 'surname'>('both');
  // Risk & credit filters — live in the stacked panel that slides out from
  // UNDER the primary filter card.
  const [advOpen, setAdvOpen] = useState(false);
  const [advOutstanding, setAdvOutstanding] = useState(false);
  const [advMinSpentInput, setAdvMinSpentInput] = useState('');
  const advMinSpent = Number(advMinSpentInput) || 0;
  const [advMaxSpentInput, setAdvMaxSpentInput] = useState('');
  const advMaxSpent = Number(advMaxSpentInput) || 0;
  const [advClientType, setAdvClientType] = useState<string | null>(null);
  /**
   * ⚠️ This drives the "· on" marker on the collapsed panel's toggle, so it has
   * to cover EVERY filter that now lives inside it — including the A–Z letter
   * and the date range, which moved there (user, 2026-08-24). A filter that is
   * both hidden and silently active is how a list comes to look empty for no
   * visible reason.
   */
  const advActive = advOutstanding || advMinSpent > 0 || advMaxSpent > 0 || !!advClientType || !!letterFilter || !!dateRange;

  const localFiltered = useMemo(() => {
    if (searchQuery.length < SEARCH_MIN_CHARS) return clients;
    const q = searchQuery.toLowerCase();
    return clients.filter(c =>
      c.name.toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.phone || '').includes(q)
    );
  }, [clients, searchQuery]);

  // Server search, always — `clients` is only the newest 1000 (page-limited),
  // so a non-empty localFiltered does NOT mean local is complete. Gating this
  // on "local found nothing" (the old behaviour) meant a query that happened
  // to match anyone in that window — e.g. "chan" matching "Bachani" — hid
  // every real match living outside it, such as a client imported months
  // earlier whose name legitimately contains the same substring (user
  // report, 2026-10-12: Muthaiga Chandaria missing from a "chan" search).
  // Always query, then merge below.
  useEffect(() => {
    if (searchQuery.length < SEARCH_MIN_CHARS) {
      setApiClientResults([]);
      setIsSearchingApi(false);
      return;
    }
    setIsSearchingApi(true);
    const timer = setTimeout(async () => {
      try {
        const res = await clientsAPI.getAll({ page: 1, limit: 20, search: searchQuery }, { cache: false });
        if (res.success && res.data?.clients) {
          setApiClientResults(res.data.clients.map((c: any) => ({
            ...c,
            id: typeof c.id === 'string' ? parseInt(c.id) : c.id,
            avatar: friendlyAvatar(String(c.avatarUrl || c.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${c.name}`)),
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
  }, [searchQuery]);

  // Merge, not replace — local hits may include clients the (limit: 20)
  // server search truncated, and server hits are exactly the ones local was
  // missing. Dedup by id, local first so an already-loaded client's richer
  // in-context fields win over the slimmer API shape.
  const searchFiltered = useMemo(() => {
    if (searchQuery.length < SEARCH_MIN_CHARS) return localFiltered;
    const byId = new Map<number, Client>();
    localFiltered.forEach(c => byId.set(c.id, c));
    apiClientResults.forEach(c => { if (!byId.has(c.id)) byId.set(c.id, c); });
    return Array.from(byId.values());
  }, [localFiltered, apiClientResults, searchQuery]);

  const filtered = useMemo(() => {
    let list = searchFiltered;
    if (dateRange) {
      list = list.filter(client => {
        const clientPets = pets.filter(p => p.ownerId === client.id);
        return clientPets.some(pet =>
          appointments.filter(a => a.petId === pet.id).some(appt => {
            const d = new Date(appt.date);
            return d >= dateRange.start && d <= dateRange.end;
          })
        );
      });
    }
    if (clientFilter === 'upcoming') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      list = list.filter(client => {
        const clientPetIds = pets.filter(p => p.ownerId === client.id).map(p => p.id);
        return appointments.some(a =>
          clientPetIds.includes(a.petId) &&
          a.status === ApptStatus.SCHEDULED &&
          new Date(a.date) >= today
        );
      });
    } else if (clientFilter === 'pastCount') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      list = list.filter(client => {
        const clientPetIds = pets.filter(p => p.ownerId === client.id).map(p => p.id);
        const pastCount = appointments.filter(a =>
          clientPetIds.includes(a.petId) && new Date(a.date) < today
        ).length;
        return pastCount >= pastCountMin;
      });
    } else if (clientFilter === 'hasVaccines') {
      list = list.filter(client =>
        pets.some(p => p.ownerId === client.id && (p.vaccinationCount ?? p.vaccinations?.length ?? 0) > 0)
      );
    } else if (clientFilter === 'hasPets' || clientFilter === 'noPets') {
      // Trust the server's petCount when it is present: `pets` here is only the
      // slice this view has loaded, so counting it alone would call a client
      // pet-less merely because their pet is on a page we have not fetched.
      const owns = (client: any) => {
        const n = (client as any).petCount;
        if (typeof n === 'number') return n > 0;
        return pets.some(p => p.ownerId === client.id);
      };
      list = clientFilter === 'hasPets' ? list.filter(owns) : list.filter(c => !owns(c));
    }
    if (letterFilter) {
      list = list.filter(c => {
        // Mirror the server's letterField so the cached-rows path and the
        // server path can never disagree about who is under "F".
        const first = (c.firstName || (c.name || '').trim().split(/\s+/)[0] || '').trim();
        const last = (c.surname || (c.name || '').trim().split(/\s+/).slice(-1)[0] || '').trim();
        const targets = letterField === 'first' ? [first]
          : letterField === 'surname' ? [last]
          : [first, last];
        if (letterFilter === '#') return targets.every(t => !/^[a-z]/i.test(t));
        return targets.some(t => t.toUpperCase().startsWith(letterFilter));
      });
    }
    // Risk & credit (advanced panel): outstanding balance / spend / type.
    if (advOutstanding) list = list.filter(c => (c.outstandingBalance ?? 0) > 0);
    if (advMinSpent > 0) list = list.filter(c => (c.totalSpent ?? 0) >= advMinSpent);
    if (advMaxSpent > 0) list = list.filter(c => (c.totalSpent ?? 0) <= advMaxSpent);
    if (advClientType) list = list.filter(c => c.clientType === advClientType);
    return list;
  }, [searchFiltered, pets, appointments, dateRange, clientFilter, pastCountMin, letterFilter, advOutstanding, advMinSpent, advMaxSpent, advClientType]);

  useEffect(() => {
    // The result set changed, so a remembered page is meaningless — page 7 of a
    // 3-page result shows nothing at all.
    forgetRememberedState('clients:page');
    setCurrentPage(1);
  }, [searchQuery, dateRange, clientFilter, pastCountMin]);

  /**
   * PAGES BEYOND WHAT IS CACHED ARE FETCHED FROM THE SERVER.
   *
   * DataContext loads the first 1,000 clients, but the page count comes from
   * the server's true total — so a clinic with 1,875 clients showed 19 pages
   * and rendered NOTHING from page 11 on: `filtered.slice(1000, 1100)` of a
   * 1,000-row array is empty (user, 2026-08-17). The count was honest and the
   * server was fine; the list was slicing an array that stopped short.
   *
   * Only for the UNFILTERED list. Every filter here runs client-side over the
   * cached rows, so once one is active the server's ordering and total no
   * longer describe what is on screen, and paging must stay local.
   */
  const [remotePage, setRemotePage] = useState<{ page: number; rows: Client[]; total: number } | null>(null);
  const [loadingRemotePage, setLoadingRemotePage] = useState(false);

  // Declared here, not below with the pagination maths — the fetches above need
  // it, and a const used before its declaration is a runtime TDZ crash that
  // tsc does not catch in this position.
  const isUnfiltered = searchQuery.length < SEARCH_MIN_CHARS && !dateRange && clientFilter === 'all' && !letterFilter;

  /**
   * The A–Z filter runs on the SERVER when it is the only filter (user,
   * 2026-08-17). Two things follow, both of which were wrong before:
   *   · the total and page count describe the letter, not the whole clinic
   *   · it matches all 1,875 clients, not just the 1,000 held in memory —
   *     filtering the cache would silently hide every later "F".
   * With another filter also active it stays local, because those filters run
   * over cached rows and the server cannot reproduce them.
   */
  const letterOnly = !!letterFilter && searchQuery.length < SEARCH_MIN_CHARS && !dateRange
    && clientFilter === 'all' && !advOutstanding && advMinSpent <= 0 && advMaxSpent <= 0 && !advClientType;

  const sliceStart = (currentPage - 1) * itemsPerPage;
  const beyondCache = isUnfiltered && sliceStart >= filtered.length && filtered.length > 0;
  const useServerRows = letterOnly || beyondCache;

  useEffect(() => {
    if (!useServerRows) { setRemotePage(null); return; }
    let cancelled = false;
    setLoadingRemotePage(true);
    clientsAPI
      .getAll({
        page: currentPage,
        limit: itemsPerPage,
        status: clientStatus,
        ...(letterOnly ? { letter: letterFilter, letterField } : {}),
      } as any, { cache: false } as any)
      .then((res: any) => {
        if (cancelled) return;
        const rows = res?.data?.data || res?.data?.clients || [];
        // ⚠️ This endpoint returns `data.pagination.totalItems` — NOT `data.meta`.
        // Falling through to rows.length would report the page size as the
        // total and collapse the pager to a single page.
        const total = res?.data?.pagination?.totalItems
          ?? res?.data?.meta?.total
          ?? res?.data?.meta?.totalItems
          ?? rows.length;
        setRemotePage({ page: currentPage, rows, total });
      })
      .catch(() => { if (!cancelled) setRemotePage({ page: currentPage, rows: [], total: 0 }); })
      .finally(() => { if (!cancelled) setLoadingRemotePage(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useServerRows, letterOnly, letterFilter, letterField, currentPage, itemsPerPage, clientStatus]);

  // A letter (or the scope it applies to) changing means page 3 of the old
  // result set is meaningless — go back to the start rather than showing a
  // page that may not exist in the new one.
  useEffect(() => { forgetRememberedState('clients:page'); setCurrentPage(1); }, [letterFilter, letterField]);

  const paginatedClients = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    if (useServerRows) return remotePage?.page === currentPage ? remotePage.rows : [];
    return filtered.slice(start, start + itemsPerPage);
  }, [filtered, currentPage, itemsPerPage, useServerRows, remotePage]);

  /**
   * "No subscription" badge state, one batched call per visible page rather
   * than one per row. Absent keys mean "not a farm client" — see
   * `getAccessSummaryBatch` on the backend.
   */
  const [livestockLockMap, setLivestockLockMap] = useState<Record<string, boolean>>({});
  useEffect(() => {
    const ids = paginatedClients.map(c => String(c.id)).filter(Boolean);
    if (ids.length === 0) return;
    clientLivestockAPI.getAccessBatch(ids)
      .then(r => { if (r.success && r.data) setLivestockLockMap(r.data); })
      .catch(() => { /* a badge lookup must never break the client list */ });
  }, [paginatedClients]);

  // When the user isn't narrowing the list, trust the server total AND let
  // totalPages reflect that total so page 2+ is reachable. With local
  // filters active, pagination tracks the filtered subset since the server
  // total is irrelevant. effectiveTotal uses the larger of the two so a
  // server total smaller than what's locally cached can't hide records.
  //
  // ⚠️ With a letter active the server's COUNT FOR THAT LETTER is the total —
  // not the clinic's 1,875. Showing the whole-clinic total while displaying one
  // letter is what produced pages of nothing (user, 2026-08-17).
  const dbTotal = letterOnly && remotePage
    ? remotePage.total
    : isUnfiltered && typeof totals.clients === 'number'
      ? totals.clients
      : filtered.length;
  // Never let a local cache inflate a server-scoped count: under a letter the
  // server total is authoritative, and `filtered` holds unrelated cached rows.
  const effectiveTotal = letterOnly ? dbTotal : Math.max(filtered.length, dbTotal);
  const totalPages = Math.max(1, Math.ceil(effectiveTotal / itemsPerPage));
  const paginationMeta: PaginationMeta = {
    currentPage,
    totalPages,
    totalItems: dbTotal,
    itemsPerPage,
    hasNextPage: currentPage < totalPages,
    hasPreviousPage: currentPage > 1,
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLimitChange = (limit: number) => {
    setItemsPerPage(limit);
    setCurrentPage(1);
  };

  /**
   * A client's pets, preferring the ones the SERVER sent with that client.
   *
   * `pets` from context is only the page this view has loaded — on a clinic
   * with thousands of patients most clients' pets are simply not in it, so
   * filtering it alone drew no pet faces at all for clients who plainly have
   * them. The clients list already embeds each client's own pets, which is
   * both authoritative and free; context is now just the fallback for callers
   * that pass an id with no client object to hand.
   */
  const getClientPets = (clientId: number, client?: any) => {
    const embedded = client?.pets;
    if (Array.isArray(embedded) && embedded.length) {
      return embedded.map((p: any) => ({
        ...p,
        id: typeof p.id === 'string' ? parseInt(p.id) : p.id,
        ownerId: clientId,
      }));
    }
    return pets.filter(p => p.ownerId === clientId);
  };

  /**
   * Card badges (user, 2026-08-03): the two things a front desk actually looks
   * for on a client row are "is anyone here today?" and "is anything due?".
   * Reminders are loaded once for the clinic and grouped by pet, same as the
   * patients list; today's visit comes off the appointments already in context.
   */
  const [reminders, setReminders] = useState<Reminder[]>([]);
  useEffect(() => {
    let alive = true;
    remindersAPI.list({ status: 'PENDING' })
      .then(r => { if (alive && r.success && r.data?.reminders) setReminders(r.data.reminders); })
      .catch(() => { /* badges are best-effort */ });
    return () => { alive = false; };
  }, []);
  const nextReminderByPet = useMemo(() => {
    const m: Record<string, Reminder> = {};
    for (const r of reminders) {
      const cur = m[r.petId];
      if (!cur || new Date(r.dueAt).getTime() < new Date(cur.dueAt).getTime()) m[r.petId] = r;
    }
    return m;
  }, [reminders]);
  const isToday = (iso?: string | null) => {
    if (!iso) return false;
    const d = new Date(iso); const n = new Date();
    return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
  };

  /** Returns all upcoming scheduled visits across a client's pets, sorted by date */
  const getUpcomingClientAlerts = (clientId: number) => {
    const clientPets = getClientPets(clientId);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const alerts: Array<{ pet: (typeof pets)[0]; visit: (typeof appointments)[0] }> = [];
    for (const pet of clientPets) {
      const visit = appointments.find(a =>
        a.petId === pet.id &&
        a.status === ApptStatus.SCHEDULED &&
        new Date(a.date) >= today
      );
      if (visit) alerts.push({ pet, visit });
    }
    return alerts.sort((a, b) => new Date(a.visit.date).getTime() - new Date(b.visit.date).getTime());
  };

  const filteredClients = useMemo(() => {
    if (!dateRange) return paginatedClients;
    return paginatedClients.filter(client => {
      const clientPets = getClientPets(client.id);
      if (clientPets.length === 0) return false;
      return clientPets.some(pet => {
        const petAppointments = appointments.filter(a => a.petId === pet.id);
        return petAppointments.some(appt => {
          const apptDate = new Date(appt.date);
          return apptDate >= dateRange.start && apptDate <= dateRange.end;
        });
      });
    });
  }, [paginatedClients, pets, appointments, dateRange]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-6 pb-20"
    >
      <div className="space-y-4 mb-6 relative z-[55]">
        <div className={`flex flex-col gap-3 bg-slate-50/50 dark:bg-zinc-900/50 p-4 rounded-2xl border border-slate-200/50 dark:border-zinc-800/50 backdrop-blur-sm stacked-filter-primary ${advOpen ? 'stacked-open bg-white dark:bg-zinc-900' : 'z-[55]'}`}>
          {/* Row 1 — Search alone */}
          <div className="relative group w-full">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-seafoam transition-colors" />
            <input
              type="text"
              placeholder="Search clients (min 3 chars)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl pl-10 pr-9 py-2 text-sm text-pine dark:text-zinc-100 focus:ring-2 focus:ring-seafoam/20 outline-none transition-all font-bold shadow-sm"
            />
            {isSearchingApi && <Loader2 size={14} className="absolute right-9 top-1/2 -translate-y-1/2 text-seafoam animate-spin" />}
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-pine dark:hover:text-zinc-100 transition-colors">
                <X size={14} />
              </button>
            )}
          </div>

          {/* Row 3 — Filter + Register + Reload.
              On mobile the filter pill needs its own line so it's not
              squeezed to the icon by Register / Duplicates / Refresh; from
              sm: up everything fits on one row. */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 relative z-[55]">
            <div className="relative z-[55] sm:flex-1 sm:min-w-0 w-full" ref={filterContainerRef}>
              <button
                onClick={() => setFilterDropdownOpen(v => !v)}
                className="w-full flex items-center gap-2 px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs sm:text-sm font-bold text-pine dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-all"
              >
                <Filter size={14} className="text-seafoam shrink-0" />
                <span className="truncate flex-1 min-w-0 text-left">
                  {clientFilter === 'all' && 'All Clients'}
                  {clientFilter === 'upcoming' && 'Upcoming Visit'}
                  {clientFilter === 'pastCount' && `With ${pastCountMin}+ Past Visits`}
                  {clientFilter === 'hasVaccines' && 'With Vaccinated Pets'}
                  {clientFilter === 'hasPets' && 'With Pets'}
                  {clientFilter === 'noPets' && 'Without Pets'}
                </span>
                {clientFilter !== 'all' && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => { e.stopPropagation(); setClientFilter('all'); setPastCountDialogOpen(false); }}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); setClientFilter('all'); setPastCountDialogOpen(false); } }}
                    className="ml-1 p-0.5 hover:bg-slate-200 dark:hover:bg-zinc-700 rounded transition-colors cursor-pointer"
                  >
                    <X size={14} />
                  </span>
                )}
                <ChevronDown size={16} className={`transition-transform ${filterDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {filterDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-[min(260px,90vw)] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-2xl z-[9999] overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="p-2 space-y-1">
                    <button
                      onClick={() => { setClientFilter('all'); setPastCountDialogOpen(false); setFilterDropdownOpen(false); }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${clientFilter === 'all' ? 'bg-seafoam text-white shadow-md' : 'text-pine dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800'}`}
                    >
                      All
                    </button>
                    <button
                      onClick={() => { setClientFilter('upcoming'); setPastCountDialogOpen(false); setFilterDropdownOpen(false); }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${clientFilter === 'upcoming' ? 'bg-seafoam text-white shadow-md' : 'text-pine dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800'}`}
                    >
                      Upcoming Visit
                    </button>
                    <button
                      onClick={() => { setClientFilter('hasPets'); setPastCountDialogOpen(false); setFilterDropdownOpen(false); }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${clientFilter === 'hasPets' ? 'bg-seafoam text-white shadow-md' : 'text-pine dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800'}`}
                    >
                      With Pets
                    </button>
                    <button
                      onClick={() => { setClientFilter('noPets'); setPastCountDialogOpen(false); setFilterDropdownOpen(false); }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${clientFilter === 'noPets' ? 'bg-seafoam text-white shadow-md' : 'text-pine dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800'}`}
                    >
                      Without Pets
                    </button>
                    <button
                      onClick={() => { setClientFilter('hasVaccines'); setPastCountDialogOpen(false); setFilterDropdownOpen(false); }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${clientFilter === 'hasVaccines' ? 'bg-seafoam text-white shadow-md' : 'text-pine dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800'}`}
                    >
                      With Vaccinated Pets
                    </button>
                    <button
                      onClick={() => {
                        setPastCountInput(String(pastCountMin));
                        setPastCountDialogOpen(true);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${clientFilter === 'pastCount' ? 'bg-seafoam text-white shadow-md' : 'text-pine dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800'}`}
                    >
                      With X+ Past Visits…
                    </button>

                    {pastCountDialogOpen && (
                      <div className="mt-2 p-3 bg-slate-50 dark:bg-zinc-950 rounded-xl border border-slate-200 dark:border-zinc-800 space-y-3">
                        <label className="text-[9px] font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest block">
                          Minimum Past Visits
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={pastCountInput}
                          onChange={(e) => setPastCountInput(e.target.value)}
                          autoFocus
                          className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg text-sm text-pine dark:text-zinc-100 outline-none focus:ring-2 focus:ring-seafoam/20"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => setPastCountDialogOpen(false)}
                            className="flex-1 px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-pine dark:text-zinc-100 rounded-lg text-xs font-black uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-zinc-700 transition-all"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => {
                              const n = Math.max(1, parseInt(pastCountInput, 10) || 1);
                              setPastCountMin(n);
                              setClientFilter('pastCount');
                              setPastCountDialogOpen(false);
                              setFilterDropdownOpen(false);
                            }}
                            className="flex-1 px-4 py-2 bg-seafoam text-white rounded-lg text-xs font-black uppercase tracking-widest hover:bg-pine transition-all"
                          >
                            OK
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Status filter — segmented control. Defaults to Active so the
                list hides deactivated clients unless explicitly requested. */}
            <div className="flex items-center bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-1 w-full sm:w-auto shrink-0">
              {([
                { key: 'active', label: 'Active' },
                { key: 'inactive', label: 'Deactivated' },
                { key: 'all', label: 'All' },
              ] as const).map(opt => (
                <button
                  key={opt.key}
                  onClick={() => setClientStatus(opt.key)}
                  className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                    clientStatus === opt.key
                      ? 'bg-seafoam text-white shadow-sm'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-pine dark:hover:text-zinc-100'
                  }`}
                  title={opt.key === 'active' ? 'Hide deactivated clients' : opt.key === 'inactive' ? 'Show only deactivated clients' : 'Show every client'}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Action buttons — grouped so on mobile they share one row
                instead of each pushing the filter further.
                flex-wrap because every button here is `shrink-0` +
                `whitespace-nowrap`: four of them measured 46px wider than a
                390px phone and the last one (Refresh) was clipped away. */}
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => setShowWalkIn(true)}
                className="shrink-0 compact-button bg-white dark:bg-zinc-900 border border-seafoam/40 text-seafoam hover:bg-seafoam/5 transition-all active:scale-95 px-4 py-2.5 font-black uppercase tracking-wider text-xs whitespace-nowrap"
              >
                <Zap size={14} className="inline ml-1" /> Walk-in
              </button>
              <button
                data-tour="clients-register"
                onClick={onRegisterClient}
                className="shrink-0 compact-button bg-gradient-to-r from-pine to-seafoam text-white shadow-xs shadow-pine/30 hover:shadow-xl hover:shadow-pine/40 transition-all active:scale-95 px-4 sm:px-5 py-2.5 font-black uppercase tracking-wider text-xs whitespace-nowrap"
              >
                <User size={14} className="inline ml-1" /> Register
              </button>
              <button
                onClick={() => refreshClients()}
                disabled={isLoadingClients || isLoadingPets}
                className="shrink-0 compact-button bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-pine dark:text-zinc-100 shadow-sm transition-all flex items-center justify-center active:scale-95 hover:border-seafoam disabled:opacity-50 disabled:cursor-not-allowed w-9 h-9 p-0 ml-auto sm:ml-0"
                title="Refresh client data"
              >
                <RefreshCw size={14} className={isLoadingClients || isLoadingPets ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          {/* Toggle for the stacked Risk & Credit panel below. */}
          <button
            type="button"
            onClick={() => setAdvOpen(v => !v)}
            className={`self-start flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${
              advActive ? 'bg-amber-500 text-white' : 'text-slate-400 hover:text-pine dark:hover:text-zinc-200'
            }`}
          >
            🔎 More filters — A–Z · dates · risk &amp; credit {advActive ? '· on' : ''} {advOpen ? '▲' : '▼'}
          </button>
        </div>

        {/* Stacked panel — slides out from UNDER the primary card. */}
        {advOpen && (
          <div className="stacked-filter-panel bg-slate-100/80 dark:bg-zinc-950/60 border border-slate-200/60 dark:border-zinc-800/60 rounded-2xl px-4 pb-2.5 space-y-3">
            {/* Moved in from the always-visible bar (user, 2026-08-24: put what
                is not used often behind the collapsible). The A–Z strip cost a
                whole row for something the search box does faster, the date
                range is rarely how anyone finds a CLIENT, and Duplicates is a
                cleanup job, not a daily one. All three still work exactly as
                they did — `advActive` above now counts them so the toggle says
                "· on" when one of them is filtering the list. */}
            {/* The letter strip stops well short of the panel's right edge, so
                the date picker sits in that space rather than claiming a whole
                row under it (user, 2026-08-24). `lg:` only — below that the
                strip already wraps and a side-by-side would squeeze both. */}
            <div className="flex flex-col lg:flex-row lg:items-start gap-3">
            <div className="space-y-2 lg:flex-1 lg:min-w-0">
              <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500">Jump to a letter</p>
          <div className="flex flex-wrap items-center gap-1">
            {['ALL', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), '#'].map(L => {
              const active = L === 'ALL' ? !letterFilter : letterFilter === L;
              return (
                <button
                  key={L}
                  onClick={() => setLetterFilter(L === 'ALL' ? null : L)}
                  className={`min-w-[26px] px-1.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider transition-all ${active ? 'bg-seafoam text-white shadow-sm' : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-seafoam hover:border-seafoam/40'}`}
                >
                  {L}
                </button>
              );
            })}

            {/* Which name the letter reads. Only shown once a letter is picked —
                before that it controls nothing and is just noise. */}
            {letterFilter && (
              <div className="flex items-center gap-1 ml-2 pl-2 border-l border-slate-200 dark:border-zinc-700">
                <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">on</span>
                {([
                  { key: 'both', label: 'Both' },
                  { key: 'first', label: 'First name' },
                  { key: 'surname', label: 'Surname' },
                ] as const).map(opt => (
                  <button
                    key={opt.key}
                    onClick={() => setLetterField(opt.key)}
                    className={`px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-widest transition-all ${
                      letterField === opt.key
                        ? 'bg-pine text-white dark:bg-seafoam'
                        : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-500 hover:text-seafoam hover:border-seafoam/40'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
            </div>

            <div className="space-y-2 w-full lg:w-80 lg:shrink-0">
              <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500">Registered between</p>
              <div className="flex items-center gap-2 w-full">
                <DateRangePicker
                  value={dateRange}
                  onChange={setDateRange}
                  className="w-full"
                  buttonClassName="w-full justify-between"
                />
              </div>
            </div>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <button
                type="button"
                onClick={() => setAdvOutstanding(v => !v)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest border transition-all ${
                  advOutstanding ? 'bg-amber-500 text-white border-amber-500' : 'bg-white dark:bg-zinc-900 text-slate-400 border-slate-200 dark:border-zinc-700 hover:border-amber-400'
                }`}
              >
                With outstanding balance
              </button>
              <div>
                <label className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Min amount spent</label>
                <input
                  type="number" min="0" placeholder="e.g. 10000" value={advMinSpentInput}
                  onChange={(e) => setAdvMinSpentInput(e.target.value)}
                  className="w-36 px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs font-bold text-pine dark:text-zinc-100 outline-none focus:ring-2 focus:ring-seafoam/30"
                />
              </div>
              <div>
                <label className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Max amount spent</label>
                <input
                  type="number" min="0" placeholder="e.g. 50000" value={advMaxSpentInput}
                  onChange={(e) => setAdvMaxSpentInput(e.target.value)}
                  className="w-36 px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs font-bold text-pine dark:text-zinc-100 outline-none focus:ring-2 focus:ring-seafoam/30"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { v: 'VERY_RISKY', l: '💀 Very risky' },
                  { v: 'RISKY', l: '⚠️ Risky' },
                  { v: 'VALUED', l: 'Valued' },
                  { v: 'HIGH_VALUE', l: '⭐ High value' },
                  { v: 'VERY_HIGH_VALUE', l: '👑 Very high value' },
                ].map(t => (
                  <button key={t.v} type="button"
                    onClick={() => setAdvClientType(advClientType === t.v ? null : t.v)}
                    className={`px-2.5 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest border transition-all ${
                      advClientType === t.v ? 'bg-pine text-white border-pine' : 'bg-white dark:bg-zinc-900 text-slate-400 border-slate-200 dark:border-zinc-700 hover:border-pine/50'
                    }`}
                  >
                    {t.l}
                  </button>
                ))}
              </div>
              {hasFullAccess && (
                <button
                  onClick={() => setShowDuplicates(true)}
                  className="px-3 py-2 rounded-lg bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400 text-[9px] font-black uppercase tracking-widest hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all flex items-center gap-1.5 whitespace-nowrap"
                  title="Find and clean up duplicate clients"
                >
                  <AlertTriangle size={13} /> Duplicates
                </button>
              )}
              {advActive && (
                <button type="button"
                  onClick={() => { setAdvOutstanding(false); setAdvMinSpentInput(''); setAdvMaxSpentInput(''); setAdvClientType(null); setLetterFilter(null); setDateRange(null); }}
                  className="ml-auto text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-rose-500"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {isLoadingClients || isLoadingPets || loadingRemotePage ? (
        <div className="py-32">
          <LoadingSpinner size="lg" message={loadingRemotePage ? 'Loading page…' : 'Loading clients...'} />
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-sm overflow-visible">
          {isSearchingApi && (
            <div className="flex items-center justify-center gap-2 py-3 border-b border-slate-100 dark:border-zinc-800">
              <Loader2 size={14} className="animate-spin text-seafoam" />
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Searching server...</p>
            </div>
          )}
          {paginationMeta.totalItems > 10 && paginationMeta.totalPages > 1 && (
            <div className="px-4 pt-4">
              <Pagination meta={paginationMeta} onPageChange={handlePageChange} compact />
            </div>
          )}
          <div className="hidden md:flex justify-end px-4 pt-3"><CardLayoutToggle single={cardLayout.single} onToggle={cardLayout.toggle} /></div>
          <div className={`grid grid-cols-1 ${cardLayout.single ? '' : 'lg:grid-cols-2'} gap-3 p-4 overflow-visible`}>
            {filteredClients.map((client, index) => {
              const clientPets = getClientPets(client.id, client);
              // `pets` in context is only the page this view has loaded, so on a
              // clinic with thousands of patients most clients' pets are simply
              // absent from it — which rendered "0 PATIENTS" for clients who
              // plainly have one. The server's petCount is authoritative; the
              // local slice is only good for showing FACES we actually hold.
              const petTotal = typeof (client as any).petCount === 'number'
                ? (client as any).petCount
                : clientPets.length;
              const alerts = getUpcomingClientAlerts(client.id);
              const alert = alerts[0] ?? null;
              const extraAlerts = alerts.length - 1;
              const isVaccination = alert?.visit?.tasks?.some((t: any) => t.category.toLowerCase().includes('vac'));
              const isDeactivated = client.isActive === false;
              // Richer per-client metrics for the detailed row.
              const petIds = clientPets.map(p => p.id);
              const clientAppts = appointments.filter(a => petIds.includes(a.petId));
              /**
               * WHAT IS STILL OWED — the server's figure, not a face-value sum.
               *
               * ⚠️ This added up `totalCost` for every unpaid visit and
               * subtracted nothing, so part payments were invisible and the
               * card's "Collect KES X" asked for money already handed over:
               * prod client #110 read **COLLECT KES 6,017.50** against a real
               * balance of 3,500, because a 2,517.50 payment on one of those
               * visits was never netted off (user, 2026-08-12).
               *
               * `outstandingBalance` nets settlements per visit, exactly as the
               * client's Financials page does, so the list and the profile can
               * no longer quote two different balances. The old sum stays as a
               * fallback ONLY when the field is absent (an older API) — it is
               * wrong, but it is the behaviour that shipped, and a card showing
               * nothing owed would be worse.
               */
              const outstanding = client.outstandingBalance != null
                ? Number(client.outstandingBalance)
                : clientAppts.filter(a => !a.isPaid && a.status !== ApptStatus.CANCELLED).reduce((s, a) => s + (a.totalCost || 0), 0);
              const tier = (() => {
                const v = client.totalSpent || 0;
                if (v >= 500000) return { label: 'Diamond', cls: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300' };
                if (v >= 250000) return { label: 'Platinum', cls: 'bg-slate-200 text-slate-700 dark:bg-zinc-700 dark:text-zinc-200' };
                if (v >= 100000) return { label: 'Gold', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' };
                if (v >= 50000) return { label: 'Silver', cls: 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300' };
                return { label: 'Bronze', cls: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300' };
              })();
              const clientType = (client as any).clientType as string | undefined;
              const lastVisitTs = clientAppts.filter(a => a.status === ApptStatus.COMPLETED).map(a => new Date(a.date).getTime()).sort((x, y) => y - x)[0];
              const lastVisit = (client as any).lastVisitAt || (lastVisitTs ? new Date(lastVisitTs).toISOString() : null);
              const nextApptDate = alert?.visit?.date || null;
              const location = [(client as any).address, (client as any).region, (client as any).country].filter(Boolean).join(', ');
              const visitCount = clientAppts.length;
              // Today's visit and the soonest reminder across this client's pets.
              const todaysVisit = clientAppts
                .filter(v => isToday(v.date) && v.status !== ApptStatus.CANCELLED)
                .sort((x, y) => new Date(x.date).getTime() - new Date(y.date).getTime())[0] ?? null;
              const todaysPet = todaysVisit ? clientPets.find(p => p.id === todaysVisit.petId) : null;
              const dueReminder = clientPets
                .map(p => nextReminderByPet[String(p.id)])
                .filter(Boolean)
                .sort((x, y) => new Date(x.dueAt).getTime() - new Date(y.dueAt).getTime())[0] ?? null;
              const reminderOverdue = dueReminder ? new Date(dueReminder.dueAt).getTime() < Date.now() : false;
              const currency = client.currency || 'KES';
              // YTD vs LIFETIME are different numbers and the card used to print
              // lifetime under a "Value (YTD)" label (user, 2026-08-03: "split
              // them properly"). YTD = paid visits since 1 Jan; lifetime is the
              // client aggregate the server already maintains.
              const yearStart = new Date(new Date().getFullYear(), 0, 1).getTime();
              const spendYtd = clientAppts
                .filter(a => a.isPaid && new Date(a.date).getTime() >= yearStart)
                .reduce((sum, a) => sum + (a.totalCost || 0), 0);
              const spendLifetime = client.totalSpent || 0;

              return (
                <motion.div
                  key={client.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.04 }}
                  whileHover={{ y: -2 }}
                  /* `flex flex-col h-full` so the action row below can take
                     `mt-auto`. The grid already stretches cards to equal height;
                     without this the card's content decides where the buttons
                     land, so two cards side by side put Call/WhatsApp/Payments
                     at different heights and one left a dead band under them
                     (user, 2026-08-25). */
                  className={`group/card relative flex flex-col h-full border transition-all duration-300 rounded-2xl p-3 hover:z-[50] ${
                    isDeactivated
                      ? 'bg-orange-50/70 dark:bg-orange-950/20 border-orange-300 dark:border-orange-800/60 shadow-[0_0_0_2px_rgba(249,115,22,0.18),0_4px_20px_rgba(249,115,22,0.12)] hover:shadow-[0_0_0_2px_rgba(249,115,22,0.35),0_8px_28px_rgba(249,115,22,0.22)] hover:border-orange-400'
                      : `bg-white dark:bg-zinc-900 ${
                          alert
                            ? isVaccination
                              ? 'border-indigo-200 dark:border-indigo-800/60 shadow-[0_0_0_2px_rgba(129,140,248,0.18),0_4px_20px_rgba(129,140,248,0.12)] hover:shadow-[0_0_0_2px_rgba(129,140,248,0.4),0_8px_28px_rgba(129,140,248,0.22)]'
                              : 'border-amber-200 dark:border-amber-800/60 shadow-[0_0_0_2px_rgba(251,191,36,0.18),0_4px_20px_rgba(251,191,36,0.12)] hover:shadow-[0_0_0_2px_rgba(251,191,36,0.4),0_8px_28px_rgba(251,191,36,0.22)]'
                            : 'border-slate-200/60 dark:border-zinc-700/60 shadow-sm hover:shadow-md'
                        }`
                  }`}
                >
                  <div className="flex items-start gap-4">
                    {/* LEFT CONTENT */}
                    <div
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={() => onViewClient(client.id)}
                    >
                      <div className="flex items-center gap-3 mb-2.5 pb-2.5 border-b border-slate-100 dark:border-zinc-800">
                        <div className="relative shrink-0">
                          <img
                            src={client.avatar}
                            alt={String(client.name || '')}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-zinc-700 shadow-sm"
                          />
                          {/* Green "P" = active portal account (logged in <30d). */}
                          {client.portalStatus === 'active' && (
                            <span
                              title="Active portal account"
                              className="absolute -bottom-1 -right-1 w-4.5 h-4.5 min-w-[18px] min-h-[18px] rounded-full bg-emerald-500 text-white text-[9px] font-black flex items-center justify-center border-2 border-white dark:border-zinc-900 shadow"
                            >
                              P
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-base font-semibold text-slate-800 dark:text-white truncate">{String(client.name || '')}</h3>
                            {hasFullAccess && (
                              <span className={`px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest ${tier.cls}`}>{tier.label}</span>
                            )}
                            {(client as any).owner && (client as any).owner !== 'PETS' && (
                              <span className={`px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest ${(client as any).owner === 'BOTH' ? 'bg-violet-100 text-violet-700' : 'bg-emerald-100 text-emerald-700'}`}>{(client as any).owner === 'BOTH' ? 'Farm + pets' : 'Farm owner'}</span>
                            )}
                            {clientType && clientType.toUpperCase() !== 'REGULAR' && clientType.toUpperCase() !== 'STANDARD' && (
                              <span className="px-1.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 text-[8px] font-black uppercase tracking-widest">{clientType}</span>
                            )}
                            {client.isActive === false && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 text-[9px] font-black uppercase tracking-widest">
                                <UserX size={9} /> Deactivated
                              </span>
                            )}
                            {livestockLockMap[String(client.id)] === true && (
                              <span
                                title="This client hasn't subscribed to individual animal tracking"
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 text-[9px] font-black uppercase tracking-widest"
                              >
                                <Lock size={9} /> No Subscription
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-0.5">ID: #{String(client.id || '')}</p>
                          {/* Owning clinic/branch — only when multiple clinics are in scope. */}
                          <ScopeClinicBadge clinicId={(client as any).clinicId} clinicName={client.clinicName} className="mt-1" />
                        </div>
                      </div>

                      {/* Contact — plain lines. Three grey pills for three
                          short strings was three boxes doing a caption's job. */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-2.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <Mail size={11} className="opacity-50 shrink-0" />
                          <span className="truncate">{String(client.email || '—')}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Phone size={11} className="opacity-50 shrink-0" />
                          {String(client.phone || '—')}
                        </span>
                        {location && (
                          <span className="inline-flex items-center gap-1.5 min-w-0">
                            <MapPin size={11} className="opacity-50 shrink-0" />
                            <span className="truncate">{location}</span>
                          </span>
                        )}
                      </div>

                      {/* What's happening — the two lines the front desk scans
                          for: someone in today, and anything falling due. */}
                      {(todaysVisit || dueReminder) && (
                        <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                          {todaysVisit && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan/10 text-cyan ring-1 ring-cyan/25 text-[9px] font-black uppercase tracking-wider">
                              <Calendar size={9} className="shrink-0" />
                              Today{todaysPet ? ` · ${todaysPet.name}` : ''}
                            </span>
                          )}
                          {dueReminder && (
                            /* Clicking the badge opens the reminder, not just the
                               tab (user, 2026-08-18). A badge that says something
                               is overdue and then makes you find it is only half
                               the message. */
                            <button
                              type="button"
                              onClick={e => { e.stopPropagation(); onViewReminder?.(client.id, String(dueReminder.id)); }}
                              title="Open this reminder"
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ring-1 transition-all hover:brightness-95 ${
                              reminderOverdue
                                ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 ring-red-200 dark:ring-red-700/50'
                                : 'bg-seafoam/10 text-seafoam ring-seafoam/25'
                            }`}>
                              <BellRing size={9} className="shrink-0" />
                              {reminderOverdue ? 'Reminder overdue' : `Reminder ${formatDate(dueReminder.dueAt)}`}
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* RIGHT COLUMN: badge + single combined menu icon */}
                    <div className="flex flex-col items-center gap-2 shrink-0 pt-1">
                      {/* Always-visible alert badge */}
                      {alert && (
                        <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] font-black select-none whitespace-nowrap ${
                          isVaccination
                            ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-200 dark:ring-indigo-700/50'
                            : 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 ring-1 ring-amber-200 dark:ring-amber-700/50'
                        }`}>
                          <Calendar size={8} />
                          <span>{formatDate(alert.visit.date)}</span>
                          {extraAlerts > 0 && <span className="opacity-70 ml-0.5">+{extraAlerts}</span>}
                        </div>
                      )}

                      {/* PawPrint icon — combined menu: View Client / View Pets / Add Pet / pets list / Edit / Delete */}
                      <div className="relative group/pets flex items-center">
                        {/* Menu opens to the LEFT, pr-2 bridge keeps hover alive */}
                        <div className="absolute right-full top-0 pr-2 z-50 opacity-0 pointer-events-none group-hover/pets:opacity-100 group-hover/pets:pointer-events-auto transition-opacity duration-150 delay-500 group-hover/pets:delay-0">
                          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-2xl w-56 overflow-hidden">
                            {/* Quick actions */}
                            <div className="p-1.5">
                              <button
                                onClick={(e) => { e.stopPropagation(); onViewClient(client.id); }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-xl transition-all"
                              >
                                <User size={13} className="text-slate-500 shrink-0" />
                                <span className="text-sm font-bold text-slate-700 dark:text-zinc-300">View Client</span>
                              </button>
                              {onViewClientPets && clientPets.length > 0 && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); onViewClientPets(client.id); }}
                                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-xl transition-all"
                                >
                                  <PawPrint size={13} className="text-emerald-500 shrink-0" />
                                  <span className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                                    View Pets <span className="text-slate-400">({clientPets.length})</span>
                                  </span>
                                </button>
                              )}
                              {client.isActive !== false && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); onAddPetForClient(client.id); }}
                                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-xl transition-all"
                                >
                                  <PawPrint size={13} className="text-emerald-500 shrink-0" />
                                  <span className="text-sm font-bold text-slate-700 dark:text-zinc-300">Add Pet</span>
                                </button>
                              )}
                              {client.isActive === false && (
                                <div className="px-3 py-2 text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded-xl">
                                  Client is deactivated — no new pets or appointments. Existing records remain visible.
                                </div>
                              )}
                            </div>

                            {/* Pet list — cap at 3, then "See more" → Patients tab */}
                            {clientPets.length > 0 && (
                              <div className="border-t border-slate-100 dark:border-zinc-800 px-1.5 py-1.5 space-y-1 max-h-52 overflow-y-auto">
                                {clientPets.slice(0, 3).map((pet) => {
                                  const petDeceased = pet.isAlive === false;
                                  return (
                                  <div key={pet.id} className="flex items-center gap-2 px-2.5 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-700 transition-all">
                                    <div
                                      onClick={(e) => { e.stopPropagation(); if (onViewPet) onViewPet(pet.id); }}
                                      className="flex-1 cursor-pointer min-w-0"
                                    >
                                      <p className={`text-xs font-bold truncate ${petDeceased ? 'text-slate-400 dark:text-zinc-500' : 'text-pine dark:text-zinc-100'}`}>
                                        {pet.name}{petDeceased ? ' · Deceased' : ''}
                                      </p>
                                      <p className="text-[8px] font-black uppercase tracking-widest text-seafoam dark:text-zinc-500">{pet.species}</p>
                                    </div>
                                    {client.isActive !== false && !petDeceased && (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); onPrebookAppointment(client.id, pet.id); }}
                                        className="p-1.5 bg-seafoam hover:bg-pine text-white rounded-lg transition-all shrink-0"
                                        title="New Visit"
                                      >
                                        <Calendar size={11} />
                                      </button>
                                    )}
                                  </div>
                                  );
                                })}
                                {clientPets.length > 3 && (
                                  <button
                                    onClick={(e) => { e.stopPropagation(); onViewClientPets?.(client.id); }}
                                    className="w-full text-center px-2.5 py-2 text-[10px] font-black uppercase tracking-widest text-seafoam hover:bg-slate-100 dark:hover:bg-zinc-700 rounded-xl transition-all"
                                  >
                                    See more ({clientPets.length - 3})
                                  </button>
                                )}
                              </div>
                            )}

                            {/* Edit / Delete */}
                            {(onEditClient || onDeleteClient) && (
                              <div className="border-t border-slate-100 dark:border-zinc-800 p-1.5 space-y-0.5">
                                {onEditClient && (
                                  <button
                                    onClick={(e) => { e.stopPropagation(); onEditClient(client.id); }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl transition-all"
                                  >
                                    <Edit size={13} className="text-blue-500 shrink-0" />
                                    <span className="text-sm font-bold text-slate-700 dark:text-zinc-300">Edit Client</span>
                                  </button>
                                )}
                                {isAdmin && (
                                  <button
                                    onClick={(e) => { e.stopPropagation(); setTransferTarget(client); }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-xl transition-all"
                                  >
                                    <ArrowRightLeft size={13} className="text-amber-600 shrink-0" />
                                    <span className="text-sm font-bold text-slate-700 dark:text-zinc-300">Transfer to clinic</span>
                                  </button>
                                )}
                                {onDeleteClient && (client.isActive !== false) && (
                                  <button
                                    onClick={(e) => { e.stopPropagation(); onDeleteClient(client.id); }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-xl transition-all"
                                  >
                                    <UserX size={13} className="text-amber-600 shrink-0" />
                                    <span className="text-sm font-bold text-slate-700 dark:text-zinc-300">Deactivate Client</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        <button className="relative z-10 w-9 h-9 flex items-center justify-center bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl hover:bg-emerald-500 hover:text-white transition-all duration-200">
                          <PawPrint size={14} />
                          {petTotal > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[14px] h-4 bg-emerald-500 text-white text-[9px] font-semibold rounded-full flex items-center justify-center border border-white shadow-sm">
                              {petTotal}
                            </span>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                    {/* Pets — the reason the client exists, so they are faces,
                      not a comma-separated string in a tile. */}
                  <div className="min-w-0 pt-3 border-t border-slate-100 dark:border-zinc-800">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">
                      {petTotal} Patient{petTotal === 1 ? '' : 's'}
                    </p>
                    {clientPets.length > 0 ? (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {clientPets.slice(0, 4).map(p => (
                          <button
                            key={p.id}
                            title={`${p.name} · ${p.species}${p.breed ? ` · ${p.breed}` : ''}`}
                            onClick={(e) => { e.stopPropagation(); onViewPet?.(p.id); }}
                            className="hover:scale-110 transition-transform"
                          >
                            <PetAvatar pet={p} size={22} rounded="rounded-lg" />
                          </button>
                        ))}
                        {clientPets.length > 4 && (
                          <span className="text-[10px] font-black text-slate-400">+{clientPets.length - 4}</span>
                        )}
                      </div>
                    ) : petTotal > 0 ? (
                      // We KNOW they have patients (server count) but this page
                      // has not loaded those pet rows, so there are no faces to
                      // draw. Say that, rather than "None" — which is a lie.
                      <p className="text-[11px] font-bold text-slate-400">Open profile to view</p>
                    ) : (
                      <p className="text-[11px] font-bold text-slate-400">None</p>
                    )}
                  </div>

                  {/* Money leads. Six equal tiles gave the joined-on date the
                      same weight as an unpaid balance (user, 2026-08-03: "weak
                      hierarchy", "too many boxes"). The balance is now the
                      headline; everything else is a caption beside it, and the
                      dates that nobody acts on moved into the meta line. */}
                  <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-3 mt-3 border-t border-slate-100 dark:border-zinc-800">
                    <div className="min-w-0">
                      <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-0.5">
                        {outstanding > 0 ? 'Outstanding' : 'Balance'}
                      </p>
                      <p className={`text-2xl font-black font-mono leading-none tracking-tight ${
                        outstanding > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                      }`}>
                        {/* A number, never the word "Settled" — the row reads as
                            money either way, and 0.00 states the balance rather
                            than asserting a status the card cannot prove. */}
                        {currency} {outstanding > 0
                          ? outstanding.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                          : '0.00'}
                      </p>
                      {hasFullAccess && (
                        <p className="text-[10px] font-bold text-slate-400 mt-1">
                          <span className="text-slate-500 dark:text-zinc-300">{currency} {spendYtd.toLocaleString()}</span> YTD
                          <span className="mx-1.5 text-slate-300 dark:text-zinc-700">·</span>
                          <span className="text-slate-500 dark:text-zinc-300">{currency} {spendLifetime.toLocaleString()}</span> lifetime
                          <span className="mx-1.5 text-slate-300 dark:text-zinc-700">·</span>
                          {visitCount} visit{visitCount === 1 ? '' : 's'}
                        </p>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Next Appt</p>
                      {nextApptDate ? (
                        <p className="text-sm font-black text-blue-600 dark:text-blue-400 truncate">
                          {formatDate(nextApptDate)}{extraAlerts > 0 ? ` +${extraAlerts}` : ''}
                        </p>
                      ) : client.isActive !== false ? (() => {
                          const firstAlivePet = clientPets.find(p => p.isAlive !== false);
                          return firstAlivePet
                            ? <button onClick={(e) => { e.stopPropagation(); onPrebookAppointment(client.id, firstAlivePet.id); }}
                                className="text-[10px] font-black text-blue-500 uppercase tracking-widest hover:text-blue-700">+ Schedule</button>
                            : <span className="text-sm font-black text-slate-400">—</span>;
                        })() : <span className="text-sm font-black text-slate-400">—</span>}
                      <p className="text-[10px] font-bold text-slate-400 mt-1">
                        Last visit {lastVisit ? formatDate(lastVisit) : '—'} · joined {formatDate(client.joinDate)}
                      </p>
                    </div>
                  </div>

                  {/* Quick actions — Call · WhatsApp · Collect payment.
                      ⚠️ `mt-auto` is the whole point: it pins the row to the
                      BOTTOM of the card, so every card in a row lines its
                      actions up whatever their content height. */}
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-3 mt-auto border-t border-slate-100 dark:border-zinc-800">
                    {client.phone && (
                      <a href={`tel:${client.phone}`} onClick={e => e.stopPropagation()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 text-[10px] font-black uppercase tracking-widest hover:text-pine dark:hover:text-white hover:bg-slate-200 dark:hover:bg-zinc-700 transition-all">
                        <Phone size={12} /> Call
                      </a>
                    )}
                    {client.phone && (
                      <a href={`https://wa.me/${String(client.phone).replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 text-[10px] font-black uppercase tracking-widest hover:bg-emerald-100 dark:hover:bg-emerald-950/50 transition-all">
                        <MessageCircle size={12} /> WhatsApp
                      </a>
                    )}
                    <button onClick={e => { e.stopPropagation(); onViewFinance(client.id); }} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${outstanding > 0 ? 'bg-rose-600 text-white hover:bg-rose-700' : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700'}`}>
                      <CreditCard size={12} /> {outstanding > 0 ? `Collect ${(client.currency || 'KES')} ${outstanding.toLocaleString()}` : 'Payments'}
                    </button>
                    {/* Brought-forward balance (212). Deliberately NOT folded into
                        `outstanding` above: that figure is real receivables this
                        clinic invoiced, and quietly adding money it never billed
                        would misstate what is owed. It becomes real only when
                        someone presses this, which raises a LEGACY invoice. */}
                    {Number((client as any).legacyBalance ?? 0) > 0 && (
                      <button
                        title={`Raise an invoice for the ${(client as any).legacyBalanceSource || 'previous system'} balance so it can be collected here`}
                        disabled={actualising === String(client.id)}
                        onClick={e => { e.stopPropagation(); handleActualise(client); }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-white text-[10px] font-black uppercase tracking-widest hover:bg-amber-600 disabled:opacity-50 transition-all"
                      >
                        <CreditCard size={12} />
                        {actualising === String(client.id)
                          ? 'Raising…'
                          : `Actualise ${(client.currency || 'KES')} ${Number((client as any).legacyBalance).toLocaleString()}`}
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          <Pagination
            meta={paginationMeta}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
            showLimitSelector={true}
            alsoStickyBottom
          />
        </div>
      )}
      <DuplicateClientsModal
        isOpen={showDuplicates}
        onClose={() => setShowDuplicates(false)}
        onAfterDelete={() => refreshClients()}
      />
      <WalkInModal
        isOpen={showWalkIn}
        onClose={() => setShowWalkIn(false)}
        onCreated={() => { refreshClients(); }}
      />
      <TransferClinicModal
        isOpen={!!transferTarget}
        subject="client"
        subjectId={transferTarget?.id ?? null}
        subjectLabel={transferTarget?.name}
        currentClinicId={transferTarget?.clinicId}
        currentClinicName={transferTarget?.clinicName ?? null}
        onClose={() => setTransferTarget(null)}
        onConfirm={async (toClinicId) => {
          if (!transferTarget) return;
          await clientsAPI.transfer(transferTarget.id, toClinicId);
          await refreshClients();
        }}
      />
    </motion.div>
  );
};

export default ClientsView;
