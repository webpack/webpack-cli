"use strict";

const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../utils/assert");
const { cleanStderr, isWindows, run } = require("../../utils/test-utils");

describe("core flags", () => {
  describe("boolean type flags", () => {
    it("should set bail to true", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--bail"]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "bail: true");
    });

    it("should set bail to false", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--no-bail"]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "bail: false");
    });
  });

  describe("RegExp type flags", () => {
    it("should ignore the warning emitted", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [
        "--ignore-warnings",
        "/Generated Warning/",
        "--config",
        "warning.config.js",
      ]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertNotIncludes(stdout, "Module Warning (from ./my-warning-loader.js):");
      assertNotIncludes(stdout, "Generated Warning");
    });

    it("should reset options.ignoreWarnings", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [
        "--ignore-warnings",
        "/Generated Warning/",
        "--ignore-warnings-reset",
        "--config",
        "warning.config.js",
      ]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "Module Warning (from ./my-warning-loader.js):");
      assertIncludes(stdout, "Generated Warning");
    });

    it("should throw error for an invalid value", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--ignore-warnings", "abc"]);

      assert.strictEqual(exitCode, 2);
      assertIncludes(stderr, "Invalid value 'abc' for the '--ignore-warnings' option");
      assertIncludes(stderr, "Expected: 'regular expression (example: /ab?c*/)'");
      assert.strictEqual(stdout, "");
    });
  });

  describe("reset type flags", () => {
    it("should reset entry correctly", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [
        "--entry-reset",
        "--entry",
        "./src/entry.js",
      ]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "src/entry.js");
      assertNotIncludes(stdout, "src/main.js");
    });

    it("should throw error if entry is an empty array", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--entry-reset"]);

      assert.strictEqual(exitCode, 2);
      assertIncludes(stderr, "Invalid configuration object");
      assert.strictEqual(stdout, "");
    });
  });

  describe("number type flags", () => {
    it("should set parallelism option correctly", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--parallelism", 10]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "parallelism: 10");
    });

    it("should set parallelism option correctly using `=`", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--parallelism=10"]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "parallelism: 10");
    });
  });

  describe("enum type flags", () => {
    it("should not allow `true` for amd", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--amd"]);

      assert.strictEqual(exitCode, 2);
      assertIncludes(stderr, "Unknown option '--amd'");
      assert.strictEqual(stdout, "");
    });

    it("should allow `false` for amd", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--no-amd"]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "amd: false");
    });

    it("should correctly set `infrastructureLogging.level`", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [
        "--infrastructure-logging-level",
        "verbose",
      ]);

      assert.strictEqual(exitCode, 0);
      assertIncludes(stderr, "Compiler 'compiler' starting...");
      assertIncludes(stdout, "level: 'verbose'");
    });

    it("should throw error for invalid `infrastructureLogging.level`", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [
        "--infrastructure-logging-level",
        "test",
      ]);

      assert.strictEqual(exitCode, 2);
      assertIncludes(
        stderr,
        "Invalid value 'test' for the '--infrastructure-logging-level' option",
      );
      assertIncludes(stderr, "Expected: 'none | error | warn | info | log | verbose'");
      assert.strictEqual(stdout, "");
    });
  });

  describe("path type flags", () => {
    it("should set context option correctly", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--context", "./"]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");

      if (isWindows) {
        const windowsPath = resolve(__dirname, "./").replaceAll("\\", "\\\\");
        assertIncludes(stdout, `'${windowsPath}'`);
      } else {
        assertIncludes(stdout, `'${resolve(__dirname, "./")}'`);
      }
    });

    it("should throw module not found error for invalid context", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [
        "--context",
        "/invalid-context-path",
      ]);

      assert.strictEqual(exitCode, 1);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "Module not found: Error: Can't resolve './src/main.js'");
    });
  });

  describe("string type flags", () => {
    it("should set dependencies option correctly", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--dependencies", "lodash"]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "dependencies: [ 'lodash' ]");
    });

    it("should allow to set multiple dependencies", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [
        "--dependencies",
        "lodash",
        "react",
      ]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "dependencies: [ 'lodash', 'react' ]");
    });
  });

  describe("flags with multiple types", () => {
    it("should allow string value for `infrastructureLogging.debug`", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [
        "--infrastructure-logging-debug",
        "MyPlugin",
      ]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "debug: [ 'MyPlugin' ]");
    });

    it("should allow RegExp value for `infrastructureLogging.debug`", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [
        "--infrastructure-logging-debug",
        "/MyPlugin/",
      ]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "debug: [ /MyPlugin/ ],");
    });

    it("should allow multiple values for `infrastructureLogging.debug`", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [
        "--infrastructure-logging-debug",
        "MyPlugin",
        "/MyAnotherPlugin/",
      ]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "debug: [ 'MyPlugin', /MyAnotherPlugin/ ]");
    });

    it("should allow string value devtool option", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--devtool", "source-map"]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "devtool: 'source-map'");
    });

    it("should allow string value devtool option using alias", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["-d", "source-map"]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "devtool: 'source-map'");
    });

    it("should allow string value devtool option using alias #1", async () => {
      // cSpell:ignore dsource
      const { exitCode, stderr, stdout } = await run(__dirname, ["-dsource-map"]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "devtool: 'source-map'");
    });

    it("should allow --no-devtool", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--no-devtool"]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "devtool: false");
    });

    it("should log error for invalid devtool value", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--devtool", "invalid"]);

      assert.strictEqual(exitCode, 2);
      assertIncludes(stderr, "Invalid configuration object");
      assert.strictEqual(stdout, "");
    });
  });
});
