import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['packages/*/test/**/*.test.ts', 'apps/*/test/**/*.test.ts'],
          exclude: ['**/*.sandbox.test.ts', '**/node_modules/**'],
        },
      },
      {
        // Runs hostile programs in real containers. Needs Docker and `pnpm sandbox:build`.
        test: {
          name: 'sandbox',
          include: ['apps/judge/test/**/*.sandbox.test.ts'],
          testTimeout: 90_000,
          fileParallelism: false,
        },
      },
    ],
  },
});
