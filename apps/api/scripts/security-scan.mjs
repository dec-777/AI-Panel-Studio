import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..", "..", "..");

const KEY_PATTERN = /DEEPSEEK_API_KEY\s*=\s*["']?sk-[^\s"'\n]+/g;
const VITE_KEY = /VITE_DEEPSEEK_API_KEY/g;
const FAIL = (msg) => { console.error(`\x1b[31mFAIL\x1b[0m ${msg}`); process.exit(1); };
const PASS = (msg) => console.log(`\x1b[32mPASS\x1b[0m ${msg}`);

function scanDir(dir, extensions) {
  const results = [];
  try {
    for (const entry of readdirSync(dir)) {
      const fp = join(dir, entry);
      if (entry.startsWith(".") || entry === "node_modules" || entry === "dist") continue;
      const st = statSync(fp);
      if (st.isDirectory()) results.push(...scanDir(fp, extensions));
      else if (extensions.some(e => entry.endsWith(e))) results.push(fp);
    }
  } catch {}
  return results;
}

// TC-SECURITY-001
console.log("\n=== API Key Security Scan ===\n");
const webFiles = [...scanDir(join(root, "apps", "web", "src"), [".ts", ".tsx", ".js", ".jsx", ".css", ".html"])];
let found = false;
for (const f of webFiles) {
  const content = readFileSync(f, "utf-8");
  if (KEY_PATTERN.test(content) || VITE_KEY.test(content)) {
    FAIL(`Frontend source contains API key: ${f}`);
    found = true;
  }
}
if (!found) PASS("Frontend source does not contain DEEPSEEK_API_KEY");

// TC-SECURITY-002
const envExists = existsSync(join(root, ".env"));
if (envExists) {
  const envContent = readFileSync(join(root, ".env"), "utf-8");
  if (KEY_PATTERN.test(envContent)) console.warn("WARN: .env contains real API key (should not be committed)");
}

// TC-SECURITY-003
const gitignore = readFileSync(join(root, ".gitignore"), "utf-8");
if (gitignore.includes(".env")) PASS(".env is gitignored");
else FAIL(".env is NOT gitignored");

// TC-SECURITY-004
const envExample = readFileSync(join(root, ".env.example"), "utf-8");
if (KEY_PATTERN.test(envExample)) FAIL(".env.example contains real API key");
else PASS(".env.example contains variable name but no real key");

if (envExample.includes("DEEPSEEK_API_KEY")) PASS(".env.example includes DEEPSEEK_API_KEY template");
else FAIL(".env.example missing DEEPSEEK_API_KEY");

console.log("\n=== Security scan complete ===\n");
