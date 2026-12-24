// data-model.md, Change History. Pure: the CLI supplies the files.
const FOLDER = "supabase/migrations/";
const NAME = /^(\d{14})_[a-z][a-z0-9_]*\.sql$/;

const normalise = (content) => content.replace(/\r\n/g, "\n");

// Comments, strings, quoted names and dollar-quoted bodies may hold any text, including "commit;".
const COMMENT_OR_QUOTED =
  /--[^\n]*|\/\*[\s\S]*?\*\/|\be'(?:\\[\s\S]|''|[^'\\])*'|'(?:''|[^'])*'|"(?:""|[^"])*"|\$([a-z_]\w*)?\$[\s\S]*?\$\1\$/gi;
const TRANSACTION_CONTROL =
  /^(begin|start\s+transaction|commit|end|abort|prepare\s+transaction|rollback(?!\s+to\b))\b/;

const statementsOf = (content) =>
  normalise(content)
    .replace(COMMENT_OR_QUOTED, (text) => (/^(--|\/\*)/.test(text) ? " " : "''"))
    .toLowerCase()
    .split(";")
    .map((statement) => statement.trim());

const nameOf = (path) => path.slice(path.lastIndexOf("/") + 1);
const inFolder = (path) => path === `${FOLDER}${nameOf(path)}`;

/**
 * @param {{ path: string, content: string }[]} files every migration-like file in the working copy
 * @param {Map<string, string>} mainVersions path to content of each migration already on main
 * @returns {string[]} one line per problem
 */
export function checkMigrations(files, mainVersions) {
  const problems = [];
  const newest = [...mainVersions.keys()]
    .map((path) => nameOf(path).match(NAME)?.[1] ?? "")
    .sort()
    .at(-1);
  const seen = new Set();

  for (const { path, content } of files) {
    if (!inFolder(path)) {
      problems.push(`${path}: migration files must be in ${FOLDER}`);
      continue;
    }
    const version = nameOf(path).match(NAME)?.[1];
    if (!version) {
      problems.push(`${path}: file name must be <14 digits>_<snake_case>.sql`);
      continue;
    }
    if (seen.has(version)) problems.push(`${path}: version ${version} is used twice`);
    seen.add(version);

    const merged = mainVersions.get(path);
    if (merged !== undefined) {
      if (normalise(merged) !== normalise(content)) {
        problems.push(`${path}: changed after it was merged; add a new migration instead`);
      }
      continue;
    }
    if (newest && version <= newest) {
      problems.push(`${path}: version ${version} is not newer than ${newest} on main`);
    }

    // The text after the last semicolon is empty in a complete file.
    const statements = statementsOf(content);
    const complete = statements.at(-1) === "" && statements.at(-2) === "commit";
    if (statements[0] !== "begin") problems.push(`${path}: the first statement must be begin;`);
    if (!complete) problems.push(`${path}: the last statement must be commit;`);
    if (statements.slice(1, -2).some((statement) => TRANSACTION_CONTROL.test(statement))) {
      problems.push(`${path}: more than one transaction in the file`);
    }
  }

  const present = new Set(files.map((file) => file.path));
  for (const path of mainVersions.keys()) {
    if (!present.has(path)) problems.push(`${path}: removed after it was merged`);
  }
  return problems;
}
