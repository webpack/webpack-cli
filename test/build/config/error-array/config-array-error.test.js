"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { normalizeStderr, run } = require("../../../utils/test-utils");

describe("config with invalid array syntax", () => {
  it("should throw syntax error and exit with non-zero exit code when even 1 object has syntax error", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.js"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    assert.strictEqual(stdout, "");
  });
});
