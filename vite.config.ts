import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'node:fs';
import path from 'node:path';

function getLiveToolCount(): number {
  const registryDir = path.resolve(__dirname, './src/registry');
  const files = [
    'converters.json',
    'calculators.json',
    'text.json',
    'developer.json',
    'image-pdf.json',
    'visual.json',
    'date-everyday.json'
  ];
  return files.reduce((sum, file) => {
    const items = JSON.parse(fs.readFileSync(path.join(registryDir, file), 'utf8'));
    return sum + (Array.isArray(items) ? items.length : 0);
  }, 0);
}

const LIVE_TOOL_COUNT = getLiveToolCount();

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'robots.txt'],
      manifest: {
        name: `ForgeKit — ${LIVE_TOOL_COUNT} Browser Utilities`,
        short_name: 'ForgeKit',
        description: `${LIVE_TOOL_COUNT} free utility tools forged in your browser.`,
        theme_color: '#0b1020',
        background_color: '#0b1020',
        display: 'standalone',
        icons: [
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,txt,xml}']
      }
    })
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/react-router-dom/') ||
            normalized.includes('/node_modules/@remix-run/') ||
            normalized.includes('/node_modules/fuse.js/') ||
            normalized.includes('/node_modules/lucide-react/')
          ) {
            return 'vendor';
          }
          if (normalized.includes('/src/registry/')) {
            const match = normalized.match(/\/src\/registry\/([^/]+)\.json$/);
            if (match) {
              return `registry-${match[1]}`;
            }
          }
          return undefined;
        }
      }
    }
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  }
});
