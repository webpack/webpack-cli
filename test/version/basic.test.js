const assert = require("node:assert/strict");
const { join } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../utils/assert");
const { cleanStderr, run } = require("../utils/test-utils");

describe("basic usage", () => {
  it("should work", async () => {
    const { exitCode, stdout, stderr } = await run(join(__dirname, "../../"), ["version"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "webpack");
  });

  it("should work with v alias", async () => {
    const { exitCode, stdout, stderr } = await run(join(__dirname, "../../"), ["v"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "webpack:");
  });

  it("should work with --version", async () => {
    const { exitCode, stdout, stderr } = await run(join(__dirname, "../../"), ["--version"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "webpack:");
  });

  it("should work with -v alias", async () => {
    const { exitCode, stdout, stderr } = await run(join(__dirname, "../../"), ["-v"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "webpack:");
  });

  it("should work and gets more info in project root", async () => {
    const { exitCode, stderr, stdout } = await run(join(__dirname, "../../"), ["version"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "webpack:");
  });

  it("shows an appropriate warning on supplying unknown args", async () => {
    const { exitCode, stderr, stdout } = await run(join(__dirname, "../../"), [
      "version",
      "--unknown",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Error: Unknown option '--unknown'");
    assert.strictEqual(stdout, "");
  });
});
