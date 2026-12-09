const { defineConfig } = require("cypress");

// The base URL comes from the environment so the same suite can run against
// the bundled demo app, a staging site or a local dev server.
const baseUrl =
  process.env.BASE_URL || `http://127.0.0.1:${process.env.PORT || 4300}`;

module.exports = defineConfig({
  video: false,
  e2e: {
    baseUrl,
    supportFile: "cypress/support/e2e.ts",
  },
});
