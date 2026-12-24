const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { run } = require("../../../utils/test-utils");

describe("webpack cli", () => {
  it("should support mjs config format", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "webpack.config.mjs"]);

    // Exit `1` because entry was not found
    assert.strictEqual(exitCode, 1);
    assert.match(stderr, /Default export is missing or nullish at/);
    assert.ok(stdout);
  });
});
