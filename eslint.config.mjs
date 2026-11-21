import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

/**
 * `next lint` was never configured, so `npm run lint` dropped into an
 * interactive prompt and never ran. This is the flat config it was asking for:
 * core-web-vitals brings the react-hooks and jsx-a11y rules, which are the ones
 * that catch real bugs rather than style.
 */
const config = [
  {
    ignores: [
      // every build folder, including the per-port ones in next.config.mjs
      ".next/**",
      ".next-*/**",
      "node_modules/**",
      "next-env.d.ts",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];

export default config;
