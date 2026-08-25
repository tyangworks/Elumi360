import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const eslintConfig = [
  ...coreWebVitals,
  ...typescript,
  {
    ignores: [
      ".next/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "supabase/.temp/**",
      "site-prototype/**",
      "site-build-root.tar.gz",
      "site-build.tar.gz",
      "site-build.zip",
    ],
  },
];

export default eslintConfig;
