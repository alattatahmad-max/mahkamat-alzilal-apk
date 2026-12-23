import {createRoot} from 'react-dom/client';
import {Capacitor} from '@capacitor/core';
import {StatusBar, Style} from '@capacitor/status-bar';
import {SplashScreen} from '@capacitor/splash-screen';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import './index.css';

const isNativeApp = Capacitor.isNativePlatform();

if (isNativeApp) {
  StatusBar.setBackgroundColor({color: '#0D0B0A'}).catch(() => {});
  StatusBar.setStyle({style: Style.Dark}).catch(() => {});
  window.addEventListener('load', () => {
    window.setTimeout(() => {
      SplashScreen.hide().catch(() => {});
    }, 300);
  });
}

if (!isNativeApp && 'serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => {
        registration.unregister();
      });
    });
  } else {
    window.addEventListener('load', () => {
      const hadController = Boolean(navigator.serviceWorker.controller);
      let reloading = false;

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || reloading) return;
        reloading = true;
        window.location.reload();
      });

      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((registration) => {
          void registration.update();
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
              void registration.update();
            }
          });
          window.addEventListener('online', () => {
            void registration.update();
          });
        })
        .catch(() => {
          // Ignore registration errors in restricted browsers
        });
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
