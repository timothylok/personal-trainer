import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Stops Vite searching parent folders for an unrelated PostCSS config.
  css: { postcss: {} },
  plugins: [
    react(),
    VitePWA({
      // The app offers the update itself, never in the middle of a workout.
      registerType: 'prompt',
      injectRegister: null,
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2,mp4}'] },
      manifest: {
        name: '每日訓練 Daily Workout',
        short_name: '每日訓練',
        lang: 'zh-Hant',
        display: 'standalone',
        background_color: '#eef1f0',
        theme_color: '#1b2027',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
});
