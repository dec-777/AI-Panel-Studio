#!/usr/bin/env node
/**
 * Security Scan — API Key 泄露检查
 *
 * 检查项：
 *   TC-SECURITY-001 前端源码不含 DEEPSEEK_API_KEY
 *   TC-SECURITY-002 前端构建产物不含 DEEPSEEK_API_KEY
 *   TC-SECURITY-003 .env 被 gitignore
 *   TC-SECURITY-004 .env.example 不含真实 key
 */

import { readFileSync, existsSync, statSync } from "fs";
import { readFile, readdir } from "fs/promises";
import { join, extname, dirname } from "path";
import { fileURLToPath } from "url";

// Resolve project root from script location (apps/api/scripts/ → go up 3 levels)
const scriptPath = fileURLToPath(import.meta.url);
const scriptDir = dirname(scriptPath);
const ROOT = join(scriptDir, "..", "..", "..");
const FRONTEND_SRC = join(ROOT, "apps", "web", "src");
const FRONTEND_DIST = join(ROOT, "apps", "web", "dist");
const ENV_EXAMPLE = join(ROOT, ".env.example");
const GITIGNORE = join(ROOT, ".gitignore");

let passed = 0;
let failed = 0;

function check(name, condition, detail = "") {
  if (condition) {
    console.log(`  \x1b[32m✓\x1b[0m ${name}`);
    passed++;
  } else {
    console.log(`  \x1b[31m✗\x1b[0m ${name}${detail ? ` — ${detail}` : ""}`);
    failed++;
  }
}

async function findTextFiles(dir, excludeDirs = ["node_modules", ".git"]) {
  const files = [];
  async function walk(d) {
    let entries;
    try { entries = await readdir(d, { withFileTypes: true }); }
    catch { return; }
    for (const e of entries) {
      if (e.isDirectory() && !excludeDirs.includes(e.name)) {
        await walk(join(d, e.name));
      } else if (e.isFile()) {
        files.push(join(d, e.name));
      }
    }
  }
  await walk(dir);
  return files;
}

function containsApiKey(content) {
  const lines = content.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith("#") || line.trim().startsWith("//") || line.trim().startsWith("/*")) continue;
    // Match real-looking API key assignment
    if (/DEEPSEEK_API_KEY\s*[=:]\s*["']?sk-[a-zA-Z0-9]{20,}/.test(line)) {
      return { found: true, line: i + 1, detail: line.trim().substring(0, 80) };
    }
    // Match non-placeholder values (not "your-..." or empty)
    const match = line.match(/DEEPSEEK_API_KEY\s*[=:]\s*["']([^"']{8,})["']/);
    if (match && !match[1].includes("your-") && !match[1].includes("YOUR_")) {
      return { found: true, line: i + 1, detail: line.trim().substring(0, 80) };
    }
  }
  return { found: false };
}

console.log("\n🔒 AI Panel Studio — Security Scan\n");
console.log("═".repeat(50));

// TC-SECURITY-001: Frontend source
console.log("\n📋 TC-SECURITY-001: 前端源码不含 DEEPSEEK_API_KEY");
try {
  const frontendFiles = await findTextFiles(FRONTEND_SRC);
  let sourceLeak = false;
  for (const f of frontendFiles) {
    const content = await readFile(f, "utf-8");
    const result = containsApiKey(content);
    if (result.found) {
      check(`前端源文件 ${f.replace(ROOT, "")}:${result.line} 疑似泄露`, false, result.detail);
      sourceLeak = true;
    }
  }
  if (!sourceLeak) {
    check(`前端源文件 (${frontendFiles.length} 个) 均未发现 API Key`, true);
  }
} catch (err) {
  check("前端源码目录不可读（可能尚未创建）", false, err.message);
}

// TC-SECURITY-002: Frontend build output
console.log("\n📋 TC-SECURITY-002: 前端构建产物不含 DEEPSEEK_API_KEY");
if (existsSync(FRONTEND_DIST)) {
  const distFiles = await findTextFiles(FRONTEND_DIST);
  let distLeak = false;
  for (const f of distFiles) {
    const ext = extname(f);
    if (![".js", ".mjs", ".cjs", ".html", ".css", ".json", ".txt"].includes(ext)) continue;
    const content = await readFile(f, "utf-8");
    const result = containsApiKey(content);
    if (result.found) {
      check(`构建产物 ${f.replace(ROOT, "")}:${result.line} 疑似泄露`, false, result.detail);
      distLeak = true;
    }
  }
  if (!distLeak) {
    check(`构建产物 (${distFiles.length} 个) 均未发现 API Key`, true);
  }
} else {
  check("前端构建产物目录不存在（跳过，构建后自动检查）", true);
}

// TC-SECURITY-003: .env gitignored
console.log("\n📋 TC-SECURITY-003: .env 被 gitignore");
try {
  const gi = readFileSync(GITIGNORE, "utf-8");
  const lines = gi.split("\n").map(l => l.trim());
  check(".env 在 .gitignore 中", lines.some(l => l === ".env"));
  check(".env.local 在 .gitignore 中", lines.some(l => l === ".env.local"));
  check(".env.*.local 通配在 .gitignore 中", lines.some(l => l.includes(".env.*.local")));
} catch (err) {
  check(".gitignore 不可读", false, err.message);
}

// TC-SECURITY-004: .env.example no real key
console.log("\n📋 TC-SECURITY-004: .env.example 不含真实 key");
try {
  const exampleContent = readFileSync(ENV_EXAMPLE, "utf-8");
  let hasPlaceholder = false;
  let hasRealKey = false;
  for (const line of exampleContent.split("\n")) {
    if (line.includes("DEEPSEEK_API_KEY=")) {
      const value = line.split("=")[1]?.trim();
      if (value && (value.includes("your-") || value.includes("YOUR_") || value === "")) {
        hasPlaceholder = true;
      } else if (value && value.length > 10 && !value.startsWith("#")) {
        hasRealKey = true;
      }
    }
  }
  check(".env.example 使用占位符而非真实 key", hasPlaceholder && !hasRealKey);
} catch (err) {
  check(".env.example 不可读", false, err.message);
}

console.log("\n" + "═".repeat(50));
console.log(`\n📊 结果: ${passed} 通过 / ${failed} 失败 / ${passed + failed} 总计\n`);

process.exit(failed > 0 ? 1 : 0);
