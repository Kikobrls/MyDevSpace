#!/usr/bin/env node
// Creates the single owner account (users + user_profiles + default portfolio)
// directly in the D1 database. Usage:
//   npm run create-owner -- --email owner@example.com --password "secret-pass" --name "Nama Pemilik" --local
// Add --remote instead of --local to target the remote D1 database.
// Optional: --slug my-portfolio, --title "My Portfolio", --db mydevspace-db

import { spawnSync } from "node:child_process";
import { webcrypto } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PBKDF2_ITERATIONS = 100_000;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const projectRoot = resolve(__dirname, "..");
const wranglerBin = join(projectRoot, "node_modules", "wrangler", "bin", "wrangler.js");

function printHelp() {
  console.log(`Usage:
  npm run create-owner -- --email <email> --password <password> --name "<full name>" [options]

Options:
  --local            Target the local D1 database (default)
  --remote           Target the remote D1 database
  --slug <slug>      Portfolio slug (default: derived from --name)
  --title <title>    Portfolio title (default: "<full name> - Portfolio")
  --db <name>        D1 database name (default: mydevspace-db)
  --help             Show this help`);
}

function parseArgs(argv) {
  const args = { local: false, remote: false };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) throw new Error(`Argumen tidak dikenal: ${token}`);
    const key = token.slice(2);
    if (key === "help") {
      args.help = true;
      continue;
    }
    if (key === "local") {
      args.local = true;
      continue;
    }
    if (key === "remote") {
      args.remote = true;
      continue;
    }
    if (["email", "password", "name", "slug", "title", "db"].includes(key)) {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith("--")) {
        throw new Error(`Opsi --${key} membutuhkan nilai.`);
      }
      args[key] = value;
      i += 1;
      continue;
    }
    throw new Error(`Opsi tidak dikenal: --${key}`);
  }
  return args;
}

function toBase64(bytes) {
  return Buffer.from(bytes).toString("base64");
}

async function hashPassword(password) {
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const key = await webcrypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await webcrypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: PBKDF2_ITERATIONS },
    key,
    256,
  );
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${toBase64(salt)}$${toBase64(new Uint8Array(bits))}`;
}

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

function sqlString(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function runWrangler(d1Args) {
  const result = spawnSync(process.execPath, [wranglerBin, ...d1Args], {
    cwd: projectRoot,
    encoding: "utf8",
    env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
  });
  return {
    status: result.status ?? 1,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function extractJson(text) {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end === -1 || end < start) {
    throw new Error("Output wrangler tidak dapat dibaca sebagai JSON.");
  }
  return JSON.parse(text.slice(start, end + 1));
}

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    fail(error.message);
    printHelp();
    return;
  }
  if (args.help) {
    printHelp();
    return;
  }

  if (args.local && args.remote) fail("Pilih salah satu: --local atau --remote.");
  if (!args.local && !args.remote) args.local = true;

  const email = (args.email ?? "").trim().toLowerCase();
  const password = args.password ?? "";
  const fullName = (args.name ?? "").trim();
  const dbName = args.db ?? "mydevspace-db";

  if (!email || !EMAIL_PATTERN.test(email) || email.length > 254) {
    fail("--email wajib diisi dengan format email yang valid.");
  }
  if (password.length < 8) fail("--password minimal 8 karakter.");
  if (password.length > 200) fail("--password maksimal 200 karakter.");
  if (!fullName) fail("--name wajib diisi.");

  const slug = args.slug ? args.slug.trim().toLowerCase() : slugify(fullName) || slugify(email.split("@")[0]);
  if (slug.length < 3 || slug.length > 60 || !SLUG_PATTERN.test(slug)) {
    fail("Slug harus 3-60 karakter, hanya huruf kecil, angka, dan tanda hubung. Berikan --slug.");
  }
  const title = (args.title ?? `${fullName} - Portfolio`).trim().slice(0, 150);

  const targetFlag = args.remote ? "--remote" : "--local";
  const scopeLabel = args.remote ? "remote" : "local";

  // Pre-check for an existing account or slug so the insert below stays clean.
  const existingUser = runWrangler([
    "d1",
    "execute",
    dbName,
    targetFlag,
    "--json",
    "--command",
    `SELECT id FROM users WHERE email = ${sqlString(email)}`,
  ]);
  if (existingUser.status !== 0) {
    fail(`Gagal membaca database ${scopeLabel}.\n${existingUser.stderr || existingUser.stdout}`);
  }
  const userRows = extractJson(existingUser.stdout);
  const existingCount = Number(userRows?.[0]?.results?.length ?? 0);
  if (existingCount > 0) fail(`User dengan email ${email} sudah ada di database ${scopeLabel}.`);

  const passwordHash = await hashPassword(password);
  const now = new Date().toISOString();

  const sql = `-- MyDevSpace owner bootstrap
INSERT INTO users (email, password_hash, created_at, updated_at)
VALUES (${sqlString(email)}, ${sqlString(passwordHash)}, ${sqlString(now)}, ${sqlString(now)});

INSERT INTO user_profiles (user_id, full_name, updated_at)
VALUES ((SELECT id FROM users WHERE email = ${sqlString(email)}), ${sqlString(fullName)}, ${sqlString(now)});

INSERT INTO portfolios (user_id, title, slug, visibility, sections, section_order, created_at, updated_at)
VALUES (
  (SELECT id FROM users WHERE email = ${sqlString(email)}),
  ${sqlString(title)},
  ${sqlString(slug)},
  'private',
  '{"profile":true,"education":true,"skills":true,"experience":true,"projects":true}',
  '["profile","education","skills","experience","projects"]',
  ${sqlString(now)},
  ${sqlString(now)}
);
`;

  const tempDir = mkdtempSync(join(tmpdir(), "mds-owner-"));
  const sqlPath = join(tempDir, "create-owner.sql");
  try {
    writeFileSync(sqlPath, sql, { encoding: "utf8" });
    const result = runWrangler(["d1", "execute", dbName, targetFlag, "--file", sqlPath]);
    if (result.status !== 0) {
      fail(`Gagal membuat owner.\n${result.stderr || result.stdout}`);
    }
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }

  console.log(`Owner dibuat di database ${scopeLabel}: ${email}`);
  console.log(`Portofolio awal: slug "${slug}", judul "${title}" (masih private).`);
  console.log("Jalankan `npm run dev`, lalu login di /login.");
}

main().catch((error) => fail(error?.message ?? String(error)));
