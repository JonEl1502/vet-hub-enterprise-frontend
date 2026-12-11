/**
 * FEEDING PLAN — the food program, on the stay's own page.
 *
 * Moved here from the intake forms (user, 2026-12-11: "move the Food program to
 * boarding daily log page/UI, same for inpatient"). It is set and changed where
 * the animal is being fed, next to what was actually fed today.
 *
 * Saving writes the stay's `foodProgram`; the server re-prices the Food line on
 * the visit straight away and refuses once the bill is paid.
 */
import React from 'react';
import { Utensils, Pencil, Loader2, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import FoodProgramFields, { FoodProgram } from './FoodProgramFields';

interface Props {
  value: FoodProgram | null | undefined;
  /** Persist the edited plan; throw to keep the editor open. */
  onSave: (next: FoodProgram) => Promise<void>;
  /** Meals recorded as given on the day being viewed, and that day's label. */
  mealsGiven?: number;
  dayLabel?: string;
  /** Read-only: the stay has ended or the bill is paid. */
  locked?: boolean;
  lockedReason?: string;
  currency?: string;
}

const money = (n: number, c: string) => `${c} ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

const FoodPlanCard: React.FC<Props> = ({ value, onSave, mealsGiven, dayLabel = 'today', locked, lockedReason, currency = 'KES' }) => {
  const fp: FoodProgram = value || {};
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState<FoodProgram>(fp);
  const [saving, setSaving] = React.useState(false);

  const set = Object.keys(fp).some(k => k !== 'autoFeedingProgram' && (fp as any)[k] !== undefined && (fp as any)[k] !== '');
  const clinic = fp.providedByClient === false;
  const meals = Number(fp.mealsPerDay) || 0;
  const perDay = clinic && fp.billable !== false ? (Number(fp.ratePerMeal) || 0) * meals : 0;

  const open = () => { setDraft({ ...fp }); setEditing(true); };
  const save = async () => {
    setSaving(true);
    try {
      // Merge, so fields this editor does not show are never dropped.
      const { autoFeedingProgram: _drop, ...rest } = draft as any;
      await onSave({ ...(value || {}), ...rest });
      setEditing(false);
      toast.success(perDay || (draft.providedByClient === false) ? 'Feeding plan saved — the food charge is updated' : 'Feeding plan saved');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || e?.message || 'Could not save the feeding plan');
    } finally { setSaving(false); }
  };

  return (
    <section className="rounded-2xl border border-amber-200/70 dark:border-amber-900/40 bg-amber-50/40 dark:bg-amber-950/10 p-4">
      <div className="flex items-start gap-3">
        <span className="w-9 h-9 shrink-0 rounded-xl bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 flex items-center justify-center"><Utensils size={17} /></span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-bold text-pine dark:text-zinc-100">Feeding plan</h3>
          {!editing && (set ? (
            <dl className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-[13px]">
              <div className="flex gap-2"><dt className="text-slate-500 dark:text-zinc-400 shrink-0">Food from</dt><dd className="font-semibold text-pine dark:text-zinc-100">{clinic ? 'The clinic (charged)' : 'The owner'}</dd></div>
              {fp.specialFood && <div className="flex gap-2 min-w-0"><dt className="text-slate-500 dark:text-zinc-400 shrink-0">Food</dt><dd className="font-semibold text-pine dark:text-zinc-100 truncate">{fp.specialFood}{fp.portion ? ` · ${fp.portion}${fp.portionUnit ? ` ${fp.portionUnit}` : ''} a meal` : ''}</dd></div>}
              <div className="flex gap-2"><dt className="text-slate-500 dark:text-zinc-400 shrink-0">Meals a day</dt><dd className="font-semibold text-pine dark:text-zinc-100">{meals || '—'}</dd></div>
              {fp.feedingTimes && <div className="flex gap-2 min-w-0"><dt className="text-slate-500 dark:text-zinc-400 shrink-0">Times</dt><dd className="font-semibold text-pine dark:text-zinc-100 truncate">{fp.feedingTimes}</dd></div>}
              {clinic && <div className="flex gap-2"><dt className="text-slate-500 dark:text-zinc-400 shrink-0">Food charge</dt><dd className="font-semibold text-pine dark:text-zinc-100">{perDay > 0 ? `${money(perDay, currency)} a day` : 'No price set yet'}</dd></div>}
            </dl>
          ) : (
            <p className="mt-1 text-[13px] text-slate-500 dark:text-zinc-400">No feeding plan yet. Say who brings the food, what it is and how many meals a day.</p>
          ))}

          {!editing && set && meals > 0 && mealsGiven != null && (
            <p className={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-semibold ${mealsGiven >= meals
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'bg-white text-slate-700 border border-slate-200 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700'}`}>
              {mealsGiven >= meals && <Check size={13} />}
              Fed {Math.min(mealsGiven, 99)} of {meals} meal{meals === 1 ? '' : 's'} {dayLabel}
            </p>
          )}

          {editing && (
            <div className="mt-3">
              <FoodProgramFields bare hideAutoProgram value={draft} onChange={setDraft} />
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={save} disabled={saving}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-seafoam text-white text-[13px] font-semibold hover:bg-pine disabled:opacity-50 active:scale-[0.98] transition">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Save feeding plan
                </button>
                <button type="button" onClick={() => setEditing(false)} disabled={saving}
                  className="h-10 px-4 rounded-xl text-[13px] font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition">Cancel</button>
              </div>
            </div>
          )}
          {locked && lockedReason && !editing && <p className="mt-2 text-[11px] text-slate-400">{lockedReason}</p>}
        </div>
        {!editing && !locked && (
          <button type="button" onClick={open}
            className="shrink-0 inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-amber-300/70 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[12px] font-semibold hover:bg-amber-100/60 dark:hover:bg-amber-900/20 active:scale-[0.98] transition">
            <Pencil size={13} /> {set ? 'Edit plan' : 'Set up'}
          </button>
        )}
      </div>
    </section>
  );
};

export default FoodPlanCard;
