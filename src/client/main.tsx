import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { IonApp, setupIonicReact } from '@ionic/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { NewVersionToast, offerReload } from './app/new-version';
import { queryClient } from './app/queryClient';
import { ItemsPage } from './features/items/ItemsPage';
import { pushSupported } from './features/reminders/api';
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/text-alignment.css';
import './styles.css';

setupIonicReact({ mode: 'ios' });

window.addEventListener('vite:preloadError', offerReload);

if (pushSupported) {
  void navigator.serviceWorker.register('/sw.js');
}

const root = document.getElementById('root');
if (!root) {
  throw new Error('Missing #root element');
}

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <IonApp>
        <ItemsPage />
        <NewVersionToast />
      </IonApp>
    </QueryClientProvider>
  </StrictMode>,
);
