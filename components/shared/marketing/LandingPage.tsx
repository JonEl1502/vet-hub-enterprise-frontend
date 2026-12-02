import React, { useState, useEffect, useRef } from 'react';
import { partnerTypeAPI, type FeaturedClinic } from '../../../services/modules/partnerType.api';
import { usePublicConfig } from '../../../contexts/PublicConfigContext';
import FeatureScenes, { MoreFeatures, Mac, Tablet as TabletFrame, Phone } from './FeatureScenes';
import { motion, AnimatePresence, useScroll, useTransform, useInView, useReducedMotion } from 'framer-motion';
import desktopImg from '../../../assets/device-desktop.png';
import tabletImg from '../../../assets/device-tablet.png';
import mobileImg from '../../../assets/device-mobile.png';
import {
  Building2, Calendar, Package, BarChart3, Users, ArrowRight, Check,
  Smartphone, Monitor, Tablet, Star, Stethoscope, ShieldCheck,
  MapPin, Truck, BadgeCheck, Menu, X, Plus, Minus, Zap, Clock,
  Globe, TrendingUp, CreditCard, Bell, QrCode, Download,
} from 'lucide-react';
import { CLIENT_SCHEMA } from '../../../utils/import/schemas';
import { downloadTemplate } from '../../../utils/import/template';

// Warm, welcoming pet photos used as parallax section backdrops — chosen to feel
// inviting (golden light, happy animals) so a visiting clinic wants to sign up.
const WARM_PLATFORMS_BG = 'https://images.unsplash.com/photo-1560743641-3914f2c45636?auto=format&fit=crop&w=1920&q=80';    // two joyful dogs bounding through grass
const WARM_WELCOME_BG   = 'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&w=1920&q=80'; // golden-hour puppy heading home

interface LandingPageProps {
  onLogin: () => void;
  onRegister: () => void;
  onDemo: () => void;
  onPricing: () => void;
  onSupplierSignup?: () => void;
  /** Opens the "Contact us" lead form. */
  onContact?: () => void;
  /** Navigate to a legal page (terms / privacy / security). */
  onLegal?: (kind: 'terms' | 'privacy' | 'security') => void;
}

// Deriv-inspired design tokens — dark neutral palette, VetHub teal accent,
// snappy easing, pill buttons, tight typography.
const INK = '#144E35';
const INK_SOFT = '#1d4a46';
const MUTED = '#5c616d';
const SURFACE = '#f6f7f8';
const BORDER = '#ebecef';
const TEAL = '#1C7A5B';
const TEAL_DEEP = '#144E35';
const EASE = [0.65, 0, 0.35, 1] as const;

// ── Reusable bits ──────────────────────────────────────────────────────────

// Parallax photo backdrop for a section — the image drifts vertically as the
// section scrolls through the viewport (same feel as the hero), behind a colour
// wash. `tone="dark"` = green wash + warm glow with the photo showing through for
// white text; `tone="light"` = soft warm-cream wash over a faint photo so dark
// text on a white section stays legible. A warm amber glow adds the welcoming feel.
const ParallaxSectionBg: React.FC<{ src: string; tone: 'dark' | 'light' }> = ({ src, tone }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['-14%', '14%']);
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden pointer-events-none">
      <motion.div
        style={{ y, backgroundImage: `url("${src}")` }}
        className={`absolute -inset-y-[16%] inset-x-0 bg-cover bg-center ${tone === 'light' ? 'opacity-[0.22]' : 'opacity-100'}`}
      />
      {tone === 'dark' ? (
        <>
          {/* base green wash — photo reads through at the edges */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#0d2a27]/85 via-[#124034]/70 to-[#0d2a27]/92" />
          {/* darker scrim behind the central copy so white text stays legible */}
          <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(95% 80% at 50% 52%, rgba(13,42,39,0.6) 0, transparent 72%)' }} />
          {/* warm amber glow for the welcoming feel, kept in a corner away from text */}
          <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(120% 80% at 84% 14%, rgba(242,164,28,0.20) 0, transparent 52%)' }} />
        </>
      ) : (
        <>
          <div className="absolute inset-0 bg-gradient-to-b from-[#fbf7f0]/92 via-[#fbf7f0]/86 to-[#f6f7f8]/94" />
          <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(120% 80% at 85% 12%, rgba(242,164,28,0.12) 0, transparent 55%)' }} />
        </>
      )}
    </div>
  );
};

const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-[#1C7A5B] mb-4">
    {children}
  </span>
);

