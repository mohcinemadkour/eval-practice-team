// Applies D1 migrations before the app tests run (idempotent: already-applied ones are skipped).
import { applyD1Migrations } from 'cloudflare:test';
import { env } from 'cloudflare:workers';

await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
