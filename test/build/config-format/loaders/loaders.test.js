"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { afterEach, beforeEach, describe, it } = require("node:test");
const { pathToFileURL } = require("node:url");
const { assertIncludes } = require("../../../utils/assert");
const { run } = require("../../../utils/test-utils");

const LOADER_PATH = path.resolve(__dirname, "./loader.js");
const MIGRATION_GUIDE = "MIGRATION.md#configuration-files";

// Only the loader removes `@@`, so nothing else can load it
const CONFIG = '@@module.exports = { mode: "none", name: "loaded" };';

const EXTENSIONS = [
  ".babel.js",
  ".babel.jsx",
  ".babel.ts",
  ".babel.tsx",
  ".coffee",
  ".coffee.md",
  ".cts",
  ".esbuild.js",
  ".esbuild.jsx",
  ".esbuild.ts",
  ".esbuild.tsx",
  ".esm.js",
  ".jsx",
  ".litcoffee",
  ".mdx",
  ".mts",
  ".sucrase.js",
  ".sucrase.jsx",
  ".sucrase.ts",
  ".sucrase.tsx",
  ".swc.js",
  ".swc.jsx",
  ".swc.ts",
  ".swc.tsx",
  ".ts",
  ".tsx",
];

describe("loaders of configurations", () => {
  let directory;

  const write = (file, content) => {
    const filename = path.join(directory, file);

    fs.mkdirSync(path.dirname(filename), { recursive: true });
    fs.writeFileSync(filename, content);
  };

  const build = (args = []) => run(directory, args);
  // The same as `NODE_OPTIONS="--require=<loader>" webpack`
  const buildWithLoader = (args = []) =>
    run(directory, args, { nodeOptions: [`--require=${LOADER_PATH}`] });

  beforeEach(() => {
    // Outside of the repository, which has real loaders in `node_modules`
    directory = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "webpack-cli-loaders-"));
    write("src/index.js", "");
  });

  afterEach(() => {
    fs.rmSync(directory, { recursive: true, force: true });
  });

  for (const extension of EXTENSIONS) {
    it(`should find 'webpack.config${extension}' and load it using a registered loader`, async () => {
      write(`webpack.config${extension}`, CONFIG);

      const { exitCode, stderr, stdout } = await buildWithLoader();

      assert.strictEqual(stderr, "");
      assertIncludes(stdout, "loaded");
      assert.strictEqual(exitCode, 0);
    });

    it(`should link to the migration guide when nothing can load 'webpack.config${extension}'`, async () => {
      write(`webpack.config${extension}`, CONFIG);

      const { exitCode, stderr, stdout } = await build();

      assert.strictEqual(exitCode, 2);
      assertIncludes(
        stderr,
        `Failed to load '${path.join(directory, `webpack.config${extension}`)}' config`,
      );
      assertIncludes(stderr, MIGRATION_GUIDE);
      assert.strictEqual(stdout, "");
    });
  }

  for (const extension of [".cjs", ".mjs", ".js", ".json", ".unknown"]) {
    it(`should not link to the migration guide when nothing can load 'webpack.config${extension}'`, async () => {
      write(`webpack.config${extension}`, CONFIG);

      const { exitCode, stderr, stdout } = await build(["-c", `./webpack.config${extension}`]);

      assert.strictEqual(exitCode, 2);
      assertIncludes(stderr, `Failed to load './webpack.config${extension}' config`);
      assert.ok(!stderr.includes(MIGRATION_GUIDE));
      assert.strictEqual(stdout, "");
    });
  }

  for (const [extension, loader] of [
    [".babel.js", "@babel/register/index.js"],
    [".coffee", "coffeescript/register.js"],
    [".ts", "ts-node/register.js"],
    [".tsx", "tsx/cjs.js"],
  ]) {
    it(`should not use an installed loader of 'webpack.config${extension}' which isn't registered`, async () => {
      write(`webpack.config${extension}`, CONFIG);
      write(`node_modules/${loader}`, `require(${JSON.stringify(LOADER_PATH)});`);

      const { exitCode, stderr, stdout } = await build();

      assert.strictEqual(exitCode, 2);
      assertIncludes(stderr, MIGRATION_GUIDE);
      assert.strictEqual(stdout, "");
    });
  }

  it("should load 'webpack.config.babel.js' without a loader when Node.js supports its syntax", async () => {
    write("webpack.config.babel.js", CONFIG.slice(2));

    const { exitCode, stderr, stdout } = await build();

    assert.strictEqual(stderr, "");
    assertIncludes(stdout, "loaded");
    assert.strictEqual(exitCode, 0);
  });

  it("should report an error thrown by a loaded configuration", async () => {
    write("webpack.config.coffee", '@@throw new Error("Broken configuration");');

    const { exitCode, stderr } = await buildWithLoader();

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Failed to load");
    assertIncludes(stderr, "Broken configuration");
  });

  it("should use the default export of a compiled configuration", async () => {
    write(
      "webpack.config.babel.js",
      '@@exports.__esModule = true; exports.default = (env) => ({ mode: "none", name: env.name });',
    );

    const { exitCode, stdout } = await buildWithLoader(["--env", "name=from-env"]);

    assertIncludes(stdout, "from-env");
    assert.strictEqual(exitCode, 0);
  });

  for (const [name, toArgument] of [
    ["a relative path", (file) => `./${file}`],
    ["a path without `./`", (file) => file],
    ["an absolute path", (file) => path.join(directory, file)],
    ["a `file:` URL", (file) => pathToFileURL(path.join(directory, file)).href],
  ]) {
    it(`should use a registered loader for the configuration passed as ${name}`, async () => {
      write("packages/app/my.app.config.coffee", CONFIG);

      const { exitCode, stderr, stdout } = await buildWithLoader([
        "-c",
        toArgument("packages/app/my.app.config.coffee"),
      ]);

      assert.strictEqual(stderr, "");
      assertIncludes(stdout, "loaded");
      assert.strictEqual(exitCode, 0);
    });
  }

  it("should load configurations of several formats together", async () => {
    write("first.babel.js", CONFIG.replace("loaded", "first"));
    write("second.coffee", CONFIG.replace("loaded", "second"));

    const { exitCode, stderr, stdout } = await buildWithLoader([
      "-c",
      "./first.babel.js",
      "-c",
      "./second.coffee",
    ]);

    assert.strictEqual(stderr, "");
    assertIncludes(stdout, "first");
    assertIncludes(stdout, "second");
    assert.strictEqual(exitCode, 0);
  });

  it("should load an extended configuration", async () => {
    write("webpack.config.js", 'module.exports = { extends: "./base.coffee" };');
    write("base.coffee", CONFIG);

    const { exitCode, stderr, stdout } = await buildWithLoader();

    assert.strictEqual(stderr, "");
    assertIncludes(stdout, "loaded");
    assert.strictEqual(exitCode, 0);
  });

  describe("default configuration", () => {
    // Every next file is used only when there are no previous ones
    const files = [
      "webpack.config.js",
      "webpack.config.mjs",
      "webpack.config.cjs",
      "webpack.config.ts",
      "webpack.config.cts",
      "webpack.config.mts",
      "webpack.config.babel.js",
      "webpack.config.babel.jsx",
      "webpack.config.babel.ts",
      "webpack.config.babel.tsx",
      "webpack.config.coffee",
      "webpack.config.coffee.md",
      "webpack.config.esbuild.js",
      "webpack.config.esbuild.jsx",
      "webpack.config.esbuild.ts",
      "webpack.config.esbuild.tsx",
      "webpack.config.esm.js",
      "webpack.config.json",
      "webpack.config.json5",
      "webpack.config.jsx",
      "webpack.config.litcoffee",
      "webpack.config.mdx",
      "webpack.config.node",
      "webpack.config.sucrase.js",
      "webpack.config.sucrase.jsx",
      "webpack.config.sucrase.ts",
      "webpack.config.sucrase.tsx",
      "webpack.config.swc.js",
      "webpack.config.swc.jsx",
      "webpack.config.swc.ts",
      "webpack.config.swc.tsx",
      "webpack.config.toml",
      "webpack.config.tsx",
      "webpack.config.yaml",
      "webpack.config.yml",
      ".webpack/webpack.config.js",
      ".webpack/webpack.config.coffee",
      ".webpack/webpackfile.js",
      ".webpack/webpackfile.coffee",
    ];

    for (const [index, file] of files.entries()) {
      it(`should prefer '${file}' to the files after it`, async () => {
        for (const candidate of files.slice(index)) {
          write(candidate, "@@");
        }

        // The path is in the error, nothing can load these files
        const { exitCode, stderr } = await build();

        assert.strictEqual(exitCode, 2);
        assertIncludes(stderr, path.join(directory, file));
      });
    }
  });
});
