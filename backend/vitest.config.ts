import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup/load-env.ts'],
    clearMocks: true,
    // Las pruebas de integración comparten la base de datos de pruebas y la
    // truncan en cada caso; se ejecutan en serie para evitar interferencias.
    fileParallelism: false,
  },
});
