import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Attributes whose value a visitor reads or hears.
const userFacingAttribute =
  "JSXAttribute[name.name=/^(aria-label|aria-description|aria-roledescription|aria-placeholder|aria-valuetext|alt|title|placeholder)$/]";
const message = "User-facing attribute text must come from a dictionary.";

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
