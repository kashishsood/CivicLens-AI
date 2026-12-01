import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ReportWizardPage } from './pages/ReportWizardPage';
import { CitizenDashboard } from './pages/CitizenDashboard';
import { AuthorityQueuePage } from './pages/AuthorityQueuePage';
import { AuthorityMapPage } from './pages/AuthorityMapPage';
import { AuthorityAnalyticsPage } from './pages/AuthorityAnalyticsPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { CitizenRouteGuard, AuthorityRouteGuard, AdminRouteGuard } from './components/common/RouteGuards';

export const App: React.FC = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Citizen Guarded Routes */}
      <Route element={<CitizenRouteGuard />}>
        <Route path="/report" element={<ReportWizardPage />} />
        <Route path="/my-complaints" element={<CitizenDashboard />} />
      </Route>

      {/* Authority Guarded Routes */}
      <Route element={<AuthorityRouteGuard />}>
        <Route path="/authority/queue" element={<AuthorityQueuePage />} />
        <Route path="/authority/map" element={<AuthorityMapPage />} />
        <Route path="/authority/analytics" element={<AuthorityAnalyticsPage />} />
      </Route>

      {/* Admin Guarded Routes */}
      <Route element={<AdminRouteGuard />}>
        <Route path="/admin/users" element={<AdminUsersPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
