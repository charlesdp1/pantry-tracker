import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { offerReload } from './app/new-version';
import { queryClient } from './app/queryClient';
import { router } from './app/router';
import { Toaster } from './components/ui/sonner';
import './styles.css';

window.addEventListener('vite:preloadError', offerReload);

const root = document.getElementById('root');
if (!root) {
  throw new Error('Missing #root element');
}

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  </StrictMode>,
);
