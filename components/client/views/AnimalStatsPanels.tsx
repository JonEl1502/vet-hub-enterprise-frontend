import React, { useEffect, useMemo, useState } from 'react';
import { Beef } from 'lucide-react';
import { clientPortalAPI, type AnimalSummary, type FarmAnimal, type PortalAnimalGroup } from '../../../services/modules/clientPortal.api';
import { dayKey, addDays } from '../useActiveFarm';
import { speciesConfig } from './farmSpecies';

const KES = (n: number) => `KES ${Math.round(n).toLocaleString()}`;
const toKg = (a: FarmAnimal) => (a.weightValue == null ? null : /lb/i.test(a.weightUnit) ? a.weightValue * 0.4536 : a.weightValue);

/** The figures at the top of the Animals page: heads, kinds, named animals, weights, and which herd earned most in the last 30 days. */
export const AnimalsTopStats: React.FC<{ farmId: string; groups: PortalAnimalGroup[]; animals: FarmAnimal[] }> = ({ farmId, groups, animals }) => {
  const [net, setNet] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!farmId) return;
    clientPortalAPI.getFarmLedger(farmId, { from: addDays(dayKey(new Date()), -30), limit: 500 }, { showError: false })
      .then((r) => {
        if (!r.success || !r.data) return;
        const m: Record<string, number> = {};
        for (const e of r.data.entries) if (e.animalGroupId) m[e.animalGroupId] = (m[e.animalGroupId] ?? 0) + (e.direction === 'INCOME' ? e.amount : -e.amount);
        setNet(m);
      }).catch(() => {});
  }, [farmId]);
  const heads = groups.reduce((n, g) => n + (g.headCount ?? 0), 0);
  // Only animals that CAN be named count (cows, goats, pigs...). A flock of birds is counted, never named.
  const nameable = groups.filter((g) => speciesConfig(g.species).identity === 'INDIVIDUAL').reduce((n, g) => n + (g.headCount ?? 0), 0);
  const notNamed = Math.max(0, nameable - animals.length);
  const kgs = animals.map(toKg).filter((x): x is number => x != null && x > 0);
  const best = groups.map((g) => ({ g, v: net[g.id] ?? 0 })).filter((x) => x.v !== 0).sort((a, b) => b.v - a.v)[0];
  const tiles: [string, string][] = [
    ['Animals', String(heads)],
    ['Groups', String(groups.length)],
    ['Named', String(animals.length)],
    ['Not named', String(notNamed)],
    ['Heaviest', kgs.length ? `${Math.round(Math.max(...kgs))} kg` : '—'],
    ['Lightest', kgs.length ? `${Math.round(Math.min(...kgs))} kg` : '—'],
    ['Average', kgs.length ? `${Math.round(kgs.reduce((a, b) => a + b, 0) / kgs.length)} kg` : '—'],
    ['Best earner · 30d', best ? best.g.name : '—'],
  ];
  return (
    <div className="cp-card p-3">
      <div className="grid grid-cols-3 gap-2">
        {tiles.map(([l, v]) => (
          <div key={l} className="rounded-xl bg-black/[0.03] px-2.5 py-2 min-w-0">
            <p className="text-[9px] uppercase tracking-widest cp-muted truncate">{l}</p>
            <p className="text-[15px] font-black tabular-nums leading-tight mt-0.5 truncate">{v}</p>
          </div>
        ))}
      </div>
      {best && <p className="text-[11px] cp-muted mt-2">{best.g.name} made {KES(best.v)} net in the last 30 days.</p>}
    </div>
  );
};

