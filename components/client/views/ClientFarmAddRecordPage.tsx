import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ClientFarmRecords from './ClientFarmRecords';
import LoadingSpinner from '../../shared/common/LoadingSpinner';
import { useActiveFarm } from '../useActiveFarm';

const BACK: Record<string, string> = { EXPENSE: '/client/farm/expenses', MEDICATION: '/client/farm/medical', LIVESTOCK_SALE: '/client/farm/produce' };

/** One record form (sold, treatment cost, expense) on its own page, between the top and bottom bars. The farm home is not behind it. */
const ClientFarmAddRecordPage: React.FC = () => {
  const { kind = 'EXPENSE' } = useParams();
  const navigate = useNavigate();
  const f = useActiveFarm();
  if (f.loading) return <div className="cp-card px-5 py-12 text-center"><LoadingSpinner size="sm" /></div>;
  if (!f.farm) {
    return (
      <div className="cp-card px-5 py-12 text-center">
        <p className="text-sm font-bold">Add your farm first</p>
        <button className="cp-btn mt-3" onClick={() => navigate('/client/farm')}>Go to My Farm</button>
      </div>
    );
  }
  return (
    <ClientFarmRecords
      farmId={f.farmId}
      groups={f.groups}
      onGroupsChanged={() => undefined}
      tier={f.holdings?.farmTier ?? 'BASIC'}
      groupLimit={f.holdings?.groupLimit ?? 3}
      sheetOnly={kind}
      onSheetClose={() => navigate(BACK[kind] ?? '/client/farm')}
    />
  );
};

export default ClientFarmAddRecordPage;
