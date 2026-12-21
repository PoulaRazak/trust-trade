import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { checkMigrations } from "./lib/check-migrations.mjs";

const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const lines = (output) => output.split("\n").filter(Boolean);

try {
  git("rev-parse", "--verify", "origin/main");
} catch {
  console.error("check:migrations needs origin/main. Run: git fetch origin main");
  process.exit(1);
}

const main = new Map(
  lines(git("ls-tree", "-r", "--name-only", "origin/main", "--", "supabase/migrations"))
    .filter((path) => path.endsWith(".sql"))
    .map((path) => [path, git("show", `origin/main:${path}`)]),
);

// Tracked and new files, so a migration is checked before it is committed.
const files = lines(git("ls-files", "--cached", "--others", "--exclude-standard", "--", "supabase"))
  .filter((path) => path.startsWith("supabase/migrations/") || /(^|\/)\d{14}_[^/]*\.sql$/.test(path))
  .filter((path) => existsSync(path) && !path.endsWith(".gitkeep"))
  .map((path) => ({ path, content: readFileSync(path, "utf8") }));

const problems = checkMigrations(files, main);
for (const problem of problems) console.error(problem);
if (problems.length) process.exit(1);
console.log(`Migrations are in order (${files.length} checked).`);
