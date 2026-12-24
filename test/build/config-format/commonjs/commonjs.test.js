const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { cleanStderr, run } = require("../../../utils/test-utils");

describe("webpack cli", () => {
  it("should support CommonJS file", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "webpack.config.cjs"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });
});
