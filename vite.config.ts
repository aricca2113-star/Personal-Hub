import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

export default defineConfig({
  // Harus sama dengan nama repository, karena alamat GitHub Pages memakainya.
  base: '/Personal-Hub/',
  define: { __VERSI__: JSON.stringify(version), __TANGGAL_VERSI__: JSON.stringify(new Date().toISOString()) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/Personal-Hub/',
        name: 'Personal Hub',
        short_name: 'Personal Hub',
        description: 'Keuangan, olahraga, target, dan jurnal pribadi.',
        lang: 'id',
        display: 'standalone',
        theme_color: '#0b6b4f',
        background_color: '#f3f5f5',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
