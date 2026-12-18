import { useEffect } from 'react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PortfolioView } from './components/PortfolioView';
import { PWAUpdateBanner } from './components/PWAUpdateBanner';
import { SpaceGalaxyCanvas } from './components/SpaceGalaxyCanvas';
import { SpotlightCursor } from './components/SpotlightCursor';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FolioProvider, useFolio } from './context/FolioContext';

function AppShell() {
  const { activeView, siteTheme } = useFolio();

  useEffect(() => {
    document.documentElement.dataset.siteTheme = siteTheme;
  }, [siteTheme]);

  return (
    <div className="relative min-h-screen">
      {siteTheme === 'night' && <SpaceGalaxyCanvas />}
      <div className="relative z-10">
        {activeView === 'admin' ? <AdminDashboardView /> : <PortfolioView />}
      </div>
      {siteTheme === 'night' && <SpotlightCursor />}
      <OfflineIndicator />
      <PWAUpdateBanner />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FolioProvider>
        <AppShell />
      </FolioProvider>
    </ErrorBoundary>
  );
}
