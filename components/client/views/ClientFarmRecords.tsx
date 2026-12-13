/**
 * The FREE farm record book (262). Spec: backend/docs/SPEC_FARM_FREE_TIER.md
 *
 * This is the whole product for a farmer on the Free rung, and the design brief
 * is one sentence: **a smallholder standing in a boma with one hand free must be
 * able to record what just happened in under ten seconds.**
 *
 * Everything here follows from that:
 * · Four big buttons, not a form with a category dropdown. "Fed them" and "Sold
 *   milk" are different thoughts; making someone classify their own action
 *   first is the step where they give up.
 * · The money summary is at the TOP, not the bottom. It is the reason they came
 *   back on day two.
 * · Nothing is required except the thing they came to say. No date (defaults to
 *   today), no herd, no vendor.
 *
 * ⚠️ This renders on BOTH tiers. The paid Farmer rung keeps every feeding plan,
 * crop and vet-link screen it already had — this is additive to those, never a
 * replacement, so a paying farmer does not lose a screen by gaining one.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Wheat, Milk, Coins, Stethoscope, Plus, Trash2, TrendingUp, TrendingDown,
  Loader2, Search, Pencil, Info, Receipt,
} from 'lucide-react';
import {
  clientPortalAPI, LEDGER_CATEGORIES, VENDOR_CATEGORIES,
  type PortalAnimalGroup, type FarmAnimal, type PortalLedgerEntry, type PortalFarmSummary, type PortalVendor,
} from '../../../services/modules/clientPortal.api';
import { toast } from '../../../services';
import CpModal from '../CpModal';
import CpPage from '../CpPage';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { speciesConfig, purposeLabel, SPECIES_CHOICES, speciesChoiceLabel, speciesChoiceValue } from './farmSpecies';
import SearchableDropdown from '../../shared/common/SearchableDropdown';
import FeedFromStoreForm from './FeedFromStoreForm';

const KES = (n: number) =>
  `KES ${Math.round(n).toLocaleString('en-KE')}`;

const fmtDay = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** Five days back, midnight — the span of "did I already log that?". */
const RECENT_FROM = () => {
  const d = new Date();
  d.setDate(d.getDate() - 5);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
};

const hhmm = (d: Date) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/**
 * The two times that actually matter on a smallholding.
 *
 * A cow is milked twice and fed twice, and those are the events a farmer is
 * recording nine times out of ten. Two taps beat spinning a time picker, and
 * the picker is still right there for everything else.
 */
const QUICK_TIMES = [
  { label: 'Morning', value: '06:30' },
  { label: 'Midday', value: '12:00' },
  { label: 'Evening', value: '18:30' },
] as const;

/** The four things a farmer actually does, in the order they do them. */
const SHEETS = [
  { key: 'FEED', label: 'Fed them', icon: Wheat, tone: 'amber',
    hint: 'What you fed, to whom, and how much — from your store' },
  { key: 'MILK_SALE', label: 'Milk & produce', icon: Milk, tone: 'sky',
    hint: 'What came off the farm, and what you sold it for' },
  { key: 'LIVESTOCK_SALE', label: 'Sold', icon: Coins, tone: 'emerald',
    hint: 'An animal, or anything else' },
  { key: 'MEDICATION', label: 'Treatment', icon: Stethoscope, tone: 'rose',
    hint: 'Medicine, dewormer, spray — and where you bought it' },
] as const;

/**
 * Opened only from the bottom bar's centre button (`?record=EXPENSE`) — not a
 * fifth button on the page. It is the "Fed them" form with the cost kinds as
 * chips, so anything a farmer pays for (transport, a rope, labour, feed) is one
 * tap away without first deciding which of the four buttons it belongs under.
 */
const EXTRA_SHEETS = [
  { key: 'EXPENSE', label: 'Expense', icon: Receipt, tone: 'rose', hint: 'Anything you paid for' },
] as const;

/** What the "What was it?" box suggests, so the farmer sees the kind of answer wanted. */
const ITEM_HINTS: Record<string, string> = {
  FEED: 'Dairy meal', MEDICATION: 'Dewormer', PEST_CONTROL: 'Tick spray', LABOUR: 'Casual labour',
  TRANSPORT: 'Transport to market', OTHER_EXPENSE: 'Rope', LOSS: 'Calf died',
  MILK_SALE: 'Morning milk', EGG_SALE: 'Eggs', LIVESTOCK_SALE: 'Goat', PRODUCE_SALE: 'Wool, skins or grain',
  OTHER_INCOME: 'Manure sale',
};

/**
 * ⚠️ Every tone needs its `dark:` pair (§0d — dark mode is not optional).
 *
 * The first cut shipped light-only and it showed: four cream and pale-blue
 * slabs glowing on the portal's dark canvas, which is what the user
 * screenshotted. The dark side is a TINT of the same hue (`/10` fill, `/25`
 * hairline) rather than a different colour, so the four stay distinguishable
 * from each other without any of them shouting.
 */
