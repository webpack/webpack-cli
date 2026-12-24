"use strict";

const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../utils/assert");
const { cleanStderr, run } = require("../../utils/test-utils");

describe("colors", () => {
  it("should output by default", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [], {
      env: { FORCE_COLOR: true },
    });

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "\u001B[1m\u001B[32msuccessfully\u001B[39m\u001B[22m");
  });

  it('should work with the "stats" option from flags', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--stats=verbose"], {
      env: { FORCE_COLOR: true },
    });

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "\u001B[1m\u001B[32msuccessfully\u001B[39m\u001B[22m");
  });

  it('should work with the "stats" option from flags and from configuration', async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["--stats=verbose", `--config=${resolve(__dirname, "./no-stats.webpack.config.js")}`],
      { env: { FORCE_COLOR: true } },
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "\u001B[1m\u001B[32msuccessfully\u001B[39m\u001B[22m");
  });

  it('should work with the "stats" option from flags and from configuration #2', async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["--stats=verbose", "--config=stats-string.webpack.config.js"],
      {
        env: { FORCE_COLOR: true },
      },
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "\u001B[1m\u001B[32msuccessfully\u001B[39m\u001B[22m");
  });

  it('should work with the "stats" option and --color flags', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--stats=verbose", "--color"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "\u001B[1m\u001B[32msuccessfully\u001B[39m\u001B[22m");
  });

  it("should disable colored output with --no-color", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--stats=verbose", "--no-color"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertNotIncludes(stdout, "\u001B[1m\u001B[32msuccessfully\u001B[39m\u001B[22m");
    assertIncludes(stdout, "successfully");
  });

  it('should work with the "stats" option from the configuration', async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["--config=stats-string.webpack.config.js"],
      {
        env: { FORCE_COLOR: true },
      },
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "\u001B[1m\u001B[32msuccessfully\u001B[39m\u001B[22m");
  });

  it('should work with the "stats" option from the configuration #1', async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["--config=stats-boolean.webpack.config.js"],
      {
        env: { FORCE_COLOR: true },
      },
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "\u001B[1m\u001B[32msuccessfully\u001B[39m\u001B[22m");
  });

  it('should work with the "stats" option from the configuration #2', async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["--config=no-stats.webpack.config.js"],
      {
        env: { FORCE_COLOR: true },
      },
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "\u001B[1m\u001B[32msuccessfully\u001B[39m\u001B[22m");
  });

  it('should work with the "stats" option from the configuration #3', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config=colors-true.webpack.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "\u001B[1m\u001B[32msuccessfully\u001B[39m\u001B[22m");
  });

  it('should work with the "stats" option from the configuration #4', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config=colors-false.webpack.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertNotIncludes(stdout, "\u001B[1m\u001B[32msuccessfully\u001B[39m\u001B[22m");
    assertIncludes(stdout, "successfully");
  });

  it('should work with the "stats" option from the configuration #5', async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["--config=stats-colors.webpack.config.js"],
      {
        env: { FORCE_COLOR: true },
      },
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "\u001B[31msuccessfully\u001B[39m\u001B[22m");
  });

  it('should work with the "stats" option from the configuration in multi compiler mode', async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["--config=multi-stats-colors.webpack.config.js"],
      {
        env: { FORCE_COLOR: true },
      },
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    // red from first config
    assertIncludes(stdout, "\u001B[31msuccessfully");
    // blue from second config
    assertIncludes(stdout, "\u001B[34msuccessfully");
  });

  it("should prioritize --color over colors in config", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config=colors-false.webpack.config.js",
      "--color",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "\u001B[1m\u001B[32msuccessfully\u001B[39m\u001B[22m");
  });

  it("should prioritize --no-color over colors in config", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config=colors-true.webpack.config.js",
      "--no-color",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertNotIncludes(stdout, "\u001B[1m\u001B[32msuccessfully\u001B[39m\u001B[22m");
    assertIncludes(stdout, "successfully");
  });

  it("should work in multi compiler mode", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config=multiple-configs.js",
      "--color",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "\u001B[1mfirst-config");
    assertIncludes(stdout, "\u001B[1msecond-config");
    assertIncludes(stdout, "\u001B[1m\u001B[32msuccessfully\u001B[39m\u001B[22m");
  });
});
