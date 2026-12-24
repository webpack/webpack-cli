"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { run } = require("../../utils/test-utils");

describe("config paths of configuration files exporting an array", () => {
  it("should track the config path of every configuration with one '--config'", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--config", "./multi.config.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr, "");
    assertIncludes(stdout, "config paths for first: [multi.config.js]");
    assertIncludes(stdout, "config paths for second: [multi.config.js]");
  });

  it("should track the config path of every configuration with multiple '--config'", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "./single.config.js",
      "--config",
      "./multi.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr, "");
    assertIncludes(stdout, "config paths for single: [single.config.js]");
    assertIncludes(stdout, "config paths for first: [multi.config.js]");
    assertIncludes(stdout, "config paths for second: [multi.config.js]");
  });

  it("should keep every config path of a configuration exported by several files", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "./shared-object.config.js",
      "--config",
      "./shared-array.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr, "");
    assertIncludes(
      stdout,
      "config paths for shared: [shared-object.config.js, shared-array.config.js",
    );
  });

  it("should keep every config path with '--merge'", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "./single.config.js",
      "--config",
      "./multi.config.js",
      "--merge",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr, "");
    assertIncludes(
      stdout,
      "config paths for second: [single.config.js, multi.config.js, multi.config.js]",
    );
  });

  it("should keep every config path with '--merge' and one '--config'", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "./multi.config.js",
      "--merge",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr, "");
    assertIncludes(stdout, "config paths for second: [multi.config.js, multi.config.js]");
  });
});
