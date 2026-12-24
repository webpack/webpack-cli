const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { run } = require("../../../utils/test-utils");

describe("entry point", () => {
  it("should support SCSS files", async () => {
    const { exitCode, stdout } = await run(__dirname);

    assert.strictEqual(exitCode, 0);
    assertIncludes(stdout, "home.scss");
    assertIncludes(stdout, "home.js");
    assertIncludes(stdout, "home.css");
  });
});
