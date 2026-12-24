const path = require("node:path");
const { snapshot } = require("node:test");

// `ts-node` needs the compiler API which TypeScript 7 doesn't have, so it uses TypeScript 6
// from `eslint-config-webpack`: installing it here would replace the `tsc` of TypeScript 7
process.env.TS_NODE_COMPILER = require.resolve("typescript6", {
  paths: [path.dirname(require.resolve("eslint-config-webpack/package.json"))],
});

// The process of the runner loads this file too, and the tests inherit its environment
if (process.env.NODE_TEST_CONTEXT && path.basename(process.argv[1] || "") !== "colors.test.js") {
  process.env.FORCE_COLOR = 0;
  process.env.NO_COLOR = true;
}

snapshot.setDefaultSnapshotSerializers([
  (value) => (typeof value === "string" ? value : JSON.stringify(value, null, 2)),
]);

const [webpackVersion] = require("webpack/package.json").version;
const [devServerVersion] = require("webpack-dev-server/package.json").version;

const testDirectory = path.resolve(__dirname, "../test");

snapshot.setResolveSnapshotPath((testPath) => {
  const [directory] = path.relative(testDirectory, testPath).split(path.sep);
  const devServer = ["help", "serve"].includes(directory) ? `.devServer${devServerVersion}` : "";

  return path.join(
    path.dirname(testPath),
    "__snapshots__",
    `${path.basename(testPath)}.snap${devServer}.webpack${webpackVersion}`,
  );
});
