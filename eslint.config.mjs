import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import boundaries from "eslint-plugin-boundaries";

// Batas lapisan sesuai docs/02-technical/architecture.md.
// `boundaries/dependencies` memeriksa import antar-folder (alias maupun relatif),
// `no-restricted-imports` memeriksa library luar yang tidak boleh dipakai sebuah lapisan.

const layerPaths = (...layers) =>
  layers.flatMap((layer) => [`@/${layer}`, `@/${layer}/*`]);

const restrict = (message, ...patterns) => ({ group: patterns, message });

const frameworkPackages = [
  "next",
  "next/*",
  "react",
  "react/*",
  "react-dom",
  "react-dom/*",
  "drizzle-orm",
  "drizzle-orm/*",
  "drizzle-kit",
  "postgres",
  "better-auth",
  "better-auth/*",
];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
  ]),
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      "import/resolver": {
        typescript: { alwaysTryTypes: true, project: "./tsconfig.json" },
      },
      "boundaries/elements": [
        { type: "domain", pattern: "src/domain" },
        { type: "application", pattern: "src/application" },
        { type: "infrastructure", pattern: "src/infrastructure" },
        { type: "presentation", pattern: "src/presentation" },
        { type: "app", pattern: "src/app" },
        { type: "content", pattern: "src/content" },
        { type: "lib", pattern: "src/lib" },
      ],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            {
              from: { element: { type: "domain" } },
              allow: { to: { element: { type: "domain" } } },
            },
            {
              from: { element: { type: "application" } },
              allow: { to: { element: { types: ["domain", "application"] } } },
            },
            {
              from: { element: { type: "infrastructure" } },
              allow: {
                to: {
                  element: {
                    types: ["domain", "application", "infrastructure", "lib"],
                  },
                },
              },
            },
            {
              from: { element: { type: "presentation" } },
              allow: {
                to: {
                  element: {
                    types: [
                      "domain",
                      "application",
                      "presentation",
                      "content",
                      "lib",
                    ],
                  },
                },
              },
            },
            {
              from: { element: { type: "app" } },
              allow: {
                to: {
                  element: {
                    types: [
                      "domain",
                      "application",
                      "presentation",
                      "content",
                      "lib",
                      "app",
                    ],
                  },
                },
              },
            },
            {
              from: { element: { type: "content" } },
              allow: { to: { element: { types: ["domain", "content"] } } },
            },
            {
              from: { element: { type: "lib" } },
              allow: {
                to: {
                  element: {
                    types: ["domain", "application", "infrastructure", "lib"],
                  },
                },
              },
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            restrict(
              "domain hanya berisi TypeScript murni: jangan import Next.js, React, Drizzle, Better Auth, atau Zod.",
              ...frameworkPackages,
              "zod",
              "zod/*",
            ),
            restrict(
              "domain tidak boleh bergantung pada lapisan lain.",
              ...layerPaths(
                "application",
                "infrastructure",
                "presentation",
                "app",
                "lib",
                "content",
              ),
            ),
          ],
        },
      ],
    },
  },
  {
    files: ["src/application/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            restrict(
              "application hanya boleh memakai domain dan Zod: jangan import Next.js, React, Drizzle, atau Better Auth.",
              ...frameworkPackages,
            ),
            restrict(
              "application hanya boleh bergantung pada domain.",
              ...layerPaths(
                "infrastructure",
                "presentation",
                "app",
                "lib",
                "content",
              ),
            ),
          ],
        },
      ],
    },
  },
  {
    files: ["src/infrastructure/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            restrict(
              "infrastructure tidak boleh bergantung pada presentation.",
              ...layerPaths("presentation", "app"),
            ),
          ],
        },
      ],
    },
  },
  {
    files: ["src/presentation/**/*.{ts,tsx}", "src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            restrict(
              "presentation tidak boleh import infrastructure langsung; pakai use case lewat @/lib/container.",
              ...layerPaths("infrastructure"),
            ),
          ],
        },
      ],
    },
  },
]);
