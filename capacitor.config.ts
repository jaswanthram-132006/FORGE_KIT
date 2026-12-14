import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'dev.forgekit.app',
  appName: 'ForgeKit',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
