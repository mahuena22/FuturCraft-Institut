import { db } from "./index";
import { formations } from "./schema";
import { count } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { seedDatabase } from "./seed";

let seedPromise: Promise<void> | null = null;

// Colonnes ajoutées après coup (drizzle/0014) : on les garantit ici aussi pour
// que le code fonctionne même si la migration n'a pas encore été appliquée.
async function ensureLatestColumns() {
  try {
    await db.execute(sql`ALTER TABLE students ADD COLUMN IF NOT EXISTS star_rating INTEGER NOT NULL DEFAULT 1`);
    await db.execute(sql`ALTER TABLE students ADD COLUMN IF NOT EXISTS gallery_images TEXT`);
    await db.execute(sql`ALTER TABLE students ADD COLUMN IF NOT EXISTS practice_video_url TEXT`);
    await db.execute(sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE`);
  } catch (e) {
    console.error("[ensure-seed] colonnes récentes non garanties:", e);
  }
}

export async function ensureDatabaseSeeded() {
  if (!seedPromise) {
    seedPromise = (async () => {
      const rows = await db.select({ c: count() }).from(formations);
      if (Number(rows[0]?.c ?? 0) === 0) {
        await seedDatabase();
      }
      await ensureLatestColumns();
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;
}
