/**
 * "Continue with Google" — Google Identity Services button, used under the
 * email form on the client sign-up and on the main login (user, 2026-12-01:
 * "let clients also use gmail login … current as main"). The email form stays
 * the main way in; this is the second.
 *
 * Renders NOTHING until the server says Google is set up (GET
 * /portal/google/config returns a client id), so it can ship before the
 * Google Cloud keys exist.
 *
 * Google never shares a phone number, and a client account needs one
 * (2026-11-26), so a new Google client is asked for it here before `onDone`.
 */
import React from 'react';
import { clientPortalAPI } from '../../../services';

declare global { interface Window { google?: any } }

let gisLoading: Promise<void> | null = null;
const loadGis = () => {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gisLoading) {
    gisLoading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true; s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => { gisLoading = null; reject(new Error('Google sign-in could not load')); };
      document.head.appendChild(s);
    });
  }
  return gisLoading;
};

interface SignInResult { user: any; tokens: any; created: boolean }

/** Name and email out of the ID token, for filling a form only. Never proof of who someone is: the server verifies the token for that. */
const readProfile = (credential: string): { name: string; email: string } => {
  const b64 = credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const p = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0))));
  return { name: p.name || '', email: p.email || '' };
};

interface Props {
  /** Called once the session is stored and (for a new client) the phone saved. */
  onDone?: (result: SignInResult) => void;
  /** Stores the session (AuthContext.signup). */
  storeSession?: (data: { user: any; tokens: any }) => Promise<void> | void;
  /** Fill a form instead of signing in: gets the name and email, no account is made. */
  onProfile?: (p: { name: string; email: string; credential: string }) => void;
  text?: 'signup_with' | 'continue_with' | 'signin_with';
  className?: string;
}

const GoogleSignInButton: React.FC<Props> = ({ onDone, storeSession, onProfile, text = 'continue_with', className = '' }) => {
  const [clientId, setClientId] = React.useState<string | null>(null);
  const [error, setError] = React.useState('');
  const [pending, setPending] = React.useState<SignInResult | null>(null);
  const [phone, setPhone] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const holder = React.useRef<HTMLDivElement>(null);
  // Latest callbacks in a ref, so a keystroke in the form above never redraws Google's button.
  const cb = React.useRef({ onDone, storeSession, onProfile });
  cb.current = { onDone, storeSession, onProfile };

  React.useEffect(() => {
    let live = true;
    clientPortalAPI.googleConfig().then(r => { if (live) setClientId(r.data?.clientId || null); }).catch(() => {});
    return () => { live = false; };
  }, []);

  const finish = async (r: SignInResult) => {
    await cb.current.storeSession?.({ user: r.user, tokens: r.tokens });
    cb.current.onDone?.(r);
  };

  React.useEffect(() => {
    if (!clientId || pending) return;
    let live = true;
    loadGis().then(() => {
      if (!live || !holder.current || !window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (resp: { credential: string }) => {
          setError('');
          try {
            if (cb.current.onProfile) { cb.current.onProfile({ ...readProfile(resp.credential), credential: resp.credential }); return; }
            const d = (await clientPortalAPI.googleSignIn(resp.credential)).data as any;
            const result = { user: d.user, tokens: d.tokens, created: !!d.created };
            // ⚠️ The session is stored only AFTER the phone step: storing it signs the
            // app in, which takes this page (and the phone form) off the screen.
            if (d.needsPhone) setPending(result); else await finish(result);
          } catch (e: any) {
            setError(e?.response?.data?.message || e?.message || 'Google sign-in did not work. Try again.');
          }
        },
      });
      holder.current.innerHTML = '';
      window.google.accounts.id.renderButton(holder.current, {
        type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text,
        width: Math.min(400, holder.current.clientWidth || 320),
      });
    }).catch(e => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [clientId, pending, text]);

  if (!clientId) return null;

  if (pending) {
    const save = async (e: React.FormEvent) => {
      e.preventDefault();
      if (phone.replace(/\D/g, '').length < 9) { setError('Enter a valid phone number.'); return; }
      setSaving(true); setError('');
      try {
        await clientPortalAPI.setMyPhone(phone.trim(), { headers: { Authorization: `Bearer ${pending.tokens.accessToken}` } });
        await finish(pending);
      }
      catch (err: any) { setError(err?.response?.data?.message || 'Could not save your phone. Try again.'); }
      finally { setSaving(false); }
    };
    return (
      <form onSubmit={save} className={`space-y-2 ${className}`}>
        <p className="text-sm font-semibold">One more thing: your phone number</p>
        <p className="text-xs opacity-70">Your clinic uses it to reach you about your animals.</p>
        <input className="w-full px-4 py-3 rounded-xl border border-[#CFE6D8] bg-[#F7F9F1] text-[16px] text-[#144E35] outline-none focus:ring-2 focus:ring-[#1C7A5B]/30" type="tel" inputMode="tel" autoComplete="tel" required autoFocus
          placeholder="e.g. 0712 345 678" value={phone} onChange={e => setPhone(e.target.value)} />
        {error && <p className="text-xs text-red-600">{error}</p>}
        <button type="submit" disabled={saving} className="w-full py-3 rounded-xl bg-[#144E35] hover:bg-[#1C7A5B] text-white font-bold text-sm disabled:opacity-50 active:scale-[0.98] transition">{saving ? 'Saving…' : 'Save and continue'}</button>
      </form>
    );
  }

  return (
    <div className={className}>
      <div className="flex items-center gap-3 my-4" aria-hidden="true">
        <span className="h-px flex-1 bg-current opacity-15" />
        <span className="text-xs opacity-60">or</span>
        <span className="h-px flex-1 bg-current opacity-15" />
      </div>
      <div ref={holder} className="flex justify-center min-h-[44px]" />
      {error && <p className="mt-2 text-xs text-red-600 text-center">{error}</p>}
    </div>
  );
};

export default GoogleSignInButton;
