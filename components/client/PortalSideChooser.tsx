import React, { useState } from 'react';
import { Dog, Wheat, Loader2, Check, Layers } from 'lucide-react';
import type { PortalMode } from './usePortalMode';
import { useFarmerPlan } from './useFarmerPlan';

/**
 * 290 — THE ONE QUESTION A NEW PORTAL ACCOUNT IS ASKED.
 *
 * User, 2026-09-09: *"they both use client, but when they log in, they say
 * which part they want to activate. So if they only activated one, let's say
 * they activated farm, then every time they log in it will be going to farm
 * without asking again."*
 *
 * ⚠️ IT IS ASKED ONCE, AND ONLY WHEN THERE IS A REAL QUESTION. The server
 * decides (`needsSideChoice`): nothing chosen yet, AND either both sides are
 * already live or neither is. An account with pets and no farm is not asked —
 * its answer is already on the record. Asking anyway would be a modal between
 * a returning user and their own animals.
 *
 * ⚠️ NOT DISMISSIBLE, and deliberately so. Every other modal in the portal
 * closes on backdrop or Escape, but this one has no correct "neither" — the
 * app behind it cannot render a nav until it knows which side it is. It is
 * also not a commitment: the answer is changed from Profile → Settings in two
 * clicks, and the copy says so before anyone picks.
 */
const SIDES: Array<{
  id: PortalMode;
  icon: typeof Dog;
  title: string;
  blurb: string;
  bullets: string[];
}> = [
  {
    id: 'PETS',
    icon: Dog,
    title: 'My pets',
    blurb: 'Dogs, cats and other animals you keep at home.',
    bullets: ['Vaccination and visit history', 'Book appointments with your clinic', 'Bills and reminders in one place'],
  },
  {
    id: 'FARM',
    icon: Wheat,
    title: 'My farm',
    blurb: 'Livestock, crops and the money that moves through them.',
    bullets: ['Herds, flocks and head counts', 'Feed, treatments and produce', 'Link a clinic or a vet officer'],
  },
];

const SAVE_FAILED = "We couldn't save that. Check your connection and tap again.";

interface Props {
  /** Hidden when the plan cannot support farm mode — see usePortalMode. */
  farmAvailable: boolean;
  onChoose: (side: PortalMode) => Promise<unknown>;
  /** The account is already on a paid farm plan, so Both costs nothing more now. */
  hasPaidFarmPlan?: boolean;
  /** Both, on a paid plan: turn both sides on. */
  onChooseBoth?: () => Promise<unknown>;
  /** Both, not paid yet: land on pets and go and subscribe. */
  onSubscribeForBoth?: () => Promise<unknown>;
}

