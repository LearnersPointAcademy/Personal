import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

export default [
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "public/chrp/index.html",
      "chrp-page-snapshot/**"
    ],
  },
  ...nextCoreWebVitals,
];

