import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const at = (f) => resolve(import.meta.dirname, f);

// Die 404-Seite wird von GitHub unter jeder Adresse ausgeliefert, deshalb der feste Pfad statt './'.
export default defineConfig({
  base: '/Voltagee/',
  server: { open: false },
  build: { target: 'es2022', rollupOptions: { input: { main: at('index.html'), datenschutz: at('datenschutz.html'), fehler: at('404.html') } } },
});
