import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import { MoreHorizontal, MessageCircle, Download, Printer, ChevronDown, Loader2 } from 'lucide-react';
import { downloadDocumentPdf, shareDocumentOnWhatsapp } from './documentShare';
import { printElementAsPdf } from './printPdf';

/**
 * ONE Actions button for a document (user, 2026-12-12: the row of WhatsApp, Download and Currency controls was
 * far too crowded on a phone). Share on WhatsApp, Download PDF (coloured or black and white) and Print live in the
 * menu. The menu is portalled and positioned from the button, so it is never clipped by a scrolling toolbar.
 */
const DocActionsMenu: React.FC<{
  elementId: string;
  title: string;
  message: string;
  phone?: string | null;
  tone?: 'pine' | 'emerald';
}> = ({ elementId, title, message, phone, tone = 'pine' }) => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ top: number; right: number }>({ top: 0, right: 0 });

  const toggle = () => {
    const r = btn.current?.getBoundingClientRect();
    if (r) setPos({ top: r.bottom + 6, right: Math.max(8, window.innerWidth - r.right) });
    setOpen((v) => !v);
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => { window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close); };
  }, [open]);

  const share = async () => {
    setOpen(false); setBusy('share');
    const t = toast.loading('Preparing PDF…');
    try {
      const out = await shareDocumentOnWhatsapp({ elementId, title, message, phone });
      if (out === 'shared') toast.success('Shared', { id: t });
      else if (out === 'cancelled') toast.dismiss(t);
      else if (out === 'fallback') toast.success('PDF saved — attach it in WhatsApp Web, which just opened', { id: t, duration: 7000 });
      else toast.error('Could not build the PDF', { id: t });
    } catch { toast.error('Could not build the PDF', { id: t }); } finally { setBusy(null); }
  };
  const download = async (bw: boolean) => {
    setOpen(false); setBusy('dl');
    const t = toast.loading('Building PDF…');
    try { (await downloadDocumentPdf(elementId, title, bw)) ? toast.success('PDF downloaded', { id: t }) : toast.error('Could not build the PDF', { id: t }); }
    catch { toast.error('Could not build the PDF', { id: t }); } finally { setBusy(null); }
  };

  const item = 'w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[11px] font-black uppercase tracking-widest text-pine dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800';
  return (
    <>
      <button
        ref={btn}
        type="button"
        onClick={toggle}
        disabled={busy !== null}
        className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-white font-bold text-[10px] uppercase tracking-wide shadow-sm hover:shadow-md transition-all disabled:opacity-60 ${tone === 'emerald' ? 'bg-emerald-600' : 'bg-pine'}`}
      >
        {busy ? <Loader2 size={13} className="animate-spin" /> : <MoreHorizontal size={13} />}
        Actions
        <ChevronDown size={11} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && createPortal(
        <>
          <div className="fixed inset-0 z-[950]" onClick={() => setOpen(false)} />
          <div style={{ top: pos.top, right: pos.right }} className="fixed z-[951] w-60 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            <button className={item} onClick={share}><MessageCircle size={14} className="text-[#25D366]" /> Share on WhatsApp</button>
            <button className={item} onClick={() => download(false)}><Download size={14} className="text-emerald-600" /> Download PDF</button>
            <button className={item} onClick={() => download(true)}><Download size={14} className="text-slate-500" /> Download PDF · Black &amp; White</button>
            <button className={item} onClick={() => { setOpen(false); printElementAsPdf(elementId, title, false); }}><Printer size={14} className="text-slate-500" /> Print</button>
          </div>
        </>,
        document.body,
      )}
    </>
  );
};

export default DocActionsMenu;
