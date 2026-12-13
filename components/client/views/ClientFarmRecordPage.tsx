import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import CpPage from '../CpPage';
import LoadingSpinner from '../../shared/common/LoadingSpinner';
import { clientPortalAPI, LEDGER_CATEGORIES, TREATMENT_KINDS, TREATMENT_ROUTES, ADMINISTERED_BY } from '../../../services/modules/clientPortal.api';
import { toast } from '../../../services';
import { useActiveFarm, dayKey, addDays } from '../useActiveFarm';
import { trim } from './farmStock';

const KES = (n: number) => `KES ${Math.round(n).toLocaleString()}`;
const LABEL: Record<string, string> = { PRODUCED: 'Produced', SOLD: 'Sold', LOST: 'Lost', ADJUST: 'Stock count' };
const longDate = (d: Date, time = false) => d.toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}) });

type Row = [string, React.ReactNode];
interface Detail { title: string; subtitle?: string; rows: Row[]; onDelete?: () => Promise<void> }

/**
 * One farm record on a page of its own (user, 2026-12-13: "I can open each
 * transaction in a new page, view it and go back"). Route:
 * /client/farm/record/:kind/:id, kind = feeding | produce | expense.
 * There is no get-by-id endpoint for these, so the page reads the list for the
 * last ~13 months and picks the record out; a record older than that says so.
 */
