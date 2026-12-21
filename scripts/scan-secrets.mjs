import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { findValues, scanHistory } from "./lib/scan-secrets.mjs";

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

if (modes.includes("--build")) {
  if (!existsSync(".next/static")) {
    console.error("check:secrets needs a build. Run: npm run build");
    process.exit(1);
  }
  // Everything a browser can receive: bundles, public files and prerendered pages.
  const files = [
    ...read(".next/static"),
    ...read("public"),
    ...read(".next/server/app", (name) => /\.(html|rsc|body)$/.test(name)),
  ];
  findings.push(
    ...findValues(files, [
      { name: "DATABASE_URL", value: process.env.DATABASE_URL },
      { name: "TT_SECRET_SENTINEL", value: sentinel },
    ]),
  );
}

if (modes.includes("--history")) {
  const log = execFileSync("git", ["log", "-p", "--all", "--no-color"], {
    encoding: "utf8",
    maxBuffer: 1024 ** 3,
  });
  findings.push(...scanHistory(log, sentinel));
}

for (const { file, pattern } of findings) console.error(`${file}: ${pattern}`);
if (findings.length) process.exit(1);
console.log("No secrets found.");
