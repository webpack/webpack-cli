"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { run } = require("../../../utils/test-utils");

describe("error", () => {
  it("should log error with stacktrace", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Error: test");
    assert.match(stderr, /at .+ (.+)/);
    assert.strictEqual(stdout, "");
  });

  it('should log error with stacktrace using the "bundle" command', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["bundle"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Error: test");
    assert.match(stderr, /at .+ (.+)/);
    assert.strictEqual(stdout, "");
  });

  it('should log error with stacktrace using the "serve" command', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["serve"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Error: test");
    assert.match(stderr, /at .+ (.+)/);
    assert.strictEqual(stdout, "");
  });
});
