import React, { useState } from 'react';
import { X, Check, ArrowRight } from 'lucide-react';
import GoogleSignInButton from '../auth/GoogleSignInButton';
import { publicAPI } from '../../../services/modules/public.api';

interface DemoRequestModalProps {
  onClose: () => void;
  /**
   * WHO is being asked. Defaults to `clinic`, which is every existing caller.
   *
   * `/supplier-signup` falls back to this form when signups are closed
   * (2026-08-26), and a supplier was being asked for their CLINIC name, with
   * "Westlands Paws Vet Clinic" in the box and "number of branches" as the
   * prompt. The lead still arrives, but the visitor is told the product is not
   * for them, and the team cannot tell the two apart afterwards.
   */
  audience?: Audience;
}

/**
 * The personas a visitor can say they are. Matches the shells the app actually
 * supports (283/286) plus suppliers, who are a separate account type.
 */
export type Audience = 'clinic' | 'practitioner' | 'boarding' | 'counter' | 'supplier';

const AUDIENCE_COPY: Record<Audience, {
  pick: string; heading: string; sub: string; orgLabel: string;
  orgPlaceholder: string; emailPlaceholder: string; messagePlaceholder: string; doneSub: string;
}> = {
  clinic: {
    pick: 'A veterinary clinic',
    heading: 'Contact us for a demo',
    sub: 'Tell us about your clinic and we\u2019ll set you up with a guided demo and an account.',
    orgLabel: 'Clinic name',
    orgPlaceholder: 'Westlands Paws Vet Clinic',
    emailPlaceholder: 'you@clinic.com',
    messagePlaceholder: 'Number of branches, what you\u2019re looking for\u2026',
    doneSub: 'Our team will reach out shortly to schedule your demo and get your clinic set up.',
  },
  practitioner: {
    pick: 'A vet working on the farms',
    heading: 'Contact us for a demo',
    sub: 'Tell us about your practice and we\u2019ll set you up with a guided demo and an account.',
    orgLabel: 'Practice name',
    orgPlaceholder: 'Rift Valley Mobile Vet',
    emailPlaceholder: 'you@practice.com',
    messagePlaceholder: 'The farms you cover, what you\u2019re looking for\u2026',
    doneSub: 'Our team will reach out shortly to schedule your demo and get your practice set up.',
  },
  boarding: {
    pick: 'Boarding, day-care or grooming',
    heading: 'Contact us for a demo',
    sub: 'Tell us about your business and we\u2019ll set you up with a guided demo and an account.',
    orgLabel: 'Business name',
    orgPlaceholder: 'Karen Pet Retreat',
    emailPlaceholder: 'you@business.com',
    messagePlaceholder: 'How many runs or kennels, what you\u2019re looking for\u2026',
    doneSub: 'Our team will reach out shortly to schedule your demo and get your business set up.',
  },
  counter: {
    pick: 'An agrovet counter',
    heading: 'Contact us for a demo',
    sub: 'Tell us about your counter and we\u2019ll set you up with a guided demo and an account.',
    orgLabel: 'Business name',
    orgPlaceholder: 'Kitengela Agrovet',
    emailPlaceholder: 'you@business.com',
    messagePlaceholder: 'What you stock, how many branches\u2026',
    doneSub: 'Our team will reach out shortly to schedule your demo and get your counter set up.',
  },
  supplier: {
    pick: 'A supplier or distributor',
    heading: 'Talk to us about supplying',
    sub: 'Tell us about your business and we\u2019ll set you up with a guided demo and an account.',
    orgLabel: 'Company name',
    orgPlaceholder: 'ABC Pharmaceuticals Ltd',
    emailPlaceholder: 'you@company.com',
    messagePlaceholder: 'What you supply, where you deliver\u2026',
    doneSub: 'Our team will reach out shortly to schedule your demo and get your company set up.',
  },
};

/**
 * "Contact us for a demo" lead form, shown in place of self-serve signup when
 * an admin has turned public signups off. Posts to the public /request-demo
 * endpoint, which emails the VetHub team via Resend and files the lead.
 *
 * ⚠️ The audience is sent as `audience`, NOT as a `source`. `source` is the
 * column the admin lead queues split on, so the server maps the audience to it
 * — a public form must not be able to write into that axis directly.
 */
