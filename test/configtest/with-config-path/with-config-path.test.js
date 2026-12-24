"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { normalizeStderr, normalizeStdout, run } = require("../../utils/test-utils");

describe("'configtest' command with the configuration path option", () => {
  it("should validate webpack config successfully", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["configtest", "./basic.config.js"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should validate a configuration file exporting an array", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["configtest", "./multi.config.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr, "");
    assertIncludes(stdout, "Validating: ./multi.config.js");
    assertIncludes(stdout, "No validation errors found.");
  });

  it("should throw validation error", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["configtest", "./error.config.js"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should throw syntax error", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "configtest",
      "./syntax-error.config.js",
    ]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should validate the config with alias 't'", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["t", "./error.config.js"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should throw error if configuration does not exist", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["configtest", "./a.js"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr).split("\n", 1)[0]);
    t.assert.snapshot(normalizeStdout(stdout));
  });
});
