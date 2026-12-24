"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { normalizeStderr, normalizeStdout, run } = require("../../utils/test-utils");

describe("'configtest' command without the configuration path option", () => {
  it("should validate default configuration", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["configtest"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });
});
