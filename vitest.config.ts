import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/unit/**/*.test.ts'],
    environment: 'node',
    coverage: {
      include: ['src/leetcode/**', 'src/utils/**', 'src/models/**', 'src/services/**'],
    },
  },
});