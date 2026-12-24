"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../utils/assert");
const { cleanStderr, run } = require("../../utils/test-utils");

describe("--config-name flag", () => {
  it("should select only the config whose name is passed with --config-name", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--config-name", "first"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "first");
    assertNotIncludes(stdout, "second");
    assertNotIncludes(stdout, "third");
  });

  it("should work with multiple values for --config-name", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config-name",
      "first",
      "--config-name",
      "third",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "first");
    assertNotIncludes(stdout, "second");
    assertIncludes(stdout, "third");
  });

  it("should work with multiple values for --config-name and multiple configurations", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      [
        "-c",
        "./function-config.js",
        "-c",
        "./single-other-config.js",
        "--config-name",
        "first",
        "--config-name",
        "four",
      ],
      false,
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "first");
    assertNotIncludes(stdout, "second");
    assertNotIncludes(stdout, "third");
    assertIncludes(stdout, "four");
  });

  it("should log error if invalid config name is provided", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--config-name", "test"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, 'Configuration with the name "test" was not found.');
    assert.strictEqual(stdout, "");
  });

  it("should log error if invalid config name is provided #2", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "function-config.js",
      "--config-name",
      "test",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, 'Configuration with the name "test" was not found.');
    assert.strictEqual(stdout, "");
  });

  it("should log error if multiple configurations are not found", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config-name",
      "test",
      "-c",
      "single-config.js",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, 'Configuration with the name "test" was not found.');
    assert.strictEqual(stdout, "");
  });

  it("should log error if multiple configurations are not found #1", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["--config-name", "test", "--config-name", "bar", "-c", "single-config.js"],
      false,
    );

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, 'Configuration with the name "test" was not found.');
    assertIncludes(stderr, 'Configuration with the name "bar" was not found.');
    assert.strictEqual(stdout, "");
  });

  it("should log error if multiple configurations are not found #2", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["--config-name", "first", "--config-name", "bar", "-c", "single-config.js"],
      false,
    );

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, 'Configuration with the name "bar" was not found.');
    assert.strictEqual(stdout, "");
  });

  it("should work with config as a function", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "function-config.js",
      "--config-name",
      "first",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "first");
    assertNotIncludes(stdout, "second");
    assertNotIncludes(stdout, "third");
  });

  it("should work with multiple values for --config-name when the config is a function", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["--config", "function-config.js", "--config-name", "first", "--config-name", "third"],
      false,
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "first");
    assertNotIncludes(stdout, "second");
    assertIncludes(stdout, "third");
  });
});
