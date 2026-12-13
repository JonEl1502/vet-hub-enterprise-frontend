import { useThemeMode, type ThemeMode } from '../../../hooks/useThemeMode';
import React, { useRef, useEffect, useMemo, useState } from 'react';
import {
  Home, Users, Tag, Calendar, Hash, Bookmark, PenLine, User as UserIcon,
  ArrowLeft, Bell, Search, Heart, Menu,
} from 'lucide-react';
import { communityAPI, CommunityPost } from '../../../services';
import { useAuth } from '../../../contexts/AuthContext';
import { usePlanAccess } from '../../../contexts/PlanAccessContext';
import CommunityWordmark from './CommunityWordmark';
import CommunityFeed from './CommunityFeed';
import PostDetail from './PostDetail';
import AuthorProfile, { ProfileSubject } from './AuthorProfile';
import MarketplaceRail, { Listing } from './MarketplaceRail';
import ListingView from './ListingView';
import DiscoverRail from './DiscoverRail';
import { CommunityAccessGateProvider } from './CommunityAccessGate';

/**
 * Community, as its own destination (297).
 *
 * ── Why it has its own chrome ─────────────────────────────────────────────
 * Community is a different mode of attention from running a clinic. Framing a
 * social feed with "Appointments · Inventory · Billing" keeps the reader at
 * work while they read it. So this renders OUTSIDE the clinic shell: its own
 * header, its own wordmark, its own nav, a warmer ground, more air.
 *
 * ⚠️ IT IS NOT A SEPARATE APP. Same bundle, same token, same session — the
 * router simply swaps the shell. "Back to work" is then instant with no reload
 * and no re-auth, and returns to the exact screen the user left. A genuinely
 * separate deployment would buy nothing here and cost shared auth, a second
 * deploy and a second bundle.
 *
 * ── The rail does not move ────────────────────────────────────────────────
 * ONE fixed rail, same width and position in both worlds. Only its TOP section
 * swaps: Community's own nav here, the clinic's nav underneath it always, so
 * the rest of the app stays one click away from inside the community.
 */

interface Props {
  /** Leaves Community for the clinic app, at the view the user came from. */
  onBackToWork: () => void;
  /** Opened in its own tab — no 'Back to work' button (2026-11-23). */
  hideBack?: boolean;
  /** Jumps straight to a work view from the "Your clinic" section. */
  onGoToWorkView: (view: string) => void;
  /** Billing page id differs per audience, so the router supplies it (288). */
  onGoToBilling: () => void;
  /** Carries a deal's products into a pre-filled purchase order. */
  onOrder?: (post: CommunityPost, items: CommunityPost['items']) => void;
  /** Shown on the exit so a reader can see what is piling up while they browse. */
  waitingCount?: number;
  /** Named on the exit so a shared machine shows which account it returns to. */
  workspaceName?: string;
  /** Rows for the "Your clinic" section — App owns the permission logic. */
  workLinks?: Array<{ id: string; label: string; badge?: number }>;
}

type Screen =
  | { name: 'FEED' }
  | { name: 'POST'; post: CommunityPost }
  | { name: 'PROFILE'; subject: ProfileSubject }
  | { name: 'LISTING'; listing: Listing };

const NAV: Array<{ key: string; label: string; icon: any }> = [
  { key: 'all', label: 'Home', icon: Home },
  { key: 'following', label: 'Following', icon: Users },
  { key: 'DEAL', label: 'Deals', icon: Tag },
  { key: 'MEET', label: 'Meet-ups', icon: Calendar },
  /** Free to post and free to browse for everyone — see CommunityFeed's `modes`. */
  { key: 'ADOPTION', label: 'Adoption', icon: Heart },
];

const YOURS: Array<{ key: string; label: string; icon: any }> = [
  { key: 'saved', label: 'Saved', icon: Bookmark },
  { key: 'mine', label: 'My posts', icon: PenLine },
  { key: 'profile', label: 'Profile', icon: UserIcon },
];

