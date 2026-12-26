import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'studio.ai.mahkamat_alzilal_game.twa',
  appName: 'محكمة الظلال',
  webDir: 'dist',
  backgroundColor: '#0D1D35',
  // No server.url: all HTML, JS, CSS, images, and audio are bundled inside the APK
  // so it runs as a standalone native app instead of opening a website.
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0D1D35',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#0D1D35',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#0D1D35',
    },
    FirebaseAuthentication: {
      skipNativeAuth: true,
      providers: ['google.com'],
    },
  },
};

export default config;
