import { useEffect } from 'react';

/**
 * Stops the phone's autofill strip (passwords / cards / contacts / location —
 * the empty white bar that sits above the keyboard) from appearing on farm
 * record forms (user, 2026-12-13: "I keep getting this white space with a key,
 * card and location, even when I add a number").
 *
 * Browsers fill that strip based on the field's `autocomplete`; these are
 * record fields, never logins. Applied to every input in the portal while a
 * sheet or page is mounted, including ones that render later.
 */
export const useNoAutofill = () => {
  useEffect(() => {
    const fix = (root: ParentNode) => {
      root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('.client-portal input:not([type=password]):not([autocomplete]), .client-portal textarea:not([autocomplete])')
        .forEach((el) => { el.setAttribute('autocomplete', 'off'); el.setAttribute('data-lpignore', 'true'); el.setAttribute('data-1p-ignore', 'true'); });
    };
    fix(document);
    const mo = new MutationObserver(() => fix(document));
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);
};
