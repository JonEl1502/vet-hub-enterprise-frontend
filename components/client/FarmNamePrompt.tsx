import React, { useState } from 'react';
import { Sprout, Loader2 } from 'lucide-react';
import { clientPortalAPI } from '../../services/modules/clientPortal.api';

/**
 * Asked right after someone picks the farm side (or both) and has no farm yet:
 * "what is your farm called?" (user, 2026-12-12). Not forced: "Later" closes it and it is
 * not asked again this session; the farm page keeps its own "add a farm" button.
 */
interface Props {
  /** Called with true when a farm was created (so the caller refreshes), false when skipped. */
  onDone: (created: boolean) => void;
}

const FarmNamePrompt: React.FC<Props> = ({ onDone }) => {
  const [name, setName] = useState('');
  const [county, setCounty] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n || saving) return;
    setSaving(true);
    setError(null);
    try {
      const r = await clientPortalAPI.createMyFarm({ name: n, county: county.trim() || undefined }, { showError: false } as any);
      if (r.success) onDone(true);
      else setError((r as any).message || 'We could not save the farm. Try again.');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'We could not save the farm. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <form onSubmit={save} className="w-full max-w-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6">
        <span className="w-11 h-11 rounded-xl bg-pine/10 grid place-items-center"><Sprout size={20} className="text-pine" /></span>
        <h2 className="mt-3 text-xl font-black text-slate-900 dark:text-zinc-100">What is your farm called?</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
          Give your farm a name. You can add more detail, more farms and your animals later.
        </p>
        <label className="mt-4 block text-[10px] font-black uppercase tracking-widest text-slate-500">Farm name *</label>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Mwangi Dairy, Green Hills Farm"
          maxLength={120}
          className="mt-1 w-full rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3.5 py-3 text-sm font-semibold outline-none focus:ring-2 focus:ring-pine/20"
        />
        <label className="mt-3 block text-[10px] font-black uppercase tracking-widest text-slate-500">County or area (optional)</label>
        <input
          value={county}
          onChange={(e) => setCounty(e.target.value)}
          placeholder="e.g. Nakuru"
          maxLength={80}
          className="mt-1 w-full rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3.5 py-3 text-sm font-semibold outline-none focus:ring-2 focus:ring-pine/20"
        />
        {error && <p role="alert" className="mt-3 text-xs font-semibold text-red-600">{error}</p>}
        <div className="mt-5 flex items-center gap-2">
          <button type="submit" disabled={!name.trim() || saving} className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-pine text-white text-xs font-black uppercase tracking-wider disabled:opacity-50">
            {saving ? <Loader2 size={14} className="animate-spin" /> : null} Save my farm
          </button>
          <button type="button" onClick={() => onDone(false)} className="px-4 py-3 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-600 dark:text-zinc-300">
            Later
          </button>
        </div>
      </form>
    </div>
  );
};

export default FarmNamePrompt;
