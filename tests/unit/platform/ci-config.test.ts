// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

const scripts: Record<string, string> = JSON.parse(readFileSync("package.json", "utf8")).scripts;
const path = ".github/workflows/ci.yml";
const workflow = existsSync(path) ? readFileSync(path, "utf8").replace(/\r\n/g, "\n") : "";

const runs = (script: string) =>
  [...script.matchAll(/npm (?:run )?([\w:]+)/g)].map((match) => match[1]);

const jobs = (workflow.split(/^jobs:\n/m)[1] ?? "").split(/^(?= {2}[\w-]+:\n)/m).filter(Boolean);

describe("check scripts and CI workflow", () => {
  test("check runs lint, build, then test", () => {
    expect(runs(scripts.check ?? "")).toEqual(["lint", "build", "test"]);
  });

  test("check:ci adds everything CI runs without a browser", () => {
    if (!scripts["check:ci"]) return;
    expect(runs(scripts["check:ci"])).toEqual([
      "check",
      "check:secrets",
      "check:migrations",
      "test:db",
    ]);
  });

  test("runs on pull requests and on pushes to main, with read-only permissions", () => {
    expect(workflow).toMatch(/^on:\n {2}pull_request:\n {2}push:\n {4}branches: \[main\]\n/m);
    expect(workflow).toMatch(/^permissions:\n {2}contents: read\n/m);
  });

  test("every job has a timeout of 10 minutes or less", () => {
    expect(jobs.length).toBeGreaterThan(0);
    for (const job of jobs) {
      const minutes = Number(job.match(/^ {4}timeout-minutes: (\d+)$/m)?.[1]);
      expect(minutes, job.split("\n")[0]).toBeGreaterThan(0);
      expect(minutes).toBeLessThanOrEqual(10);
    }
  });

  test("the e2e job tests the public pages before it starts the stack", () => {
    const job = jobs.find((text) => text.trimStart().startsWith("e2e:")) ?? "";
    const steps = ["--project=chromium", "npm run db:start", "npm run test:e2e:accounts", "npm run db:stop"];
    const places = steps.map((step) => job.indexOf(step));
    expect(places.every((place) => place > 0)).toBe(true);
    expect(places).toEqual([...places].sort((a, b) => a - b));
  });

  test("actions are pinned: first-party by major tag, third-party by commit", () => {
    const uses = [...workflow.matchAll(/uses:\s*(\S+)/g)].map((match) => match[1]);
    expect(uses.length).toBeGreaterThan(0);
    for (const action of uses) {
      expect(action).toMatch(
        action.startsWith("actions/") ? /^actions\/[\w-]+@v\d+$/ : /@[0-9a-f]{40}$/,
      );
    }
  });
});
