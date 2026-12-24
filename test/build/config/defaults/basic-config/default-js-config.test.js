const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../../utils/assert");
const { cleanStderr, run } = require("../../../../utils/test-utils");

describe("default config", () => {
  it("should build and not throw error when config is present but not supplied via flag", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, []);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    // default entry should be used
    assertIncludes(stdout, "./src/index.js");
    // should pick up the output path from config
    assertIncludes(stdout, "test-output");
    assertIncludes(stdout, "compiled successfully");
    // check that the output file exists
    assert.ok(fs.existsSync(path.join(__dirname, "/dist/test-output.js")));
  });
});
