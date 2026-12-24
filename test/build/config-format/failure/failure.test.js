const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { run } = require("../../../utils/test-utils");

describe("failure", () => {
  it("should log error on not installed registers", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "webpack.config.iced"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Failed to load 'webpack.config.iced'");
    assert.strictEqual(stdout, "");
  });
});
