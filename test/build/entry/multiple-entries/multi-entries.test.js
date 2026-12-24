"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, readFile, run } = require("../../../utils/test-utils");

describe("multiple entries", () => {
  it("should allow multiple entry flags", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--entry",
      "./src/a.js",
      "--entry",
      "./src/b.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.ok(existsSync(resolve(__dirname, "./dist/main.js")));

    let data;

    try {
      data = await readFile(resolve(__dirname, "./dist/main.js"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assertIncludes(data, "Hello from a.js");
    assertIncludes(data, "Hello from b.js");
  });
});
