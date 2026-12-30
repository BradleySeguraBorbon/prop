import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Outside src/, so tests never end up in dist/ or in the Docker image
    include: ['test/**/*.test.ts'],
  },
});
