// Vitest config for the Eval clinic Worker (app/). Tests run inside the Workers runtime
// with a local D1 database; migrations are applied by test/apply-migrations.js.
import path from 'node:path';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-pool-workers';
import { defineConfig } from 'vitest/config';

const appDir = path.resolve(import.meta.dirname, 'app');

export default defineConfig(async () => {
  const migrations = await readD1Migrations(path.join(appDir, 'migrations'));
  return {
    plugins: [
      cloudflareTest({
        wrangler: { configPath: path.join(appDir, 'wrangler.toml') },
        miniflare: {
          bindings: {
            ADMIN_TOKEN: 'test-admin-token',
            VOTE_SALT: 'test-vote-salt',
            TEST_MIGRATIONS: migrations
          }
        }
      })
    ],
    test: {
      include: ['test/app.*.test.js'],
      setupFiles: ['./test/apply-migrations.js'],
      coverage: {
        provider: 'istanbul',
        include: ['app/src/**'],
        reporter: ['text', 'text-summary'],
        thresholds: { lines: 80 }
      }
    }
  };
});
