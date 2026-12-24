const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, run } = require("../../../utils/test-utils");

describe("Zero Config tests", () => {
  it("runs when no config is supplied but entry is present", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, []);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    // Should be able to find the entry file
    assertIncludes(stdout, "./src/index.js");
    // Should output at the default output dir and filename
    assertIncludes(stdout, "main.js");
  });
});
