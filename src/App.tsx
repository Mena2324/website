import { useEffect } from 'react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PortfolioView } from './components/PortfolioView';
import { SpaceGalaxyCanvas } from './components/SpaceGalaxyCanvas';
import { SpotlightCursor } from './components/SpotlightCursor';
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
    </div>
  );
}

export default function App() {
  return (
    <FolioProvider>
      <AppShell />
    </FolioProvider>
  );
}
