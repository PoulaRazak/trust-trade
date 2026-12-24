import { existsSync, readdirSync, statSync } from "node:fs";

/** Product source files, as repository paths with forward slashes. */
export function sourceFiles(...roots: string[]): string[] {
  return roots.flatMap((root) => {
    if (!existsSync(root)) return [];
    if (!statSync(root).isDirectory()) return [root];
    return readdirSync(root)
      .flatMap((name) => sourceFiles(`${root}/${name}`))
      .filter((path) => /\.[cm]?[jt]sx?$/.test(path));
  });
}

export const PRODUCT = [
  "app",
  "components",
  "i18n",
  "modules",
  "platform",
  "instrumentation.ts",
  "proxy.ts",
  "next.config.ts",
];
