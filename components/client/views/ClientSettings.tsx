import React, { useState } from 'react';
import CpBand from '../CpBand';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Camera, ChevronDown, ChevronRight, LogOut, Loader2, Plus, ShieldQuestion, UserRound } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useClientPortal } from '../../../contexts/ClientPortalContext';
import { PortalClinic, clientPortalAPI } from '../../../services';
import { uploadsAPI } from '../../../services/modules/uploads.api';
import ClinicFinder from '../ClinicFinder';
import PortalSidesPanel from './PortalSidesPanel';

// Clinic logo tile with a graceful fallback: some logos are emoji strings and
// some are storage URLs that may 404 — either way we fall back to the icon
// instead of a broken image (alt text kept empty so nothing bleeds out).
const ClinicLogo: React.FC<{ logo: string | null }> = ({ logo }) => {
  const [failed, setFailed] = useState(false);
  const isEmoji = !!logo && logo.length <= 4;
  const isUrl = !!logo && !isEmoji && (logo.startsWith('http') || logo.startsWith('data:'));
  return (
    <div className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center shrink-0 text-lg" style={{ background: 'var(--cp-accent-soft)' }}>
      {isEmoji ? logo
        : isUrl && !failed ? <img src={logo!} alt="" className="w-full h-full object-contain bg-white p-0.5" onError={() => setFailed(true)} />
        : <Building2 className="w-4 h-4 cp-accent-text" />}
    </div>
  );
};

