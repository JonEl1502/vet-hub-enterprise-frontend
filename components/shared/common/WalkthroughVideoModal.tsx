import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/** The how-to-use-the-app video (voiceover, 80 seconds). Served from /walkthrough/, so the same file can be shared by link. */
const WalkthroughVideoModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="relative w-full max-w-4xl rounded-2xl overflow-hidden bg-black shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} aria-label="Close" className="absolute top-2 right-2 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black/80"><X size={18} /></button>
        <video src="/walkthrough/vethubcore-walkthrough.mp4" poster="/walkthrough/poster.jpg" controls autoPlay playsInline className="w-full aspect-[16/10] bg-black" />
      </div>
    </div>,
    document.body,
  );
};

export default WalkthroughVideoModal;
