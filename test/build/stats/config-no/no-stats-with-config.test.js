"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, run } = require("../../../utils/test-utils");

describe("stats flag", () => {
  it("should use stats 'detailed' as defined in webpack config", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, []);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "preset: 'detailed'");
  });

  it("should use --no-stats and override value in config", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--no-stats"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "preset: 'none'");
  });
});
