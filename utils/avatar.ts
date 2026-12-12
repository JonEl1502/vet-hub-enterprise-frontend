/**
 * People avatars come from DiceBear's "avataaars" set, and its random faces include crying eyes, sad and
 * grimacing mouths that read as upset clients (user, 2026-12-12). Every avataaars URL is rewritten to allow only
 * calm, friendly expressions, so a stored URL from before is fixed too. Anything else is returned unchanged.
 */
const EYES = 'default,happy,side,wink';
const MOUTH = 'smile,default,twinkle,serious';
const BROWS = 'default,defaultNatural,raisedExcited,raisedExcitedNatural,upDown';
const BG = 'e3f2ec,d7ece4,e8f0fb,f3eefb,fdf3e0';

export const friendlyAvatar = <T extends string | null | undefined>(url: T): T => {
  if (!url || !String(url).includes('dicebear.com/7.x/avataaars')) return url;
  try {
    const u = new URL(String(url));
    ['eyes', 'mouth', 'eyebrows', 'backgroundColor'].forEach((k) => u.searchParams.delete(k));
    u.searchParams.set('eyes', EYES);
    u.searchParams.set('mouth', MOUTH);
    u.searchParams.set('eyebrows', BROWS);
    u.searchParams.set('backgroundColor', BG);
    return u.toString() as T;
  } catch { return url; }
};

/** A fresh friendly avatar for a seed (new accounts). */
export const newAvatar = (seed: string | number) => friendlyAvatar(`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(String(seed))}`) as string;
