import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.periodtracker.app',
  appName: 'Period Tracker',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // For dev: point to your local machine IP so the app can reach your backend
    // url: 'http://192.168.1.x:5173',
    // cleartext: true,
  },
  android: {
    backgroundColor: '#1a0a14',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#1a0a14',
      androidSplashResourceName: 'splash',
      showSpinner: false,
    },
    StatusBar: {
      style: 'dark',
      backgroundColor: '#1a0a14',
    },
  },
};

export default config;