// Account & settings. Deliberately quiet: the clinic-change tools and sign-out
// live behind an "Advanced" disclosure so day-to-day owners never trip on them.
const ClientSettings: React.FC = () => {
  const { user, logout } = useAuth();
  const { clinics, pets, joinClinic } = useClientPortal();
  const navigate = useNavigate();

  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [finderOpen, setFinderOpen] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  // Seeded from the signed-in profile so the current photo shows on load, then
  // updated locally after an upload rather than forcing a session refetch.
  const [avatarUrl, setAvatarUrl] = useState<string | null>((user as any)?.avatarUrl || null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const avatarInputRef = React.useRef<HTMLInputElement>(null);

  const initial = (user?.name || user?.email || '?').trim().charAt(0).toUpperCase();

  const onPickClinic = async (clinic: PortalClinic) => {
    setJoiningId(clinic.id);
    const ok = await joinClinic(clinic.id);
    setJoiningId(null);
    if (ok) setFinderOpen(false);
  };

  const doLogout = async () => {
    await logout();
    navigate('/client/login', { replace: true });
  };

  return (
    // Was capped at 672px inside a 1400px layout. Widened — but not to the
    // full width: a paragraph running 1400px is harder to read, not easier.
    <div className="space-y-5 fade-in xl:max-w-none max-w-3xl">
      <button className="text-xs font-bold cp-accent-text flex items-center gap-1" onClick={() => navigate('/client')}>
        <ArrowLeft className="w-3.5 h-3.5" /> Home
      </button>

      <CpBand icon={UserRound} title="Account & settings" subtitle="Your profile, clinics and how we reach you." />

      {/* Profile */}
      <div className="cp-card p-5 flex items-center gap-4">
        {/* Tap the photo to change it. The same image is what the clinic sees
            on your record — one person, one face. */}
        <button
          type="button"
          onClick={() => avatarInputRef.current?.click()}
          disabled={avatarBusy}
          title="Change your photo"
          className="relative shrink-0 rounded-full"
          style={{ width: '3.25rem', height: '3.25rem' }}
        >
          {avatarUrl
            ? <img src={avatarUrl} alt="" className="w-full h-full rounded-full object-cover" style={{ aspectRatio: '1 / 1' }} />
            : <span className="cp-avatar" style={{ width: '3.25rem', height: '3.25rem', fontSize: '1.15rem' }}>{initial}</span>}
          <span
            className="absolute inset-0 rounded-full flex items-center justify-center text-white"
            style={{ background: avatarBusy ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.35)' }}
          >
            {avatarBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
          </span>
        </button>
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={async e => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            setAvatarBusy(true);
            try {
              const signed = await clientPortalAPI.avatarUploadUrl({
                contentType: file.type, filename: file.name, sizeBytes: file.size,
              });
              const d: any = signed?.data;
              if (!d?.uploadUrl) throw new Error('Could not start the upload');
              await uploadsAPI.putToSignedUrl(d.uploadUrl, file, file.type);
              await clientPortalAPI.updateMyAvatar(d.publicUrl);
              setAvatarUrl(d.publicUrl);
            } catch {
              /* the API layer surfaces the message */
            } finally { setAvatarBusy(false); }
          }}
        />
        <div className="min-w-0">
          <div className="font-black truncate" style={{ color: 'var(--cp-ink)' }}>{user?.name || '—'}</div>
          <div className="text-sm cp-muted truncate">{user?.email}</div>
          <div className="text-xs cp-muted mt-0.5">{pets.length} {pets.length === 1 ? 'pet' : 'pets'} · {clinics.length} {clinics.length === 1 ? 'clinic' : 'clinics'}</div>
        </div>
      </div>

      {/* Connected clinics */}
      <div className="cp-card p-5">
        <h3 className="font-black mb-3 flex items-center gap-2" style={{ color: 'var(--cp-ink)' }}>
          <Building2 className="w-4 h-4 cp-accent-text" /> My clinics
        </h3>
        {clinics.length === 0 ? (
          <p className="text-sm cp-muted">No clinic connected yet.</p>
        ) : (
          <div className="space-y-2">
            {clinics.map(({ clientId, clinic }) => (
              <div key={clientId} className="cp-card-soft p-3 flex items-center gap-3">
                <ClinicLogo logo={clinic.logo} />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm truncate" style={{ color: 'var(--cp-ink)' }}>{clinic.name}</div>
                  <div className="text-xs cp-muted truncate">{[clinic.city, clinic.phone].filter(Boolean).join(' · ')}</div>
                </div>
                <span className="cp-chip">connected</span>
              </div>
            ))}
          </div>
        )}
        <p className="text-xs cp-muted mt-3 flex items-center gap-1.5">
          <ShieldQuestion className="w-3.5 h-3.5" /> Your pets and records are managed by your clinic — contact them for changes.
        </p>
      </div>

      {/* 290 — the two sides of the account. Above the plan and well above
          Advanced: turning on the farm side is something an owner deliberately
          goes looking for, and burying it is what made it invisible before. */}
      <PortalSidesPanel />

      {/* Your plan (231). Above Advanced, not inside it: an upgrade is
          something an owner may go looking for, not a power-user tool. */}
      <button
        className="cp-card p-5 w-full flex items-center justify-between text-left"
        onClick={() => navigate('/client/plan')}
      >
        <span>
          <span className="block font-bold text-sm" style={{ color: 'var(--cp-ink)' }}>Your plan</span>
          <span className="block text-xs cp-muted mt-0.5">
            Free covers your pets, visits and invoices. Farm mode and more live higher up.
          </span>
        </span>
        <ChevronRight className="w-4 h-4 cp-muted shrink-0" />
      </button>

      {/* Advanced (deliberately hidden) */}
      <div className="cp-card p-5">
        <button className="w-full flex items-center justify-between" onClick={() => setAdvancedOpen((v) => !v)}>
          <span className="text-sm font-bold cp-muted">Advanced</span>
          {advancedOpen ? <ChevronDown className="w-4 h-4 cp-muted" /> : <ChevronRight className="w-4 h-4 cp-muted" />}
        </button>

        {advancedOpen && (
          <div className="mt-4 space-y-4">
            <div>
              <div className="font-bold text-sm mb-1" style={{ color: 'var(--cp-ink)' }}>Change or add a clinic</div>
              <p className="text-xs cp-muted mb-2">
                Moving, or seeing a second vet? Connect another clinic — your existing records stay with each clinic.
              </p>
              {finderOpen ? (
                <div className="cp-card-soft p-3">
                  <ClinicFinder onPick={onPickClinic} ctaLabel="Connect" busyClinicId={joiningId} />
                  <button className="text-xs font-bold cp-muted mt-2" onClick={() => setFinderOpen(false)}>Close</button>
                </div>
              ) : (
                <button className="cp-btn-ghost" onClick={() => setFinderOpen(true)}>
                  <Plus className="w-4 h-4" /> Find a clinic
                </button>
              )}
            </div>

            <div className="pt-3 border-t" style={{ borderColor: 'var(--cp-border)' }}>
              <button className="cp-btn-ghost" style={{ color: '#c0392b' }} onClick={doLogout}>
                <LogOut className="w-4 h-4" /> Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientSettings;
