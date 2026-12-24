"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertNotIncludes } = require("../../../utils/assert");

const { cleanStderr, run } = require("../../../utils/test-utils");

describe("single entry flag index present", () => {
  it("finds default index file and compiles successfully", async () => {
    const { stderr, stdout, exitCode } = await run(__dirname);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertNotIncludes(stderr, "Module not found");
    assert.ok(stdout);
  });

  it("finds default index file, compiles and overrides with flags successfully", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--output-path", "bin"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.ok(existsSync(resolve(__dirname, "./bin/main.js")));
  });
});
