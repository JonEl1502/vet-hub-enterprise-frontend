/**
 * "Request a vet visit" as a PAGE (was a bottom sheet).
 *
 * Step 1 — choose who: the farm's own clinic first, then everyone the farm has
 * dealt with, then search / "near me". Each row shows where the clinic is and
 * links to a map; the picked one gets an embedded map when it has coordinates.
 * Step 2 — urgency, herd and reason, as before.
 *
 * ⚠️ The visit-request API files the request against the FARM's linked clinic;
 * it takes no clinic id. So picking someone other than the linked clinic
 * connects the farm to them first (setFarmClinic — the same call as "Connect a
 * clinic" on the medical page) and the page says so before the farmer sends.
 *
 * Only clinics holding the Farms add-on can take a farm, so search goes through
 * farmClinicOptions (already filtered). "Near me" uses nearestClinics, which is
 * not filtered, so those rows can be selected only if they came back from the
 * farm-capable search or are already linked.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Search, MapPin, Loader2, Check, ExternalLink, Phone, Navigation } from 'lucide-react';
import {
  clientPortalAPI,
  type PortalClinic, type PortalAnimalGroup, type PortalFarm, type PortalFarmVisitRequest,
} from '../../services/modules/clientPortal.api';
import { toast } from '../../services';
import CpPage from './CpPage';

const mapsHref = (c: PortalClinic) =>
  c.latitude != null && c.longitude != null
    ? `https://www.google.com/maps/search/?api=1&query=${c.latitude},${c.longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([c.name, c.address, c.city].filter(Boolean).join(', '))}`;

const where = (c: PortalClinic) =>
  [c.address, c.city].filter(Boolean).join(', ') || c.region || 'Location not listed';

const FarmVisitRequestPage: React.FC<{
  farm: PortalFarm;
  groups: PortalAnimalGroup[];
  onBack: () => void;
  onSent: (request: PortalFarmVisitRequest, clinic: { id: string; name: string; logo?: string | null }) => void;
}> = ({ farm, groups, onBack, onSent }) => {
  const [known, setKnown] = useState<PortalClinic[]>([]);
  const [found, setFound] = useState<PortalClinic[]>([]);
  const [eligible, setEligible] = useState<Set<string>>(new Set());
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [nearby, setNearby] = useState(false);
  const [picked, setPicked] = useState<PortalClinic | null>(null);
  const [reason, setReason] = useState('');
  const [urgency, setUrgency] = useState('ROUTINE');
  const [group, setGroup] = useState('');
  const [saving, setSaving] = useState(false);

  const linkedId = farm.clinic?.id ?? null;

  // The farm's own clinic and everyone it has dealt with, with their addresses.
  useEffect(() => {
    let live = true;
    clientPortalAPI.farmMedical(farm.id).then((r) => {
      if (!live || !r.success || !r.data) return;
      const rows: PortalClinic[] = r.data.contacts
        .filter((c) => c.kind === 'CLINIC' && c.id)
        .map((c) => ({
          id: String(c.id), name: c.name, logo: null, subdomain: null, address: c.address, city: null,
          phone: c.phone, email: c.email, slogan: null, currency: null, countryCode: null, region: null,
          rating: 0, latitude: null, longitude: null, specialties: [],
        }));
      setKnown(rows);
      setEligible((s) => new Set([...s, ...rows.map((x) => x.id)]));
      // A linked clinic is farm-capable by definition; try to fill its coordinates.
      const linked = rows.find((x) => x.id === linkedId) ?? (farm.clinic ? { id: farm.clinic.id, name: farm.clinic.name } : null);
      if (linked) {
        clientPortalAPI.farmClinicOptions(linked.name, farm.id).then((o) => {
          if (!live || !o.success || !o.data) return;
          const full = o.data.clinics.find((c) => c.id === linked.id);
          if (full) setKnown((prev) => prev.some((p) => p.id === full.id) ? prev.map((p) => p.id === full.id ? { ...p, ...full } : p) : [full, ...prev]);
        });
      }
    });
    return () => { live = false; };
  }, [farm.id]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { if (!nearby) setFound([]); return; }
    setNearby(false);
    setSearching(true);
    const t = setTimeout(() => {
      clientPortalAPI.farmClinicOptions(term, farm.id)
        .then((r) => {
          if (!r.success || !r.data) return;
          setFound(r.data.clinics);
          setEligible((s) => new Set([...s, ...r.data!.clinics.map((c) => c.id)]));
        })
        .finally(() => setSearching(false));
    }, 300);
    return () => clearTimeout(t);
  }, [q, farm.id]);

  const locate = () => {
    if (!navigator.geolocation) { toast.error('Location is not available on this device'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const r = await clientPortalAPI.nearestClinics(pos.coords.latitude, pos.coords.longitude);
          setQ(''); setNearby(true);
          setFound(r.data?.clinics ?? []);
          // Which of these can take a farm? Ask the farm-capable search by name.
          const names = (r.data?.clinics ?? []).slice(0, 6);
          const caps = await Promise.all(names.map((c) => clientPortalAPI.farmClinicOptions(c.name, farm.id).catch(() => null)));
          const ok = new Set<string>();
          caps.forEach((x) => x?.data?.clinics.forEach((c) => ok.add(c.id)));
          setEligible((s) => new Set([...s, ...ok]));
        } finally { setLocating(false); }
      },
      () => { setLocating(false); toast.error('Could not get your location — search by name instead'); },
      { timeout: 10000 },
    );
  };

  // One list: linked clinic first, then known, then search/nearby results.
  const rows = useMemo(() => {
    const seen = new Set<string>();
    const out: PortalClinic[] = [];
    const add = (c: PortalClinic) => { if (!seen.has(c.id)) { seen.add(c.id); out.push(c); } };
    [...known].sort((a, b) => Number(b.id === linkedId) - Number(a.id === linkedId)).forEach(add);
    found.forEach(add);
    return out;
  }, [known, found, linkedId]);

  const send = async () => {
    if (!picked) { toast.error('Choose who should come out'); return; }
    if (!reason.trim()) { toast.error('Tell them what the visit is for'); return; }
    setSaving(true);
    try {
      if (picked.id !== linkedId) {
        const c = await clientPortalAPI.setFarmClinic(farm.id, picked.id);
        if (!c.success) return;
      }
      const res = await clientPortalAPI.requestFarmVisit(farm.id, {
        reason: reason.trim(), urgency, animalGroupId: group || undefined,
      });
      if (res.success && res.data?.request) {
        toast.success(`Visit requested — ${picked.name} will confirm`);
        onSent(res.data.request, { id: picked.id, name: picked.name, logo: picked.logo });
      }
    } finally { setSaving(false); }
  };

  const hasCoords = picked?.latitude != null && picked?.longitude != null;

  return (
    <CpPage title="Request a vet visit" subtitle={farm.name} onBack={onBack} maxWidth="48rem">
      <div className="space-y-5">
        {/* 1 — who */}
        <section>
          <label className="field-label">1 · Who should come out?</label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 cp-muted" />
              <input className="cp-input" style={{ paddingLeft: '2.25rem' }} value={q}
                onChange={(e) => setQ(e.target.value)} placeholder="Search by clinic name or town…" />
              {searching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin cp-muted" />}
            </div>
            <button type="button" onClick={locate} disabled={locating} className="cp-btn-ghost shrink-0" aria-label="Find clinics near me">
              {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
              <span className="hidden sm:inline">Near me</span>
            </button>
          </div>

          <div className="mt-3 space-y-2">
            {rows.length === 0 && (
              <p className="text-sm cp-muted text-center py-4">
                Search for a clinic by name or town, or tap “Near me”.
              </p>
            )}
            {rows.map((c) => {
              const isPicked = picked?.id === c.id;
              const canTake = eligible.has(c.id) || c.id === linkedId;
              return (
                <div key={c.id} className="cp-card-soft p-3" style={isPicked ? { outline: '2px solid var(--cp-accent, #1f4d3a)' } : undefined}>
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0" style={{ background: 'var(--cp-accent-soft)' }}>
                      {c.logo && c.logo.length <= 4 ? c.logo : '🏥'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold" style={{ color: 'var(--cp-ink)' }}>
                        {c.name}
                        {c.id === linkedId && <span className="ml-2 text-[10px] font-black uppercase tracking-wider cp-accent-text">Your clinic</span>}
                      </div>
                      <div className="text-xs cp-muted flex items-start gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
                        <span>{where(c)}{typeof c.distanceKm === 'number' && <b className="cp-accent-text"> · {c.distanceKm} km</b>}</span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <a href={mapsHref(c)} target="_blank" rel="noopener noreferrer" className="cp-accent-text font-bold inline-flex items-center gap-1">
                          <ExternalLink className="w-3 h-3" /> {c.latitude != null ? 'Open map' : 'Find on map'}
                        </a>
                        {c.phone && (
                          <a href={`tel:${c.phone}`} className="cp-muted inline-flex items-center gap-1"><Phone className="w-3 h-3" /> {c.phone}</a>
                        )}
                      </div>
                    </div>
                    {canTake ? (
                      <button type="button" className={isPicked ? 'cp-btn-ghost shrink-0' : 'cp-btn shrink-0'} onClick={() => setPicked(c)}>
                        {isPicked ? <><Check className="w-4 h-4" /> Chosen</> : 'Choose'}
                      </button>
                    ) : (
                      <span className="text-[10px] cp-muted text-right shrink-0 max-w-[6rem]">Not taking farm visits yet</span>
                    )}
                  </div>
                  {isPicked && hasCoords && (
                    <iframe
                      title={`Map of ${c.name}`}
                      className="mt-3 w-full h-44 rounded-xl border-0"
                      loading="lazy"
                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${c.longitude! - 0.02},${c.latitude! - 0.02},${c.longitude! + 0.02},${c.latitude! + 0.02}&layer=mapnik&marker=${c.latitude},${c.longitude}`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 2 — what */}
        <section className="space-y-3">
          <div>
            <label className="field-label">2 · What's the problem?</label>
            <textarea className="field-textarea" rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Three cows off feed since yesterday, one with swollen udder" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {groups.length > 0 && (
              <div>
                <label className="field-label">Which herd? (optional)</label>
                <select className="field-select" value={group} onChange={(e) => setGroup(e.target.value)}>
                  <option value="">Whole farm</option>
                  {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
            )}
            <div>
              <label className="field-label">How urgent?</label>
              <select className="field-select" value={urgency} onChange={(e) => setUrgency(e.target.value)}>
                <option value="ROUTINE">Routine — next time you're nearby</option>
                <option value="SOON">Soon — within a few days</option>
                <option value="URGENT">Urgent — today if possible</option>
              </select>
            </div>
          </div>
        </section>

        {picked && picked.id !== linkedId && (
          <p className="text-xs cp-muted">
            Sending this will connect {farm.name} to {picked.name}
            {farm.clinic ? ` in place of ${farm.clinic.name}` : ''}, so they can see your farm and come out to it.
          </p>
        )}

        <button onClick={send} disabled={saving}
          className="w-full py-3 rounded-xl bg-pine text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50">
          {saving && <Loader2 size={13} className="animate-spin" />} Send request
        </button>
      </div>
    </CpPage>
  );
};

export default FarmVisitRequestPage;
