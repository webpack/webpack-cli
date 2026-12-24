"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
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
  afterAll(() => {
    fs.rmSync(linkedCommonConfig, { force: true });
  });

  it("extends a provided webpack config correctly", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./simple-case"));

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain("base.webpack.config.js");
    expect(stdout).toContain("derived.webpack.config.js");
    expect(stdout).toContain("name: 'base_config'");
    expect(stdout).toContain("mode: 'development'");
  });

  it("extends a provided webpack config correctly using file protocol", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./file-protocol"));

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain("base.webpack.config.js");
    expect(stdout).toContain("derived.webpack.config.js");
    expect(stdout).toContain("name: 'base_config'");
    expect(stdout).toContain("mode: 'development'");
  });

  it("extends a provided webpack config correctly using `require.resolve`", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./require-resolve"));

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain("base.webpack.config.js");
    expect(stdout).toContain("derived.webpack.config.js");
    expect(stdout).toContain("name: 'base_config'");
    expect(stdout).toContain("mode: 'development'");
  });

  it("extends a provided webpack config correctly using `JSON` format", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./json"));

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain("derived.webpack.config.js");
    expect(stdout).toContain("name: 'base_config'");
    expect(stdout).toContain("mode: 'development'");
  });

  it("extends a provided array of webpack configs correctly", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./multiple-extends"));

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain("base1.webpack.config.js");
    expect(stdout).toContain("base2.webpack.config.js");
    expect(stdout).toContain("derived.webpack.config.js");
    expect(stdout).toContain("name: 'base_config2'");
    expect(stdout).toContain("mode: 'development'");
  });

  it("extends a multilevel config correctly", async () => {
    const { exitCode, stderr, stdout } = await run(
      path.resolve(__dirname, "./multi-level-extends"),
    );

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain("base1.webpack.config.js");
    expect(stdout).toContain("base2.webpack.config.js");
    expect(stdout).toContain("derived.webpack.config.js");
    expect(stdout).toContain("name: 'base_config1'");
    expect(stdout).toContain("mode: 'production'");
  });

  it("extends a provided webpack config for multiple configs correctly", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./multiple-configs"));

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain("base.webpack.config.js");
    expect(stdout).toContain("derived.webpack.config.js");
    expect(stdout).toContain("name: 'derived_config1'");
    expect(stdout).toContain("name: 'derived_config2'");
    expect(stdout).not.toContain("name: 'base_config'");
    expect(stdout).toContain("mode: 'development'");
    expect(stdout).toContain("topLevelAwait: true");
  });

  it("extends a provided webpack config for multiple configs correctly #2", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./multiple-configs2"));

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain("base.webpack.config.js");
    expect(stdout).toContain("derived.webpack.config.js");
    expect(stdout).toContain("name: 'base_config'");
    expect(stdout).toContain("name: 'derived_config2'");
    expect(stdout).toContain("mode: 'development'");
    expect(stdout).toContain("topLevelAwait: true");
  });

  it("multiple extends a provided webpack config passed in the cli correctly", async () => {
    const { exitCode, stderr, stdout } = await run(
      path.resolve(__dirname, "./extends-cli-option"),
      ["--extends", "./base.webpack.config.js", "--extends", "./deep.base.webpack.config.js"],
    );

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain("derived.webpack.config.js");
    expect(stdout).toContain("base.webpack.config.js");
    expect(stdout).toContain("deep.base.webpack.config.js");
    expect(stdout).toContain("name: 'base_config'");
    expect(stdout).toContain("mode: 'development'");
    expect(stdout).toContain("bail: true");
  });

  it("should work with multiple extends and multiple configuration", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./multiple-configs1"), [
      "--extends",
      "./base.webpack.config.js",
      "--extends",
      path.resolve(__dirname, "./multiple-configs1/other.config.js"),
    ]);

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain("derived.webpack.config.js");
    expect(stdout).toContain("base.webpack.config.js");
    expect(stdout).toContain("other.config.js");
    expect(stdout).toContain("name: 'derived_config1'");
    expect(stdout).toContain("name: 'derived_config2'");
    expect(stdout).toContain("topLevelAwait: true");
  });

  it("`extends` should override `extends` in a configuration", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./simple-case"), [
      "--extends",
      "./override.config.js",
    ]);

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain("override.config.js");
    expect(stdout).toContain("derived.webpack.config.js");
    expect(stdout).toContain("name: 'override_config'");
    expect(stdout).toContain("mode: 'development'");
  });

  it("`extends` should override `extends` in a configuration using file protocol", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./simple-case"), [
      "--extends",
      pathToFileURL(path.resolve(__dirname, "./simple-case/override.config.js")).toString(),
    ]);

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain("override.config.js");
    expect(stdout).toContain("derived.webpack.config.js");
    expect(stdout).toContain("name: 'override_config'");
    expect(stdout).toContain("mode: 'development'");
  });

  it("should throw an error on recursive", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./recursive-extends"));

    expect(exitCode).toBe(2);
    expect(stderr).toContain("Recursive configuration detected, exiting");
    expect(stdout).toBeFalsy();
  });

  it("should throw an error on recursive #2", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./recursive-extends"), [
      "--config",
      "other.config.js",
    ]);

    expect(exitCode).toBe(2);
    expect(stderr).toContain("Recursive configuration detected, exiting");
    expect(stdout).toBeFalsy();
  });

  it("should resolve nested extends of every extended config", async () => {
    const { exitCode, stderr, stdout } = await run(
      path.resolve(__dirname, "./nested-multiple-extends"),
    );

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    // The shared base is applied once and doesn't override configs which extend it
    expect(stdout).toContain('nested devServer: {"host":"127.0.0.1","port":9000}');
    expect(stdout).toContain('nested extensions: [".ts"');
    expect(stdout).toContain("nested plugins: 1");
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

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain('nested devServer: {"host":"127.0.0.1","port":9000}');
    expect(stdout).toContain('nested extensions: [".ts"');
    expect(stdout).toContain("nested plugins: 1");
  });

  it("should not mutate configs which are extended by other configs", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./shared-extends"));

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain('web devServer: {"host":"127.0.0.1","port":9001}');
    expect(stdout).toContain('admin devServer: {"host":"127.0.0.1","port":9002}');
    // `plugins` of the shared base aren't mutated
    expect(stdout).toContain("web CLI plugins: 1");
    expect(stdout).toContain("admin CLI plugins: 1");
  });

  describeWithSymlink("with symlinks", () => {
    it("should apply a base reached through a symlink only once", async () => {
      const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./symlink-extends"));

      expect(exitCode).toBe(0);
      expect(cleanStderr(stderr)).toBeFalsy();
      expect(stdout).toContain('symlink devServer: {"host":"127.0.0.1","port":9000}');
      expect(stdout).toContain('symlink extensions: [".ts"');
      expect(stdout).toContain("symlink plugins: 1");
    });
  });

  it("should apply ESM configs extended by `file:` URLs with different queries", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./query-extends"));

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain('query devServer: {"host":"127.0.0.1","port":9000}');
    expect(stdout).toContain('query extensions: [".ts"');
    expect(stdout).toContain("query plugins: 1");
  });

  it("should apply every config of an extended array", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./array-extends"));

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain('array devServer: {"host":"127.0.0.1","port":9000}');
    expect(stdout).toContain('array extensions: [".ts"');
    expect(stdout).toContain("array plugins: 1");
  });

  it("should work with empty extends", async () => {
    const { exitCode, stderr, stdout } = await run(path.resolve(__dirname, "./empty-extends"));

    expect(exitCode).toBe(0);
    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toContain('empty devServer: {"host":"127.0.0.1","port":9000}');
    expect(stdout).toContain("empty plugins: 1");
  });

  describe("configuration outside of the working directory", () => {
    const fixture = path.resolve(__dirname, "./config-in-subdirectory");

    it.each([
      ["next to the configuration", "sibling", "sibling_base"],
      ["without a leading `./`", "bare", "sibling_base"],
      ["without an extension", "no-extension", "sibling_base"],
      ["relative to the working directory", "working-directory", "sibling_base"],
      ["with the name of the configuration itself", "self", "working_directory_self"],
      ["next to an extended configuration", "nested-extends", "nested_deep"],
    ])("should extend a file %s", async (_, config, name) => {
      const { exitCode, stderr, stdout } = await run(fixture, [
        "--config",
        `./configs/${config}.config.js`,
      ]);

      expect(exitCode).toBe(0);
      expect(cleanStderr(stderr)).toBeFalsy();
      expect(stdout).toContain(`name: '${name}'`);
    });

    it("should extend a file next to a configuration loaded by a `file:` URL", async () => {
      const { exitCode, stderr, stdout } = await run(fixture, [
        "--config",
        pathToFileURL(path.resolve(fixture, "./configs/sibling.config.js")).href,
      ]);

      expect(exitCode).toBe(0);
      expect(cleanStderr(stderr)).toBeFalsy();
      expect(stdout).toContain("name: 'sibling_base'");
    });

    it("should extend a file next to a default configuration", async () => {
      const { exitCode, stderr, stdout } = await run(fixture);

      expect(exitCode).toBe(0);
      expect(cleanStderr(stderr)).toBeFalsy();
      expect(stdout).toContain("name: 'default_base'");
    });

    it("should extend a file next to the index file of a directory", async () => {
      const { exitCode, stderr, stdout } = await run(fixture, ["--config", "./directory"]);

      expect(exitCode).toBe(0);
      expect(cleanStderr(stderr)).toBeFalsy();
      expect(stdout).toContain("name: 'directory_base'");
    });

    it("should extend a file next to every file which exports the same configuration", async () => {
      const { exitCode, stderr, stdout } = await run(fixture, [
        "--config",
        "./shared/first/webpack.config.js",
        "--config",
        "./shared/second/webpack.config.js",
      ]);

      expect(exitCode).toBe(0);
      expect(cleanStderr(stderr)).toBeFalsy();
      expect(stdout).toContain("name: 'first_base'");
      expect(stdout).toContain("name: 'second_base'");
    });

    it("should prefer the working directory and warn when both files exist", async () => {
      const { exitCode, stderr, stdout } = await run(fixture, [
        "--config",
        "./configs/ambiguous.config.js",
      ]);

      expect(exitCode).toBe(0);
      expect(stderr).toContain(path.resolve(fixture, "./both.config.js"));
      expect(stderr).toContain(path.resolve(fixture, "./configs/both.config.js"));
      expect(stdout).toContain("name: 'working_directory_both'");
    });

    it("should warn once for several configurations of one file", async () => {
      const { exitCode, stderr } = await run(fixture, ["--config", "./configs/multiple.config.js"]);

      expect(exitCode).toBe(0);
      expect(stderr.match(/matches both/g)).toHaveLength(1);
    });

    it("should resolve `--extends` only from the working directory", async () => {
      const { exitCode, stderr } = await run(fixture, [
        "--config",
        "./configs/sibling.config.js",
        "--extends",
        "./base.config.js",
      ]);

      expect(exitCode).toBe(2);
      expect(stderr).toContain("Failed to load './base.config.js' config");
    });

    it("should not run a JavaScript file for an extension of a data format", async () => {
      const { exitCode, stderr, stdout } = await run(fixture, [
        "--config",
        "./configs/data.config.js",
      ]);

      expect(exitCode).toBe(2);
      expect(stderr).toContain("Failed to load");
      expect(stdout).not.toContain("data.json5/index.js");
    });

    it("should extend an ES module without an extension and apply it only once", async () => {
      const { exitCode, stderr, stdout } = await run(fixture, [
        "--config",
        "./esm/webpack.config.cjs",
      ]);

      expect(exitCode).toBe(0);
      expect(cleanStderr(stderr)).toBeFalsy();
      expect(stdout.match(/esm base applied/g)).toHaveLength(1);
    });

    it("should report a file which exists in neither directory", async () => {
      const { exitCode, stderr } = await run(fixture, ["--config", "./configs/missing.config.js"]);

      expect(exitCode).toBe(2);
      expect(stderr).toContain("Failed to load './missing.config.js' config");
    });
  });
});
