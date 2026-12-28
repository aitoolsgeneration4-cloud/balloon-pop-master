import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register offline service worker (relative path for GitHub Pages compatibility)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {
      // Service worker registration optional if blocked by sandbox headers
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
