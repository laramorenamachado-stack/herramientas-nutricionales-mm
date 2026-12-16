import path from 'path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Pruebas de la plataforma. Hoy cubren el módulo Lista de compras digital V7 y su integración en la sección de herramientas.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/features/lista-compras-v7/test/setup.ts'],
    clearMocks: true,
    restoreMocks: true,
    // La primera carga de V7 transforma un catálogo grande. En CI de 2 núcleos puede superar los 5 s predeterminados.
    testTimeout: 30000,
    hookTimeout: 30000,
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
