"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { afterEach, beforeEach, describe, it } = require("node:test");
const { pathToFileURL } = require("node:url");
const { assertIncludes } = require("../../../utils/assert");
const { run } = require("../../../utils/test-utils");

const FAKE_LOADER_PATH = path.resolve(__dirname, "./fake-loader.js");
// Node.js loads TypeScript itself otherwise
const nodeOptions = ["--no-experimental-strip-types"];

// Only a loader removes `@@`, so nothing else can load it
const CONFIG = '@@module.exports = { mode: "none", name: "loaded" };';

const babel = (extension, ...presets) => ({
  name: "@babel/register",
  options: {
    rootMode: "upward-optional",
    overrides: [{ only: ["matches: true"], presets: ["@babel/preset-env", ...presets] }],
    extensions: extension,
  },
});
const esbuild = (extension) => ({
  name: "esbuild-register/dist/node",
  options: { target: "node<version>", hookMatcher: "matches: true", extensions: [extension] },
});
const sucrase = () => ({ name: "sucrase/dist/register", options: { matcher: "matches: true" } });
const swc = (extension, parser) => ({
  name: "@swc/register",
  options: {
    only: ["matches: true"],
    ignore: ["matches: false"],
    jsc: { parser },
    module: { type: "commonjs" },
    extensions: extension,
  },
});
const babelTSX = ["@babel/preset-typescript", { isTSX: true, allExtensions: true }];

// Every extension with all of its loaders, the first installed one is used
const LOADERS = {
  ".babel.js": [babel(".js")],
  ".babel.jsx": [babel(".jsx", "@babel/preset-react"), { name: "tsx/cjs" }],
  ".babel.ts": [babel(".ts", "@babel/preset-typescript"), { name: "tsx/cjs" }],
  ".babel.tsx": [babel(".tsx", "@babel/preset-react", babelTSX), { name: "tsx/cjs" }],
  ".esbuild.js": [esbuild(".js")],
  ".esbuild.jsx": [esbuild(".jsx"), { name: "tsx/cjs" }],
  ".esbuild.ts": [esbuild(".ts"), { name: "tsx/cjs" }],
  ".esbuild.tsx": [esbuild(".tsx"), { name: "tsx/cjs" }],
  ".sucrase.js": [sucrase()],
  ".sucrase.jsx": [sucrase(), { name: "tsx/cjs" }],
  ".sucrase.ts": [sucrase(), { name: "tsx/cjs" }],
  ".sucrase.tsx": [sucrase(), { name: "tsx/cjs" }],
  ".swc.js": [swc(".js", { syntax: "ecmascript" })],
  ".swc.jsx": [swc(".jsx", { syntax: "ecmascript", jsx: true }), { name: "tsx/cjs" }],
  ".swc.ts": [swc(".ts", { syntax: "typescript" }), { name: "tsx/cjs" }],
  ".swc.tsx": [swc(".tsx", { syntax: "typescript", tsx: true }), { name: "tsx/cjs" }],
  ".esm.js": [{ name: "esm" }],
  ".coffee": [{ name: "coffeescript/register" }],
  ".coffee.md": [{ name: "coffeescript/register" }],
  ".litcoffee": [{ name: "coffeescript/register" }],
  ".mdx": [{ name: "@mdx-js/register" }],
  ".jsx": [
    babel(".jsx", "@babel/preset-react"),
    { name: "sucrase/register/jsx" },
    { name: "tsx/cjs" },
  ],
  ".ts": [
    { name: "ts-node/register" },
    { name: "sucrase/register/ts" },
    babel(".ts", "@babel/preset-typescript"),
    esbuild(".ts"),
    swc(".ts", { syntax: "typescript" }),
    { name: "tsx/cjs" },
  ],
  ".tsx": [
    { name: "ts-node/register" },
    { name: "sucrase/register/tsx" },
    babel(".tsx", "@babel/preset-react", babelTSX),
    esbuild(".tsx"),
    swc(".tsx", { syntax: "typescript", tsx: true }),
    { name: "tsx/cjs" },
  ],
  ".cts": [{ name: "ts-node/register" }, { name: "tsx/cjs" }],
};
// `tsx` is the only loader here, and its absence isn't reported
const MTS_LOADERS = [{ name: "tsx/cjs" }];

