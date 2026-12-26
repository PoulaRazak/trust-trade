import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Attributes whose value a visitor reads or hears.
const userFacingAttribute =
  "JSXAttribute[name.name=/^(aria-label|aria-description|aria-roledescription|aria-placeholder|aria-valuetext|alt|title|placeholder)$/]";
const message = "User-facing attribute text must come from a dictionary.";

// Layers and allowed imports (specs/002, contracts/layers-and-checks.md), as data.
// Rows for the same files must use different rules, or the later one replaces the earlier.
const KERNEL = "errors|validation|logging|boundary";
// Alias imports of anything in the project other than the listed platform folders.
const onlyPlatform = (folders) => `^@/(?!platform/(${folders})(/|$))`;
// Parent-relative imports, which would get round the alias rules.
const PARENT = "^\\.\\.(/|$)";
// "./../x" and "a/../x" hide their target from the rules, so every layer rejects them.
const INDIRECT = "(^|/)\\./\\.\\.(/|$)|[^/.][^/]*/\\.\\.(/|$)";

export const layerRules = [
  {
    files: ["app/**", "components/**"],
    deny: [
      "^@/modules/(?![^/]+/(application|contracts)(/|$))",
      "^@/platform/(auth|db|config)(/|$)",
      "^(\\.\\.?/)+([^/]+/)*(platform|modules)(/|$)",
    ],
    message: "Presentation uses application code, contracts and the shared kernel only.",
  },
  {
    files: ["modules/*/application/**"],
    deny: [
      "^@/modules/(?![^/]+/contracts(/|$))",
      "^@/(app|components|i18n)(/|$)",
      "^@/platform/(auth|db|config)(/|$)",
      "^(\\.\\./)+(?!\\.\\./|(data|contracts)(/|$))",
    ],
    message: "Application code uses its own data and contracts, other modules' contracts and the kernel.",
  },
  {
    files: ["modules/*/data/**"],
    deny: [
      onlyPlatform("auth|db|errors|logging"),
      "^(\\.\\./)+(?!\\.\\./|contracts(/|$))",
    ],
    message: "Data access uses platform/auth, db, errors, logging and its own contracts.",
  },
  {
    files: ["platform/db/**"],
    deny: [onlyPlatform("db|config|errors|logging"), PARENT],
    message: "platform/db uses platform/config, errors and logging only.",
  },
  {
    files: ["platform/auth/**"],
    deny: [onlyPlatform("auth|config|errors|logging"), PARENT],
    message: "platform/auth uses platform/config, errors and logging only.",
  },
  {
    files: ["platform/config/**"],
    deny: [onlyPlatform("config|errors|logging"), PARENT],
    message: "platform/config uses errors and logging only.",
  },
  {
    files: ["platform/{errors,validation,logging,boundary}/**"],
    deny: [onlyPlatform(KERNEL), PARENT],
    message: "The shared kernel imports only itself and libraries.",
  },
  {
    files: ["instrumentation.ts"],
    deny: [onlyPlatform(`config|${KERNEL}`), `^\\./(?!platform/(config|${KERNEL})(/|$))`],
    message: "instrumentation.ts uses platform/config and the shared kernel only.",
  },
  {
    files: ["proxy.ts"],
    deny: [
      "^@/(?!platform/auth/refresh$)(platform|modules)(/|$)",
      "^\\./(?!platform/auth/refresh$)(platform|modules)(/|$)",
    ],
    message: "proxy.ts uses platform/auth/refresh only.",
  },
];

const STATIC = "no-restricted-imports";

// `no-restricted-imports` does not look at `import()`.
const layers = {
  rules: {
    "dynamic-imports": {
      meta: { schema: [{ type: "object" }] },
      create: (context) => ({
        ImportExpression(node) {
          const { deny, message } = context.options[0];
          const target = node.source.value ?? node.source.quasis?.[0].value.cooked;
          if (typeof target === "string" && deny.some((regex) => new RegExp(regex, "u").test(target))) {
            context.report({ node, message: `'${target}' import is restricted. ${message}` });
          }
        },
      }),
    },
  },
};

export const layerConfigs = (rows) =>
  rows.map(({ files, deny: own, message, rule = STATIC }) => {
    const deny = [...own, INDIRECT];
    return {
      files,
      rules: {
        [rule]: ["error", { patterns: deny.map((regex) => ({ regex, message })) }],
        // Only for the base rows: an extra row would replace the base row's options.
        ...(rule === STATIC && { "layers/dynamic-imports": ["error", { deny, message }] }),
      },
    };
  });

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
    rules: {
      "react/jsx-no-literals": [
        "error",
        { noStrings: true, ignoreProps: true, allowedStrings: ["·", "|", "/"] },
      ],
      // The rule's `noAttributeStrings` option also flags className, lang, dir and role,
      // so the user-facing attributes are listed here instead.
      "no-restricted-syntax": [
        "error",
        { selector: `${userFacingAttribute} > Literal`, message },
        { selector: `${userFacingAttribute} > JSXExpressionContainer > Literal`, message },
        { selector: `${userFacingAttribute} > JSXExpressionContainer > TemplateLiteral`, message },
      ],
    },
  },
  { plugins: { layers } },
  ...layerConfigs(layerRules),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
