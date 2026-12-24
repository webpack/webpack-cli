"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { after, describe, it } = require("node:test");
const { pathToFileURL } = require("node:url");
const { assertIncludes, assertNotIncludes } = require("../../utils/assert");
const { cleanStderr, run } = require("../../utils/test-utils");

const linkedCommonConfig = path.resolve(
  __dirname,
  "./symlink-extends/linked-common.webpack.config.js",
);

const createSymlink = () => {
  try {
    fs.rmSync(linkedCommonConfig, { force: true });
    fs.symlinkSync("./common.webpack.config.js", linkedCommonConfig);

    return true;
  } catch {
    // Creating symlinks requires extra permissions on Windows
    return false;
  }
};

const describeWithSymlink = createSymlink() ? describe : describe.skip;

describe("extends property", () => {
  after(() => {
    fs.rmSync(linkedCommonConfig, { force: true });
  });

  it("extends a provided webpack config correctly", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./simple-case"));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "base.webpack.config.js");
    assertIncludes(stdout, "derived.webpack.config.js");
    assertIncludes(stdout, "name: 'base_config'");
    assertIncludes(stdout, "mode: 'development'");
  });

  it("extends a provided webpack config correctly using file protocol", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./file-protocol"));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "base.webpack.config.js");
    assertIncludes(stdout, "derived.webpack.config.js");
    assertIncludes(stdout, "name: 'base_config'");
    assertIncludes(stdout, "mode: 'development'");
  });

  it("extends a provided webpack config correctly using `require.resolve`", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./require-resolve"));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "base.webpack.config.js");
    assertIncludes(stdout, "derived.webpack.config.js");
    assertIncludes(stdout, "name: 'base_config'");
    assertIncludes(stdout, "mode: 'development'");
  });

  it("extends a provided webpack config correctly using `JSON` format", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./json"));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "derived.webpack.config.js");
    assertIncludes(stdout, "name: 'base_config'");
    assertIncludes(stdout, "mode: 'development'");
  });

  it("extends a provided array of webpack configs correctly", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./multiple-extends"));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "base1.webpack.config.js");
    assertIncludes(stdout, "base2.webpack.config.js");
    assertIncludes(stdout, "derived.webpack.config.js");
    assertIncludes(stdout, "name: 'base_config2'");
    assertIncludes(stdout, "mode: 'development'");
  });

  it("extends a multilevel config correctly", async () => {
    const { exitCode, stderr, stdout } = await run(
      path.resolve(__dirname, "./multi-level-extends"),
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "base1.webpack.config.js");
    assertIncludes(stdout, "base2.webpack.config.js");
    assertIncludes(stdout, "derived.webpack.config.js");
    assertIncludes(stdout, "name: 'base_config1'");
    assertIncludes(stdout, "mode: 'production'");
  });

  it("extends a provided webpack config for multiple configs correctly", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./multiple-configs"));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "base.webpack.config.js");
    assertIncludes(stdout, "derived.webpack.config.js");
    assertIncludes(stdout, "name: 'derived_config1'");
    assertIncludes(stdout, "name: 'derived_config2'");
    assertNotIncludes(stdout, "name: 'base_config'");
    assertIncludes(stdout, "mode: 'development'");
    assertIncludes(stdout, "topLevelAwait: true");
  });

  it("extends a provided webpack config for multiple configs correctly #2", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./multiple-configs2"));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "base.webpack.config.js");
    assertIncludes(stdout, "derived.webpack.config.js");
    assertIncludes(stdout, "name: 'base_config'");
    assertIncludes(stdout, "name: 'derived_config2'");
    assertIncludes(stdout, "mode: 'development'");
    assertIncludes(stdout, "topLevelAwait: true");
  });

  it("multiple extends a provided webpack config passed in the cli correctly", async () => {
    const { exitCode, stderr, stdout } = await run(
      path.resolve(__dirname, "./extends-cli-option"),
      ["--extends", "./base.webpack.config.js", "--extends", "./deep.base.webpack.config.js"],
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "derived.webpack.config.js");
    assertIncludes(stdout, "base.webpack.config.js");
    assertIncludes(stdout, "deep.base.webpack.config.js");
    assertIncludes(stdout, "name: 'base_config'");
    assertIncludes(stdout, "mode: 'development'");
    assertIncludes(stdout, "bail: true");
  });

  it("should work with multiple extends and multiple configuration", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./multiple-configs1"), [
      "--extends",
      "./base.webpack.config.js",
      "--extends",
      path.resolve(__dirname, "./multiple-configs1/other.config.js"),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "derived.webpack.config.js");
    assertIncludes(stdout, "base.webpack.config.js");
    assertIncludes(stdout, "other.config.js");
    assertIncludes(stdout, "name: 'derived_config1'");
    assertIncludes(stdout, "name: 'derived_config2'");
    assertIncludes(stdout, "topLevelAwait: true");
  });

  it("`extends` should override `extends` in a configuration", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./simple-case"), [
      "--extends",
      "./override.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "override.config.js");
    assertIncludes(stdout, "derived.webpack.config.js");
    assertIncludes(stdout, "name: 'override_config'");
    assertIncludes(stdout, "mode: 'development'");
  });

  it("`extends` should override `extends` in a configuration using file protocol", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./simple-case"), [
      "--extends",
      pathToFileURL(path.resolve(__dirname, "./simple-case/override.config.js")).toString(),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "override.config.js");
    assertIncludes(stdout, "derived.webpack.config.js");
    assertIncludes(stdout, "name: 'override_config'");
    assertIncludes(stdout, "mode: 'development'");
  });

  it("should throw an error on recursive", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./recursive-extends"));

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Recursive configuration detected, exiting");
    assert.strictEqual(stdout, "");
  });

  it("should throw an error on recursive #2", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./recursive-extends"), [
      "--config",
      "other.config.js",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Recursive configuration detected, exiting");
    assert.strictEqual(stdout, "");
  });

  it("should resolve nested extends of every extended config", async () => {
    const { exitCode, stderr, stdout } = await run(
      path.resolve(__dirname, "./nested-multiple-extends"),
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    // The shared base is applied once and doesn't override configs which extend it
    assertIncludes(stdout, 'nested devServer: {"host":"127.0.0.1","port":9000}');
    assertIncludes(stdout, 'nested extensions: [".ts"');
    assertIncludes(stdout, "nested plugins: 1");
  });

  it("should resolve nested extends of every config from the `--extends` option", async () => {
    const { exitCode, stderr, stdout } = await run(
      path.resolve(__dirname, "./nested-multiple-extends"),
      [
        "--config",
        "./no-extends.webpack.config.js",
        "--extends",
        "./dev.webpack.config.js",
        "--extends",
        "./typescript.webpack.config.js",
      ],
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, 'nested devServer: {"host":"127.0.0.1","port":9000}');
    assertIncludes(stdout, 'nested extensions: [".ts"');
    assertIncludes(stdout, "nested plugins: 1");
  });

  it("should not mutate configs which are extended by other configs", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./shared-extends"));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, 'web devServer: {"host":"127.0.0.1","port":9001}');
    assertIncludes(stdout, 'admin devServer: {"host":"127.0.0.1","port":9002}');
    // `plugins` of the shared base aren't mutated
    assertIncludes(stdout, "web CLI plugins: 1");
    assertIncludes(stdout, "admin CLI plugins: 1");
  });

  describeWithSymlink("with symlinks", () => {
    it("should apply a base reached through a symlink only once", async () => {
      const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./symlink-extends"));

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, 'symlink devServer: {"host":"127.0.0.1","port":9000}');
      assertIncludes(stdout, 'symlink extensions: [".ts"');
      assertIncludes(stdout, "symlink plugins: 1");
    });
  });

  it("should apply ESM configs extended by `file:` URLs with different queries", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./query-extends"));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, 'query devServer: {"host":"127.0.0.1","port":9000}');
    assertIncludes(stdout, 'query extensions: [".ts"');
    assertIncludes(stdout, "query plugins: 1");
  });

  it("should apply every config of an extended array", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./array-extends"));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, 'array devServer: {"host":"127.0.0.1","port":9000}');
    assertIncludes(stdout, 'array extensions: [".ts"');
    assertIncludes(stdout, "array plugins: 1");
  });

  it("should work with empty extends", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./empty-extends"));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, 'empty devServer: {"host":"127.0.0.1","port":9000}');
    assertIncludes(stdout, "empty plugins: 1");
  });

  describe("configuration outside of the working directory", () => {
    const fixture = path.resolve(__dirname, "./config-in-subdirectory");

    for (const [description, config, name] of [
      ["next to the configuration", "sibling", "sibling_base"],
      ["without a leading `./`", "bare", "sibling_base"],
      ["without an extension", "no-extension", "sibling_base"],
      [
        "next to the configuration when the working directory has one too",
        "ambiguous",
        "sibling_both",
      ],
      ["next to an extended configuration", "nested-extends", "nested_deep"],
    ]) {
      it(`should extend a file ${description}`, async () => {
        const { exitCode, stderr, stdout } = await run(fixture, [
          "--config",
          `./configs/${config}.config.js`,
        ]);

        assert.strictEqual(exitCode, 0);
        assert.strictEqual(cleanStderr(stderr), "");
        assertIncludes(stdout, `name: '${name}'`);
      });
    }

    it("should extend a file next to a configuration loaded by a `file:` URL", async () => {
      const { exitCode, stderr, stdout } = await run(fixture, [
        "--config",
        pathToFileURL(path.resolve(fixture, "./configs/sibling.config.js")).href,
      ]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "name: 'sibling_base'");
    });

    it("should extend a file next to a default configuration", async () => {
      const { exitCode, stderr, stdout } = await run(fixture);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "name: 'default_base'");
    });

    it("should extend a file next to the index file of a directory", async () => {
      const { exitCode, stderr, stdout } = await run(fixture, ["--config", "./directory"]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "name: 'directory_base'");
    });

    it("should extend a file next to every file which exports the same configuration", async () => {
      const { exitCode, stderr, stdout } = await run(fixture, [
        "--config",
        "./shared/first/webpack.config.js",
        "--config",
        "./shared/second/webpack.config.js",
      ]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "name: 'first_base'");
      assertIncludes(stdout, "name: 'second_base'");
    });

    for (const [name, config, error] of [
      ["relative to the working directory", "working-directory", "Failed to load"],
      ["with the name of the configuration itself", "self", "Recursive configuration detected"],
    ]) {
      it(`should not extend a file ${name}`, async () => {
        const { exitCode, stderr } = await run(fixture, [
          "--config",
          `./configs/${config}.config.js`,
        ]);

        assert.strictEqual(exitCode, 2);
        assertIncludes(stderr, error);
      });
    }

    it("should resolve `--extends` only from the working directory", async () => {
      const { exitCode, stderr } = await run(fixture, [
        "--config",
        "./configs/sibling.config.js",
        "--extends",
        "./base.config.js",
      ]);

      assert.strictEqual(exitCode, 2);
      assertIncludes(stderr, "Failed to load './base.config.js' config");
    });

    it("should not run a JavaScript file for an extension of a data format", async () => {
      const { exitCode, stderr, stdout } = await run(fixture, [
        "--config",
        "./configs/data.config.js",
      ]);

      assert.strictEqual(exitCode, 2);
      assertIncludes(stderr, "Failed to load");
      assertNotIncludes(stdout, "data.json5/index.js");
    });

    it("should extend an ES module without an extension and apply it only once", async () => {
      const { exitCode, stderr, stdout } = await run(fixture, [
        "--config",
        "./esm/webpack.config.cjs",
      ]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assert.strictEqual(stdout.match(/esm base applied/g).length, 1);
    });

    it("should report a file which doesn't exist", async () => {
      const { exitCode, stderr } = await run(fixture, ["--config", "./configs/missing.config.js"]);

      assert.strictEqual(exitCode, 2);
      assertIncludes(
        stderr,
        `Failed to load '${path.resolve(fixture, "./configs/not-found.config.js")}' config`,
      );
    });
  });
});
