import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { testConnection } from './lib/firebase';

// Startup Firestore connection check
testConnection();

// Register PWA Service Worker cleanly
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  import('virtual:pwa-register')
    .then(({ registerSW }) => {
      registerSW({ immediate: true });
    })
    .catch(() => {
      // Safe no-op in non-SW environments
    });
}

createRoot(document.getElementById('root')!).render(<App />);
