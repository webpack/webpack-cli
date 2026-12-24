"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, normalizeStderr, normalizeStdout, run } = require("../../../utils/test-utils");

const presets = [
  "normal",
  "detailed",
  "errors-only",
  "errors-warnings",
  "minimal",
  "verbose",
  "none",
  "summary",
];

describe("stats flag", () => {
  for (const preset of presets) {
    it(`should accept --stats "${preset}"`, async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--stats", `${preset}`]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, `preset: '${preset}'`);
    });
  }

  it("should accept stats as boolean", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--stats"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "preset: 'normal'");
  });

  it("should accept --no-stats as boolean", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--no-stats"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "preset: 'none'");
  });

  it("should log error when an unknown flag stats value is passed", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--stats", "foo"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });
});