/** Which ledger categories each Record tile totals. */
const TILE_CATS: Record<string, string[]> = {
  FEED: ['FEED'],
  MILK_SALE: ['MILK_SALE', 'EGG_SALE', 'PRODUCE_SALE'],
  LIVESTOCK_SALE: ['LIVESTOCK_SALE'],
  MEDICATION: ['MEDICATION', 'PEST_CONTROL'],
};
/** What the tile's money is — feeding from the store moves stock, not money, so 'Fed them' shows feed BOUGHT. */
const TILE_MONEY_WORD: Record<string, string> = { FEED: 'spent on feed', MILK_SALE: 'earned', LIVESTOCK_SALE: 'earned', MEDICATION: 'spent' };
/** A tinted wash per tile, so the four read apart at a glance instead of as four white boxes. */
const TILE_WASH: Record<string, string> = {
  amber: 'bg-amber-50 border-amber-200 text-amber-950 dark:bg-amber-500/10 dark:border-amber-500/25 dark:text-amber-50',
  sky: 'bg-sky-50 border-sky-200 text-sky-950 dark:bg-sky-500/10 dark:border-sky-500/25 dark:text-sky-50',
  emerald: 'bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-emerald-500/10 dark:border-emerald-500/25 dark:text-emerald-50',
  rose: 'bg-rose-50 border-rose-200 text-rose-950 dark:bg-rose-500/10 dark:border-rose-500/25 dark:text-rose-50',
};
const TONES: Record<string, string> = {
  amber: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/25',
  sky: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-400/10 dark:text-sky-300 dark:border-sky-400/25',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/25',
  rose: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-400/10 dark:text-rose-300 dark:border-rose-400/25',
};

const ALL_CATEGORIES = [...LEDGER_CATEGORIES.EXPENSE, ...LEDGER_CATEGORIES.INCOME];
const labelFor = (key: string) => ALL_CATEGORIES.find((c) => c.key === key)?.label ?? key;
const unitFor = (key: string) => ALL_CATEGORIES.find((c) => c.key === key)?.unit ?? '';
const isIncome = (key: string) => LEDGER_CATEGORIES.INCOME.some((c) => c.key === key);

// ─── Agrovet type-to-search ──────────────────────────────────────────────────

/**
 * ⚠️ Free text FIRST, match second.
 *
 * A farmer who buys from a duka that VetHub has never heard of must still be
 * able to finish their record. So the typed name is always what is saved; a
 * match just adds a link on top of it. The failure mode this avoids is the
 * classic one — a required dropdown with no correct option, and a farmer who
 * abandons the entry.
 */
const VendorField: React.FC<{
  value: string;
  supplierId: string | null;
  onChange: (name: string, supplierId: string | null) => void;
}> = ({ value, supplierId, onChange }) => {
  const [results, setResults] = useState<PortalVendor[]>([]);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (supplierId || value.trim().length < 2) { setResults([]); return; }
    timer.current = setTimeout(() => {
      clientPortalAPI.searchFarmVendors(value.trim())
        .then((r) => { if (r.success && r.data) { setResults(r.data.vendors); setOpen(true); } })
        .catch(() => { /* the field still works as plain text */ });
    }, 300);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [value, supplierId]);

  return (
    <div className="relative">
      <label className="cp-label flex items-center gap-1">
        <Search size={11} /> Where did you buy it?
        <span className="text-slate-400 font-normal normal-case tracking-normal">— optional</span>
      </label>
      <input
        className="cp-input w-full"
        placeholder="Agrovet or shop name"
        value={value}
        onChange={(e) => onChange(e.target.value, null)}
        onFocus={() => results.length && setOpen(true)}
      />
      {supplierId && (
        <p className="mt-1 text-[10px] font-bold text-emerald-600">✓ Linked to a known agrovet</p>
      )}
      {open && results.length > 0 && !supplierId && (
        <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
          {results.map((v) => (
            <button
              key={v.id}
              type="button"
              className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0"
              onClick={() => { onChange(v.name, v.id); setOpen(false); }}
            >
              <p className="text-xs font-bold text-slate-700">{v.name}</p>
              {(v.category || v.address) && (
                <p className="text-[10px] text-slate-400 truncate">
                  {[v.category, v.address].filter(Boolean).join(' · ')}
                </p>
              )}
            </button>
          ))}
          <p className="px-3 py-1.5 text-[10px] text-slate-400 bg-slate-50">
            Not listed? Just leave the name as you typed it.
          </p>
        </div>
      )}
    </div>
  );
};

// ─── Herd composition editor ─────────────────────────────────────────────────

/**
 * ⚠️ The FREE tier's fields are species-aware too — the user's *"generalities"*
 * still have to be the RIGHT generalities. A poultry keeper is never shown
 * "Pregnant"; they are shown a layer / broiler / kienyeji breakdown, which is
 * the split that actually describes their flock.
 */
const compositionFields = (species?: string | null) => {
  const cfg = speciesConfig(species);
  return [
    { key: 'headCount', label: 'Total' },
    // Hens and cocks, sows and boars — "Male / Female" is a database column,
    // not what anyone calls the animals in the shed.
    { key: 'males', label: cfg.maleLabel },
    { key: 'females', label: cfg.femaleLabel },
    { key: 'adults', label: 'Adult' },
    { key: 'young', label: cfg.youngLabel },
    ...(cfg.pregnancy ? [{ key: 'pregnant', label: cfg.pregnantLabel }] : []),
    ...(cfg.lactation ? [{ key: 'lactating', label: cfg.lactatingLabel }] : []),
  ];
};

interface Props {
  farmId: string;
  groups: PortalAnimalGroup[];
  onGroupsChanged: () => void;
  /** 'BASIC' is the free record book; 'FULL' also has plans, crops, vet link. */
  tier: 'NONE' | 'BASIC' | 'FULL';
  /** Herds this plan covers. 0 = unlimited. */
  groupLimit: number;
  /** Render ONLY this record form (no home content behind it): used by the record pages. */
  sheetOnly?: string;
  onSheetClose?: () => void;
}

