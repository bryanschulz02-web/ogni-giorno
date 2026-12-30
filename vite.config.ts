/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './', // werkt onder elke repositorynaam op GitHub Pages
  plugins: [react(), VitePWA({
    registerType: 'prompt', // nieuwe versies gaan pas in op het startscherm, nooit midden in een sessie
    includeAssets: ['icoon.svg', 'icoon-180.png'],
    manifest: {
      id: './', name: 'Ogni giorno: Italiaans leren', short_name: 'Ogni giorno', description: 'Elke dag een beetje Italiaans, in 15, 20 of 30 minuten.',
      lang: 'nl', start_url: './', scope: './', display: 'standalone', background_color: '#15130f', theme_color: '#15130f',
      icons: [
        { src: 'icoon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icoon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icoon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: { globPatterns: ['**/*.{js,css,html,svg,png}'] },
  })],
  test: { include: ['tests/**/*.test.ts'] },
})
