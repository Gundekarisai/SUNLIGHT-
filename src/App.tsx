/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppLayout } from './components/Layout';
import { AppProvider, useApp } from './context/AppContext';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { DashboardPage } from './pages/DashboardPage';
import { DisasterManagementPage } from './pages/DisasterManagementPage';
import { FoundPeoplePage } from './pages/FoundPeoplePage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { LostFoundAssetsPage } from './pages/LostFoundAssetsPage';
import { MatchingResultsPage } from './pages/MatchingResultsPage';
import { MissingPeoplePage } from './pages/MissingPeoplePage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { ReportAssetPage } from './pages/ReportAssetPage';
import { ReportFoundPage } from './pages/ReportFoundPage';
import { ReportMissingPage } from './pages/ReportMissingPage';
import { SecureRecoveryPage } from './pages/SecureRecoveryPage';
import { SettingsPage } from './pages/SettingsPage';
import { UnifiedSearchPage } from './pages/UnifiedSearchPage';
import { VolunteerDashboardPage } from './pages/VolunteerDashboardPage';

const RouterView: React.FC = () => {
  const { route } = useApp();
  const pathname = route.split('?')[0] || '/';

  switch (pathname) {
    case '/':
      return <LandingPage />;
    case '/login':
      return <LoginPage />;
    case '/register':
      return <RegisterPage />;
    case '/dashboard':
      return <DashboardPage />;
    case '/missing':
      return <MissingPeoplePage />;
    case '/report-missing':
      return <ReportMissingPage />;
    case '/found':
      return <FoundPeoplePage />;
    case '/report-found':
      return <ReportFoundPage />;
    case '/restricted-recovery':
      return <SecureRecoveryPage />;
    case '/assets':
      return <LostFoundAssetsPage />;
    case '/report-asset':
      return <ReportAssetPage />;
    case '/search':
      return <UnifiedSearchPage />;
    case '/matching':
      return <MatchingResultsPage />;
    case '/disasters':
      return <DisasterManagementPage />;
    case '/volunteers':
      return <VolunteerDashboardPage />;
    case '/notifications':
      return <NotificationsPage />;
    case '/profile':
      return <ProfilePage />;
    case '/admin':
      return <AdminDashboardPage />;
    case '/settings':
      return <SettingsPage />;
    case '/about':
      return <AboutPage />;
    default:
      return <DashboardPage />;
  }
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppLayout>
          <RouterView />
        </AppLayout>
      </AppProvider>
    </ErrorBoundary>
  );
}
