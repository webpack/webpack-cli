"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, run } = require("../../../utils/test-utils");

describe("single entry flag empty project", () => {
  it("sets default entry, compiles but throw missing module error", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname);

    assert.strictEqual(exitCode, 1);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "not found: Error: Can't resolve");
  });
});