// Same look as the app's shared .field-* classes, but WITHOUT the dark:
// variants. This modal renders on the public marketing site, which has no
// dark mode of its own — the app's dark-mode preference is a global
// document-level class, so it was leaking through here whenever a visitor
// (or the same browser profile) had dark mode on in the dashboard.
const fieldLabel = 'block text-[10px] font-black text-pine/50 uppercase tracking-widest mb-1.5';
const fieldInput = 'w-full bg-slate-50 border border-slate-200 rounded-lg px-3 h-9 text-sm text-pine font-bold outline-none transition-colors placeholder:text-slate-400 placeholder:font-medium focus:ring-2 focus:ring-seafoam/20 focus:border-seafoam disabled:opacity-60 disabled:cursor-not-allowed';
const fieldSelect = `${fieldInput} appearance-none cursor-pointer pr-8`;
const fieldTextarea = 'w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-pine font-medium outline-none transition-colors placeholder:text-slate-400 focus:ring-2 focus:ring-seafoam/20 focus:border-seafoam resize-none';
const fieldHelp = 'text-[10px] font-bold text-slate-400 mt-1';

const DemoRequestModal: React.FC<DemoRequestModalProps> = ({ onClose, audience = 'clinic' }) => {
  /**
   * The visitor picks who they are; the prop is only the STARTING point.
   *
   * The form used to assume everyone was a clinic — a boarding kennel or an
   * agrovet was asked for its "Clinic name" against the placeholder "Westlands
   * Paws Vet Clinic", and the team could not tell the two apart afterwards
   * either. Now the answer comes from the person who actually knows it.
   */
  const [picked, setPicked] = useState<Audience>(audience);
  const copy = AUDIENCE_COPY[picked];
  const [form, setForm] = useState({ name: '', clinicName: '', email: '', phone: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fromGoogle, setFromGoogle] = useState(false);
  /** Google already proved this email, so no code is asked for. */
  const [googleCredential, setGoogleCredential] = useState('');
  // The second step: the 6-digit code we emailed (user, 2026-12-12: no fake demos).
  const [step, setStep] = useState<'form' | 'code'>('form');
  const [code, setCode] = useState('');
  const [cooldown, setCooldown] = useState(0);
  React.useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  const phoneOk = form.phone.replace(/\D/g, '').length >= 9;
  // Every field is required (user, 2026-12-12).
  const canSubmit = !!(form.name.trim() && form.clinicName.trim() && validEmail && phoneOk && form.message.trim()) && !submitting;
  const missing = (() => {
    if (!form.name.trim()) return 'your name';
    if (!form.clinicName.trim()) return copy.orgLabel.toLowerCase();
    if (!validEmail) return 'a valid email';
    if (!phoneOk) return 'your phone number';
    if (!form.message.trim()) return 'a short note';
    return '';
  })();

  const submit = async (e?: React.FormEvent, withCode?: string) => {
    e?.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await publicAPI.requestDemo({
        name: form.name.trim(),
        email: form.email.trim(),
        clinicName: form.clinicName.trim(),
        phone: form.phone.trim(),
        message: form.message.trim(),
        audience: picked,
        ...(withCode ? { code: withCode } : {}),
        ...(googleCredential ? { googleCredential } : {}),
      }, { showError: false });
      if (res.success && (res.data as any)?.needsCode) { setStep('code'); setCooldown(60); }
      else if (res.success) setDone(true);
      else setError(res.message || 'Something went wrong. Please try again.');
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[300] overflow-y-auto overscroll-contain"><div className="min-h-full flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#0d2a27]/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md max-h-[88dvh] flex flex-col bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 p-6 pb-4">
          <div>
            <h3 className="text-xl font-black tracking-tight text-[#144E35]">{copy.heading}</h3>
            <p className="mt-1 text-[13px] text-[#5c616d]">{copy.sub}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-[#144E35] shrink-0 mt-1" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {done ? (
          <div className="px-6 pb-8 pt-2 text-center">
            <div className="mx-auto w-14 h-14 rounded-full bg-[#1C7A5B]/10 text-[#1C7A5B] grid place-items-center mb-4">
              <Check size={28} />
            </div>
            <h4 className="text-lg font-black text-[#144E35]">Thanks, we’ll be in touch!</h4>
            <p className="mt-2 text-[14px] text-[#5c616d]">
              {copy.doneSub}
            </p>
            <button
              onClick={onClose}
              className="mt-6 inline-flex items-center justify-center h-11 px-6 rounded-full bg-[#144E35] text-white font-bold text-[14px] hover:bg-[#0d2a27] transition-colors"
            >
              Done
            </button>
          </div>
        ) : (
          step === 'code' ? (
          <div className="px-6 pb-8 pt-2 overflow-y-auto">
            <h4 className="text-lg font-black text-[#144E35]">Enter your code</h4>
            <p className="mt-1 text-[13px] text-[#5c616d]">We emailed a 6-digit code to <b>{form.email.trim()}</b>. Enter it to finish your request.</p>
            <input
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className={`${fieldInput} mt-4 h-12 text-center text-2xl tracking-[0.5em]`}
            />
            {error && <p className="mt-2 text-[13px] font-semibold text-red-600">{error}</p>}
            <button
              type="button"
              disabled={code.length !== 6 || submitting}
              onClick={() => submit(undefined, code)}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 h-12 rounded-full bg-[#144E35] text-white font-bold text-[15px] hover:bg-[#0d2a27] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Checking…' : <>Verify and request demo <ArrowRight size={16} /></>}
            </button>
            <div className="mt-3 flex items-center justify-between text-[12px] font-bold">
              <button type="button" onClick={() => { setStep('form'); setCode(''); setError(null); }} className="text-slate-500 hover:text-[#144E35]">Change my details</button>
              <button
                type="button"
                disabled={cooldown > 0 || submitting}
                onClick={async () => { setError(null); await submit(undefined, undefined); }}
                className="text-[#1C7A5B] hover:text-[#144E35] disabled:opacity-50"
              >
                {cooldown > 0 ? `Send again in ${cooldown}s` : 'Send the code again'}
              </button>
            </div>
          </div>
          ) : (
          <form onSubmit={submit} className="px-6 pb-6 overflow-y-auto">
            <div className="space-y-4">
              {/* First question, because every label under it depends on the
                  answer. A select rather than five cards: this is a modal, and
                  the visitor came here to leave a phone number, not to browse. */}
              <div>
                <label className={fieldLabel}>What are you?</label>
                <select
                  className={fieldSelect}
                  value={picked}
                  onChange={(e) => setPicked(e.target.value as Audience)}
                >
                  {(Object.keys(AUDIENCE_COPY) as Audience[]).map((a) => (
                    <option key={a} value={a}>{AUDIENCE_COPY[a].pick}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={fieldLabel}>Your name<span className="text-red-500"> *</span></label>
                <input className={fieldInput} value={form.name} onChange={set('name')} placeholder="Dr. Jane Doe" autoFocus />
              </div>
              <div>
                {/* Still `clinicName` on the wire — it is the org-name column
                    on the lead, and renaming it would be a migration for a
                    label. The SERVER relabels it "Company" on a supplier lead. */}
                <label className={fieldLabel}>{copy.orgLabel}<span className="text-red-500"> *</span></label>
                <input className={fieldInput} value={form.clinicName} onChange={set('clinicName')} placeholder={copy.orgPlaceholder} required />
              </div>
              <div>
                <label className={fieldLabel}>Email<span className="text-red-500"> *</span></label>
                <input className={fieldInput} type="email" value={form.email} onChange={set('email')} placeholder={copy.emailPlaceholder} />
              </div>
              <div>
                <label className={fieldLabel}>Phone<span className="text-red-500"> *</span></label>
                <input className={fieldInput} type="tel" value={form.phone} onChange={set('phone')} placeholder="+254 7XX XXX XXX" required />
              </div>
              <div>
                <label className={fieldLabel}>Anything you’d like us to know?<span className="text-red-500"> *</span></label>
                <textarea className={fieldTextarea} rows={3} value={form.message} onChange={set('message')} placeholder={copy.messagePlaceholder} required />
              </div>
              <p className={fieldHelp}>{missing ? `Still needed: ${missing}.` : 'All set. Press Request a demo.'}</p>
              {error && <p className="text-[13px] font-semibold text-red-600">{error}</p>}
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 h-12 rounded-full bg-[#144E35] text-white font-bold text-[15px] hover:bg-[#0d2a27] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Sending…' : googleCredential ? <>Request a demo <ArrowRight size={16} /></> : <>Email me a code <ArrowRight size={16} /></>}
            </button>

            {/* Second way in (user, 2026-12-01: "demo can have the same too but current as
                main"): Google only fills the name and email. It makes no account, and the
                request still goes through the form above. */}
            <GoogleSignInButton
              text="continue_with"
              className="text-[#144E35]"
              onProfile={p => { setForm(f => ({ ...f, name: p.name || f.name, email: p.email || f.email })); setGoogleCredential(p.credential); setFromGoogle(true); }}
            />
            {fromGoogle && (
              <p className="mt-2 text-center text-[13px] font-semibold text-[#1C7A5B]" role="status">
                Google confirmed your email. Fill the other fields, then press Request a demo.
              </p>
            )}
          </form>
          )
        )}
      </div>
    </div></div>
  );
};

export default DemoRequestModal;