/** Profile picture top-left with the facts: name, age, date of birth, weight, breed. */
export const AnimalBio: React.FC<{ animal: FarmAnimal; age: string | null }> = ({ animal, age }) => {
  const rows: [string, string | null][] = [
    ['Age', age], ['Born', animal.dob ? new Date(animal.dob).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) + (animal.dobIsApprox ? ' (approx.)' : '') : null],
    ['Weight', animal.weightValue != null ? `${animal.weightValue} ${animal.weightUnit}` : null], ['Breed', animal.breed], ['Tag', animal.tagNumber ?? null],
    ['Herd', animal.animalGroupName], ['Sex', animal.sex === 'FEMALE' ? speciesConfig(animal.species).femaleLabel : animal.sex === 'MALE' ? speciesConfig(animal.species).maleLabel : null],
  ];
  return (
    <div className="cp-card p-3.5 flex gap-3.5">
      <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 bg-gradient-to-br from-[#f79b70] to-[#e56a3c] grid place-items-center text-white">
        {animal.avatarUrl ? <img src={animal.avatarUrl} alt={animal.name} className="w-full h-full object-cover" /> : <Beef size={30} />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-lg font-black leading-tight truncate">{animal.name}</p>
        <p className="text-[11px] cp-muted truncate">{animal.species}</p>
        <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-0.5">
          {rows.filter(([, v]) => v).map(([k, v]) => (
            <p key={k} className="text-[11px] truncate"><span className="cp-muted">{k} </span><span className="font-bold">{v}</span></p>
          ))}
        </div>
      </div>
    </div>
  );
};

const Bars: React.FC<{ title: string; unit: string; series: { d: string; v: number }[]; total: string; sub?: string }> = ({ title, unit, series, total, sub }) => {
  const max = Math.max(...series.map((s) => s.v), 1);
  return (
    <div className="cp-card p-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[10px] font-black uppercase tracking-widest cp-muted">{title}</p>
        <p className="text-[13px] font-black tabular-nums">{total}</p>
      </div>
      {sub && <p className="text-[11px] cp-muted">{sub}</p>}
      <div className="mt-2.5 flex items-end gap-1 h-16" role="img" aria-label={`${title}, last 14 days`}>
        {series.map((s) => (
          <div key={s.d} className="flex-1 flex flex-col justify-end h-full" title={`${s.d}: ${s.v} ${unit}`}>
            <div className="rounded-t bg-pine/80" style={{ height: `${Math.max(s.v > 0 ? 6 : 2, (s.v / max) * 100)}%`, opacity: s.v > 0 ? 1 : 0.25 }} />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[9px] cp-muted mt-1"><span>14 days ago</span><span>Today</span></div>
    </div>
  );
};

/** Per-animal statistics, picked by species: hens show eggs, cows milk, goats milk and meat, and so on. */
export const AnimalCharts: React.FC<{ animal: FarmAnimal; summary: AnimalSummary }> = ({ animal, summary }) => {
  const m = summary.money;
  const cfg = speciesConfig(animal.species);
  const keys = new Set(cfg.produce.map((p) => p.key));
  const cards = useMemo(() => {
    if (!m) return [];
    const out: React.ReactNode[] = [];
    if (keys.has('MILK')) out.push(<Bars key="milk" title="Milk" unit="L" series={m.milk.series} total={`${m.milk.qty30d} L`} sub={m.milk.value30d ? `${KES(m.milk.value30d)} sold` : undefined} />);
    if (keys.has('EGGS')) out.push(<Bars key="eggs" title="Eggs" unit="trays" series={m.eggs.series} total={`${m.eggs.qty30d} trays`} sub={m.eggs.value30d ? `${KES(m.eggs.value30d)} sold` : undefined} />);
    if (keys.has('MEAT') || keys.has('WOOL') || keys.size === 0) out.push(<Bars key="other" title={keys.has('WOOL') ? 'Wool, meat & other sales' : 'Meat & other sales'} unit="KES" series={m.other.series} total={KES(m.other.value30d)} />);
    out.push(<Bars key="feed" title="Feed cost" unit="KES" series={m.feedSeries} total={KES(m.feedCost30d)} />);
    return out;
  }, [m, animal.species]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return null;
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {[['Spent · 30d', KES(m.spent30d)], ['Earned · 30d', KES(m.earned30d)], ['Net · 30d', KES(m.net30d)]].map(([l, v]) => (
          <div key={l} className="cp-card p-3 text-center"><p className="text-[13px] font-black tabular-nums">{v}</p><p className="text-[9px] font-black uppercase tracking-widest cp-muted mt-0.5">{l}</p></div>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">{cards}</div>
    </>
  );
};
