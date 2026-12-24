"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, normalizeStderr, normalizeStdout, run } = require("../../../utils/test-utils");

const targetValues = [
  "web",
  "webworker",
  "node",
  "async-node",
  "node-webkit",
  "electron-main",
  "electron-renderer",
  "electron-preload",
];

describe("--target flag", () => {
  for (const val of targetValues) {
    it(`should accept ${val} with --target flag`, async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--target", `${val}`]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, `target: [ '${val}' ]`);
    });

    it(`should accept ${val} with -t alias`, async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["-t", `${val}`]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, `target: [ '${val}' ]`);
    });
  }

  it("should throw error with invalid value for --target", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--target", "invalid"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should allow multiple targets", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--target",
      "node",
      "--target",
      "async-node",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "target: [ 'node', 'async-node' ]");
  });

  it("should throw an error for invalid target in multiple syntax", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--target",
      "node",
      "--target",
      "invalid",
    ]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should allow multiple different targets", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--target",
      "node",
      "--target",
      "web",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "target: [ 'node', 'web' ]");
  });

  it("should reset the `target` option when the `--target-reset` is used", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "target.web.config.js",
      "--target-reset",
      "--target",
      "node",
    ]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "target: [ 'node' ]");
  });

  it("should reset the `target` option when the `--target-reset` is used for multiple targets", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "multiple-target.config.js",
      "--target-reset",
      "--target",
      "node",
      "--target",
      "async-node",
    ]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "target: [ 'node', 'async-node' ]");
  });

  it("should throw error if target is an empty array", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--target-reset"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });
});
