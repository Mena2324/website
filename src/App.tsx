import { AdminDashboardView } from './components/AdminDashboardView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PortfolioView } from './components/PortfolioView';
import { FolioProvider, useFolio } from './context/FolioContext';

function AppShell() {
  const { activeView } = useFolio();
  return (
    <>
      {activeView === 'admin' ? <AdminDashboardView /> : <PortfolioView />}
      <OfflineIndicator />
    </>
  );
}

export default function App() {
  return (
    <FolioProvider>
      <AppShell />
    </FolioProvider>
  );
}
