import React, { useEffect, useState } from 'react';
import { Users, Search } from 'lucide-react';
import { get } from '../../services/api/client';
import LoadingSpinner from '../shared/common/LoadingSpinner';
import { LivestockPage, EmptyState } from './shared';

const TAG: Record<string, string> = { FARM: 'bg-emerald-100 text-emerald-700', PETS: 'bg-sky-100 text-sky-700', BOTH: 'bg-violet-100 text-violet-700' };
const TAG_LABEL: Record<string, string> = { FARM: 'Farm owner', PETS: 'Pet owner', BOTH: 'Farm + pets' };

/** Clients who keep farms. They also stay in the main Clients list; this is only the farm filter of it. */
const FarmClientsView: React.FC = () => {
  const [rows, setRows] = useState<any[] | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => {
    const id = setTimeout(() => {
      get(`/clients?side=farm&limit=100${q ? `&search=${encodeURIComponent(q)}` : ''}`, { cache: false })
        .then((r: any) => setRows(r.success && r.data ? (r.data.clients ?? r.data.items ?? []) : []))
        .catch(() => setRows([]));
    }, q ? 300 : 0);
    return () => clearTimeout(id);
  }, [q]);
  return (
    <LivestockPage title="Farm clients" subtitle="Clients who keep farms, even if they also have pets" icon={Users}>
      <div className="relative max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="field-input pl-9" placeholder="Search farm clients" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {rows === null ? <div className="h-40 flex items-center justify-center"><LoadingSpinner size="md" /></div> : rows.length === 0 ? (
        <EmptyState icon={Users} title="No farm clients yet" hint="Clients with a farm, or who connected from the farmer portal, appear here." />
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-x-auto">
          <table className="w-full text-left text-[12px] min-w-[560px]">
            <thead className="text-[10px] uppercase tracking-widest text-slate-400 border-b border-slate-100 dark:border-zinc-800">
              <tr><th className="px-4 py-3">Client</th><th>Phone</th><th>Type</th><th className="text-right pr-4">Farms</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {rows.map((c: any) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-black">{[c.firstName, c.surname].filter(Boolean).join(' ') || c.name}</td>
                  <td className="text-slate-500">{c.phone || '—'}</td>
                  <td><span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${TAG[c.owner] ?? TAG.FARM}`}>{TAG_LABEL[c.owner] ?? 'Farm owner'}</span></td>
                  <td className="text-right pr-4 tabular-nums font-black">{c.farmCount ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </LivestockPage>
  );
};

export default FarmClientsView;
