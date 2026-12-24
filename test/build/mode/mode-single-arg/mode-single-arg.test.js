"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../../utils/assert");
const { cleanStderr, run } = require("../../../utils/test-utils");

describe("mode flags", () => {
  it("should not set mode=production by default", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertNotIncludes(stdout, "mode: 'production'");
    assertIncludes(
      stdout,
      "The 'mode' option has not been set, webpack will fallback to 'production' for this value.",
    );
  });

  it("should load a development config when --mode=development is passed", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--mode", "development"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'development'");
  });

  it("should load a production config when --mode=production is passed", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--mode", "production"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'production'");
  });

  it("should load a none config when --mode=none is passed", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--mode", "none"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'none'");
  });

  it("should pick mode form NODE_ENV", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [], {
      env: { NODE_ENV: "development" },
    });

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'development'");
  });

  it("should throw error when --mode=abcd is passed", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--mode", "abcd"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid value 'abcd' for the '--mode' option");
    assertIncludes(stderr, "Expected: 'development | production | none'");
    assert.strictEqual(stdout, "");
  });
});
