"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../../../utils/assert");
const { cleanStderr, run } = require("../../../../utils/test-utils");

describe("default entry and config entry all exist", () => {
  it("should use config entry if config entry existed", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, []);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    // Should contain the relevant entry
    assertIncludes(stdout, "./src/app.js");
    assertIncludes(stdout, "./src/print.js");

    // Should contain the relevant bundle
    assertIncludes(stdout, "app.bundle.js");
    assertIncludes(stdout, "print.bundle.js");
    assertNotIncludes(stdout, "index.js");
  });
});
