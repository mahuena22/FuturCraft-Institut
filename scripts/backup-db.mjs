// Database backup script — runs pg_dump against DATABASE_URL
// Usage: node scripts/backup-db.mjs
// Requires: pg_dump installed (PostgreSQL client tools)
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const env = fs.readFileSync(".env.local", "utf8");
const match = env.match(/DATABASE_URL=(.+)/);
const url = match ? match[1].trim().replace(/^"|"$/g, "") : process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL introuvable"); process.exit(1); }

const backupDir = path.join(process.cwd(), "backups");
fs.mkdirSync(backupDir, { recursive: true });
const filename = `futurcraft-${new Date().toISOString().replace(/[:.]/g, "-")}.sql`;
const filepath = path.join(backupDir, filename);

console.log("Backing up to", filepath);
try {
  execFileSync("pg_dump", [url, "-f", filepath, "--no-owner", "--no-acl"], { stdio: "inherit" });
  console.log("Backup completed:", filepath);
} catch (e) {
  console.error("pg_dump failed (is PostgreSQL client installed?):", e.message);
  process.exit(1);
}
