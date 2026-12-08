import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { useAuth } from './store/useAuth';
import './styles/app.css';

useAuth.getState().init();

// uložit čekající změny při zavření záložky
import { flushData } from './store/useData';
window.addEventListener('pagehide', flushData);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
