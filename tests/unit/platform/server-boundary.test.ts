// @vitest-environment node
import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, test } from "vitest";
import { PRODUCT, sourceFiles } from "./source-files";

const options = ts.parseJsonConfigFileContent(
  ts.readConfigFile("tsconfig.json", ts.sys.readFile).config,
  ts.sys,
  process.cwd(),
).options;

const parse = (path: string) =>
  ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true);

function directive(source: ts.SourceFile) {
  const first = source.statements[0];
  return first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression)
    ? first.expression.text
    : undefined;
}

/** Modules loaded at run time: imports, re-exports and literal `import()`. */
function imports(source: ts.SourceFile) {
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly) {
      found.push((node.moduleSpecifier as ts.StringLiteral).text);
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && !node.isTypeOnly) {
      found.push((node.moduleSpecifier as ts.StringLiteral).text);
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [target] = node.arguments;
      if (target && ts.isStringLiteralLike(target)) found.push(target.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

/** The import chain from a client file to a server-only file, if there is one. */
function leak(entry: string): string[] | undefined {
  const seen = new Set<string>();
  const walk = (path: string, chain: string[]): string[] | undefined => {
    if (seen.has(path)) return;
    seen.add(path);
    const source = parse(path);
    // A "use server" file is a call boundary: its code stays on the server.
    if (directive(source) === "use server") return;
    const next = imports(source);
    if (next.includes("server-only")) return [...chain, path];
    for (const specifier of next) {
      const target = ts.resolveModuleName(specifier, resolve(path), options, ts.sys).resolvedModule;
      if (!target || target.isExternalLibraryImport || !/\.[cm]?[jt]sx?$/.test(target.resolvedFileName)) {
        continue;
      }
      const found = walk(relative(process.cwd(), target.resolvedFileName), [...chain, path]);
      if (found) return found;
    }
  };
  return walk(entry, []);
}

const clientFiles = (paths: string[]) =>
  paths.filter((path) => directive(parse(path)) === "use client");

describe("server-only boundary", () => {
  test("no client file reaches a server-only file", () => {
    const entries = clientFiles(sourceFiles(...PRODUCT));
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.map(leak).filter(Boolean)).toEqual([]);
  });

  test("the walk finds a leak through a re-export", () => {
    expect(leak("tests/fixtures/boundary/client.ts")).toHaveLength(3);
  });
});
