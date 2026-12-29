import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router';
import '@fontsource-variable/cinzel';
import '@fontsource-variable/inter';
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource-variable/source-sans-3';
import '@fontsource-variable/source-sans-3/wght-italic.css';
import './index.css';
import './theme.css';
import App from './App.jsx';
import './frames.css';
import { queryClient } from './lib/me.js';
import { beginAt } from './town/doors.js';

const begin = beginAt(window.location.pathname);
if (begin !== window.location.pathname) window.history.replaceState(null, '', begin);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
