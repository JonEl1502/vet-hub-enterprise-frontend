import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { ClientPortalProvider } from '../../contexts/ClientPortalContext';
import ToastContainer from '../shared/common/ToastContainer';
import LoadingSpinner from '../shared/common/LoadingSpinner';
import ClientLayout from './ClientLayout';
import VerifyOTPPage from '../shared/auth/VerifyOTPPage';
import ClientSignup from './auth/ClientSignup';
import ClientAcceptInvite from './auth/ClientAcceptInvite';
import ClientDashboard from './views/ClientDashboard';
import ClientPets from './views/ClientPets';
import ClientFarms from './views/ClientFarms';
import ClientFarmAnimalsPage from './views/ClientFarmAnimalsPage';
import ClientMarket from './views/ClientMarket';
import ClientFarmMedical from './views/ClientFarmMedical';
import ClientFarmStore from './views/ClientFarmStore';
import ClientFarmFeeding from './views/ClientFarmFeeding';
import ClientFarmExpenses from './views/ClientFarmExpenses';
import ClientFarmRecordPage from './views/ClientFarmRecordPage';
import ClientFarmAddRecordPage from './views/ClientFarmAddRecordPage';
import ClientFarmProduce from './views/ClientFarmProduce';
import ClientPetProfile from './views/ClientPetProfile';
import ClientVisits from './views/ClientVisits';
import ClientVisitDetail from './views/ClientVisitDetail';
import ClientMessages from './views/ClientMessages';
import ClientInvoices from './views/ClientInvoices';
import ClientSettings from './views/ClientSettings';
import ClientPlan from './views/ClientPlan';
import ClientCommunity from './ClientCommunity';

// The pet-owner portal — a self-contained app tree mounted at /client/*.
// Shares AuthContext with the staff app but renders an entirely separate,
// warmer UI and only ever calls the ownership-scoped /portal endpoints.
const FullScreen: React.FC = () => (
  <div className="client-portal min-h-screen flex items-center justify-center">
    <LoadingSpinner message="Loading..." />
  </div>
);

// Authenticated portal shell — data provider + layout, with child views in the Outlet.
const ProtectedShell: React.FC = () => (
  <ClientPortalProvider>
    <ClientLayout />
  </ClientPortalProvider>
);

const ClientApp: React.FC = () => {
  const { isAuthenticated, user, isLoading, markEmailVerified, logout } = useAuth();
  if (isLoading) return <FullScreen />;

  // Only true pet-owners (or an admin, for support) get the portal shell.
  const isClient = isAuthenticated && (user?.role === 'CLIENT' || user?.role === 'SUPER_ADMIN');

  // Email-verification gate, portal side. The API enforces this for every role
  // now, so without this screen a new pet owner would hold a valid session that
  // 403s on every call with no way to fix it. Legacy cached users have
  // emailVerified === undefined and pass straight through.
  if (isClient && user && user.emailVerified === false) {
    return (
      <div className="client-portal min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <VerifyOTPPage
            email={user.email}
            mode="account-verify"
            onOTPVerified={() => markEmailVerified()}
            onLogout={async () => { await logout(); }}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      <Routes>
        {/* One login page for everyone (2026-11-22): /client/login forwards to
            /login, keeping ?clinic= from a scanned QR so sign-up still knows it. */}
        <Route path="login" element={isClient ? <Navigate to="/client" replace /> : <Navigate to={`/login${window.location.search}`} replace />} />
        <Route path="signup" element={isClient ? <Navigate to="/client" replace /> : <ClientSignup />} />
        <Route path="accept-invite" element={<ClientAcceptInvite />} />

        {/* 297 — Community OWNS THE SCREEN here as well, so it sits outside
            ProtectedShell rather than inside the portal chrome. A pet owner
            reading the feed is in the same room as the clinics, not in a
            client-portal tab that happens to contain one.

            ⚠️ Still protected, still ungated: reading and replying are free to
            every signed-in user, and a CLIENT simply never sees a composer. */}
        <Route
          path="community"
          element={isClient ? <ClientCommunity /> : <Navigate to="/login" replace />}
        />

        <Route element={isClient ? <ProtectedShell /> : <Navigate to="/login" replace />}>
          <Route index element={<ClientDashboard />} />
          <Route path="farm" element={<ClientFarms />} />
          {/* 264 — the named-animal register. Its own route so it can be the
              farm nav's second item, replacing the pet-shaped "Visits". */}
          <Route path="farm/animals" element={<ClientFarmAnimalsPage />} />
          {/* Medical is also where "Visits" went — a farm visit is a medical
              event and belongs beside the treatments it produces. */}
          <Route path="farm/medical" element={<ClientFarmMedical />} />
          <Route path="farm/store" element={<ClientFarmStore />} />
          <Route path="farm/feeding" element={<ClientFarmFeeding />} />
          <Route path="farm/produce" element={<ClientFarmProduce />} />
          <Route path="farm/expenses" element={<ClientFarmExpenses />} />
          <Route path="farm/add/:kind" element={<ClientFarmAddRecordPage />} />
          <Route path="farm/record/:kind/:id" element={<ClientFarmRecordPage />} />
          <Route path="farm/visits" element={<ClientFarms view="visits" />} />
          {/* 296 — the marketplace. Server-gated on `client:marketplace`, and
              the tab STAYS in the rail for a farmer who has not bought it: the
              view sells the add-on rather than 403ing or vanishing. */}
          <Route path="market" element={<ClientMarket />} />
          <Route path="pets" element={<ClientPets />} />
          <Route path="pets/:petId" element={<ClientPetProfile />} />
          <Route path="appointments" element={<ClientVisits />} />
          <Route path="appointments/:appointmentId" element={<ClientVisitDetail />} />
          <Route path="messages" element={<ClientMessages />} />
          <Route path="invoices" element={<ClientInvoices />} />
          <Route path="settings" element={<ClientSettings />} />
          <Route path="plan" element={<ClientPlan />} />
          <Route path="*" element={<Navigate to="/client" replace />} />
        </Route>
      </Routes>
      <ToastContainer />
    </>
  );
};

export default ClientApp;
