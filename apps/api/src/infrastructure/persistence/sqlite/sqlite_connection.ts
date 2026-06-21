import Database from "better-sqlite3";
import { runMigrations } from "./run_migrations.js";
import path from "node:path";

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    const dbPath = process.env.DATABASE_PATH || path.resolve("../../data/app.db");
    const dir = path.dirname(dbPath);
    // ensure directory exists
    import("node:fs").then(fs => fs.mkdirSync(dir, { recursive: true }));
    _db = new Database(dbPath);
    _db.pragma("journal_mode = WAL");
    _db.pragma("foreign_keys = ON");
    runMigrations(_db);
    console.log(`📦 SQLite connected: ${dbPath}`);
  }
  return _db;
}

export function closeDb(): void {
  _db?.close();
  _db = null;
}