const ClientFarmRecords: React.FC<Props> = ({ farmId, groups, onGroupsChanged, tier, groupLimit, sheetOnly, onSheetClose }) => {
  /**
   * The herd the farmer tapped. A card that shows six numbers and cannot be
   * opened is a dead end — and the numbers on it are the interesting part.
   */
  const [detailGroup, setDetailGroup] = useState<PortalAnimalGroup | null>(null);
  const [summary, setSummary] = useState<PortalFarmSummary | null>(null);
  const [entries, setEntries] = useState<PortalLedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // Named animals, only to offer "one animal" in the feeding form (Farmer plan).
  const [feedAnimals, setFeedAnimals] = useState<FarmAnimal[]>([]);
  useEffect(() => {
    if (tier !== 'FULL') { setFeedAnimals([]); return; }
    clientPortalAPI.listFarmAnimals(farmId).then((r) => { if (r.success && r.data) setFeedAnimals(r.data.animals); }).catch(() => {});
  }, [farmId, tier]);

  // One sheet, driven by whichever of the four buttons was pressed.
  const [sheet, setSheet] = useState<string | null>(null);
  const [category, setCategory] = useState('FEED');
  const [item, setItem] = useState('');
  const [amount, setAmount] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('');
  const [groupId, setGroupId] = useState('');
  const [vendor, setVendor] = useState('');
  const [vendorId, setVendorId] = useState<string | null>(null);
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [entryTime, setEntryTime] = useState('');

  // Herd sheets
  const [addHerd, setAddHerd] = useState(false);
  const [herdName, setHerdName] = useState('');
  const [herdSpecies, setHerdSpecies] = useState('');
  const [editHerd, setEditHerd] = useState<PortalAnimalGroup | null>(null);
  const [comp, setComp] = useState<Record<string, string>>({});
  // 264 — how many animals are NAMED, per herd. A herd with named animals has
  // DERIVED counts, so its hand-typed editor must not be offered: two ways to
  // set one number is how they end up disagreeing.
  const [namedByGroup, setNamedByGroup] = useState<Record<string, number>>({});
  /**
   * ⚠️ RECENT means recent. It was the last 60 entries, which on a dairy
   * recording two milkings a day is a month of scrolling before you reach
   * anything you have forgotten (user: *"recently, it's very long"*). Five days
   * is what "did I already log that?" actually spans. `showAll` widens it to
   * the plan's own window rather than pretending the rest is gone.
   */
  const [showAll, setShowAll] = useState(false);
  const navigate = useNavigate();
  /** Each record opens on its own page between the top and bottom bars, never inside the farm home. */
  const recordRoute = (key: string) => (key === 'FEED' ? '/client/farm/feeding?record=1' : key === 'MILK_SALE' ? '/client/farm/produce?record=1' : `/client/farm/add/${key}`);

  const load = useCallback(() => {
    setLoading(true);
    return Promise.all([
      clientPortalAPI.getFarmSummary(farmId),
      clientPortalAPI.getFarmLedger(farmId, showAll ? { limit: 200 } : { from: RECENT_FROM(), limit: 80 }),
      clientPortalAPI.farmAnimalSummary(farmId),
    ]).then(([s, l, a]: any[]) => {
      if (s.success && s.data) setSummary(s.data);
      if (l.success && l.data) setEntries(l.data.entries);
      if (a?.success && a.data) setNamedByGroup(a.data.byGroup ?? {});
    }).finally(() => setLoading(false));
  }, [farmId, showAll]);

  useEffect(() => { load(); }, [load]);

  /**
   * The bottom bar's centre button links here as `?record=FEED|MILK_SALE|EXPENSE`.
   * Open that form once, then take the parameter off the address so Back — or a
   * refresh — does not throw the form open again.
   */
  const [searchParams, setSearchParams] = useSearchParams();
  const wantedRecord = searchParams.get('record');
  useEffect(() => {
    if (!wantedRecord) return;
    if (sheetOnly) return;
    if ([...SHEETS, ...EXTRA_SHEETS].some((x) => x.key === wantedRecord)) { navigate(recordRoute(wantedRecord), { replace: true }); return; }
    setSearchParams((prev) => { const n = new URLSearchParams(prev); n.delete('record'); return n; }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantedRecord]);

  const openSheet = (key: string) => {
    // EXPENSE is a doorway, not a category — it opens on Feed, the commonest cost.
    const cat = key === 'EXPENSE' ? 'FEED' : key;
    setSheet(key);
    setCategory(cat);
    setItem(''); setAmount(''); setQuantity(''); setUnit(unitFor(cat));
    setGroupId(''); setVendor(''); setVendorId(null);
    setEntryDate(new Date().toISOString().slice(0, 10));
    // Pre-filled with NOW, because the overwhelming case is recording something
    // that just happened. Clearable, because the other case — catching up on
    // last week — must not be forced to invent a clock time it does not know.
    setEntryTime(hhmm(new Date()));
  };

  const closeSheet = () => { setSheet(null); onSheetClose?.(); };
  // The record pages open their one form straight away.
  useEffect(() => { if (sheetOnly) openSheet(sheetOnly); }, [sheetOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickCategory = (key: string) => {
    setCategory(key);
    // Only follow the category's default unit if the farmer has not typed their
    // own — retyping "L" because they switched from milk to eggs is the kind of
    // small insult that makes an app feel like paperwork.
    setUnit((u) => (u === '' || u === unitFor(category) ? unitFor(key) : u));
  };

  const submit = async () => {
    if (!item.trim()) { toast.error('Say what it was'); return; }
    setSaving(true);
    try {
      const r = await clientPortalAPI.createLedgerEntry(farmId, {
        category,
        item: item.trim(),
        amount: Number(amount || 0),
        quantity: quantity === '' ? null : Number(quantity),
        unit: unit || undefined,
        entryDate,
        entryTime: entryTime || null,
        animalGroupId: groupId || undefined,
        vendorName: vendor.trim() || undefined,
        vendorSupplierId: vendorId || undefined,
      });
      if (r.success) {
        toast.success('Recorded');
        closeSheet();
        load();
      }
    } finally { setSaving(false); }
  };

  const remove = async (entry: PortalLedgerEntry) => {
    const r = await clientPortalAPI.deleteLedgerEntry(entry.id);
    if (r.success) { setEntries((prev) => prev.filter((e) => e.id !== entry.id)); load(); }
  };

  const createHerd = async () => {
    if (!herdName.trim() || !herdSpecies.trim()) { toast.error('Name it and say what they are'); return; }
    setSaving(true);
    try {
      const r = await clientPortalAPI.createAnimalGroup(farmId, {
        name: herdName.trim(), species: herdSpecies.trim(),
      });
      if (r.success) {
        toast.success(`${speciesConfig(herdSpecies).groupNoun.replace(/^./, (c) => c.toUpperCase())} added`);
        setAddHerd(false); setHerdName(''); setHerdSpecies('');
        onGroupsChanged();
      }
    } finally { setSaving(false); }
  };

  const [purposeComp, setPurposeComp] = useState<Record<string, string>>({});

  const openComposition = (g: PortalAnimalGroup) => {
    setEditHerd(g);
    setComp(Object.fromEntries(
      compositionFields(g.species).map((f) => [f.key, String((g as any)[f.key] ?? 0)]),
    ));
    setPurposeComp(Object.fromEntries(
      speciesConfig(g.species).purposes.map((p) => [p.key, String(g.purposeCounts?.[p.key] ?? '')]),
    ));
  };

  const saveComposition = async () => {
    if (!editHerd) return;
    setSaving(true);
    try {
      const payload = Object.fromEntries(
        Object.entries(comp).map(([k, v]) => [k, Number(v || 0)]),
      ) as any;
      // Zeros are dropped server-side too; sending them keeps the intent
      // ("I cleared this") without storing a map of empty chips.
      payload.purposeCounts = Object.fromEntries(
        Object.entries(purposeComp).map(([k, v]) => [k, Number(v || 0)]),
      );
      const r = await clientPortalAPI.updateAnimalGroup(editHerd.id, payload);
      if (r.success) { toast.success('Updated'); setEditHerd(null); onGroupsChanged(); }
    } finally { setSaving(false); }
  };

  /**
   * Two different things, and the difference matters.
   *
   * ⚠️ UNDER-counting is a HINT and never blocks: 7 head with 5 sexed is a
   * farmer who has not finished counting, not an error.
   *
   * ⚠️ OVER-counting is an ERROR and blocks the save. It is arithmetic, not
   * judgement — a 900-bird batch claiming 799 layers AND 900 broilers describes
   * 1,699 birds that do not exist, and every derived figure downstream (feed
   * per head, cost per bird, the herd chips) inherits it silently. Mirrors
   * `assertCompositionSane` on the server, which is the real gate; this one is
   * only here so the farmer finds out before pressing Save.
   */
  const compCheck = useMemo(() => {
    const n = (k: string) => Number(comp[k] || 0);
    const total = n('headCount');
    if (!total) return { error: null as string | null, hint: null as string | null };

    const purposeSum = Object.values(purposeComp).reduce((s, v) => s + (Number(v) || 0), 0);
    const sexes = n('males') + n('females');
    const ages = n('adults') + n('young');

    const over =
      sexes > total ? `Male + female comes to ${sexes}, more than the ${total} you have in total.`
      : ages > total ? `Adult + young comes to ${ages}, more than the ${total} you have in total.`
      : purposeSum > total ? `What they are kept for comes to ${purposeSum}, more than the ${total} you have in total.`
      : n('pregnant') > total ? `You cannot have ${n('pregnant')} pregnant out of ${total}.`
      : n('lactating') > total ? `You cannot have ${n('lactating')} milking out of ${total}.`
      : n('females') > 0 && n('pregnant') > n('females')
        ? `You have ${n('pregnant')} pregnant but only ${n('females')} female.`
      : null;
    if (over) return { error: over, hint: null };

    const hint = sexes > 0 && sexes < total
      ? `Male + female is ${sexes} of ${total}. Fine if you have not counted the rest.`
      : null;
    return { error: null, hint };
  }, [comp, purposeComp]);

  const atGroupLimit = groupLimit > 0 && groups.length >= groupLimit;
  const wantsVendor = VENDOR_CATEGORIES.includes(category);
  const sheetDef = [...SHEETS, ...EXTRA_SHEETS].find((s) => s.key === sheet);
  const categoryChoices = sheet
    ? (isIncome(sheet) ? LEDGER_CATEGORIES.INCOME : LEDGER_CATEGORIES.EXPENSE)
    : [];

  if (sheetOnly && !sheet) return null;

  /* Composition is a dozen number fields — a page, not a sheet. */
  if (editHerd) {
    return (
      <CpPage title={editHerd.name} subtitle="Composition" onBack={() => setEditHerd(null)}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {compositionFields(editHerd.species).map((f) => (
              <div key={f.key}>
                <label className="cp-label">{f.label}</label>
                <input
                  className="cp-input w-full" type="number" inputMode="numeric" min="0"
                  value={comp[f.key] ?? ''}
                  onChange={(e) => setComp((c) => ({ ...c, [f.key]: e.target.value }))}
                />
              </div>
            ))}
          </div>

          {/* The "generalities" the user asked for: how many layers, how many
              broilers, how many kienyeji — without naming a single bird. */}
          <div>
            <p className="cp-label">What they are kept for</p>
            <div className="grid grid-cols-2 gap-2">
              {speciesConfig(editHerd.species).purposes.map((pp) => (
                <div key={pp.key}>
                  <label className="text-[10px] text-slate-500">{pp.label}</label>
                  <input
                    className="cp-input w-full" type="number" inputMode="numeric" min="0"
                    placeholder="0"
                    value={purposeComp[pp.key] ?? ''}
                    onChange={(e) => setPurposeComp((c) => ({ ...c, [pp.key]: e.target.value }))}
                  />
                </div>
              ))}
            </div>
          </div>
          {compCheck.error && (
            <p className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-300 rounded-xl px-3 py-2">
              {compCheck.error}
            </p>
          )}
          {compCheck.hint && (
            <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 dark:bg-amber-400/10 dark:border-amber-400/25 dark:text-amber-300 rounded-xl px-3 py-2">
              {compCheck.hint} Save it anyway if that is right.
            </p>
          )}
          <button className="cp-btn w-full" onClick={saveComposition} disabled={saving || !!compCheck.error}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </CpPage>
    );
  }

  /* The record sheet is the portal's most-used form. It gets the shell,
     the rail and a lit tab, like every other page. */
  if (sheet === 'FEED' && sheetDef) {
    return (
      <CpPage title="Fed them" onBack={closeSheet}>
        <FeedFromStoreForm farmId={farmId} groups={groups} animals={feedAnimals} isFull={tier === 'FULL'}
          onDone={() => { closeSheet(); load(); }} />
      </CpPage>
    );
  }

  if (sheet && sheetDef) {
    return (
      <CpPage title={sheetDef.label} onBack={closeSheet}>
        <div className="space-y-3">
          {/* The kind, as chips. A dropdown here reads as paperwork. */}
          <div className="flex flex-wrap gap-1.5">
            {categoryChoices.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => pickCategory(c.key)}
                className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                  category === c.key ? 'bg-pine text-white border-pine' : 'bg-white text-slate-500 border-slate-200'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div>
            <label className="cp-label">What was it?</label>
            <input
              className="cp-input w-full"
              placeholder={ITEM_HINTS[category] ?? (isIncome(category) ? 'Morning milk' : 'Dairy meal')}
              value={item}
              onChange={(e) => setItem(e.target.value)}
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="cp-label">How much {unit ? `(${unit.toLowerCase()})` : ''}</label>
              <input
                className="cp-input w-full" type="number" inputMode="decimal" min="0"
                placeholder="0" value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>
            <div>
              <label className="cp-label">{isIncome(category) ? 'Money in (KES)' : 'Money out (KES)'}</label>
              <input
                className="cp-input w-full" type="number" inputMode="decimal" min="0"
                placeholder="0" value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
          </div>

          {groups.length > 0 && (
            <div>
              <label className="cp-label">
                Which animals?
                <span className="text-slate-400 font-normal normal-case tracking-normal"> — optional</span>
              </label>
              <select className="cp-input w-full" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                <option value="">The whole farm</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
          )}

          {wantsVendor && (
            <VendorField
              value={vendor}
              supplierId={vendorId}
              onChange={(name, id) => { setVendor(name); setVendorId(id); }}
            />
          )}

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="cp-label !mb-0">When</label>
              <div className="flex gap-1">
                {QUICK_TIMES.map((q) => (
                  <button
                    key={q.value}
                    type="button"
                    onClick={() => setEntryTime(q.value)}
                    className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border transition-all ${
                      entryTime === q.value
                        ? 'bg-pine text-white border-pine'
                        : 'bg-white dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 border-slate-200 dark:border-zinc-700'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <input
                className="cp-input w-full" type="date" value={entryDate}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setEntryDate(e.target.value)}
              />
              <input
                className="cp-input" type="time" value={entryTime}
                onChange={(e) => setEntryTime(e.target.value)}
                title="Leave empty if you are recording something from a while back"
              />
            </div>
          </div>

          <button className="cp-btn w-full" onClick={submit} disabled={saving || !item.trim()}>
            {saving ? 'Saving…' : 'Record it'}
          </button>
        </div>
      </CpPage>
    );
  }

  /* A herd is a page: composition, a ledger and a named-animal roll.
     The IIFE that used to wrap this only existed to give those derived
     rows somewhere to live inside JSX — an early return is where they
     belonged all along. */
  if (detailGroup) {
      const g = detailGroup;
      const cfg = speciesConfig(g.species);
      const named = namedByGroup[g.id] ?? 0;
      // Composition, as named rows rather than a chip soup — this is the one
      // place a farmer reads the numbers rather than glancing at them.
      const rows: Array<[string, number]> = ([
        [cfg.maleLabel, g.males], [cfg.femaleLabel, g.females],
        ['Adult', g.adults], [cfg.youngLabel, g.young],
        ...(cfg.pregnancy ? [[cfg.pregnantLabel, g.pregnant] as [string, number]] : []),
        ...(cfg.lactation ? [[cfg.lactatingLabel, g.lactating] as [string, number]] : []),
        ...Object.entries(g.purposeCounts ?? {}).map(
          ([k, v]) => [purposeLabel(k) ?? k, Number(v)] as [string, number],
        ),
      ] as Array<[string, number]>).filter(([, v]) => Number(v) > 0);
      // Already loaded for the ledger below — no second request to open a herd.
      const mine = entries.filter((e) => e.animalGroupId === g.id);
      return (
        <CpPage
          title={g.name}
          subtitle={[g.species, g.breed].filter(Boolean).join(' · ')}
          onBack={() => setDetailGroup(null)}
          maxWidth="46rem"
          // Desktop (user, 2026-11-22: "look at how it looks when someone clicks
          // … one of the my animal groups"): the herd's numbers stand in a side
          // column, the records take the main width, instead of one narrow
          // column with half the screen empty beside it.
          aside={<div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                {g.housing && <p className="text-[11px] cp-muted mt-0.5 truncate">{g.housing}</p>}
              </div>
              <div className="shrink-0 text-right">
                <p className="text-3xl font-black leading-none">{g.headCount}</p>
                <p className="text-[10px] font-black uppercase tracking-widest cp-muted mt-1">Head</p>
              </div>
            </div>

            {rows.length > 0 && (
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest cp-muted mb-1.5">Make-up</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {rows.map(([label, v]) => (
                    <div key={label} className="cp-card-soft px-3 py-2 flex items-baseline justify-between gap-2">
                      <span className="text-[11px] font-bold cp-muted truncate">{label}</span>
                      <span className="text-sm font-black tabular-nums">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>}
        >
          <div className="space-y-4">

            <div>
              <div className="flex items-baseline justify-between gap-3 mb-1.5">
                <p className="text-[10px] font-black uppercase tracking-widest cp-muted">
                  What you recorded
                </p>
                {tier === 'BASIC' && summary?.windowDays && (
                  <span className="text-[10px] cp-muted">last {summary.windowDays} days</span>
                )}
              </div>
              {mine.length === 0 ? (
                <div className="cp-card-soft px-3 py-4 text-center">
                  <p className="text-xs cp-muted">
                    Nothing recorded against {g.name} yet. Feed, treatment and sales you log
                    against this herd show up here.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {mine.slice(0, 20).map((e) => (
                    <div key={e.id} className="cp-card-soft px-3 py-2 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{e.item || e.category}</p>
                        <p className="text-[10px] cp-muted">
                          {new Date(e.entryDate).toLocaleDateString()}
                          {e.quantity != null && ` · ${e.quantity}${e.unit ? ` ${e.unit}` : ''}`}
                        </p>
                      </div>
                      {/* Sign it. A feed bill and a milk sale are the same
                          number otherwise, and the farmer is reading this to
                          tell them apart. */}
                      <span className={`text-xs font-black tabular-nums shrink-0 ${
                        e.direction === 'INCOME' ? 'text-emerald-500' : 'text-rose-400'
                      }`}>
                        {e.direction === 'INCOME' ? '+' : '−'}{KES(e.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Naming is free now, so every tier gets the same door — only the
                label changes with whether anything is named yet.

                A PARTLY-named herd says so. Naming one of four used to read
                as "1 named" with no hint that three were still waiting, and
                the herd count itself used to collapse to 1 — so the screen
                gave no sign anything was outstanding. */}
            {named > 0 ? (
              <>
                <button
                  className="cp-btn-ghost w-full"
                  onClick={() => { setDetailGroup(null); navigate('/client/farm/animals'); }}
                >
                  Open {named} named {named === 1 ? 'animal' : 'animals'} →
                </button>
                {g.headCount > named && (
                  <p className="mt-1.5 text-[11px] cp-muted text-center">
                    {named} of {g.headCount} named — {g.headCount - named} still to go.
                    The make-up above stays as you entered it until every {speciesConfig(g.species).headNoun === 'head' ? 'head' : 'one'} has a name.
                  </p>
                )}
              </>
            ) : (
              <button
                className="cp-btn-ghost w-full"
                onClick={() => { setDetailGroup(null); navigate('/client/farm/animals'); }}
              >
                Name the animals in this herd →
              </button>
            )}
          </div>
        </CpPage>
      );
  }

  return (
    <div className="space-y-5">
      {/* ── Money first. This is why they come back. ─────────────────────── */}
      <section className="cp-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">
            {summary?.windowDays ? `Last ${summary.windowDays} days` : 'All time'}
          </h3>
          {loading && <Loader2 size={13} className="animate-spin text-slate-300" />}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-sm sm:text-base font-black text-emerald-600 flex items-center justify-center gap-1">
              <TrendingUp size={13} /> {KES(summary?.income ?? 0)}
            </p>
            <p className="text-[9px] uppercase tracking-widest text-slate-400 mt-0.5">In</p>
          </div>
          <div>
            <p className="text-sm sm:text-base font-black text-rose-600 flex items-center justify-center gap-1">
              <TrendingDown size={13} /> {KES(summary?.expense ?? 0)}
            </p>
            <p className="text-[9px] uppercase tracking-widest text-slate-400 mt-0.5">Out</p>
          </div>
          <div>
            <p className={`text-sm sm:text-base font-black ${(summary?.net ?? 0) >= 0 ? 'text-slate-800' : 'text-rose-600'}`}>
              {KES(summary?.net ?? 0)}
            </p>
            {/* "Left over", never "profit" — this number carries no stock on
                hand and no unsold produce, and a farmer should not make a real
                decision on it thinking otherwise. */}
            <p className="text-[9px] uppercase tracking-widest text-slate-400 mt-0.5">Left over</p>
          </div>
        </div>
        {summary && summary.produceQuantity > 0 && (
          <p className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 text-center">
            <span className="font-bold text-slate-700">{summary.produceQuantity.toLocaleString()}</span> recorded off the farm
            {summary.herd.lactating > 0 && <> · <span className="font-bold text-slate-700">{summary.herd.lactating}</span> milking</>}
          </p>
        )}
        {tier === 'BASIC' && summary?.windowDays && (
          <p className="mt-2 text-[10px] text-slate-400 text-center flex items-center justify-center gap-1">
            <Info size={10} /> Everything you record is kept. Free shows the last {summary.windowDays} days.
          </p>
        )}
      </section>

      {/* ── Desktop composition ──────────────────────────────────────────
          On a phone this stacks in the order a farmer works: record, then
          what they keep, then what they logged. On `lg` it becomes a real
          two-column app — the work area (record + history) beside a standing
          rail of the herd, because "what do I own" is reference you glance at
          while entering, not a step in the flow.

          The columns are placed explicitly rather than by DOM order so the
          phone order stays untouched: a `row-span-2` rail would otherwise have
          to be moved above `Recent` in the markup and would then render in the
          wrong place on mobile. */}
      {/* ⚠️ `grid-cols-1` is LOAD-BEARING and is why this scrolled sideways on a
          phone. Without an explicit mobile track, `grid-template-columns` is
          `none`, so items land in an IMPLICIT column sized `auto` — and an
          `auto` track's maximum is **max-content**, which (unlike `1fr`) is NOT
          clamped to the container. The Record section's max-content is both
          hint strings unwrapped side by side ("What came off the farm, and what
          you sold it for" …), about 500px, so the track grew past a 366px
          content box and every child overflowed with it.
          Tailwind's `grid-cols-1` is `repeat(1, minmax(0, 1fr))` — the
          `minmax(0, …)` is the part that fixes it. */}
      <div className="grid grid-cols-1 gap-4 lg:gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">

      {/* ── The four actions ─────────────────────────────────────────────── */}
      <section className="min-w-0 lg:col-start-1 lg:row-start-1">
        <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-2">
          Record what happened
          <span className="ml-1.5 normal-case tracking-normal font-semibold text-slate-400">
            · totals for {summary?.windowDays ? `the last ${summary.windowDays} days` : 'all time'}
          </span>
        </h3>
        {/* 2-up on a phone, 4-up from `md`. At full width each of these was a
            ~700px slab for a one-line action. */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2 lg:gap-2.5">
          {SHEETS.map(({ key, label, icon: Icon, tone, hint }) => {
            // Numbers on the tiles (user, 2026-11-22: "the cards in farmer side
            // are also just white, so let's give them some numbers").
            const cats = TILE_CATS[key] ?? [key];
            const rows = (summary?.byCategory ?? []).filter((c) => cats.includes(c.category));
            const money = rows.reduce((n, c) => n + Number(c.amount || 0), 0);
            const times = rows.reduce((n, c) => n + Number(c.count || 0), 0);
            return (
              <button
                key={key}
                onClick={() => navigate(recordRoute(key))}
                className={`rounded-2xl border p-3.5 text-left transition-transform active:scale-[0.98] flex flex-col gap-1.5 h-full ${TILE_WASH[tone]}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={`cp-icon-chip border ${TONES[tone]}`}>
                    <Icon size={18} />
                  </span>
                  <span className="text-right leading-none">
                    <span className="block text-[17px] font-black tabular-nums">{KES(money)}</span>
                    <span className="block mt-1 text-[10px] font-semibold opacity-70">{TILE_MONEY_WORD[key]}{times > 0 ? ` · ${times}×` : ''}</span>
                  </span>
                </div>
                <p className="mt-0.5 text-sm font-black">{label}</p>
                <p className="text-[10px] opacity-70 leading-tight">{hint}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── The herd — the standing rail on desktop ──────────────────────── */}
      <section className="min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-20">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">
            My animals
            {groupLimit > 0 && <span className="ml-1 text-slate-300">{groups.length}/{groupLimit}</span>}
          </h3>
          <button
            className="text-[10px] font-black uppercase tracking-widest cp-accent-text flex items-center gap-1 disabled:opacity-40"
            onClick={() => setAddHerd(true)}
            disabled={atGroupLimit}
            title={atGroupLimit ? `Free covers ${groupLimit} herds` : undefined}
          >
            <Plus size={12} /> Add
          </button>
        </div>

        {groups.length === 0 ? (
          <div className="cp-card text-center px-5 py-8">
            <p className="text-sm font-bold text-slate-700">Tell us what you keep</p>
            <p className="mt-1 text-xs text-slate-500 max-w-xs mx-auto">
              Cows, goats, pigs, chickens — add each kind once, then record against it as
              you go.
            </p>
            <button className="cp-btn mt-3 inline-flex items-center gap-1.5" onClick={() => setAddHerd(true)}>
              <Plus size={14} /> Add animals
            </button>
          </div>
        ) : (
          // One card holding every group (user, 2026-11-22: "one card
          // encompassing the detailed cards"), a divided row per group.
          <div className="cp-card overflow-hidden">
            <div className="px-3.5 py-2.5 flex items-center justify-between border-b border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500">{groups.length} {groups.length === 1 ? 'group' : 'groups'}</span>
              <span className="text-[11px] font-black text-slate-800 dark:text-zinc-100 tabular-nums">{groups.reduce((n, g) => n + Number(g.headCount || 0), 0)} head in all</span>
            </div>
            <div className="divide-y divide-slate-100">
            {groups.map((g) => {
              const gcfg = speciesConfig(g.species);
              const chips = [
                ['♂', g.males], ['♀', g.females],
                ['Adult', g.adults], [gcfg.youngLabel, g.young],
                ...(gcfg.pregnancy ? [[gcfg.pregnantLabel, g.pregnant]] : []),
                ...(gcfg.lactation ? [[gcfg.lactatingLabel, g.lactating]] : []),
                // The purpose split reads as part of the same row — it is the
                // same kind of fact, just the one that describes a flock best.
                ...Object.entries(g.purposeCounts ?? {}).map(([k, v]) => [purposeLabel(k) ?? k, v]),
              ].filter(([, v]) => Number(v) > 0);
              return (
                <div
                  key={g.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setDetailGroup(g)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDetailGroup(g); } }}
                  className="p-3.5 cursor-pointer transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">{g.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {[g.species, g.breed].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xl font-black text-slate-800 dark:text-zinc-100 leading-none">{g.headCount}</p>
                      {/* ⚠️ A herd whose animals are NAMED has DERIVED counts —
                          offering the hand editor as well would give one number
                          two owners, which is how they start disagreeing. */}
                      {namedByGroup[g.id] ? (
                        <button
                          className="mt-1 text-[10px] font-black uppercase tracking-widest cp-accent-text flex items-center gap-1"
                          onClick={(e) => { e.stopPropagation(); navigate('/client/farm/animals'); }}
                        >
                          {namedByGroup[g.id]} named →
                        </button>
                      ) : (
                        <button
                          className="mt-1 text-[10px] font-black uppercase tracking-widest cp-accent-text flex items-center gap-1"
                          onClick={(e) => { e.stopPropagation(); openComposition(g); }}
                        >
                          <Pencil size={10} /> Update
                        </button>
                      )}
                    </div>
                  </div>
                  {chips.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {chips.map(([label, v]) => (
                        <span key={String(label)} className="px-2 py-0.5 rounded-lg bg-slate-100 text-[10px] font-bold text-slate-600">
                          {label} {v}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            </div>
            {atGroupLimit && (
              <p className="text-[10px] text-slate-400 text-center px-3 py-2 border-t border-slate-100">
                Free covers {groupLimit} kinds of animal. Upgrade to add more.
              </p>
            )}
          </div>
        )}
      </section>

      {/* ── What has been recorded ───────────────────────────────────────── */}
      <section className="min-w-0 lg:col-start-1 lg:row-start-2">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">
            {showAll ? 'All records' : 'Last 5 days'}
          </h3>
          <button
            className="text-[10px] font-black uppercase tracking-widest cp-accent-text"
            onClick={() => setShowAll((v) => !v)}
          >
            {showAll ? 'Show less' : 'Show all'}
          </button>
        </div>
        {entries.length === 0 ? (
          <div className="cp-card text-center px-5 py-6 text-xs text-slate-400">
            Nothing recorded yet. Use the buttons above as things happen.
          </div>
        ) : (
          /**
           * ⚠️ ONE container, not one card per line.
           *
           * Each entry used to be its own full-width `cp-card` — a ~1000px pill
           * holding two short strings and a number, with a metre of nothing in
           * the middle and 84px of height apiece. Six records filled a desktop
           * screen. A money history is a LIST: the value of it is scanning down
           * the amounts, and per-row card chrome breaks that column into
           * fragments while costing three times the vertical space.
           *
           * Date leads the row and repeats only when it changes, so a day's
           * entries read as a group without needing a heading row.
           */
          <div className="cp-card overflow-hidden divide-y divide-slate-100 dark:divide-zinc-800">
            {entries.map((e, i) => {
              const sameDayAsPrev = i > 0 && entries[i - 1].entryDate === e.entryDate;
              return (
                <div
                  key={e.id}
                  className="group flex items-baseline gap-3 px-3.5 sm:px-4 py-2 hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors"
                >
                  {/* Fixed-width date gutter is what makes every row below it
                      line up; blank on a repeat so the eye groups the day. */}
                  <span className="shrink-0 w-[76px] sm:w-[92px] text-[10px] font-bold uppercase tracking-wider text-slate-400 tabular-nums">
                    {sameDayAsPrev ? '' : fmtDay(e.entryDate)}
                    {e.entryTime && (
                      <span className="ml-1 font-normal normal-case tracking-normal text-slate-300 dark:text-zinc-600">
                        {e.entryTime}
                      </span>
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-bold text-slate-800 dark:text-zinc-100 truncate leading-snug">
                      {e.item}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {[
                        labelFor(e.category),
                        e.quantity != null ? `${e.quantity}${e.unit ? ` ${e.unit.toLowerCase()}` : ''}` : null,
                        e.animalGroupName,
                        e.vendorSupplierName || e.vendorName,
                      ].filter(Boolean).join(' · ')}
                    </p>
                  </div>

                  <span className={`shrink-0 text-[13px] font-black tabular-nums ${
                    e.direction === 'INCOME' ? 'text-emerald-600' : 'text-slate-600 dark:text-zinc-300'
                  }`}>
                    {e.direction === 'INCOME' ? '+' : '−'}{KES(e.amount)}
                  </span>

                  {/* Reveals on hover, holds its width always — a delete that
                      appears from nowhere shifts the amount column under the
                      cursor mid-scan. */}
                  <button
                    className="shrink-0 p-1 text-transparent group-hover:text-slate-300 hover:!text-rose-500 focus:text-slate-400 transition-colors"
                    onClick={() => remove(e)}
                    title="Delete this record"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      </div>

      {/* ── One herd, opened ──────────────────────────────────────────────
          Brief on Free, complete on Farmer — the SAME sheet either way, so the
          farmer sees the shape of what they'd be buying rather than a locked
          door. What Free withholds is depth (history beyond its window, named
          animals), not the screen. */}

      {/* ── Add a herd ───────────────────────────────────────────────────── */}
      {addHerd && (
        <CpModal onClose={() => setAddHerd(false)} title="Add animals">
          <div className="space-y-3">
            <SearchableDropdown
              label="What are they?"
              options={SPECIES_CHOICES.map((c) => c.label)}
              value={herdSpecies ? speciesChoiceLabel(herdSpecies) : ''}
              onChange={(v) => setHerdSpecies(speciesChoiceValue(v))}
              placeholder="Search: cows, goats, chickens, fish…"
              allowCreate
              createLabel="animal"
            />
            {herdSpecies && (
              <p className="text-[11px] text-slate-500 -mt-1">
                Kept as a {speciesConfig(herdSpecies).groupNoun}, counted in {speciesConfig(herdSpecies).headNoun}.
              </p>
            )}
            <div>
              <label className="cp-label">Call this group</label>
              <input
                className="cp-input w-full" placeholder="Dairy cows"
                value={herdName} onChange={(e) => setHerdName(e.target.value)}
              />
            </div>
            <p className="text-xs text-slate-500">
              Add the numbers — how many male, female, pregnant, milking — on the next screen.
            </p>
            <button className="cp-btn w-full" onClick={createHerd}
              disabled={saving || !herdName.trim() || !herdSpecies.trim()}>
              {saving ? 'Adding…' : 'Add'}
            </button>
          </div>
        </CpModal>
      )}
    </div>
  );
};

export default ClientFarmRecords;
