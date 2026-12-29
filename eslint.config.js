import js from "@eslint/js";
import pluginQuery from "@tanstack/eslint-plugin-query";
import pluginRouter from "@tanstack/eslint-plugin-router";
import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import unusedImports from "eslint-plugin-unused-imports";
import globals from "globals";
import tseslint from "typescript-eslint";

import { noUntypedStringComparison } from "./eslint-rules/no-untyped-string-comparison.js";

// Strings that a library takes unchecked, so a typo compiles. Each has a typed helper.
const UNTYPED_NAMES = [
  {
    selector:
      "CallExpression[callee.object.name='keymap'][callee.property.name='of']",
    message: "Use `createKeymap` (create-keymap.ts): its keys are typed.",
  },
  {
    selector:
      "CallExpression[callee.property.name='is'][arguments.0.type='Literal']",
    message: "Use `isNode` (syntax-tree.ts): its names are typed.",
  },
  {
    selector: "CallExpression[callee.property.name=/^getChild(ren)?$/]",
    message:
      "Use `getChild` or `getChildren` of syntax-tree.ts: their names are typed.",
  },
  {
    selector:
      "BinaryExpression[operator=/^[!=]==?$/] > MemberExpression[property.name='key']",
    message: "Use `isKey` (lib/keyboard.ts): its keys are typed.",
  },
];
const NO_DARK_CLASSES = {
  selector:
    ":matches(Literal[value=/\\bdark:/], TemplateElement[value.raw=/\\bdark:/])",
  message:
    "No `dark:` classes: add a mode token to styles/index.css (`:root` and `.dark`) and use that.",
};

export default defineConfig([
  globalIgnores([
    "dist",
    "dev-dist",
    "src/routeTree.gen.ts",
    ".agents",
    ".claude",
  ]),
  reactHooks.configs.flat["recommended-latest"],
  ...pluginQuery.configs["flat/recommended"],
  ...pluginRouter.configs["flat/recommended"],
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx,js}"],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      "simple-import-sort": simpleImportSort,
      "unused-imports": unusedImports,
    },
    rules: {
      "simple-import-sort/imports": [
        "error",
        {
          groups: [
            ["^react", "^node", "^@?\\w"], // React and other external packages
            ["^~"], // Internal imports (e.g., `~/`)
            ["^\\.\\.(?!/?$)", "^\\./"], // Parent imports, followed by other relative imports.
            ["^\\u0000"], // Side effect imports
            ["^.+\\.?(css)$"], // Style imports
          ],
        },
      ],
      "simple-import-sort/exports": "error",
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/consistent-type-imports": [
        "warn",
        {
          prefer: "type-imports",
          fixStyle: "inline-type-imports",
        },
      ],
      "no-unused-vars": "off",
      "no-duplicate-imports": "error",
      "unused-imports/no-unused-imports": "error",
      "unused-imports/no-unused-vars": [
        "warn",
        {
          vars: "all",
          varsIgnorePattern: "^_",
          args: "after-used",
          argsIgnorePattern: "^_",
        },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      // Light and dark differ only in the tokens of styles/index.css (the mode tokens), never in `dark:` classes.
      "no-restricted-syntax": ["error", NO_DARK_CLASSES, ...UNTYPED_NAMES],
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-deprecated": "warn",
      // A forgotten `await` hides an error, and in `api/` it can end a transaction too early.
      "@typescript-eslint/await-thenable": "error",
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
    },
  },
  {
    // The typed helpers themselves.
    files: [
      "src/pages/note/editor/create-keymap.ts",
      "src/pages/note/editor/syntax-tree.ts",
    ],
    rules: { "no-restricted-syntax": ["error", NO_DARK_CLASSES] },
  },
  {
    // `any` that comes from a library turns off every check after it.
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-unsafe-argument": "error",
      "@typescript-eslint/no-unsafe-assignment": "error",
      "@typescript-eslint/no-unsafe-call": "error",
      "@typescript-eslint/no-unsafe-member-access": "error",
      "@typescript-eslint/no-unsafe-return": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
    },
  },
  {
    // A string compared with a literal must be typed as a union of literals, or compared through a constant.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/ui/**"],
    plugins: {
      devnote: {
        rules: { "no-untyped-string-comparison": noUntypedStringComparison },
      },
    },
    rules: {
      "devnote/no-untyped-string-comparison": "error",
    },
  },
]);
