"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, run } = require("../../../utils/test-utils");

// 'normal' is used in webpack.config.js
const statsPresets = [
  "detailed",
  "errors-only",
  "errors-warnings",
  "minimal",
  "verbose",
  "none",
  "summary",
];

describe("stats flag with config", () => {
  it("should compile without stats flag", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, []);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "preset: 'normal'");
  });

  for (const preset of statsPresets) {
    it(`should override 'normal' value in config with "${preset}"`, async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--stats", `${preset}`]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, `preset: '${preset}'`);
    });
  }
});
