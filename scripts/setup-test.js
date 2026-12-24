/* global jest, expect */

const { dirname } = require("node:path");

jest.setTimeout(180000);

// `ts-node` needs the compiler API which TypeScript 7 doesn't have, so it uses TypeScript 6
// from `eslint-config-webpack`: installing it here would replace the `tsc` of TypeScript 7
process.env.TS_NODE_COMPILER = require.resolve("typescript6", {
  paths: [dirname(require.resolve("eslint-config-webpack/package.json"))],
});

if (!expect.getState().testPath.includes("colors.test.js")) {
  process.env.FORCE_COLOR = 0;
  process.env.NO_COLOR = true;
}