describe("loaders of configurations", () => {
  let directory;

  const write = (file, content) => {
    const filename = path.join(directory, file);

    fs.mkdirSync(path.dirname(filename), { recursive: true });
    fs.writeFileSync(filename, content);
  };

  const install = (loaders, cwd = ".") => {
    for (const { name } of loaders) {
      const file =
        name === "esm" || /^@[^/]+\/[^/]+$/.test(name) ? `${name}/index.js` : `${name}.js`;

      write(
        path.join(cwd, "node_modules", file),
        `module.exports = require(${JSON.stringify(FAKE_LOADER_PATH)})(${JSON.stringify(name)});`,
      );
    }
  };

  const build = async (args = [], options = {}) => {
    const { exitCode, stderr, stdout } = await run(directory, args, { nodeOptions, ...options });

    return {
      exitCode,
      stderr,
      stdout,
      used: stdout
        .matchAll(/^loader: (.+)$/gm)
        .map((match) => JSON.parse(match[1]))
        .toArray(),
    };
  };

  beforeEach(() => {
    // Outside of the repository, which has real loaders in `node_modules`
    directory = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "webpack-cli-loaders-"));
    write("src/index.js", "");
  });

  afterEach(() => {
    fs.rmSync(directory, { recursive: true, force: true });
  });

  for (const [extension, name, loaders] of [
    ...Object.entries(LOADERS),
    [".mts", MTS_LOADERS],
  ].flatMap(([extension, loaders]) =>
    loaders.map((loader, i) => [extension, loader.name, loaders.slice(i)]),
  )) {
    it(`should load 'webpack.config${extension}' using '${name}'`, async () => {
      write(`webpack.config${extension}`, CONFIG);
      install(loaders);

      const { exitCode, stderr, stdout, used } = await build();

      assert.strictEqual(stderr, "");
      assert.deepStrictEqual(used, [loaders[0]]);
      assertIncludes(stdout, "loaded");
      assert.strictEqual(exitCode, 0);
    });
  }

  for (const [extension, loaders] of Object.entries(LOADERS)) {
    it(`should list the loaders of 'webpack.config${extension}' when none is installed`, async () => {
      write(`webpack.config${extension}`, CONFIG);

      const { exitCode, stderr, stdout } = await build();
      const missing = stderr
        .matchAll(/Cannot find module '(.+)'/g)
        .map((match) => match[1])
        .toArray();

      assert.strictEqual(exitCode, 2);
      assertIncludes(
        stderr,
        `Unable to load '${path.join(directory, `webpack.config${extension}`)}'`,
      );
      assert.deepStrictEqual(
        missing,
        loaders.map(({ name }) => name),
      );
      assertIncludes(stderr, "Please install one of them");
      assert.strictEqual(stdout, "");
    });
  }

  for (const [extension, loaders] of [
    [".babel.js", LOADERS[".babel.js"]],
    [".coffee", LOADERS[".coffee"]],
    [".cts", LOADERS[".cts"]],
    [".jsx", LOADERS[".jsx"]],
    [".mts", MTS_LOADERS],
    [".ts", LOADERS[".ts"]],
    [".tsx", LOADERS[".tsx"]],
  ]) {
    it(`should not use loaders of 'webpack.config${extension}' with '--disable-interpret'`, async () => {
      const filename = `webpack.config${extension}`;

      write(filename, CONFIG);
      install(loaders);

      const { exitCode, stderr, stdout } = await build(["--disable-interpret"]);

      assert.strictEqual(exitCode, 2);
      assertIncludes(stderr, `Failed to load '${path.join(directory, filename)}' config`);
      assert.strictEqual(stdout, "");
    });
  }

  for (const extension of [".cjs", ".mjs", ".js", ".mts", ".unknown"]) {
    it(`should report 'webpack.config${extension}' which nothing can load`, async () => {
      write(`webpack.config${extension}`, CONFIG);

      const { exitCode, stderr, stdout } = await build(["-c", `./webpack.config${extension}`]);

      assert.strictEqual(exitCode, 2);
      assertIncludes(stderr, `Failed to load './webpack.config${extension}' config`);
      assert.strictEqual(stdout, "");
    });
  }

  it("should use the next loader when the first one is broken", async () => {
    write("webpack.config.ts", CONFIG);
    install(LOADERS[".ts"]);
    write("node_modules/ts-node/register.js", 'throw new Error("Broken loader");');

    const { exitCode, used } = await build();

    assert.deepStrictEqual(
      used.map(({ name }) => name),
      ["sucrase/register/ts"],
    );
    assert.strictEqual(exitCode, 0);
  });

  it("should report the reason when the only loader is broken", async () => {
    write("webpack.config.coffee", CONFIG);
    write("node_modules/coffeescript/register.js", 'throw new Error("Broken loader");');

    const { exitCode, stderr } = await build();

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Broken loader");
    assertIncludes(stderr, "Please install one of them");
  });

  it("should report an error thrown by a loaded configuration", async () => {
    write("webpack.config.coffee", '@@throw new Error("Broken configuration");');
    install(LOADERS[".coffee"]);

    const { exitCode, stderr } = await build();

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Failed to load");
    assertIncludes(stderr, "Broken configuration");
  });

  it("should not use a loader when Node.js loads the configuration", async () => {
    write("webpack.config.babel.js", CONFIG.slice(2));
    install(LOADERS[".babel.js"]);

    const { exitCode, stderr, stdout, used } = await build();

    assert.strictEqual(stderr, "");
    assert.deepStrictEqual(used, []);
    assertIncludes(stdout, "loaded");
    assert.strictEqual(exitCode, 0);
  });

  it("should use a loader for TypeScript which Node.js doesn't support", async () => {
    write("webpack.config.ts", CONFIG);
    install(LOADERS[".ts"]);

    const { exitCode, stderr, used } = await build([], { nodeOptions: [] });

    assert.strictEqual(stderr, "");
    assert.deepStrictEqual(used, [LOADERS[".ts"][0]]);
    assert.strictEqual(exitCode, 0);
  });

  it("should use the default export of a compiled configuration", async () => {
    write(
      "webpack.config.babel.js",
      '@@exports.__esModule = true; exports.default = (env) => ({ mode: "none", name: env.name });',
    );
    install(LOADERS[".babel.js"]);

    const { exitCode, stdout } = await build(["--env", "name=from-env"]);

    assertIncludes(stdout, "from-env");
    assert.strictEqual(exitCode, 0);
  });

  for (const [name, toArgument] of [
    ["a relative path", (file) => `./${file}`],
    ["a path without `./`", (file) => file],
    ["an absolute path", (file) => path.join(directory, file)],
    ["a `file:` URL", (file) => pathToFileURL(path.join(directory, file)).href],
  ]) {
    it(`should resolve a loader from the configuration passed as ${name}`, async () => {
      write("packages/app/my.app.config.coffee", CONFIG);
      install(LOADERS[".coffee"], "packages/app");

      const { exitCode, stderr, used } = await build([
        "-c",
        toArgument("packages/app/my.app.config.coffee"),
      ]);

      assert.strictEqual(stderr, "");
      assert.deepStrictEqual(used, LOADERS[".coffee"]);
      assert.strictEqual(exitCode, 0);
    });
  }

  it("should load configurations of several formats together", async () => {
    write("first.babel.js", CONFIG.replace("loaded", "first"));
    write("second.coffee", CONFIG.replace("loaded", "second"));
    install([...LOADERS[".babel.js"], ...LOADERS[".coffee"]]);

    const { exitCode, stderr, stdout } = await build([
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
    install(LOADERS[".coffee"]);

    const { exitCode, stderr, stdout, used } = await build();

    assert.strictEqual(stderr, "");
    assert.deepStrictEqual(used, LOADERS[".coffee"]);
    assertIncludes(stdout, "loaded");
    assert.strictEqual(exitCode, 0);
  });

  describe("default configuration", () => {
    for (const name of [".webpack/webpack.config", ".webpack/webpackfile"]) {
      it(`should find '${name}.coffee'`, async () => {
        write(`${name}.coffee`, CONFIG);
        install(LOADERS[".coffee"]);

        const { exitCode, stderr, used } = await build();

        assert.strictEqual(stderr, "");
        assert.deepStrictEqual(used, LOADERS[".coffee"]);
        assert.strictEqual(exitCode, 0);
      });
    }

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
        const { exitCode, stderr } = await build(["--disable-interpret"]);

        assert.strictEqual(exitCode, 2);
        assertIncludes(stderr, `'${path.join(directory, file)}' config`);
      });
    }
  });
});
