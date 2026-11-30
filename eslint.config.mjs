import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// `files` sengaja tidak memuat .cjs: next/core-web-vitals hanya mencakup
// js,jsx,mjs,ts,tsx,mts,cts. Menyertakan .cjs membuat aturan react-hooks
// dipasang pada file yang tidak punya plugin tersebut, dan ESLint melempar
// "could not find plugin react-hooks".
const LINTABLE = ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: LINTABLE,
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_"
        }
      ],
      // Aturan React Compiler bawaan eslint-config-next 16 masih memunculkan
      // temuan pada kode warisan. Dilonggarkan ke warn (pola sama seperti
      // umrahqu-marketplace) sampai kode dibersihkan.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/set-state-in-render": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/error-boundaries": "warn",
      "react-hooks/static-components": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/rules-of-hooks": "warn",
      "react/no-unescaped-entities": "warn",
      "prefer-const": "warn",
      "@typescript-eslint/no-require-imports": "warn",
      // Override proyek (sebelumnya di .eslintrc)
      "react/no-children-prop": "off",
      "react-hooks/exhaustive-deps": "off",
      "@next/next/no-img-element": "off"
    }
  },
  {
    // CommonJS di scripts/ wajar memakai require().
    files: ["scripts/**/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" }
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "public/sw.js"])
]);

export default eslintConfig;
