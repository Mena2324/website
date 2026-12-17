import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initServiceWorkerUpdates } from './pwa/swUpdates';

initServiceWorkerUpdates();

createRoot(document.getElementById('root')!).render(<App />);
