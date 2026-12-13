import React, { useEffect, useState } from 'react';
import { Link2, Phone } from 'lucide-react';
import { livestockAPI, type Farm } from '../../services/modules/livestock.api';
import LoadingSpinner from '../shared/common/LoadingSpinner';
import { LivestockPage, EmptyState } from './shared';

/** Farmers who connected this clinic from their own portal, newest first. */
const FarmConnectionsView: React.FC<{ onOpenFarms?: () => void }> = ({ onOpenFarms }) => {
  const [farms, setFarms] = useState<Farm[] | null>(null);
  useEffect(() => { livestockAPI.listConnections().then((r) => setFarms(r.success && r.data ? r.data.farms : [])).catch(() => setFarms([])); }, []);
  if (farms === null) return <div className="h-64 flex items-center justify-center"><LoadingSpinner size="lg" message="Loading connect requests..." /></div>;
  return (
    <LivestockPage title="Connect requests" subtitle="Farmers who connected to your clinic from their portal" icon={Link2}>
      {farms.length === 0 ? (
        <EmptyState icon={Link2} title="No connect requests yet" hint="When a farmer picks your clinic in their farm portal, they appear here and are added to your clients." />
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-x-auto">
          <table className="w-full text-left text-[12px] min-w-[640px]">
            <thead className="text-[10px] uppercase tracking-widest text-slate-400 border-b border-slate-100 dark:border-zinc-800">
              <tr><th className="px-4 py-3">Farmer</th><th>Farm</th><th>Location</th><th className="text-right">Head</th><th className="pr-4 text-right">Connected</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {farms.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/40 cursor-pointer" onClick={onOpenFarms}>
                  <td className="px-4 py-3"><p className="font-black">{f.ownerClientName || 'Unknown'}</p>{f.ownerClientPhone && <p className="text-[10px] text-slate-400 flex items-center gap-1"><Phone size={10} />{f.ownerClientPhone}</p>}</td>
                  <td className="font-bold">{f.name}</td>
                  <td className="text-slate-500">{[f.county, f.location].filter(Boolean).join(' · ') || '—'}</td>
                  <td className="text-right tabular-nums font-black">{f.headCount ?? 0}</td>
                  <td className="pr-4 text-right text-slate-500">{f.linkedClinicAt ? new Date(f.linkedClinicAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </LivestockPage>
  );
};

export default FarmConnectionsView;
