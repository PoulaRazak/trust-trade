// data-model.md, Change History. Pure: the CLI supplies the files.
const FOLDER = "supabase/migrations/";
const NAME = /^(\d{14})_[a-z][a-z0-9_]*\.sql$/;

const normalise = (content) => content.replace(/\r\n/g, "\n");

const statementsOf = (content) =>
  normalise(content)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/--.*$/gm, "")
    .trim()
    .toLowerCase();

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

    const sql = statementsOf(content);
    if (!sql.startsWith("begin;")) problems.push(`${path}: the first statement must be begin;`);
    if (!sql.endsWith("commit;")) problems.push(`${path}: the last statement must be commit;`);
    if ((sql.match(/^\s*(commit|rollback)\s*;/gm)?.length ?? 0) > 1) {
      problems.push(`${path}: more than one transaction in the file`);
    }
  }

  const present = new Set(files.map((file) => file.path));
  for (const path of mainVersions.keys()) {
    if (!present.has(path)) problems.push(`${path}: removed after it was merged`);
  }
  return problems;
}
