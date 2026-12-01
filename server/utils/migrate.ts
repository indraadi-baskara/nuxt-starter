import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { useStorage } from "#internal/nitro";
import { resolveDatabaseUrl } from "./dbUrl";

let migrated = false;
let migrating: Promise<void> | null = null;

export async function ensureMigrated(): Promise<void> {
  if (migrated) return;
  if (migrating) return migrating;
  migrating = (async () => {
    // Same resolver as the query path — never let the guard point at a different DB.
    let url: string;
    try {
      url = resolveDatabaseUrl();
    } catch {
      console.warn("[migrate] skip: no DATABASE_URL");
      return;
    }
    const { neon } = await import("@neondatabase/serverless");
    const sql_client = neon(url);
    try {
      // Check if tables exist
      const check = await sql_client`SELECT to_regclass('public.\"user\"') as exists_col`;
      const loadSql = async (name: string) => {
        for (const key of ["assets:migrations", "assets:server", "raw"] as const) {
          try {
            const storage = useStorage(key as any);
            const v = (await storage.getItem(name)) as string | null;
            if (v) return v;
          } catch {}
        }
        return await readFile(join(process.cwd(), `server/db/migrations/${name}`), "utf8");
      };
      const runChunks = async (sql: string) => {
        const chunks = sql.split("--> statement-breakpoint").map(s => s.trim()).filter(Boolean);
        for (const chunk of chunks) {
          if (!chunk) continue;
          try { await (sql_client as any).query(chunk, []); } catch (e: any) {
            if (!/already exists/i.test(e.message)) throw e;
          }
        }
      };
      if (!(check as any[])[0]?.exists_col) {
        console.log("[migrate] tables missing — running initial migration");
        const sql = await loadSql("0000_deep_dreaming_celestial.sql");
        await runChunks(sql);
        console.log("[migrate] 0000 done");
      }
      // incremental: ensure bengkel_pricing exists
      const check2 = await sql_client`SELECT to_regclass('public.bengkel_pricing') as c`;
      if (!(check2 as any[])[0]?.c) {
        console.log("[migrate] bengkel_pricing missing — running 0001");
        try {
          const sql1 = await loadSql("0001_daffy_quasimodo.sql");
          await runChunks(sql1);
        } catch (e: any) { console.warn("[migrate] 0001 warn:", e.message?.slice(0,200)) }
      }
      // incremental: serial orderId columns
      try {
        const cols = await sql_client`SELECT column_name FROM information_schema.columns WHERE table_name='serial' AND column_name='orderId'` as any[];
        if (!cols.length) {
          console.log("[migrate] serial.orderId missing — running 0002");
          const sql2 = await loadSql("0002_optimal_clint_barton.sql");
          await runChunks(sql2);
        }
      } catch (e: any) { console.warn("[migrate] 0002 warn:", e.message?.slice(0,200)) }
      // seed B2B pricing if empty
      try {
        const cnt = await sql_client`SELECT count(*)::int as n FROM bengkel_pricing` as any[];
        if (!cnt[0]?.n) {
          console.log("[migrate] seeding B2B pricing tiers");
          const prods = await sql_client`SELECT sku, price FROM product` as any[];
          for (const p of prods) {
            const base = Number(p.price);
            const tiers: Array<[string, number]> = [["tier-1", 0.08], ["tier-2", 0.12], ["tier-3", 0.18]];
            for (const [tier, disc] of tiers) {
              const b2b = Math.round(base * (1 - disc));
              const id = `bp_${p.sku}_${tier}`;
              await sql_client`INSERT INTO bengkel_pricing (id, sku, tier, price) VALUES (${id}, ${p.sku}, ${tier}, ${b2b}) ON CONFLICT (id) DO NOTHING`;
            }
          }
        }
      } catch (e: any) { console.warn("[migrate] seed B2B warn:", e.message?.slice(0,200)) }
      migrated = true;
    } catch (e: any) {
      const cause = e?.cause?.code || e?.cause?.message || e?.sourceError?.code || "-";
      const host = (() => { try { return new URL(url).host } catch { return "(unparsable url)" } })();
      // Fail open. Migrations also run at build time (netlify.toml), so a guard
      // hiccup must not 500 every route that awaits it — the real query below
      // will surface a genuine outage with proper context. Skip retries in this
      // instance so a dead endpoint doesn't add a failed fetch to every request.
      migrated = true;
      console.error(`[migrate] guard failed, continuing without it — host=${host} cause=${cause}:`, e.message?.slice(0, 500));
    }
  })();
  return migrating;
}
