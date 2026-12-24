"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../../utils/assert");
const { cleanStderr, run } = require("../../../../utils/test-utils");

describe("default entry and config entry all exist", () => {
  it("should use config entry if config entry existed", async () => {
    const { stdout, stderr, exitCode } = await run(__dirname, ["-c", "../1.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "./a.js");
    assert.ok(existsSync(resolve(__dirname, "./binary/index.bundle.js")));
  });
});
