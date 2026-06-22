import Database from "better-sqlite3";
import { runMigrations } from "./run_migrations.js";
import path from "node:path";
import { mkdirSync } from "node:fs";

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    const dbPath = process.env.DATABASE_PATH || path.resolve("../../data/app.db");
    try {
      mkdirSync(path.dirname(dbPath), { recursive: true });
      _db = new Database(dbPath);
      _db.pragma("journal_mode = WAL");
      _db.pragma("foreign_keys = ON");
      _db.prepare("SELECT 1").get();
      runMigrations(_db);
      console.log(`📦 SQLite connected: ${dbPath}`);
    } catch (e: any) {
      console.error(`\n❌ 数据库连接失败: ${dbPath}`);
      console.error(`   错误: ${e.message} (code: ${e.code || "N/A"})`);
      if (e.code === "SQLITE_CANTOPEN") console.error("   可能原因: 目录无写入权限或磁盘空间不足");
      else if (e.code === "SQLITE_NOTADB") console.error("   可能原因: 文件已损坏，非有效 SQLite 数据库");
      else if (e.code === "ENOENT") console.error("   可能原因: 父目录不存在且无法创建");
      process.exit(1);
    }
  }
  return _db;
}

export function closeDb(): void {
  _db?.close();
  _db = null;
}
