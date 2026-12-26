import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import './modules/cmd/cmd.css';
import './modules/gui/gui.css';
import './styles/secoTokens.css';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    try {
      void navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore SW registration failure on unsupported / private contexts
      });
    } catch {
      // Ignore unexpected registration errors
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
