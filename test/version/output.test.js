"use strict";

const assert = require("node:assert/strict");
const { join } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../utils/assert");
const { cleanStderr, normalizeStdout, run } = require("../utils/test-utils");

describe("'-o, --output <value>' usage", () => {
  it("gets info text by default", async (t) => {
    const { exitCode, stdout, stderr } = await run(join(__dirname, "../../"), ["version"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "webpack:");
    // Snapshot the framed, branded output so the styled layout stays visible.
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("gets info as json", async () => {
    const { exitCode, stderr, stdout } = await run(join(__dirname, "../../"), [
      "version",
      "--output=json",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, '"Packages":');

    const parse = () => {
      const output = JSON.parse(stdout);
      assert.ok(output.Packages);
    };

    assert.doesNotThrow(parse);
  });

  it("gets info as markdown", async () => {
    const { exitCode, stderr, stdout } = await run(join(__dirname, "../../"), [
      "version",
      "--output",
      "markdown",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "## Packages:");
  });

  it("shows a warning if an invalid value is supplied", async () => {
    const { exitCode, stderr, stdout } = await run(join(__dirname, "../../"), [
      "version",
      "--output",
      "unknown",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "'unknown' is not a valid value for output");
    assert.strictEqual(stdout, "");
  });

  it("recognizes '-o' as an alias for '--output'", async () => {
    const { exitCode, stderr, stdout } = await run(join(__dirname, "../../"), [
      "version",
      "-o",
      "markdown",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "## Packages:");
  });
});
