"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { cleanStderr, run } = require("../../utils/test-utils");

describe("--config-node-env flag", () => {
  it('should set "process.env.NODE_ENV" to "development"', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--config-node-env", "development"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'development'");
  });

  it('should set "process.env.NODE_ENV" to "production"', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--config-node-env", "production"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'production'");
  });

  it('should set "process.env.NODE_ENV" to "none"', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--config-node-env", "none"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'none'");
  });

  it('should set "process.env.NODE_ENV" and the "mode" option to "development"', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config-node-env",
      "development",
      "--config",
      "./auto-mode.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'development'");
  });

  it('should set "process.env.NODE_ENV" and the "mode" option to "production"', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config-node-env",
      "production",
      "--config",
      "./auto-mode.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'production'");
  });

  it('should set "process.env.NODE_ENV" and the "mode" option to "none"', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config-node-env",
      "none",
      "--config",
      "./auto-mode.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'none'");
  });
});
