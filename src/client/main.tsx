// Ionic's base styles first: the components' own stylesheets, imported with them, must come later
// in the cascade to override Ionic's at equal specificity.
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/text-alignment.css';
// The iOS 27 (Liquid Glass) theme, with its dark palette switched by the .ion-palette-dark class.
import '@rdlabo/ionic-theme-ios27/styles/class.css';
import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { IonApp, setupIonicReact } from '@ionic/react';
import { ios27ThemeConfig } from '@rdlabo/ionic-theme-ios27';
import { QueryClientProvider } from '@tanstack/react-query';
import { NewVersionToast, offerReload } from './app/new-version';
import { queryClient } from './app/queryClient';
import { followSystemAppearance } from './features/appearance/appearance';
import { ItemsPage } from './features/items/ItemsPage';
import { pushSupported } from './features/reminders/api';

setupIonicReact(ios27ThemeConfig);
followSystemAppearance();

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
