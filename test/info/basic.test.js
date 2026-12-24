const assert = require("node:assert/strict");
const { join } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../utils/assert");
const { cleanStderr, run } = require("../utils/test-utils");

describe("basic usage", () => {
  it("should work", async () => {
    const { exitCode, stdout, stderr } = await run(__dirname, ["info"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "System:");
    assertIncludes(stdout, "Node");
    assertIncludes(stdout, "npm");
    assertIncludes(stdout, "Yarn");
    assertIncludes(stdout, "pnpm");
  });

  it("should work and gets more info in project root", async () => {
    const { exitCode, stderr, stdout } = await run(join(__dirname, "../../"), ["info"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "System:");
    assertIncludes(stdout, "Monorepos:");
    assertIncludes(stdout, "Packages:");
    assertIncludes(stdout, "Node");
    assertIncludes(stdout, "npm");
    assertIncludes(stdout, "Yarn");
    assertIncludes(stdout, "pnpm");
  });

  it("shows an appropriate warning on supplying unknown args", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["info", "--unknown"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Error: Unknown option '--unknown'");
    assert.strictEqual(stdout, "");
  });
});
