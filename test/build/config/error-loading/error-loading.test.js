"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { run } = require("../../../utils/test-utils");

describe("config loading errors", () => {
  it("should surface the underlying code frame and exact location", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./runtime-error.config.js"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Failed to load './runtime-error.config.js' config");
    assertIncludes(stderr, "▶ ESM (`import`) failed:");
    assertIncludes(stderr, "▶ CJS (`require`) failed:");
    assertIncludes(stderr, "Error: Boom from config");
    // The user's config frame (the line that threw) is kept in the output.
    assertIncludes(stderr, "runtime-error.config.js:1");
    assert.strictEqual(stdout, "");
  });

  it("should surface the Node.js error code for a missing module", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./missing-module.config.js"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Failed to load './missing-module.config.js' config");
    assertIncludes(stderr, "Cannot find module 'this-module-does-not-exist'");
    assertIncludes(stderr, "code: MODULE_NOT_FOUND");
    assert.strictEqual(stdout, "");
  });

  it("should surface the error cause chain", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./cause.config.js"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Failed to load './cause.config.js' config");
    assertIncludes(stderr, "Error: Failed to read settings");
    // The `cause` is not part of `error.stack`, so it must be appended explicitly.
    assertIncludes(stderr, "Caused by:");
    assertIncludes(stderr, "SyntaxError");
    assert.strictEqual(stdout, "");
  });

  it("should surface a cause which is not an error", async () => {
    const { exitCode, stderr } = await run(__dirname, ["-c", "./string-cause.config.js"]);

    assert.strictEqual(exitCode, 2);
    assert.match(stderr, /Caused by:\s+settings are missing/);
  });
});
