"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../../utils/assert");
const { cleanStderr, run } = require("../../../../utils/test-utils");

describe("function configuration", () => {
  it("is able to understand a configuration file as a function", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--mode", "development"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assertIncludes(stdout, "WEBPACK_BUNDLE: true");
    assertIncludes(stdout, "WEBPACK_BUILD: true");
    assertIncludes(stdout, "mode: 'development'");
    assert.strictEqual(existsSync(resolve(__dirname, "./dist/dev.js")), true);
  });
});
