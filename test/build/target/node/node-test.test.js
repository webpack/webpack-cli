"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { normalizeStderr, run } = require("../../../utils/test-utils");

describe("Node target", () => {
  it("should emit the correct code", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.js"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    assert.ok(stdout);
  });
});
