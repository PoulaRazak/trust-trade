import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { findValues, isUsable, scanHistory } from "./lib/scan-secrets.mjs";

// So that a local run checks the real local values too. Existing variables win.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const modes = process.argv.slice(2);
const sentinel = process.env.TT_SECRET_SENTINEL;
const findings = [];

const read = (folder, keep = () => true) =>
  existsSync(folder)
    ? readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && keep(entry.name))
        .map((entry) => {
          const path = join(entry.parentPath, entry.name);
          return { path, content: readFileSync(path, "utf8") };
        })
    : [];

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

if (modes.includes("--build")) {
  if (!existsSync(".next/static")) fail("check:secrets needs a build. Run: npm run build");
  const needles = [
    { name: "DATABASE_URL", value: process.env.DATABASE_URL },
    { name: "TT_SECRET_SENTINEL", value: sentinel },
  ];
  if (!needles.some(isUsable)) {
    fail("check:secrets has no value to look for. Set DATABASE_URL in .env.local.");
  }
  // Everything a browser can receive: bundles, public files and prerendered pages.
  const files = [
    ...read(".next/static"),
    ...read("public"),
    ...read(".next/server/app", (name) => /\.(html|rsc|body)$/.test(name)),
  ];
  findings.push(...findValues(files, needles));
}

if (modes.includes("--history")) {
  const shallow = execFileSync("git", ["rev-parse", "--is-shallow-repository"], { encoding: "utf8" });
  if (shallow.trim() === "true") {
    fail("check:secrets needs the whole history. Run: git fetch --unshallow");
  }
  // -m shows what a merge commit itself changed.
  const log = execFileSync("git", ["log", "-p", "-m", "--all", "--no-color"], {
    encoding: "utf8",
    maxBuffer: 1024 ** 3,
  });
  findings.push(...scanHistory(log, sentinel));
}

for (const { file, pattern } of findings) console.error(`${file}: ${pattern}`);
if (findings.length) process.exit(1);
console.log("No secrets found.");
