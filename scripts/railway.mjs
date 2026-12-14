#!/usr/bin/env node
/**
 * Start command on Railway (see Dockerfile). The laptop still uses `npm start`.
 *
 * Writes .env.local from the service's variables, lets the normal runner load the
 * warehouse (first boot only) and set the admin password, then serves the built site.
 */
import { spawn, spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = process.env;

const stop = (message) => {
  console.error(message);
  process.exit(1);
};

// Guard: this overwrites .env.local, which on a laptop holds the local settings.
if (!env.RAILWAY_ENVIRONMENT_NAME) stop("scripts/railway.mjs is for Railway only. Use npm start.");

// The repository publishes the demo password, so a public site must set its own.
const required = ["DB_HOST", "DB_PORT", "DB_USER", "DB_PASSWORD", "ADMIN_PASSWORD", "SESSION_SECRET"];
const missing = required.filter((key) => !env[key]);
if (missing.length) stop(`Set these variables on the Railway service: ${missing.join(", ")}`);
if (env.ADMIN_PASSWORD === "ebsu-dw-2025") stop("ADMIN_PASSWORD is the published demo password. Choose another.");
if (env.SESSION_SECRET.length < 16) stop("SESSION_SECRET must be at least 16 characters.");

const keys = [...required, "DB_NAME", "ADMIN_USERNAME", "ADMIN_FULL_NAME", "PYTHON_BIN"];
writeFileSync(path.join(ROOT, ".env.local"), keys.filter((k) => env[k]).map((k) => `${k}=${env[k]}\n`).join(""), { mode: 0o600 });

// Loads the warehouse if it is empty and sets the admin password from ADMIN_PASSWORD.
const setup = spawnSync(process.execPath, [path.join(ROOT, "scripts", "start.mjs"), "--reset-admin"], { cwd: ROOT, stdio: "inherit" });
if (setup.status !== 0) process.exit(setup.status ?? 1);

const next = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
const server = spawn(process.execPath, [next, "start", "-H", "0.0.0.0", "-p", env.PORT || "3000"], { cwd: ROOT, stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill(signal));
server.on("exit", (code) => process.exit(code ?? 0));
