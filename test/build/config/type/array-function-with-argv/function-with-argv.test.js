"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { cleanStderr, run } = require("../../../../utils/test-utils");

describe("array of function with args", () => {
  it("is able to understand a configuration file as a function", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--mode", "development"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.strictEqual(existsSync(resolve(__dirname, "./dist/a-dev.js")), true);
    assert.strictEqual(existsSync(resolve(__dirname, "./dist/b-dev.js")), true);
  });
});
