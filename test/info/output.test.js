"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../utils/assert");
const { cleanStderr, run } = require("../utils/test-utils");

describe("'-o, --output <value>' usage", () => {
  it("gets info text by default", async () => {
    const { exitCode, stdout, stderr } = await run(__dirname, ["info"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "System:");
    assertIncludes(stdout, "Node");
    assertIncludes(stdout, "npm");
    assertIncludes(stdout, "Yarn");
    assertIncludes(stdout, "pnpm");
  });

  it("gets info as json", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["info", "--output=json"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, '"System":');

    const parse = () => {
      const output = JSON.parse(stdout);
      assert.ok(output.System);
      assert.ok(output.Binaries);
      assert.ok(output.System.OS);
      assert.ok(output.System.CPU);
    };

    assert.doesNotThrow(parse);
  });

  it("gets info as markdown", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["info", "--output", "markdown"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "## System:");
  });

  it("shows a warning if an invalid value is supplied", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["info", "--output", "unknown"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "'unknown' is not a valid value for output");
    assert.strictEqual(stdout, "");
  });

  it("recognizes '-o' as an alias for '--output'", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["info", "-o", "markdown"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "## System:");
  });
});