const SectionHeading = ({ eyebrow, title, sub }: { eyebrow?: string; title: React.ReactNode; sub?: string }) => (
  <div className="max-w-3xl">
    {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
    <h2 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-[#144E35] leading-[1.05]">
      {title}
    </h2>
    {sub && <p className="mt-5 text-[#5c616d] text-lg leading-relaxed max-w-2xl">{sub}</p>}
  </div>
);

const Pill = ({
  children, onClick, variant = 'primary', className = '', type = 'button',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'dark' | 'ghost';
  className?: string;
  type?: 'button' | 'submit';
}) => {
  const v = {
    primary:   'bg-[#1C7A5B] text-white hover:bg-[#144E35] shadow-[0_.5rem_1rem_.125rem_#16434220]',
    secondary: 'bg-white text-[#144E35] border border-[#ebecef] hover:border-[#144E35]/40',
    dark:      'bg-[#144E35] text-white hover:bg-[#1d4a46]',
    ghost:     'text-[#144E35] hover:text-[#1C7A5B]',
  }[variant];
  return (
    <button
      type={type}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full font-bold text-[13px] tracking-[.02em] transition-all duration-150 ease-[cubic-bezier(.65,0,.35,1)] ${v} ${className}`}
    >
      {children}
    </button>
  );
};

// ── NAV ── Floating pill nav, centered; translucent over hero, solid white on scroll.
/**
 * Smooth-scroll to an in-page section.
 *
 * ⚠️ Done in JS, not by `scroll-behavior: smooth` alone. This is a SPA: a bare
 * `<a href="#faq">` was not scrolling at all here, and a `/#faq` deep link
 * resolves before React has rendered the section — the browser looks for the
 * target, does not find it, and never retries. Verified on staging: the FAQ
 * section is in the DOM and the page scrolls programmatically, but neither the
 * anchor click nor the deep link moved it.
 *
 * `scroll-mt-*` on the targets still does the work of clearing the fixed nav —
 * `scrollIntoView` honours scroll-margin.
 */
const REDUCED_MOTION = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Scroll to an in-page section, smoothly.
 *
 * ⚠️ Offset is computed here rather than left to `scroll-mt-*`, because the nav
 * is `fixed` (~76px) and a raw `scrollTo` ignores scroll-margin.
 *
 * ⚠️ A NOTE FOR WHOEVER DEBUGS THIS NEXT: if you measure smooth scrolling from
 * an automated/background tab it will look completely broken — `scrollY` never
 * moves. That is not this code. A hidden tab gets no animation frames, so
 * `behavior: 'smooth'` (and any rAF tween) is a no-op there while a plain
 * `window.scrollTo(x, y)` still works, because it is synchronous. Check
 * `document.visibilityState` before concluding anything.
 */
const NAV_OFFSET = 96; // the fixed pill nav (~76px) plus a little breathing room

const scrollToSection = (id: string) => {
  const el = document.getElementById(id);
  if (!el) return false;
  const top = el.getBoundingClientRect().top + window.scrollY - NAV_OFFSET;
  window.scrollTo({ top, behavior: REDUCED_MOTION() ? 'auto' : 'smooth' });
  // Keep the URL shareable without letting the browser jump us there itself.
  try { window.history.replaceState(null, '', `#${id}`); } catch { /* non-fatal */ }
  return true;
};

/** Click handler for the in-page nav anchors. */
const onSectionLink = (id: string, after?: () => void) => (e: React.MouseEvent) => {
  e.preventDefault();
  scrollToSection(id);
  after?.();
};

const Nav: React.FC<{ onLogin: () => void; onRegister: () => void; onPricing: () => void }> = ({
  onLogin, onRegister, onPricing,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 120);
    h();
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);

  const onDark = !scrolled;

  return (
    <div className="fixed top-4 md:top-5 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
      <nav
        className={`pointer-events-auto w-full max-w-[1080px] rounded-full transition-all duration-200 ease-[cubic-bezier(.65,0,.35,1)]
          ${scrolled
            ? 'bg-white shadow-[0_0.75rem_1.5rem_rgba(24,28,37,0.1)]'
            : 'bg-white/12 backdrop-blur-xl border border-white/15 shadow-[0_0.5rem_1rem_rgba(0,0,0,0.2)]'}`}
      >
        <div className="px-3 md:px-4 h-14 flex items-center justify-between gap-2">
          <a href="#" className="flex items-center gap-2 shrink-0 pl-2">
            <div className="w-7 h-7 rounded-md bg-[#1C7A5B] flex items-center justify-center p-1"><img src="/vethubcore-mark-white.svg" alt="VetHubCore" className="w-full h-full object-contain" /></div>
            <span className={`font-black text-[15px] tracking-tight transition-colors ${onDark ? 'text-white' : 'text-[#144E35]'}`}>
              VetHub<span className="text-[#F2A41C]">Core</span>
            </span>
          </a>

          <div className={`hidden lg:flex items-center gap-7 text-[13px] font-semibold transition-colors ${onDark ? 'text-white/90' : 'text-[#144E35]'}`}>
            <a href="#modules" onClick={onSectionLink('modules')} className="hover:text-[#1C7A5B] transition-colors">Platform</a>
            {/* Clinics / Suppliers nav hidden until we have real data to show */}
            {/* <a href="#clinics" className="hover:text-[#1C7A5B] transition-colors">Clinics</a> */}
            {/* <a href="#suppliers" className="hover:text-[#1C7A5B] transition-colors">Suppliers</a> */}
            <a href="#testimonials" onClick={onSectionLink('testimonials')} className="hover:text-[#1C7A5B] transition-colors">Customers</a>
            <a href="#faq" onClick={onSectionLink('faq')} className="hover:text-[#1C7A5B] transition-colors">FAQ</a>
            <button onClick={onPricing} className="hover:text-[#1C7A5B] transition-colors">Pricing</button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onLogin}
              className={`hidden sm:inline-flex items-center h-10 px-5 rounded-full text-[13px] font-bold border transition-colors
                ${onDark ? 'border-white text-white hover:bg-white/10' : 'border-[#144E35] text-[#144E35] hover:bg-[#f6f7f8]'}`}
            >
              Log in
            </button>
            <Pill onClick={onRegister} variant="primary" className="hidden sm:inline-flex !h-10 !px-5 !py-0 !text-[13px]">
              Create account
            </Pill>
            <button
              onClick={() => setOpen(o => !o)}
              className={`lg:hidden p-2 transition-colors ${onDark ? 'text-white' : 'text-[#144E35]'}`}
              aria-label="menu"
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {open && (
          <div className="lg:hidden bg-white rounded-b-3xl px-4 pb-4 pt-2 flex flex-col gap-1 border-t border-[#ebecef]">
            <a href="#modules" onClick={onSectionLink('modules', () => setOpen(false))} className="py-2 text-[15px] font-semibold text-[#144E35]">Platform</a>
            {/* Clinics / Suppliers nav hidden until we have real data to show */}
            {/* <a href="#clinics" onClick={() => setOpen(false)} className="py-2 text-[15px] font-semibold text-[#144E35]">Clinics</a> */}
            {/* <a href="#suppliers" onClick={() => setOpen(false)} className="py-2 text-[15px] font-semibold text-[#144E35]">Suppliers</a> */}
            <a href="#testimonials" onClick={onSectionLink('testimonials', () => setOpen(false))} className="py-2 text-[15px] font-semibold text-[#144E35]">Customers</a>
            <a href="#faq" onClick={onSectionLink('faq', () => setOpen(false))} className="py-2 text-[15px] font-semibold text-[#144E35]">FAQ</a>
            <button onClick={() => { onPricing(); setOpen(false); }} className="py-2 text-[15px] font-semibold text-[#144E35] text-left">Pricing</button>
            <div className="flex gap-2 pt-3 border-t border-[#ebecef]">
              <Pill onClick={onLogin} variant="secondary" className="flex-1">Log in</Pill>
              <Pill onClick={onRegister} variant="primary" className="flex-1">Create account</Pill>
            </div>
          </div>
        )}
      </nav>
    </div>
  );
};

// ── HERO ─────────────────────────────────────────────────────────────────────
// Plain words on the left, the real app on three screens on the right (user,
// 2026-12-02): clinics and agrovets first, and a headline that just says what
// it is. Replaced the rotating photos and the slot-reel headline.
// No M-Pesa or country here: VetHubCore sells beyond Kenya.
const Hero: React.FC<{ onDemo: () => void }> = ({ onDemo }) => {
  // Signups off (admin switch) → this button opens the demo request form, so it must say so.
  const { signupsEnabled } = usePublicConfig();
  return (
  <section className="relative overflow-hidden bg-[#0f3d2a] rounded-b-[1.75rem] md:rounded-b-[2.5rem]">
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none bg-[radial-gradient(55%_60%_at_75%_55%,#1C7A5B_0%,transparent_70%),linear-gradient(135deg,#144E35_0%,#0d2a27_100%)]" />

    <div className="relative z-10 max-w-[1320px] mx-auto px-5 md:px-8 pt-32 pb-14 md:pt-40 md:pb-20 lg:min-h-[min(860px,calc(100vh-50px))] grid lg:grid-cols-[1fr_1.15fr] gap-14 lg:gap-10 items-center">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
        <p className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[13px] font-semibold text-[#CFE6D8]">
          For vet clinics and agrovets
        </p>
        <h1 className="mt-6 font-black tracking-tight text-white text-[42px] sm:text-[56px] lg:text-[60px] xl:text-[68px] leading-[1.04]">
          <span className="block [text-wrap:balance]">Run your clinic or agrovet</span> <span className="block text-[#F2A41C]">from one app.</span>
        </h1>
        <p className="mt-6 max-w-xl text-white/80 text-[17px] md:text-lg leading-relaxed">
          Book patients, keep their records, sell over the counter, track stock and get paid. Everything in one place.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3">
          <button type="button" onClick={onDemo}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F2A41C] hover:bg-[#ffb62f] text-[#2A1A11] font-bold text-[15px] px-8 py-4 transition active:scale-[0.98]">
            {signupsEnabled ? 'Start free for 1 month' : 'Book a free demo'} <ArrowRight size={17} />
          </button>
          <a href="#modules" onClick={onSectionLink('modules')}
            className="inline-flex items-center justify-center rounded-full border border-white/30 hover:bg-white/10 text-white font-bold text-[15px] px-8 py-4 transition active:scale-[0.98]">
            See how it works
          </a>
        </div>

        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-white/75">
          {['No card required', 'One branch or many', 'Computer, tablet and phone'].map(t => (
            <li key={t} className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-[#F2A41C]" />{t}</li>
          ))}
        </ul>
      </motion.div>

      {/* A clinic on the laptop, an agrovet's till on the tablet, a visit on the phone. */}
      <motion.div initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
        className="relative w-full px-[5%] lg:px-0 pb-[3%]">
        <div className="w-[82%]"><Mac eager src="/landing/hero-clinic.webp" alt="A vet clinic's day in VetHubCore on a laptop" /></div>
        <div className="absolute bottom-0 right-[14%] lg:right-[11%] w-[24%]"><TabletFrame eager src="/landing/hero-agrovet.webp" alt="An agrovet's counter till in VetHubCore on a tablet" /></div>
        <div className="absolute bottom-0 right-[2%] lg:right-0 w-[13%]"><Phone eager src="/landing/phone-visits.webp" alt="A patient visit in VetHubCore on a phone" /></div>
      </motion.div>
    </div>

      {/* Review strip at the foot of the hero (like a TrustBox band) */}
      <div className="relative z-10 bg-[#0d2a27] border-t border-white/10 py-3">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-center gap-3 text-white">
          <div className="flex items-center gap-1">
            {[1,2,3,4,5].map(s => (
              <div key={s} className="w-6 h-6 bg-[#00b67a] grid place-items-center rounded-[3px]">
                <Star size={14} className="text-white" fill="currentColor" />
              </div>
            ))}
          </div>
          <span className="text-[13px] font-semibold">Loved by veterinary teams &mdash; rated five stars by clinics on VetHubCore</span>
        </div>
      </div>
  </section>
  );
};

// ── DRUM-ROLL NUMBER ── each digit spins from 0 to its target value as the stat enters view.
const RollingDigit: React.FC<{ digit: number; delay?: number; duration?: number }> = ({
  digit, delay = 0, duration = 1.4,
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  return (
    <span
      ref={ref}
      className="inline-block overflow-hidden"
      style={{ height: '1em', lineHeight: 1, verticalAlign: 'baseline' }}
    >
      <motion.span
        className="block"
        initial={{ y: 0 }}
        animate={inView ? { y: `-${digit}em` } : { y: 0 }}
        transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
        style={{ lineHeight: 1 }}
      >
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className="block" style={{ height: '1em', lineHeight: 1 }}>{i}</span>
        ))}
      </motion.span>
    </span>
  );
};

const RollingValue: React.FC<{ value: string; baseDelay?: number; duration?: number }> = ({
  value, baseDelay = 0, duration = 1.4,
}) => {
  let digitIndex = 0;
  return (
    <span className="inline-flex items-baseline tabular-nums" style={{ lineHeight: 1 }}>
      {value.split('').map((ch, i) => {
        if (/\d/.test(ch)) {
          const d = Number(ch);
          const delay = baseDelay + digitIndex * 0.08;
          digitIndex++;
          return <RollingDigit key={i} digit={d} delay={delay} duration={duration} />;
        }
        return (
          <motion.span
            key={i}
            className="inline-block"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.35, delay: baseDelay + duration * 0.75 }}
          >
            {ch}
          </motion.span>
        );
      })}
    </span>
  );
};

// ── LAUREL + AWARD ── SVG wreath used to flank the center confidence card.
const Laurel: React.FC<{ flipped?: boolean }> = ({ flipped = false }) => (
  <svg
    width="36" height="72" viewBox="0 0 36 72"
    className={flipped ? 'scale-x-[-1]' : ''}
    fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"
  >
    <path d="M30 4 Q 12 32 6 68" stroke="#787d88" strokeWidth="1" strokeLinecap="round" fill="none" />
    {Array.from({ length: 9 }).map((_, i) => {
      const t = i / 8;
      const cx = 30 - 22 * t - 4 * t * t;
      const cy = 4 + 62 * t;
      return (
        <ellipse
          key={i}
          cx={cx} cy={cy} rx="5" ry="1.8"
          transform={`rotate(${-35 - t * 25} ${cx} ${cy})`}
          fill="#787d88" opacity={0.7}
        />
      );
    })}
  </svg>
);

const Award: React.FC<{ title: string; subtitle: string }> = ({ title, subtitle }) => (
  <div className="flex items-center gap-3">
    <Laurel flipped />
    <div className="text-center max-w-[140px]">
      <p className="font-black text-[#144E35] text-[13px] leading-tight tracking-tight">{title}</p>
      <p className="text-[11px] text-[#5c616d] mt-1">{subtitle}</p>
    </div>
    <Laurel />
  </div>
);

// ── TRUST CONFIDENCE ── Center stat card flanked by award laurels.
const TrustConfidence: React.FC = () => (
  <section className="py-24 md:py-32 bg-white">
    <div className="max-w-[1280px] mx-auto px-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease: EASE }}
        className="text-center max-w-3xl mx-auto mb-14 md:mb-20"
      >
        <h2 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-[#144E35] leading-[1.05]">
          Run with confidence.
        </h2>
        <p className="mt-5 text-[#5c616d] text-base md:text-lg leading-relaxed">
          Built for veterinary teams who care about the details &mdash; reliable, secure, and ready when you are.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-10 lg:gap-14 items-center max-w-5xl mx-auto">

        {/* Left awards */}
        <div className="flex flex-col gap-10 items-center lg:items-end order-2 lg:order-1">
          <Award title="Built for veterinary teams"   subtitle="From front desk to exam room" />
          <Award title="Secure by default"            subtitle="Encrypted in transit and at rest" />
        </div>

        {/* Center card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: EASE }}
          className="order-1 lg:order-2 bg-[#f6f7f8] rounded-[1.5rem] py-12 px-10 md:px-14 md:py-16 text-center min-w-[280px]"
        >
          <p className="text-4xl md:text-5xl font-black text-[#c8c8c8] tracking-tight leading-none">
            One platform
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#787d88] mt-2">For every clinic</p>

          <p className="text-6xl md:text-7xl lg:text-[96px] font-black text-[#144E35] tracking-tight leading-none mt-10">
            24/7
          </p>
          <p className="text-[13px] font-semibold uppercase tracking-[0.15em] text-[#5c616d] mt-3">Support &amp; uptime</p>

          <p className="text-4xl md:text-5xl font-black text-[#c8c8c8] tracking-tight leading-none mt-10">
            Always-on
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#787d88] mt-2">Web · Tablet · Mobile</p>
        </motion.div>

        {/* Right awards */}
        <div className="flex flex-col gap-10 items-center lg:items-start order-3">
          <Award title="Designed for scale"           subtitle="Single clinic to multi-site groups" />
          <Award title="Friendly customer support"    subtitle="Real people, real answers" />
        </div>
      </div>
    </div>
  </section>
);

// ── MODULES ──────────────────────────────────────────────────────────────────
// One row per job, each a real photo with the same live screen on desktop,
// tablet and phone (user, 2026-11-28 — the Rekodi "Everything in one place"
// design). Replaced six icon cards.
const Modules: React.FC = () => (
  <section id="modules" className="scroll-mt-24 md:scroll-mt-28 relative py-24 md:py-32 bg-white overflow-x-clip">
    <div className="relative z-10 max-w-[1280px] mx-auto px-6">
      <SectionHeading
        eyebrow="Platform"
        title={<>Every room in the clinic.<br /><span className="text-[#5c616d]">One system.</span></>}
        sub="From the front desk to the ward — the same record on the desktop at the counter, the tablet on the rounds and the phone in your pocket."
      />
      <FeatureScenes />
      <MoreFeatures />
    </div>
  </section>
);

// ── PLATFORMS (DEVICES) ──────────────────────────────────────────────────────
const Platforms: React.FC = () => (
  <section className="relative py-24 md:py-32 bg-[#f6f7f8] overflow-hidden">
    <ParallaxSectionBg src={WARM_PLATFORMS_BG} tone="light" />
    <div className="relative z-10 max-w-[1280px] mx-auto px-6 grid lg:grid-cols-[1fr_1.1fr] gap-16 items-center">
      <div>
        <SectionHeading
          eyebrow="Works everywhere"
          title={<>Desktop, tablet,<br />and mobile.</>}
          sub="From the front desk to the exam room to house visits — VetHubCore adapts to how your team already works."
        />
        <div className="mt-10 space-y-5">
          {[
            { icon: Monitor,    title: 'Desktop',  desc: 'Full dashboard for reception and administration.' },
            { icon: Tablet,     title: 'Tablet',   desc: 'Ideal for exam rooms and on-the-spot clinical notes.' },
            { icon: Smartphone, title: 'Mobile',   desc: 'Stay connected anywhere, anytime, from the field.' },
          ].map((item, i) => (
            <div key={i} className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-white border border-[#ebecef] flex items-center justify-center shrink-0">
                <item.icon size={20} className="text-[#1C7A5B]" />
              </div>
              <div>
                <h4 className="font-black text-[#144E35] text-[17px] tracking-tight">{item.title}</h4>
                <p className="text-[#5c616d] text-[14px] mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE }}
        className="relative"
      >
        <div className="relative z-10 drop-shadow-[0_1.5rem_2rem_rgba(24,28,37,0.15)]">
          <img src={desktopImg} alt="VetHubCore on Desktop" className="w-full rounded-2xl select-none" draggable={false} />
        </div>
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-6 -left-8 w-[42%] z-20 drop-shadow-[0_1.5rem_2rem_rgba(24,28,37,0.18)]"
        >
          <img src={tabletImg} alt="VetHubCore on Tablet" className="w-full rounded-2xl select-none" draggable={false} />
        </motion.div>
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          className="absolute -bottom-10 -right-4 w-[22%] z-30 drop-shadow-[0_1.5rem_2rem_rgba(24,28,37,0.2)]"
        >
          <img src={mobileImg} alt="VetHubCore on Mobile" className="w-full rounded-2xl select-none" draggable={false} />
        </motion.div>
        <div className="h-20" />
      </motion.div>
    </div>
  </section>
);

// ── INTEGRATIONS STRIP ───────────────────────────────────────────────────────
const Integrations: React.FC = () => {
  const categories = [
    { label: 'Mobile money', icon: CreditCard },
    { label: 'Card payments', icon: CreditCard },
    { label: 'Accounting',   icon: BarChart3  },
    { label: 'Messaging',    icon: Bell       },
    { label: 'Lab systems',  icon: Stethoscope},
    { label: 'Web & email',  icon: Globe      },
  ];
  return (
    <section className="py-20 bg-white border-y border-[#ebecef]">
      <div className="max-w-[1280px] mx-auto px-6">
        <p className="text-center text-[12px] font-bold uppercase tracking-[0.2em] text-[#787d88] mb-10">
          Connects to the tools your clinic already uses
        </p>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-8 items-center">
          {categories.map((p, i) => (
            <div key={i} className="flex items-center justify-center gap-2 text-[#5c616d] hover:text-[#144E35] transition-colors">
              <p.icon size={20} />
              <span className="font-black text-base tracking-tight">{p.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

// ── CLINICS SHOWCASE ─────────────────────────────────────────────────────────
const Clinics: React.FC = () => {
  const clinicTypes = [
    { title: 'Small-animal clinics',    desc: 'Routine care, vaccinations, and wellness visits for cats and dogs.',     specialty: 'Small animals' },
    { title: 'Multi-site groups',       desc: 'Run several branches from one dashboard with shared records and billing.', specialty: 'Multi-branch'  },
    { title: 'Mobile & house-call vets', desc: 'Take your practice on the road with offline-friendly mobile tools.',      specialty: 'Mobile'        },
    { title: 'Surgical & specialist',   desc: 'Plan theatre lists, anaesthetics, and post-op care in one workflow.',     specialty: 'Surgery'       },
    { title: 'Equine & large animal',   desc: 'Field visits, herd records, and bulk medication tracking made simple.',    specialty: 'Large animals' },
    { title: 'Emergency & after-hours', desc: 'Fast triage, on-call rotas, and rapid invoicing for urgent care.',         specialty: 'Emergency'     },
  ];
  return (
    <section id="clinics" className="py-24 md:py-32 bg-white">
      <div className="max-w-[1280px] mx-auto px-6">
        <SectionHeading
          eyebrow="Built for every clinic"
          title={<>One platform, many practices.</>}
          sub="From a single-vet practice to a multi-branch group, VetHubCore adapts to how your team already works."
        />
        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {clinicTypes.map((c, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: EASE, delay: i * 0.05 }}
              whileHover={{ y: -4 }}
              className="bg-white rounded-[1.25rem] p-6 border border-[#ebecef] hover:shadow-[0_.5rem_1rem_.125rem_rgba(65,70,82,0.08)] transition-all duration-200 ease-[cubic-bezier(.65,0,.35,1)]"
            >
              <div className="flex items-start justify-between gap-3 mb-5">
                <div className="w-11 h-11 rounded-xl bg-[#1C7A5B]/10 text-[#1C7A5B] flex items-center justify-center shrink-0">
                  <Stethoscope size={20} />
                </div>
              </div>
              <h4 className="font-black text-[#144E35] text-[17px] tracking-tight">{c.title}</h4>
              <p className="text-[#5c616d] text-[13px] mt-2 leading-relaxed">{c.desc}</p>
              <div className="flex items-center justify-between pt-5 mt-5 border-t border-[#ebecef]">
                <span className="text-[10px] font-black uppercase tracking-[0.15em] text-[#1C7A5B] bg-[#1C7A5B]/10 px-2.5 py-1 rounded-full">{c.specialty}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

// ── SUPPLIERS SHOWCASE ───────────────────────────────────────────────────────
const Suppliers: React.FC<{ onSupplierSignup?: () => void }> = ({ onSupplierSignup }) => {
  const supplierCategories = [
    { category: 'Pharmaceuticals', desc: 'Source prescription medicines from approved manufacturers and distributors.' },
    { category: 'Consumables',     desc: 'Gloves, syringes, dressings &mdash; the everyday essentials, restocked on time.' },
    { category: 'Equipment',       desc: 'Imaging, anaesthesia, dental, and theatre equipment from trusted vendors.'    },
    { category: 'Vaccines',        desc: 'Cold-chain vaccines tracked from order to administration.'                    },
    { category: 'Lab reagents',    desc: 'In-house diagnostics, reagents, and consumables for your lab.'                },
    { category: 'Surgical tools',  desc: 'Instruments, suture, and surgical kit for routine and specialist procedures.' },
  ];
  return (
    <section id="suppliers" className="py-24 md:py-32 bg-[#f6f7f8]">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-14">
          <SectionHeading
            eyebrow="Marketplace"
            title={<>Powered by verified suppliers.</>}
            sub="Order medicines, equipment, and consumables from vetted partners &mdash; delivered to your clinic."
          />
          {onSupplierSignup && (
            <Pill onClick={onSupplierSignup} variant="dark">
              Join as supplier <ArrowRight size={15} />
            </Pill>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {supplierCategories.map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: EASE, delay: i * 0.05 }}
              whileHover={{ y: -4 }}
              className="bg-white rounded-[1.25rem] p-6 border border-[#ebecef] hover:shadow-[0_.5rem_1rem_.125rem_rgba(65,70,82,0.08)] transition-all duration-200 ease-[cubic-bezier(.65,0,.35,1)]"
            >
              <div className="flex items-start justify-between gap-3 mb-5">
                <div className="w-11 h-11 rounded-xl bg-[#144E35]/5 text-[#144E35] flex items-center justify-center shrink-0">
                  <Truck size={20} />
                </div>
                <div className="flex items-center gap-1 text-[#00bb86] text-[10px] font-bold">
                  <BadgeCheck size={14} />
                  <span>Verified</span>
                </div>
              </div>
              <h4 className="font-black text-[#144E35] text-[17px] tracking-tight">{s.category}</h4>
              <p className="text-[#5c616d] text-[13px] mt-2 leading-relaxed">{s.desc}</p>
              <div className="flex items-center justify-between pt-5 mt-5 border-t border-[#ebecef]">
                <span className="text-[10px] font-black uppercase tracking-[0.15em] text-[#1C7A5B] bg-[#1C7A5B]/10 px-2.5 py-1 rounded-full">Marketplace</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

// ── COMMUNITY HINT ───────────────────────────────────────────────────────────
// Stand-in for the Clinics + Suppliers showcase sections until real data is
// available. Warm, generic copy — no counts, no logos, no names.
const CommunityHint: React.FC = () => (
  <section className="py-24 md:py-32 bg-[#f6f7f8]">
    <div className="max-w-[1100px] mx-auto px-6 text-center">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease: EASE }}
      >
        <Eyebrow>A growing community</Eyebrow>
        <h2 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-[#144E35] leading-[1.05]">
          So many clinics. So many suppliers.<br />
          <span className="text-[#5c616d]">All in one place.</span>
        </h2>
        <p className="mt-6 text-[#5c616d] text-lg leading-relaxed max-w-2xl mx-auto">
          Veterinary teams and the suppliers who serve them are quietly making
          VetHubCore part of how they work every day. Come join them.
        </p>
        <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
          {[
            { label: 'Clinics',   sub: 'Joining every week' },
            { label: 'Suppliers', sub: 'Onboarding now'     },
            { label: 'Branches',  sub: 'Connected daily'    },
            { label: 'Visits',    sub: 'Managed end-to-end' },
          ].map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, ease: EASE, delay: i * 0.06 }}
              className="bg-white rounded-2xl border border-[#ebecef] py-7 px-5"
            >
              <p className="text-2xl md:text-3xl font-black text-[#144E35] tracking-tight">Many</p>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#1C7A5B] mt-2">{s.label}</p>
              <p className="text-[12px] text-[#787d88] mt-1">{s.sub}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  </section>
);

// ── TESTIMONIALS ─────────────────────────────────────────────────────────────
const Testimonials: React.FC = () => {
  const quotes = [
    {
      quote: 'A practice management system that gets out of the way and lets your team focus on the animals in front of them.',
      role:  'Designed for lead veterinarians',
    },
    {
      quote: 'Inventory, batches, and reorder points handled in the background so you stop running out of vaccines and consumables.',
      role:  'Built for clinic operations',
    },
    {
      quote: 'Open a new branch, add staff, migrate clients \u2014 without rebuilding your workflow from scratch.',
      role:  'Made for growing multi-site groups',
    },
    {
      quote: 'Every visit closes with the next follow-up already scheduled \u2014 clients actually come back.',
      role:  'Loved by front-desk teams',
    },
    {
      quote: 'Lab requests, imaging, and surgery notes live on the visit \u2014 one bill at the end, nothing lost between departments.',
      role:  'For multi-service practices',
    },
    {
      quote: 'Purchase orders arrive clean and stock moves the day it lands \u2014 one marketplace for every clinic we serve.',
      role:  'For veterinary suppliers',
    },
    {
      quote: 'I book visits, read my pets\u2019 records, and pay the bill from my phone \u2014 and the clinic messages me right back.',
      role:  'From pet owners on the portal',
    },
    {
      quote: 'Clinics find me for the work I actually do \u2014 relief shifts and referrals land in one place.',
      role:  'For freelance vets & groomers',
    },
    {
      quote: 'Partner clinics see only the record we share with them \u2014 referrals without handing over the whole patient file.',
      role:  'Designed for referral networks',
    },
  ];
  // Gallery carousel: the active quote sits centred with the previous/next
  // cards peeking at the edges (real cards, faded — no skeleton scaffolding);
  // auto-advances every 7s, pauses on hover, dots + peeked cards navigate.
  // The track renders THREE copies of the quotes and, after sliding past a
  // set's edge, snaps back one full set with the transition disabled — an
  // endless loop with no empty edges and no visible rewind.
  const len = quotes.length;
  const EXT = [...quotes, ...quotes, ...quotes];
  const [pos, setPos] = useState(len); // start in the middle copy
  const [instant, setInstant] = useState(false);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setPos(p => p + 1), 7000);
    return () => clearInterval(t);
  }, [paused]);
  useEffect(() => {
    if (pos >= len && pos < 2 * len) return;
    // Just after the 700ms slide finishes, snap back into the middle copy.
    const t = setTimeout(() => {
      setInstant(true);
      setPos(p => (p >= 2 * len ? p - len : p + len));
      requestAnimationFrame(() => requestAnimationFrame(() => setInstant(false)));
    }, 720);
    return () => clearTimeout(t);
  }, [pos, len]);
  const active = ((pos % len) + len) % len;
  const SLIDE = 64; // % of the container each slide occupies — leaves ~18% peek per side
  return (
    <section id="testimonials" className="scroll-mt-24 md:scroll-mt-28 py-24 md:py-32 bg-white">
      <div className="max-w-[1280px] mx-auto px-6">
        <SectionHeading
          eyebrow="Customers"
          title={<>Quiet confidence, from clinics,<br />suppliers, pet owners & freelancers.</>}
        />
        <div className="mt-14 overflow-hidden" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div
            className={`flex items-stretch ${instant ? '' : 'transition-transform duration-700'}`}
            style={{ transform: `translateX(calc(50% - ${(pos + 0.5) * SLIDE}%))`, transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
          >
            {EXT.map((q, i) => {
              const isActive = i === pos;
              return (
                <div key={i} className="shrink-0 px-3" style={{ width: `${SLIDE}%` }}>
                  <figure
                    onClick={() => !isActive && setPos(i)}
                    className={`h-full bg-[#f6f7f8] rounded-[1.25rem] p-8 flex flex-col transition-all duration-700 ${isActive ? 'opacity-100 scale-100' : 'opacity-40 scale-[0.93] cursor-pointer hover:opacity-70'}`}
                  >
                    <div className="flex items-center gap-0.5 text-amber-400 mb-5">
                      {[1,2,3,4,5].map(st => <Star key={st} size={14} fill="currentColor" />)}
                    </div>
                    <blockquote className="text-[#144E35] text-[17px] leading-relaxed font-medium flex-1">
                      &ldquo;{q.quote}&rdquo;
                    </blockquote>
                    <figcaption className="mt-6 pt-6 border-t border-[#ebecef]">
                      <p className="font-black text-[#144E35] text-[13px] tracking-tight">{q.role}</p>
                    </figcaption>
                  </figure>
                </div>
              );
            })}
          </div>
          <div className="mt-8 flex items-center justify-center gap-2">
            {quotes.map((_, i) => (
              <button key={i} onClick={() => setPos(len + i)} aria-label={`Testimonial ${i + 1}`}
                className={`h-2 rounded-full transition-all duration-500 ${i === active ? 'w-6 bg-[#144E35]' : 'w-2 bg-[#d6d9de] hover:bg-[#144E35]/40'}`} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

// ── STEPS / HOW IT WORKS ─────────────────────────────────────────────────────
const Steps: React.FC<{ onRegister: () => void }> = ({ onRegister }) => {
  const steps = [
    { n: '01', title: 'Create your clinic', desc: 'Sign up in minutes. Add your branches, staff, and services.' },
    { n: '02', title: 'Import your data',   desc: 'Bring in clients, patients, and inventory from spreadsheets or your old system.' },
    { n: '03', title: 'Go live',            desc: 'Start booking, invoicing, and treating — from day one.' },
    { n: '04', title: 'Scale with confidence', desc: 'Open new branches, add suppliers, grow without rebuilding.' },
  ];
  return (
    <section className="relative py-24 md:py-32 bg-[#144E35] text-white overflow-hidden">
      {/* Warm parallax pet photo under a green wash + amber glow */}
      <ParallaxSectionBg src={WARM_PLATFORMS_BG} tone="dark" />
      <div className="relative z-10 max-w-[1280px] mx-auto px-6">
        <div className="max-w-3xl">
          <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-[#1C7A5B] mb-4">Getting started</span>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.05]">
            Four steps from<br /><span className="text-white/60">spreadsheet to scaled.</span>
          </h2>
        </div>
        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: EASE, delay: i * 0.08 }}
              className="relative p-6 rounded-[1.25rem] bg-white/5 border border-white/10 hover:border-white/25 transition-colors"
            >
              <div className="text-[11px] font-black tracking-[0.2em] text-[#1C7A5B]">{s.n}</div>
              <h4 className="mt-5 text-xl font-black tracking-tight">{s.title}</h4>
              <p className="mt-2 text-white/60 text-[14px] leading-relaxed">{s.desc}</p>
              {s.n === '02' && (
                <button
                  onClick={() => downloadTemplate(CLIENT_SCHEMA)}
                  className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-bold text-[#1C7A5B] hover:text-white transition-colors"
                >
                  <Download size={13} />
                  Download sample template
                </button>
              )}
            </motion.div>
          ))}
        </div>
        <div className="mt-12">
          <Pill onClick={onRegister} variant="primary">
            Start your clinic on VetHubCore <ArrowRight size={16} />
          </Pill>
        </div>
      </div>
    </section>
  );
};

// ── FAQ ──────────────────────────────────────────────────────────────────────
const FAQ: React.FC = () => {
  const faqs = [
    { q: 'How long does onboarding take?', a: 'Fast. Verification usually takes minutes — at most a day. At signup you upload your ID, business licence, veterinary practice licence and a selfie; once those are approved your clinic is fully live.' },
    { q: 'Can VetHubCore handle multiple branches?', a: 'Yes. Manage any number of branches from one dashboard with per-branch staff, inventory, pricing, and reports.' },
    { q: 'Which payment methods do you support?', a: 'M-Pesa, card payments via Stripe, direct bank transfers, and cash — all reconciled in one ledger per branch.' },
    { q: 'Do pet owners get their own portal?', a: 'Yes. Clients can view pet records, book appointments, message your team, and pay invoices from web or mobile.' },
    { q: 'How does pricing work?', a: 'Plans are billed monthly, quarterly, half-yearly, or yearly, with pricing that stays favourable for practices of every size — and a 14-day free trial. See full details on our pricing page.' },
    { q: 'Is my clinic’s data secure?', a: 'All data is encrypted in transit and at rest. Role-based permissions and audit logs come standard.' },
  ];
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="scroll-mt-24 md:scroll-mt-28 py-24 md:py-32 bg-white">
      <div className="max-w-[960px] mx-auto px-6">
        <SectionHeading eyebrow="FAQ" title={<>Straight answers.</>} />
        <div className="mt-12 divide-y divide-[#ebecef] border-t border-b border-[#ebecef]">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <button
                key={i}
                onClick={() => setOpen(isOpen ? null : i)}
                className="w-full text-left py-6 flex gap-6 items-start transition-colors hover:text-[#1C7A5B]"
              >
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-4">
                    <h4 className="text-[17px] md:text-[19px] font-black text-[#144E35] tracking-tight">{f.q}</h4>
                    <span className="shrink-0 w-9 h-9 rounded-full bg-[#f6f7f8] flex items-center justify-center">
                      {isOpen ? <Minus size={16} className="text-[#144E35]" /> : <Plus size={16} className="text-[#144E35]" />}
                    </span>
                  </div>
                  {isOpen && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, ease: EASE }}
                      className="mt-3 text-[#5c616d] text-[15px] leading-relaxed max-w-2xl"
                    >
                      {f.a}
                    </motion.p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

// ── FOOTER CTA ───────────────────────────────────────────────────────────────
const FooterCTA: React.FC<{ onRegister: () => void; onDemo: () => void; onPricing: () => void }> = ({
  onRegister, onDemo, onPricing,
}) => (
  <section className="relative bg-[#144E35] text-white py-28 md:py-36 overflow-hidden">
    {/* Warm welcoming parallax photo — the signup moment */}
    <ParallaxSectionBg src={WARM_WELCOME_BG} tone="dark" />
    <div className="relative z-10 max-w-[1280px] mx-auto px-6 text-center">
      <motion.h2
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, ease: EASE }}
        className="text-5xl md:text-7xl lg:text-[104px] font-black tracking-tight leading-[0.95]"
      >
        Run your clinic,<br />
        <span className="text-white/40">beautifully.</span>
      </motion.h2>
      <p className="mt-8 text-white/60 text-lg md:text-xl max-w-xl mx-auto">
        Create a free VetHubCore account or try the demo clinic. No card required.
      </p>
      <div className="mt-10 flex flex-col sm:flex-row gap-3 items-center justify-center">
        <Pill onClick={onRegister} variant="primary">
          Create free account <ArrowRight size={16} />
        </Pill>
        <Pill onClick={onDemo} variant="secondary">
          Try demo clinic
        </Pill>
        <button onClick={onPricing} className="text-[13px] font-bold text-white/70 hover:text-white inline-flex items-center gap-1.5 ml-2">
          View pricing <ArrowRight size={14} />
        </button>
      </div>
    </div>
  </section>
);

// ── FOOTER ───────────────────────────────────────────────────────────────────
// Each footer link resolves to a real destination: an on-page anchor, one of
// the pre-auth callbacks (pricing / supplier signup / contact), a legal page,
// or a mailto. No dead `href="#"` links.
type FooterLink = { label: string; href?: string; onClick?: () => void };

const Footer: React.FC<{
  onPricing: () => void;
  onSupplierSignup?: () => void;
  onContact?: () => void;
  onLegal?: (kind: 'terms' | 'privacy' | 'security') => void;
}> = ({ onPricing, onSupplierSignup, onContact, onLegal }) => {
  const columns: { title: string; links: FooterLink[] }[] = [
    {
      title: 'Platform',
      links: [
        { label: 'Visits', href: '#modules' },
        { label: 'Inventory', href: '#modules' },
        { label: 'Records', href: '#modules' },
        { label: 'Billing', href: '#modules' },
        { label: 'Analytics', href: '#modules' },
      ],
    },
    {
      title: 'Marketplace',
      links: [
        { label: 'Clinics', href: '#partners' },
        { label: 'Suppliers', href: '#modules' },
        { label: 'Become a supplier', onClick: onSupplierSignup },
        { label: 'Pricing', onClick: onPricing },
      ],
    },
    {
      title: 'Company',
      links: [
        { label: 'About', href: '#modules' },
        { label: 'Careers', href: 'mailto:vethubcore@gmail.com?subject=Careers%20at%20VetHubCore' },
        { label: 'Contact', onClick: onContact },
        { label: 'Privacy', onClick: onLegal ? () => onLegal('privacy') : undefined },
        { label: 'Terms', onClick: onLegal ? () => onLegal('terms') : undefined },
      ],
    },
  ];

  const renderLink = (l: FooterLink, cls: string) => {
    if (l.onClick) return <button onClick={l.onClick} className={`text-left ${cls}`}>{l.label}</button>;
    return <a href={l.href || '#'} className={cls}>{l.label}</a>;
  };

  return (
    <footer className="bg-[#0d2a27] text-white/60 pt-20 pb-10">
      <div className="max-w-[1280px] mx-auto px-6 grid grid-cols-2 md:grid-cols-5 gap-8">
        <div className="col-span-2">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 rounded-lg bg-[#1C7A5B] flex items-center justify-center p-1.5"><img src="/vethubcore-mark-white.svg" alt="VetHubCore" className="w-full h-full object-contain" /></div>
            <span className="font-black text-white text-[17px] tracking-tight">VetHub<span className="text-[#F2A41C]">Core</span></span>
          </div>
          <p className="text-[14px] leading-relaxed max-w-sm">
            The operating system for modern veterinary practices. Built for clinics, multi-site groups, and the suppliers who serve them.
          </p>
        </div>

        {columns.map((col, i) => (
          <div key={i}>
            <h5 className="text-white font-black text-[13px] uppercase tracking-[0.15em] mb-4">{col.title}</h5>
            <ul className="space-y-3">
              {col.links.map(l => (
                <li key={l.label}>{renderLink(l, 'text-[14px] hover:text-white transition-colors')}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="max-w-[1280px] mx-auto px-6 mt-16 pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-[13px]">© {new Date().getFullYear()} VetHubCore Enterprise. All rights reserved.</p>
        <div className="flex gap-6 text-[13px]">
          {renderLink({ label: 'Privacy', onClick: onLegal ? () => onLegal('privacy') : undefined }, 'hover:text-white transition-colors')}
          {renderLink({ label: 'Terms', onClick: onLegal ? () => onLegal('terms') : undefined }, 'hover:text-white transition-colors')}
          {renderLink({ label: 'Security', onClick: onLegal ? () => onLegal('security') : undefined }, 'hover:text-white transition-colors')}
        </div>
      </div>
    </footer>
  );
};

// ── Partners (admin-tiered clinics) ──────────────────────────────────────────
const Partners: React.FC = () => {
  const [clinics, setClinics] = useState<FeaturedClinic[]>([]);
  useEffect(() => {
    partnerTypeAPI.featuredClinics(12)
      .then((r) => { if (r.success && r.data?.clinics) setClinics(r.data.clinics); })
      .catch(() => {});
  }, []);
  // Render nothing until at least one tiered, verified clinic exists.
  if (clinics.length === 0) return null;
  return (
    <section id="partners" className="py-24 md:py-32 bg-[#f6f7f8]">
      <div className="max-w-[1280px] mx-auto px-6">
        <SectionHeading
          eyebrow="Partners"
          title={<>Trusted clinics on VetHubCore.</>}
          sub="Featured veterinary practices running their whole day-to-day on VetHubCore."
        />
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {clinics.map((c) => {
            // Per-clinic branding: the card carries a soft gradient of the
            // clinic's own colours; the logo tile uses the primary colour and
            // renders the real logo (uploaded logos are data: URLs, not http).
            const p1 = c.primaryColor || '#144E35';
            const p2 = c.secondaryColor || '#1C7A5B';
            const isImg = !!c.logo && (/^(https?:|data:)/i.test(c.logo));
            return (
            <div key={c.id} className="rounded-2xl border p-5 flex items-center gap-4 hover:shadow-lg transition-shadow"
              style={{ background: `linear-gradient(135deg, ${p1}1f 0%, #ffffff 45%, ${p2}24 100%)`, borderColor: `${p1}33` }}>
              <div className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl overflow-hidden shrink-0" style={{ background: `linear-gradient(135deg, ${p1}, ${p2})` }}>
                {isImg
                  ? <img src={c.logo!} alt={`${c.name} logo`} className="w-full h-full object-cover" />
                  : <span>{c.logo || '🐾'}</span>}
              </div>
              <div className="min-w-0 flex-1">
                {/* Tier stays the RANKING key only — no badge on the public card. */}
                <h3 className="font-black text-[#144E35] truncate">{c.name}</h3>
                {c.slogan && <p className="text-[13px] text-[#5c616d] truncate">{c.slogan}</p>}
                <p className="text-[12px] text-[#9aa0ac] mt-0.5">
                  {[c.city, c.rating > 0 ? `★ ${c.rating.toFixed(1)}` : null].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

// ── PAGE ─────────────────────────────────────────────────────────────────────
export default function LandingPage({ onLogin, onRegister, onDemo, onPricing, onSupplierSignup, onContact, onLegal }: LandingPageProps) {
  /**
   * Honour a `/#faq` deep link once the page has actually rendered.
   *
   * ⚠️ The browser resolves the hash before React has painted these sections,
   * finds nothing, and never looks again — so a shared link landed at the top.
   * Retry briefly rather than once: the hero image and the section animations
   * settle over the first frames.
   */
  useEffect(() => {
    const id = window.location.hash.replace('#', '');
    if (!id) return;
    let tries = 0;
    const tick = () => {
      if (scrollToSection(id) || tries++ > 20) return;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#144E35] antialiased">
      <Nav onLogin={onLogin} onRegister={onRegister} onPricing={onPricing} />
      <Hero onDemo={onDemo} />
      {/* "Run with confidence" (24/7, always-on) hidden on John's ask, 2026-11-12. */}
      {/* <TrustConfidence /> */}
      <Modules />
      <Platforms />
      {/* Hidden 2026-11-28 (user): the "Connects to the tools your clinic already uses" strip. */}
      {/* <Integrations /> */}
      {/* Real-data Clinics + Suppliers showcases hidden until we have data.
          Re-enable by uncommenting these and restoring the #clinics /
          #suppliers nav links above. The component definitions are kept
          intact further up in this file. */}
      {/* <Clinics /> */}
      {/* <Suppliers onSupplierSignup={onSupplierSignup} /> */}
      <Partners />
      <CommunityHint />
      <Testimonials />
      <Steps onRegister={onRegister} />
      <FAQ />
      <FooterCTA onRegister={onRegister} onDemo={onDemo} onPricing={onPricing} />
      <Footer onPricing={onPricing} onSupplierSignup={onSupplierSignup} onContact={onContact} onLegal={onLegal} />
    </div>
  );
}