const ClientFarmRecordPage: React.FC = () => {
  const { kind = '', id = '' } = useParams();
  const f = useActiveFarm();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');
  const back = () => navigate(`/client/farm/${kind === 'expense' ? 'expenses' : kind === 'treatment' ? 'medical' : kind}`);

  useEffect(() => {
    if (!f.farmId) return;
    const to = dayKey(new Date()); const from = addDays(to, -400);
    (async () => {
      try {
        if (kind === 'produce') {
          const r = await clientPortalAPI.getProduceMoves(f.farmId, { from, to });
          const m = r.data?.moves.find((x) => x.id === id);
          if (!m) return setState('missing');
          setDetail({
            title: `${LABEL[m.kind] ?? m.kind} · ${m.itemName}`,
            rows: [
              ['Date', longDate(new Date(`${m.date}T12:00:00`))],
              ['Quantity', `${m.kind === 'PRODUCED' ? '+' : m.kind === 'ADJUST' ? '' : '−'}${trim(m.quantity)} ${m.unit}`],
              ...(m.unitPrice > 0 ? [['Price', `${KES(m.unitPrice)} per ${m.unit}`] as Row] : []),
              ...(m.amount > 0 ? [['Amount', KES(m.amount)] as Row] : []),
              ...(m.buyer ? [['Sold to', m.buyer] as Row] : []),
              ...(m.notes ? [['Group · notes', m.notes] as Row] : []),
            ],
            onDelete: m.kind === 'ADJUST' ? undefined : async () => {
              if (!window.confirm('Delete this record? Stock goes back as it was.')) return;
              const d = await clientPortalAPI.deleteProduceMove(f.farmId, m.id);
              if (d.success) { toast.success('Deleted'); back(); }
            },
          });
        } else if (kind === 'feeding') {
          const r = await clientPortalAPI.feedingHistory(f.farmId, from, to);
          const x = r.data?.feedings.find((y) => y.id === id);
          if (!x) return setState('missing');
          const unit = (x.enteredUnit || x.baseUnit || '').toLowerCase().replace('_', ' ');
          setDetail({
            title: `Fed · ${x.itemName}`,
            rows: [
              ['When', longDate(new Date(x.occurredAt), true)],
              ['To', x.whoName],
              ['Amount', `${trim(x.enteredQty ?? x.quantity)} ${unit}`],
              ...(x.cost != null ? [['Cost', KES(x.cost)] as Row] : []),
              ...(x.note ? [['Note', x.note] as Row] : []),
              ...((x as any).updatedAt ? [['Last updated', new Date((x as any).updatedAt).toLocaleString()] as Row] : []),
            ],
          });
        } else if (kind === 'expense') {
          const r = await clientPortalAPI.getFarmLedger(f.farmId, { from, to, direction: 'EXPENSE', limit: 500 });
          const e: any = r.data?.entries.find((y) => y.id === id);
          if (!e) return setState('missing');
          setDetail({
            title: `Expense · ${e.item}`,
            rows: [
              ['Date', longDate(new Date(e.entryDate))],
              ['Category', LEDGER_CATEGORIES.EXPENSE.find((c) => c.key === e.category)?.label ?? e.category],
              ['For', e.farmAnimalName || e.animalGroupName || 'Whole farm'],
              ['Amount', KES(e.amount)],
              ...(e.quantity != null ? [['Quantity', `${trim(e.quantity)} ${(e.unit || '').toLowerCase()}`] as Row] : []),
              ...(e.vendorName ? [['Paid to', e.vendorName] as Row] : []),
              ...(e.notes ? [['Notes', e.notes] as Row] : []),
              ...(e.updatedAt ? [['Last updated', new Date(e.updatedAt).toLocaleString()] as Row] : []),
            ],
          });
        } else if (kind === 'treatment') {
          // id is "c<clinical id>" (a recorded treatment) or "l<ledger id>" (a purchase with no record).
          const r = await clientPortalAPI.farmMedical(f.farmId);
          const day = (v: string) => longDate(new Date(v.slice(0, 10) + 'T12:00:00'));
          const c: any = id.startsWith('c') ? r.data?.clinical.find((y) => `c${y.id}` === id) : null;
          if (c) {
            setDetail({
              title: `${TREATMENT_KINDS.find((k) => k.key === c.kind)?.label ?? 'Treatment'} · ${c.product}`,
              rows: [
                ['Date', day(c.treatedOn)],
                ['Given to', c.scope === 'FARM' ? 'Whole farm' : c.scope === 'GROUP' ? (c.animalGroupName ?? 'A herd') : (c.farmAnimalName ?? 'One animal')],
                ...(c.treatedCount ? [['Head', String(c.treatedCount)] as Row] : []),
                ...(c.dose ? [['Dose', c.dose] as Row] : []),
                ...(c.route ? [['Route', TREATMENT_ROUTES.find((x) => x.key === c.route)?.label ?? c.route] as Row] : []),
                ...(c.batchNo ? [['Batch', c.batchNo] as Row] : []),
                ...(c.reason ? [['Reason', c.reason] as Row] : []),
                ['Given by', `${ADMINISTERED_BY.find((x) => x.key === c.administeredBy)?.label ?? c.administeredBy}${c.administeredName ? ` · ${c.administeredName}` : ''}`],
                ...(c.withdrawalMeatDays ? [['Meat withdrawal', `${c.withdrawalMeatDays} days${c.meatSafeOn ? ` · safe from ${day(c.meatSafeOn)}` : ''}${c.meatHeld ? ' · HOLDING' : ''}`] as Row] : []),
                ...(c.withdrawalMilkDays ? [['Milk withdrawal', `${c.withdrawalMilkDays} days${c.milkSafeOn ? ` · safe from ${day(c.milkSafeOn)}` : ''}${c.milkHeld ? ' · HOLDING' : ''}`] as Row] : []),
                ...(c.amount ? [['Cost', KES(c.amount)] as Row] : []),
                ...(c.notes ? [['Notes', c.notes] as Row] : []),
              ],
              onDelete: async () => {
                if (!window.confirm('Remove this treatment record?')) return;
                const d = await clientPortalAPI.deleteTreatment(f.farmId, c.id);
                if (d.success) { toast.success('Removed'); back(); }
              },
            });
          } else {
            const e: any = r.data?.treatments.find((y) => `l${y.id}` === id);
            if (!e) return setState('missing');
            setDetail({
              title: `Purchase · ${e.item}`,
              rows: [
                ['Date', day(e.entryDate)],
                ['For', e.animalGroupName ?? 'Whole farm'],
                ['Amount', KES(e.amount)],
                ...(e.quantity != null ? [['Quantity', `${trim(e.quantity)} ${(e.unit || '').toLowerCase()}`] as Row] : []),
                ...((e.vendorSupplierName || e.vendorName) ? [['Bought from', e.vendorSupplierName || e.vendorName] as Row] : []),
                ...(e.notes ? [['Notes', e.notes] as Row] : []),
              ],
            });
          }
        } else return setState('missing');
        setState('ready');
      } catch { setState('missing'); }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.farmId, kind, id]);

  if (f.loading || state === 'loading') return <div className="cp-card px-5 py-12 text-center"><LoadingSpinner size="sm" /></div>;
  if (state === 'missing' || !detail) {
    return (
      <CpPage title="Record" onBack={back}>
        <div className="cp-card p-5 text-center text-sm cp-muted">That record could not be found. It may have been deleted, or be more than a year old.</div>
      </CpPage>
    );
  }
  return (
    <CpPage title={detail.title} subtitle={detail.subtitle} onBack={back}>
      <div className="cp-card p-4 sm:p-5">
        <dl className="divide-y" style={{ borderColor: 'var(--cp-border)' }}>
          {detail.rows.map(([k, v]) => (
            <div key={k} className="py-2.5 flex items-baseline justify-between gap-4 text-[13px]">
              <dt className="text-[11px] font-black uppercase tracking-widest cp-muted shrink-0">{k}</dt>
              <dd className="font-bold text-right min-w-0 break-words">{v}</dd>
            </div>
          ))}
        </dl>
        {detail.onDelete && (
          <button type="button" onClick={detail.onDelete} className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-bold text-rose-500"><Trash2 className="w-4 h-4" /> Delete record</button>
        )}
      </div>
    </CpPage>
  );
};

export default ClientFarmRecordPage;
