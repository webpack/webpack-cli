"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { run } = require("../../utils/test-utils");

describe("progress flag", () => {
  it("should show progress", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--progress"]);

    assert.strictEqual(exitCode, 0);
    assert.doesNotMatch(stderr, /\[webpack\.Progress] \d+ ms setup/);
    assertIncludes(stderr, "[webpack.Progress] 100%");
    assertIncludes(stdout, "main.js");
  });

  it('should support the "profile" value', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--progress=profile"]);

    assert.strictEqual(exitCode, 0);
    assert.match(stderr, /\[webpack\.Progress] \d+ ms setup/);
    assertIncludes(stderr, "[webpack.Progress] 100%");
    assertIncludes(stdout, "main.js");
  });

  it("should not support invalid value", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--progress=unknown"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(
      stderr,
      "'unknown' is an invalid value for the --progress option. Only 'profile' is allowed.",
    );
    assert.strictEqual(stdout, "");
  });

  it("should not add duplicate plugins", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "webpack.progress.config.js",
      "--progress",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.doesNotMatch(stderr, /\[webpack\.Progress] \d+ ms setup/);
    assertIncludes(stderr, "[webpack.Progress] 100%");
    assertIncludes(stdout, "main.js");
    assert.strictEqual(stdout.match(/ProgressPlugin/g).length, 1);
  });

  it("should work with multiple compilers", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "webpack.multiple.config.js",
      "--progress",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.doesNotMatch(stderr, /\[webpack\.Progress] \d+ ms setup/);
    assertIncludes(stderr, "[webpack.Progress] 100% [first]");
    assertIncludes(stderr, "[webpack.Progress] 100% [second]");
    assertIncludes(stdout, "main.js");
  });

  it("should work with multiple compilers and reuse existing if present", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "webpack.progress.multiple.config.js",
      "--progress",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.doesNotMatch(stderr, /\[webpack\.Progress] \d+ ms setup/);
    assertIncludes(stderr, "[webpack.Progress] 100% [second]");
    assertIncludes(stdout, "main.js");
    assert.strictEqual(stdout.match(/ProgressPlugin/g).length, 1);
  });
});
