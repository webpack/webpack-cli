"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, run } = require("../../../utils/test-utils");

describe("Zero Config tests", () => {
  it("runs when config and entry are both absent", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, []);

    assert.strictEqual(exitCode, 1);
    assert.strictEqual(cleanStderr(stderr), "");
    // Entry file is absent, should log the Error from the compiler
    assertIncludes(stdout, "Error: Can't resolve './src'");
  });
});