const CommunityApp: React.FC<Props> = ({
  onBackToWork, onGoToWorkView, onGoToBilling, onOrder, hideBack,
  waitingCount, workspaceName, workLinks = [],
}) => {
  const { user } = useAuth();
  const { access, loading } = usePlanAccess();
  const [view, setView] = useState('all');
  const [screen, setScreen] = useState<Screen>({ name: 'FEED' });
  const [reach, setReach] = useState<{ helpfulTotal: number; followers: number; postCount: number } | null>(null);

  const role = String(user?.role || '');
  const isPractitioner = role === 'FREELANCER';
  const isClient = role === 'CLIENT';
  const userId = (user as any)?.id ? String((user as any).id) : undefined;

  /**
   * May this account ORIGINATE a post?
   *
   * ⚠️ The SERVER is the authority — the controller refuses without the add-on
   * regardless of what this says, and checks a different entitlement per author
   * kind. This only decides whether to show the composer or the offer, so it
   * fails OPEN: an account whose plan we cannot read is not nagged.
   *
   * `canPost` is the BUSINESS composer (articles, deals, meet-ups under a
   * clinic's or supplier's name). A CLIENT does not have it, but is NOT shut
   * out: they get their own, smaller composer — a plain post or an adoption
   * listing, free — via `isClient` in CommunityFeed. A PRACTITIONER needs
   * nothing — organising a meet-up is not advertising.
   */
  const canPost = !isClient && (
    !access
    || isPractitioner
    || access.featureKeys?.includes('*')
    || access.featureKeys?.includes('community:participate')
    || (((access as any).addOns ?? []) as Array<{ name: string }>).some(a => /community/i.test(a.name))
  );

  /**
   * May this account BROWSE Community at all, past a short preview (2026-09-18)?
   *
   * Deliberately NOT the same check as `canPost` above — a CLIENT can never
   * post (they reply, never broadcast) but very much CAN have real Community
   * Access via their portal plan's tick, so `canPost`'s `!isClient` gate would
   * wrongly time-limit a paying client. Practitioners stay exempt here too,
   * same "needs nothing" reasoning as posting.
   *
   * Reading used to be free to everyone, no time limit — deliberate, see
   * `sidebar/menus.ts` ("COMMUNITY IS FOR EVERYONE"), so the page itself
   * could explain what buying Community Access unlocks. That reasoning
   * predates Community Access having a real price (KES 300/mo, set
   * 2026-09-18); John's call now that it does: still let anyone look, but
   * only for 15 seconds before returning them to work, rather than fully
   * free forever or an outright block.
   */
  // A CLIENT is in the room by right (they read, reply, react and post), so they
  // are never put on the preview timer — that was cutting pet owners and
  // farmers out of Community after 15 seconds.
  const hasCommunityAccess = isPractitioner
    || isClient
    || !!access?.featureKeys?.includes('*')
    || !!access?.featureKeys?.includes('view:community')
    || !!access?.featureKeys?.includes('community:participate')
    || (((access as any)?.addOns ?? []) as Array<{ name: string }>).some(a => /community/i.test(a.name));

  // Fails OPEN while access is still loading/unreadable — same as canPost —
  // so a slow plan fetch can never look like a preview timer to a real
  // subscriber. Only counts down once we are SURE there is no access.
  //
  // ⚠️ ADOPTION IS EXEMPT (307) — free to browse and post forever, so the
  // countdown must not evict someone sitting on that tab, or the "free"
  // promise is only true for 15 seconds. It still runs on every other tab,
  // where access is genuinely paywalled.
  const [previewSecondsLeft, setPreviewSecondsLeft] = useState<number | null>(null);
  useEffect(() => {
    if (loading || access === null || hasCommunityAccess || view === 'ADOPTION') { setPreviewSecondsLeft(null); return; }
    setPreviewSecondsLeft(15);
    const id = window.setInterval(() => {
      setPreviewSecondsLeft((s) => (s === null ? null : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [loading, access, hasCommunityAccess, view]);
  useEffect(() => {
    if (previewSecondsLeft === 0) onBackToWork();
  }, [previewSecondsLeft, onBackToWork]);

  const mySubject: ProfileSubject = useMemo(() => ({ userId: userId ?? null }), [userId]);

  useEffect(() => {
    let live = true;
    if (!userId) return;
    communityAPI.profile({ userId })
      .then(r => { if (live && r.data?.profile) {
        const p = r.data.profile;
        setReach({ helpfulTotal: p.helpfulTotal, followers: p.followers, postCount: p.postCount });
      } })
      .catch(() => undefined);
    return () => { live = false; };
  }, [userId]);

  // The feed column is the one that scrolls to the top when the side menu is used.
  const feedRef = useRef<HTMLElement | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const { mode: themeMode, setMode: setThemeMode } = useThemeMode();
  const toTop = () => {
    feedRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('community-scroll')?.scrollTo({ top: 0, behavior: 'smooth' });
  };
  // A new menu item, a post opened, a tag picked: start at the top of what loads.
  useEffect(() => { toTop(); }, [view, screen.name]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const go = (v: string) => {
    setDrawerOpen(false);
    toTop();
    if (v === 'profile') { setScreen({ name: 'PROFILE', subject: mySubject }); return; }
    setView(v === 'mine' ? 'mine' : v);
    setScreen({ name: 'FEED' });
  };

  const openAuthor = (p: CommunityPost) => setScreen({
    name: 'PROFILE',
    subject: { clinicId: p.authorClinicId, supplierId: p.authorSupplierId, userId: p.authorUserId },
  });

  const railLink = (active: boolean) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12.5px] font-bold transition-colors ${
      active
        ? 'bg-seafoam/10 text-seafoam'
        : 'text-slate-500 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800/60 hover:text-pine dark:hover:text-zinc-100'
    }`;

  const onFeed = screen.name === 'FEED';

  return (
    <CommunityAccessGateProvider hasAccess={hasCommunityAccess} onGetAccess={onGoToBilling}>
    {/* A warmer ground than the clinic app, on purpose: you should be able to
       feel which room you are in before reading a word. */}
    <div className="h-[100dvh] overflow-hidden bg-[#F4F1EA] dark:bg-[#12100C] text-slate-900 dark:text-zinc-100">

      {/* Preview countdown (2026-09-18) — floats over content rather than
          taking a row in the fixed rail's own layout, since it only exists
          for 15 seconds. Names the reason AND the way out, so the redirect
          at zero reads as "your preview ended", not an unexplained bounce. */}
      {previewSecondsLeft !== null && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-full bg-amber-500 text-amber-950 shadow-lg shadow-amber-900/20 text-[12px] font-bold">
          <span>Previewing Community — back to work in {previewSecondsLeft}s</span>
          <button
            onClick={onGoToBilling}
            className="px-3 py-1 rounded-full bg-amber-950 text-amber-50 text-[10px] font-black uppercase tracking-widest hover:bg-amber-900 transition-colors"
          >
            Get Community Access
          </button>
        </div>
      )}

      {/* ══ ONE FIXED RAIL — never scrolls away, never moves between worlds ══ */}
      {/* Phones: a slide-in menu (hamburger or the bottom bar); a fixed rail from md up. */}
      {drawerOpen && <div className="md:hidden fixed inset-0 z-[55] bg-black/40" onClick={() => setDrawerOpen(false)} aria-hidden="true" />}
      <aside className={`flex fixed left-0 top-0 bottom-0 w-[262px] md:w-[214px] z-[60] md:z-40 transition-transform duration-200 ${drawerOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 flex-col gap-0.5 overflow-y-auto border-r border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#1A1814] px-3 py-4`}>
        {/* ⚠️ THE WORDMARK IS THE LOGO — no separate tile beside it. The mark
            already carries its own symbol in the C and the o, and a paw tile
            next to two letters full of paws says the same thing twice.

            currentColor on the text means one component serves the white rail
            and the near-black one; the amber is literal, being the brand
            colour in both. */}
        {/* ⚠️ LITERAL #12312A, NOT `text-pine`. `pine` resolves through
            --secondary-rgb, which PER-CLINIC THEMING OVERRIDES AT RUNTIME — a
            clinic on a purple theme was rendering the Community logo in its
            own purple. Community is a platform brand, not the tenant's, and
            a logo that changes colour per customer is not a logo. Matches the
            committed SVGs in public/ exactly. */}
        {!hideBack && <button
          onClick={() => { setDrawerOpen(false); onBackToWork(); }}
          className="mb-2 flex items-center gap-2.5 rounded-xl bg-[#12312A] text-white px-3 py-2.5 text-[12.5px] font-bold"
        >
          <ArrowLeft size={16} className="shrink-0" /> Back to work{!!waitingCount && <span className="ml-auto shrink-0 rounded-full bg-amber px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#3A2A05]">{waitingCount}</span>}
        </button>}
        <div className="px-1.5 pt-1 pb-5">
          <CommunityWordmark className="w-full max-w-[148px] h-auto text-[#12312A] dark:text-zinc-100" />
        </div>

        <p className="px-3 pt-1 pb-1.5 text-[9px] font-display font-extrabold uppercase tracking-[0.14em] text-slate-400">Community</p>
        {NAV.map(n => (
          <button key={n.key} onClick={() => go(n.key)} className={railLink(onFeed && view === n.key)}>
            <n.icon size={16} className="opacity-85 shrink-0" /> {n.label}
          </button>
        ))}
        <button onClick={() => go('all')} className={railLink(view.startsWith('tag:'))}>
          <Hash size={16} className="opacity-85 shrink-0" /> Topics
        </button>

        <p className="px-3 pt-4 pb-1.5 text-[9px] font-display font-extrabold uppercase tracking-[0.14em] text-slate-400">Yours</p>
        {YOURS.map(n => (
          <button
            key={n.key}
            onClick={() => go(n.key)}
            className={railLink(n.key === 'profile' ? screen.name === 'PROFILE' : onFeed && view === n.key)}
          >
            <n.icon size={16} className="opacity-85 shrink-0" /> {n.label}
          </button>
        ))}

        <div className="mx-0.5 mt-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/60 p-2.5">
          <p className="flex items-center gap-1.5 text-[9px] font-display font-extrabold uppercase tracking-widest text-seafoam">
            <i className="w-1.5 h-1.5 rounded-full bg-seafoam" />
            {canPost ? 'Community Access · active' : isClient ? 'Posting & replying · free' : 'Reading & replying · free'}
          </p>
          <p className="mt-1.5 text-[10.5px] font-semibold text-slate-400 leading-relaxed">
            {canPost
              ? 'Reading and replying are free for everyone; this is what lets you publish.'
              : isClient
              ? 'Post, reply, follow and save — all free. Deals and meet-ups are for clinics and suppliers.'
              : 'Reply to anyone for free, and post a pet for adoption any time — that one is always free. This is what adds articles, deals and meet-ups.'}
          </p>
          {!canPost && !isClient && (
            <button onClick={onGoToBilling} className="mt-2 w-full rounded-lg bg-gradient-to-r from-pine to-seafoam py-1.5 text-[8.5px] font-display font-extrabold uppercase tracking-widest text-white">
              Get access
            </button>
          )}
        </div>

        {/* ⚠️ The clinic's nav stays here, always. Community is a room in the
            same building, not a different address — the rest of the app has to
            be one click away from inside it. */}
        {workLinks.length > 0 && (
          <>
            <p className="px-3 pt-4 pb-1.5 text-[9px] font-display font-extrabold uppercase tracking-[0.14em] text-slate-400">
              {workspaceName ? 'Your workspace' : 'Your clinic'}
            </p>
            {workLinks.map(w => (
              <button key={w.id} onClick={() => { setDrawerOpen(false); onGoToWorkView(w.id); }} className={railLink(false)}>
                <span className="truncate">{w.label}</span>
                {!!w.badge && (
                  <span className="ml-auto rounded-full bg-amber px-1.5 text-[8.5px] font-display font-extrabold text-[#3A2A05]">{w.badge}</span>
                )}
              </button>
            ))}
          </>
        )}
      </aside>

      <div className="md:ml-[214px] min-w-0 h-[100dvh] flex flex-col overflow-hidden">
        {/* ══ Community's own header ══ */}
        <header className="shrink-0 z-30 flex h-[60px] items-center gap-3 border-b border-slate-200 dark:border-zinc-800 bg-[#F4F1EA]/90 dark:bg-[#12100C]/90 px-4 sm:px-5 backdrop-blur">
          <div className="hidden lg:flex flex-1 max-w-sm items-center gap-2 rounded-full border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#1A1814] px-3.5 py-2 text-[12.5px] font-semibold text-slate-400">
            <Search size={14} /> Search posts, people, topics
          </div>
          {/* The rail (and its wordmark) is desktop-only, so on a phone the logo lives here. */}
          <button onClick={() => setDrawerOpen(true)} aria-label="Menu" className="md:hidden grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-900">
            <Menu size={20} />
          </button>
          <div className="md:hidden shrink-0">
            <CommunityWordmark className="w-[104px] h-auto text-[#12312A] dark:text-zinc-100" />
          </div>
          <span className="flex-1" />

          <button className="relative grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-white dark:hover:bg-zinc-900">
            <Bell size={17} />
            <span className="absolute right-1.5 top-1.5 h-[7px] w-[7px] rounded-full border-2 border-[#F4F1EA] dark:border-[#12100C] bg-amber" />
          </button>

          {/* Who you are posting AS. The clinic shell carries this and its
              absence here made Community read like a different login. */}
          <div className="relative">
            <button
              type="button" onClick={() => setProfileOpen((o) => !o)} aria-haspopup="menu" aria-expanded={profileOpen} title={user?.name || 'You'}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-gradient-to-br from-pine to-seafoam font-display text-xs font-extrabold text-white"
            >
              {(user?.name || 'V').charAt(0).toUpperCase()}
            </button>
            {profileOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} aria-hidden="true" />
                <div role="menu" className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl z-50 overflow-hidden">
                  <p className="px-3.5 py-3 text-sm font-black truncate border-b border-slate-100 dark:border-zinc-800">{user?.name || 'You'}</p>
                  <div className="p-2.5">
                    <p className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 mb-1.5">Appearance</p>
                    <div className="flex bg-slate-100 dark:bg-zinc-800 rounded-xl p-0.5">
                      {([['light', 'Light'], ['dark', 'Dark'], ['system', 'Auto']] as const).map(([v, l]) => (
                        <button key={v} type="button" onClick={() => setThemeMode(v as ThemeMode)} className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold ${themeMode === v ? 'bg-white dark:bg-zinc-700 shadow text-pine dark:text-zinc-100' : 'text-slate-500 dark:text-zinc-400'}`}>{l}</button>
                      ))}
                    </div>
                  </div>
                  <button type="button" onClick={() => { setProfileOpen(false); go('profile'); }} className="w-full text-left px-3.5 py-2.5 text-sm font-bold border-t border-slate-100 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800">My community profile</button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Four columns counting the fixed rail: nav · feed · marketplace ·
            discovery. They shed in order of what each is carrying — discovery
            first, then the marketplace. The feed never goes. */}
        {/* From 1120px up each column scrolls on its own (the page itself does not); below that it is one
            column and the page scrolls as usual (user, 2026-12-12). */}
        <div id="community-scroll" className="grid items-start gap-4 min-[1120px]:gap-[18px] px-4 sm:px-5 pt-5 pb-28 md:pb-20 min-[1120px]:pb-0 max-w-[1520px] flex-1 min-h-0 overflow-y-auto overscroll-contain min-[1120px]:overflow-visible min-[1120px]:items-stretch
                        grid-cols-1
                        min-[1120px]:grid-cols-[minmax(0,1fr)_288px]
                        min-[1400px]:grid-cols-[minmax(0,1fr)_288px_268px]">
          <main ref={feedRef} className="min-w-0 min-[1120px]:h-full min-[1120px]:overflow-y-auto min-[1120px]:pb-24 min-[1120px]:pr-1 overscroll-contain">
            {screen.name === 'FEED' && (
              <CommunityFeed
                view={view}
                onChangeView={setView}
                onOpenPost={p => setScreen({ name: 'POST', post: p })}
                onOpenAuthor={openAuthor}
                onOrder={onOrder}
                canPost={canPost}
                isPractitioner={isPractitioner}
                isClient={isClient}
                currentUserId={userId}
                onGetAccess={onGoToBilling}
                avatarLetter={(user?.name || 'V').charAt(0).toUpperCase()}
              />
            )}

            {screen.name === 'POST' && (
              <PostDetail
                post={screen.post}
                onBack={() => setScreen({ name: 'FEED' })}
                onChange={p => setScreen({ name: 'POST', post: p })}
                onOpenAuthor={openAuthor}
                onOpenTag={t => { setView(`tag:${t}`); setScreen({ name: 'FEED' }); }}
                onOrder={onOrder}
                ownsPost={!!userId && String(screen.post.authorUserId) === String(userId)}
              />
            )}

            {screen.name === 'PROFILE' && (
              <AuthorProfile
                subject={screen.subject}
                onBack={() => setScreen({ name: 'FEED' })}
                onOpenPost={p => setScreen({ name: 'POST', post: p })}
                onOpenTag={t => { setView(`tag:${t}`); setScreen({ name: 'FEED' }); }}
                onOrder={onOrder}
                currentUserId={userId}
              />
            )}

            {screen.name === 'LISTING' && (
              <ListingView
                listing={screen.listing}
                onBack={() => setScreen({ name: 'FEED' })}
                onOpenListing={l => setScreen({ name: 'LISTING', listing: l })}
              />
            )}
          </main>

          <div className="hidden min-[1120px]:block min-w-0 min-[1120px]:h-full min-[1120px]:overflow-y-auto min-[1120px]:pb-24 overscroll-contain">
            <MarketplaceRail
              onOpenListing={l => setScreen({ name: 'LISTING', listing: l })}
              onBrowseAll={() => setScreen({ name: 'LISTING', listing: {
                id: 'browse', category: 'Pets for sale', title: 'German Shepherd puppies — 9 weeks',
                price: 'KES 35,000', kind: 'CLASSIFIED',
                gradient: 'linear-gradient(140deg,#1C7A5B,#144E35)',
              } })}
            />
          </div>

          <div className="hidden min-[1400px]:block min-w-0 min-[1120px]:h-full min-[1120px]:overflow-y-auto min-[1120px]:pb-24 overscroll-contain">
            <DiscoverRail
              onOpenTag={t => { setView(`tag:${t}`); setScreen({ name: 'FEED' }); }}
              onOpenPost={p => setScreen({ name: 'POST', post: p })}
              reach={reach}
            />
          </div>
        </div>
      </div>

      {/* Phones: a bottom bar, Twitter-style. The side menu has everything else. */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 flex items-stretch border-t border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-[#1A1814]/95 backdrop-blur pb-[env(safe-area-inset-bottom)]" aria-label="Community">
        {[
          { key: 'all', label: 'Home', icon: Home },
          { key: 'following', label: 'Following', icon: Users },
          { key: 'DEAL', label: 'Deals', icon: Tag },
          { key: 'ADOPTION', label: 'Adoption', icon: Heart },
          { key: 'profile', label: 'Profile', icon: UserIcon },
        ].map((t) => {
          const on = t.key === 'profile' ? screen.name === 'PROFILE' : onFeed && view === t.key;
          return (
            <button key={t.key} onClick={() => go(t.key)} aria-current={on ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2 text-[10px] font-bold ${on ? 'text-seafoam' : 'text-slate-400 dark:text-zinc-500'}`}>
              <t.icon size={21} strokeWidth={on ? 2.5 : 2} />
              {t.label}
            </button>
          );
        })}
      </nav>
    </div>
    </CommunityAccessGateProvider>
  );
};

export default CommunityApp;
