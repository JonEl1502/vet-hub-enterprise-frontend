import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Wheat, Milk } from 'lucide-react';

/**
 * "Record feeding" / "Record produce", one tap from the farm home and the animals page (user,
 * 2026-12-12). They open the same record forms the mobile centre button opens; the forms ask which
 * herd or flock (and, on a paid plan, which single animal), so a flock of chickens is recorded as a flock.
 */
const QuickRecordButtons: React.FC<{ className?: string }> = ({ className = '' }) => {
  const navigate = useNavigate();
  return (
    <div className={`grid grid-cols-2 gap-2 ${className}`}>
      <button type="button" onClick={() => navigate('/client/farm/feeding?record=1')} className="cp-btn !py-2.5 w-full text-[12px] inline-flex items-center justify-center gap-1.5">
        <Wheat className="w-3.5 h-3.5" /> Record feeding
      </button>
      <button type="button" onClick={() => navigate('/client/farm/produce?record=1')} className="cp-btn !py-2.5 w-full text-[12px] inline-flex items-center justify-center gap-1.5">
        <Milk className="w-3.5 h-3.5" /> Record produce
      </button>
    </div>
  );
};

export default QuickRecordButtons;
