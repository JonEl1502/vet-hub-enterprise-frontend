import { useCallback, useEffect, useState } from 'react';
import {
  clientPortalAPI, type PortalFarm, type PortalAnimalGroup, type FarmAnimal, type PortalHoldings,
} from '../../services/modules/clientPortal.api';

/**
 * The farm a farm page is about: the account's farms, the one picked, its herds and flocks, and (on the
 * paid plan) its named animals. Shared by the Feeding and Produce pages.
 */
export const useActiveFarm = () => {
  const [farms, setFarms] = useState<PortalFarm[]>([]);
  const [farmId, setFarmId] = useState('');
  const [groups, setGroups] = useState<PortalAnimalGroup[]>([]);
  const [animals, setAnimals] = useState<FarmAnimal[]>([]);
  const [holdings, setHoldings] = useState<PortalHoldings | null>(null);
  const [loading, setLoading] = useState(true);
  const isFull = holdings?.farmTier === 'FULL';

  useEffect(() => {
    Promise.all([
      clientPortalAPI.getMyFarms({ showError: false }),
      clientPortalAPI.getHoldings({ showError: false }),
    ]).then(([f, h]) => {
      if (f.success && f.data?.farms) { setFarms(f.data.farms); if (f.data.farms.length) setFarmId((id) => id || f.data!.farms[0].id); }
      if (h.success && h.data) setHoldings(h.data);
    }).finally(() => setLoading(false));
  }, []);

  const reload = useCallback(() => {
    if (!farmId) return;
    clientPortalAPI.getFarmDetail(farmId, { showError: false }).then((r) => { if (r.success && r.data) setGroups(r.data.animalGroups); });
    if (isFull) clientPortalAPI.listFarmAnimals(farmId).then((r) => { if (r.success && r.data) setAnimals(r.data.animals); }).catch(() => {});
    else setAnimals([]);
  }, [farmId, isFull]);
  useEffect(() => { reload(); }, [reload]);

  return { loading, farms, farm: farms.find((f) => f.id === farmId) ?? null, farmId, setFarmId, groups, animals, isFull, holdings };
};

/** YYYY-MM-DD in the farmer's own timezone. */
export const dayKey = (d: Date) => {
  const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 10);
};
export const addDays = (key: string, n: number) => { const d = new Date(`${key}T12:00:00`); d.setDate(d.getDate() + n); return dayKey(d); };