const PortalSideChooser: React.FC<Props> = ({ farmAvailable, onChoose, hasPaidFarmPlan, onChooseBoth, onSubscribeForBoth }) => {
  const [saving, setSaving] = useState<PortalMode | 'BOTH' | null>(null);
  const [bothOpen, setBothOpen] = useState(false);
  const farmPlan = useFarmerPlan();
  const [error, setError] = useState<string | null>(null);
  const sides = SIDES.filter((s) => s.id !== 'FARM' || farmAvailable);

  /**
   * ⚠️ A FAILED SAVE MUST SAY SO. This modal is not dismissible, so when the
   * request failed the spinner used to just stop and the same card sat there
   * looking untouched — indistinguishable from "nothing happened". The global
   * error toast can also land behind this overlay. Say it in the modal itself.
   */
  const pick = async (side: PortalMode) => {
    if (saving) return;
    setSaving(side);
    setError(null);
    try {
      const res = (await onChoose(side)) as { success?: boolean; message?: string } | undefined;
      if (res && res.success === false) setError(res.message || SAVE_FAILED);
    } catch (err: any) {
      setError(err?.response?.data?.message || SAVE_FAILED);
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6 sm:p-8">
        <p className="text-[9px] font-black uppercase tracking-widest text-pine dark:text-seafoam">
          Welcome
        </p>
        <h2 className="mt-1.5 text-xl font-black text-slate-900 dark:text-zinc-100 leading-tight">
          What are you here to look after?
        </h2>
        <p className="mt-2 text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
          This sets what the app opens on. It is one account either way — you can
          turn the other side on whenever you like from Profile → Settings, and
          keep both.
        </p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {sides.map((s) => (
            <button
              key={s.id}
              onClick={() => pick(s.id)}
              disabled={!!saving}
              className="group text-left rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 hover:border-pine dark:hover:border-seafoam hover:bg-pine/[0.03] dark:hover:bg-pine/10 transition-all disabled:opacity-60"
            >
              <span className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-pine/10 dark:bg-seafoam/15 grid place-items-center shrink-0">
                  {saving === s.id
                    ? <Loader2 size={18} className="animate-spin text-pine dark:text-seafoam" />
                    : <s.icon size={18} className="text-pine dark:text-seafoam" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-black text-slate-900 dark:text-zinc-100">{s.title}</span>
                  <span className="block text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">{s.blurb}</span>
                </span>
              </span>
              <ul className="mt-3 space-y-1.5">
                {s.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-[11px] text-slate-600 dark:text-zinc-400">
                    <Check size={11} className="text-pine dark:text-seafoam shrink-0 mt-0.5" />
                    {b}
                  </li>
                ))}
              </ul>
            </button>
          ))}
        </div>
        {farmAvailable && (onChooseBoth || onSubscribeForBoth) && (
          <div className="mt-3">
            <button
              onClick={async () => {
                if (saving) return;
                if (!hasPaidFarmPlan) { setBothOpen(true); return; }
                setSaving('BOTH'); setError(null);
                try { await onChooseBoth?.(); } catch (err: any) { setError(err?.response?.data?.message || SAVE_FAILED); } finally { setSaving(null); }
              }}
              disabled={!!saving}
              className="w-full text-left rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50/60 dark:bg-amber-500/5 p-4 hover:border-amber-500 transition-all disabled:opacity-60"
            >
              <span className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/15 grid place-items-center shrink-0">
                  {saving === 'BOTH' ? <Loader2 size={18} className="animate-spin text-amber-700" /> : <Layers size={18} className="text-amber-700 dark:text-amber-400" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-black text-slate-900 dark:text-zinc-100">Both: pets and farm</span>
                  <span className="block text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">Switch between your pets and your farm in one account.</span>
                </span>
                <span className="shrink-0 text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  {hasPaidFarmPlan ? 'On your plan' : farmPlan ? `${farmPlan.name} · ${farmPlan.currency} ${farmPlan.price.toLocaleString()}/mo` : 'Paid plan'}
                </span>
              </span>
            </button>
            {bothOpen && !hasPaidFarmPlan && (
              <div className="mt-2 rounded-xl border border-amber-300 bg-white dark:bg-zinc-900 p-4">
                <p className="text-sm font-black text-slate-900 dark:text-zinc-100">Both sides come with a paid plan</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Using pets and farm together needs {farmPlan ? <b>{farmPlan.name} ({farmPlan.currency} {farmPlan.price.toLocaleString()} a month)</b> : 'the smallest paid plan'}, the smallest plan that covers both.
                  You start on your pets now, and the farm side switches on as soon as you subscribe.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={async () => {
                      if (saving) return;
                      setSaving('BOTH'); setError(null);
                      try { await onSubscribeForBoth?.(); } catch (err: any) { setError(err?.response?.data?.message || SAVE_FAILED); } finally { setSaving(null); }
                    }}
                    disabled={!!saving}
                    className="px-4 py-2 rounded-lg bg-pine text-white text-xs font-black uppercase tracking-wider disabled:opacity-60"
                  >
                    Subscribe for both
                  </button>
                  <button onClick={() => setBothOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-600 dark:text-zinc-300">
                    Choose again
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="mt-4 text-xs font-semibold text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    </div>
  );
};

export default PortalSideChooser;
