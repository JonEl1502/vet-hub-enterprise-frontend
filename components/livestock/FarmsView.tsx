/**
 * Farms — the anchor entity of the Livestock module. Everything else (herds,
 * plots, feeding, produce) hangs off a farm.
 *
 * A farm's owner is an existing `clients` row; registering a farm flags that
 * client `is_livestock`, which is what routes them to the livestock experience
 * instead of the pet-owner portal.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Sprout, Trash2, Pencil, Search, MapPin, Milk, Wheat, ArrowRight, Stethoscope, ArrowLeft, Layers } from 'lucide-react';
import ClientLivestockDetail from '../clinic/clients/ClientLivestockDetail';
import { livestockAPI, type Farm, type VetOfficer, type AnimalGroup } from '../../services/modules/livestock.api';
import { clientsAPI, toast, dialog } from '../../services';
import { useClinic } from '../../contexts/ClinicContext';
import LoadingSpinner from '../shared/common/LoadingSpinner';
import { LivestockPage, PrimaryButton, EmptyState, Modal, Field, Card } from './shared';

const FARM_TYPES = [
  { value: 'MIXED', label: 'Mixed (animals + crops)' },
  { value: 'LIVESTOCK', label: 'Livestock only' },
  { value: 'CROP', label: 'Crops only' },
];

const blank = {
  name: '', ownerClientId: '', farmType: 'MIXED', county: '', location: '',
  sizeAcres: '' as string | number, notes: '', linkedVetUserId: '',
};

const FarmsView: React.FC = () => {
  const { selectedClinicIds } = useClinic();
  const [farms, setFarms] = useState<Farm[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [officers, setOfficers] = useState<VetOfficer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  /**
   * One farm, opened. A card that lists a head count and cannot be opened is a
   * dead end — the herds behind that number are the reason a vet looks.
   * Loaded on demand rather than with the list: most farms are never opened,
   * and a groups query per card would be N requests for one screen.
   */
  const [detail, setDetail] = useState<Farm | null>(null);
  const [detailGroups, setDetailGroups] = useState<AnimalGroup[] | null>(null);
  useEffect(() => {
    if (!detail) { setDetailGroups(null); return; }
    livestockAPI.listAnimalGroups(detail.id)
      .then((r) => { if (r.success && r.data) setDetailGroups(r.data.groups); })
      .catch(() => setDetailGroups([]));
  }, [detail]);

  const [editing, setEditing] = useState<(typeof blank & { id?: string }) | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await livestockAPI.listFarms();
      if (res.success && res.data?.farms) setFarms(res.data.farms);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load, selectedClinicIds.join(',')]);

  // Owners come from the clinic's client list — a farm can't be hung off a
  // client of another clinic (the server enforces this too).
  const loadClients = useCallback(async () => {
    if (clients.length) return;
    try {
      const res = await clientsAPI.getAll({ limit: 500 });
      if (res.success && Array.isArray(res.data?.clients)) setClients(res.data.clients);
    } catch { /* non-fatal — the picker just stays empty */ }
  }, [clients.length]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return farms;
    return farms.filter((f) =>
      `${f.name} ${f.county ?? ''} ${f.ownerClientName ?? ''}`.toLowerCase().includes(q));
  }, [farms, search]);

  // Vet officers power the linkage picker — clinic vets AND independents
  // (county officers), fetched once and reused by both modals.
  const loadOfficers = useCallback(async () => {
    if (officers.length) return;
    try {
      const res = await livestockAPI.listVetOfficers();
      if (res.success && res.data?.officers) setOfficers(res.data.officers);
    } catch { /* non-fatal — picker just stays empty */ }
  }, [officers.length]);

  const openNew = () => { loadClients(); loadOfficers(); setEditing({ ...blank }); };
  const openEdit = (f: Farm) => {
    loadClients();
    loadOfficers();
    setEditing({
      id: f.id, name: f.name, ownerClientId: f.ownerClientId, farmType: f.farmType,
      county: f.county ?? '', location: f.location ?? '',
      sizeAcres: f.sizeAcres ?? '', notes: f.notes ?? '',
      linkedVetUserId: f.linkedVetUserId ?? '',
    });
  };

  const save = async () => {
    if (!editing) return;
    if (!editing.name.trim()) { toast.error('Farm name is required'); return; }
    if (!editing.id && !editing.ownerClientId) { toast.error('Choose an owner'); return; }
    setSaving(true);
    try {
      const payload: any = {
        name: editing.name.trim(),
        farmType: editing.farmType,
        county: editing.county || null,
        location: editing.location || null,
        sizeAcres: editing.sizeAcres === '' ? null : Number(editing.sizeAcres),
        notes: editing.notes || null,
        linkedVetUserId: editing.linkedVetUserId || null,
      };
      const res = editing.id
        ? await livestockAPI.updateFarm(editing.id, payload)
        : await livestockAPI.createFarm({ ...payload, ownerClientId: editing.ownerClientId });
      if (res.success && res.data?.farm) {
        // Update in place — no refetch needed, the POST/PUT returns the row.
        setFarms((prev) => editing.id
          ? prev.map((f) => (f.id === editing.id ? res.data!.farm : f))
          : [res.data!.farm, ...prev]);
        toast.success(editing.id ? 'Farm updated' : 'Farm registered');
        setEditing(null);
      }
    } finally {
      setSaving(false);
    }
  };

  const remove = async (f: Farm) => {
    const ok = await dialog.confirmDelete({
      title: 'Archive farm',
      message: 'The farm and its feeding/produce history are kept, but it will no longer appear in lists.',
      entityName: f.name,
    });
    if (!ok) return;
    const res = await livestockAPI.deleteFarm(f.id);
    if (res.success) {
      setFarms((prev) => prev.filter((x) => x.id !== f.id));
      toast.success('Farm archived');
    }
  };

  if (loading) {
    return <div className="h-64 flex items-center justify-center"><LoadingSpinner size="lg" message="Loading farms..." /></div>;
  }

  // One farm, opened — a page in the farmer's look, not a dialog. Read-only on
  // purpose: editing the farm is the pencil; this answers "what is on this farm",
  // which is the question a vet arrives with.
  if (detail) {
    return (
      <LivestockPage
        title={detail.name}
        subtitle={[detail.ownerClientName, detail.county, detail.location].filter(Boolean).join(' · ') || 'No owner or location set'}
        icon={Sprout}
        actions={<button className="cp-btn-ghost !py-2 !px-3.5 !text-xs" onClick={() => setDetail(null)}><ArrowLeft size={14} /> Farms</button>}
      >
        <ClientLivestockDetail clientId={detail.ownerClientId} onlyFarmId={detail.id} />
      </LivestockPage>
    );
  }

  return (
    <LivestockPage
      title="Farms"
      subtitle="Every farm on this clinic"
      icon={Sprout}
      actions={<PrimaryButton onClick={openNew}>New farm</PrimaryButton>}
    >
      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ['Farms', farms.length],
          ['Herds & flocks', farms.reduce((n, f) => n + (f.animalGroupCount ?? 0), 0)],
          ['Total head', farms.reduce((n, f) => n + (f.headCount ?? 0), 0)],
          ['Connected', farms.filter((f) => f.linkedClinicId).length],
        ].map(([l, v]) => (
          <div key={String(l)}><p className="text-2xl font-black tabular-nums text-slate-800 dark:text-white leading-none">{v}</p><p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1">{l}</p></div>
        ))}
      </div>
      <div className="relative max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          className="field-input pl-9"
          placeholder="Search farms, owners, counties…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title={search ? 'No farms match' : 'No farms yet'}
          hint={search ? 'Try a different search.' : 'Register a farm to start tracking herds, feeding and produce.'}
        />
      ) : (
        <div className="cp-card-soft rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-x-auto">
          <table className="w-full text-left text-[12px] min-w-[720px]">
            <thead className="text-[10px] uppercase tracking-widest text-slate-400 border-b border-slate-100 dark:border-zinc-800">
              <tr><th className="px-4 py-3">Farm</th><th>Owner</th><th>Type</th><th>Location</th><th className="text-right">Head</th><th className="text-right">Herds</th><th className="text-right">Plots</th><th className="pr-3" /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {filtered.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/40 cursor-pointer" onClick={() => setDetail(f)}>
                  <td className="px-4 py-3">
                    <p className="font-black text-slate-800 dark:text-white">{f.name}</p>
                    {f.linkedClinicId && <p className="text-[9px] font-black uppercase tracking-widest cp-accent-text flex items-center gap-1 mt-0.5"><Stethoscope size={10} /> Connected</p>}
                  </td>
                  <td>
                    <p className="font-bold text-slate-600 dark:text-zinc-300">{f.ownerClientName || 'Owner unknown'}</p>
                    {f.ownerClientPhone && <p className="text-[10px] text-slate-400">{f.ownerClientPhone}</p>}
                  </td>
                  <td><span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">{f.farmType}</span></td>
                  <td className="text-slate-500">{[f.county, f.location].filter(Boolean).join(' · ') || '—'}</td>
                  <td className="text-right font-black tabular-nums">{f.headCount ?? 0}</td>
                  <td className="text-right tabular-nums">{f.animalGroupCount ?? 0}</td>
                  <td className="text-right tabular-nums">{f.cropPlotCount ?? 0}</td>
                  <td className="pr-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => openEdit(f)} title="Edit" className="p-2 rounded-lg text-slate-400 hover:text-pine dark:hover:text-seafoam"><Pencil size={13} /></button>
                    <button onClick={() => remove(f)} title="Archive" className="p-2 rounded-lg text-slate-400 hover:text-rose-500"><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Modal
          title={editing.id ? 'Edit farm' : 'Register a farm'}
          onClose={() => setEditing(null)}
          onSave={save}
          saving={saving}
          saveLabel={editing.id ? 'Save' : 'Register'}
        >
          <Field label="Farm name">
            <input className="field-input" value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="e.g. Kamau Dairy" />
          </Field>

          {!editing.id && (
            <Field label="Owner (client)">
              <select className="field-select" value={editing.ownerClientId}
                onChange={(e) => setEditing({ ...editing, ownerClientId: e.target.value })}>
                <option value="">Select a client…</option>
                {clients.map((c: any) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name || [c.firstName, c.surname].filter(Boolean).join(' ')}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[10px] text-slate-400">
                Registering a farm marks this client as a livestock client.
              </p>
            </Field>
          )}

          <Field label="Farm type">
            <select className="field-select" value={editing.farmType}
              onChange={(e) => setEditing({ ...editing, farmType: e.target.value })}>
              {FARM_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="County">
              <input className="field-input" value={editing.county}
                onChange={(e) => setEditing({ ...editing, county: e.target.value })} placeholder="e.g. Nakuru" />
            </Field>
            <Field label="Size (acres)">
              <input className="field-input" type="number" min="0" step="0.1" value={editing.sizeAcres}
                onChange={(e) => setEditing({ ...editing, sizeAcres: e.target.value })} />
            </Field>
          </div>

          <Field label="Location">
            <input className="field-input" value={editing.location}
              onChange={(e) => setEditing({ ...editing, location: e.target.value })} placeholder="Village / ward / directions" />
          </Field>

          <Field label="Attending vet officer">
            <select className="field-select" value={editing.linkedVetUserId}
              onChange={(e) => setEditing({ ...editing, linkedVetUserId: e.target.value })}>
              <option value="">None — self-managed</option>
              {officers.filter((o) => o.kind === 'CLINIC_VET').length > 0 && (
                <optgroup label="Our clinic">
                  {officers.filter((o) => o.kind === 'CLINIC_VET')
                    .map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </optgroup>
              )}
              {officers.filter((o) => o.kind === 'INDEPENDENT').length > 0 && (
                <optgroup label="Independent · county vet officers">
                  {officers.filter((o) => o.kind === 'INDEPENDENT')
                    .map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </optgroup>
              )}
            </select>
            <p className="mt-1 text-[10px] text-slate-400">
              Full linkage options live on Farm Settings.
            </p>
          </Field>

          <Field label="Notes">
            <textarea className="field-textarea" rows={2} value={editing.notes}
              onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
          </Field>
        </Modal>
      )}
    </LivestockPage>
  );
};

export default FarmsView;
