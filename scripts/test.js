// Runs the tests using the test runner of Node.js:
//   node scripts/test.js [--coverage] [--update-snapshots] [part of a path]... [options of Node.js]...

const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { version } = require("webpack");
const cleanupTest = require("./cleanup-test");

const rootDirectory = path.resolve(__dirname, "..");
const testDirectory = path.join(rootDirectory, "test", path.sep);
const ownOptions = new Set(["--coverage", "--update-snapshots"]);
const args = process.argv.slice(2).filter((arg) => !ownOptions.has(arg));
const isCoverage = process.argv.includes("--coverage");
const isUpdate = process.argv.includes("--update-snapshots");
// An option can have a value after a space, so everything after the first one is for Node.js
const optionsStart = args.findIndex((arg) => arg.startsWith("-"));
const options = optionsStart === -1 ? [] : args.slice(optionsStart);
const filters = args.slice(0, args.length - options.length).map((arg) => path.normalize(arg));
const [major] = process.versions.node.split(".").map(Number);

/**
 * @param {string} directory directory
 * @returns {string[]} test files in the directory
 */
const findTests = (directory) =>
  fs.readdirSync(path.join(rootDirectory, directory), { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      // The tests generate projects in `create-webpack-app-testing`
      return ["node_modules", "create-webpack-app-testing"].includes(entry.name)
        ? []
        : findTests(file);
    }

    return /\.test\.m?js$/.test(entry.name) ? [file] : [];
  });

const isFile = (filter) => fs.statSync(filter, { throwIfNoEntry: false })?.isFile();
// A file can be outside of the `test` directory, e.g. the smoke tests
const files = [
  ...filters.filter((filter) => isFile(filter)),
  ...findTests("test").filter(
    (file) =>
      filters.length === 0 || filters.some((filter) => !isFile(filter) && file.includes(filter)),
  ),
];

if (files.length === 0) {
  console.error(`No tests found for '${filters.join("', '")}'`);
  process.exit(1);
}

if (isCoverage) {
  fs.mkdirSync(path.join(rootDirectory, "coverage"), { recursive: true });
}

console.log(`Running tests for webpack @${version}`);

const { status } = spawnSync(
  process.execPath,
  [
    "--enable-source-maps",
    "--disable-warning=ExperimentalWarning",
    "--experimental-test-module-mocks",
    // Snapshots are stable since Node.js 23.4
    ...(major === 22 ? ["--experimental-test-snapshots"] : []),
    "--require",
    path.join(__dirname, "setup-test.js"),
    "--test",
    // For a whole file, the tests of `create-webpack-app` install packages
    "--test-timeout=900000",
    "--test-reporter=spec",
    "--test-reporter-destination=stdout",
    ...(isUpdate ? ["--test-update-snapshots"] : []),
    ...(isCoverage
      ? [
          "--experimental-test-coverage",
          // The sources are matched twice: as the executed files, and after applying source maps
          "--test-coverage-include=packages/*/{lib,src}/**",
          "--test-reporter=lcov",
          "--test-reporter-destination=coverage/lcov.info",
        ]
      : []),
    ...options,
    ...files,
  ],
  { cwd: rootDirectory, stdio: "inherit" },
);

// The smoke tests don't create what it removes
if (files.some((file) => path.resolve(rootDirectory, file).startsWith(testDirectory))) {
  cleanupTest();
}

process.exit(status === null ? 1 : status);
