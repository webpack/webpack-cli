"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertNotIncludes } = require("../../../utils/assert");

const { cleanStderr, run } = require("../../../utils/test-utils");

describe("dotfolder single config lookup", () => {
  it("should find a webpack configuration in a dotfolder", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, []);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertNotIncludes(stdout, "Module not found");
    assert.ok(stdout);
    assert.ok(existsSync(resolve(__dirname, "./dist/main.js")));
  });
});
