"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { cleanStderr, run } = require("../../utils/test-utils");

describe("output flag defaults", () => {
  it("should create default file for a given directory", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--entry",
      "./a.js",
      "--output-path",
      "./binary",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    // Should print warning about config fallback
    assertIncludes(stdout, "option has not been set, webpack will fallback to");

    assert.ok(existsSync(resolve(__dirname, "./binary/main.js")));
  });

  it("set default output directory on no output flag", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--entry", "./a.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.ok(existsSync(resolve(__dirname, "./binary/main.js")));
  });

  it("throw error on empty output flag", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--entry",
      "./a.js",
      "--output-path",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Error: Option '-o, --output-path <value>' argument missing");
    assert.strictEqual(stdout, "");
  });
});
