"use strict";

const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { normalizeStderr, run } = require("../../../utils/test-utils");

describe("config with errors", () => {
  it("should throw error with invalid configuration", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      resolve(__dirname, "webpack.config.js"),
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid configuration object");
    assertIncludes(stderr, '"development" | "production" | "none"');
    assert.strictEqual(stdout, "");
  });

  it("should throw syntax error and exit with non-zero exit code", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      resolve(__dirname, "syntax-error.js"),
    ]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    assert.strictEqual(stdout, "");
  });
});
