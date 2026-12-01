/**
 * Single source of truth for the Postgres connection string.
 *
 * Nitro's runtimeConfig (fed by NUXT_DATABASE_URL at runtime) wins, then
 * NUXT_DATABASE_URL / DATABASE_URL from the environment. Every DB caller must
 * use this, so the migration guard (server/utils/migrate.ts) and the query path
 * (server/db/index.ts) can never resolve different databases — which is how the
 * live deploy ended up with working reads but a 500-ing migration guard.
 */
export function resolveDatabaseUrl(): string {
  try {
    const cfg = useRuntimeConfig() as any;
    if (cfg.databaseUrl) return cfg.databaseUrl;
  } catch {}
  const env = process.env.NUXT_DATABASE_URL || process.env.DATABASE_URL;
  if (!env) throw new Error("Missing DATABASE_URL (set NUXT_DATABASE_URL or DATABASE_URL env)");
  return env;
}
