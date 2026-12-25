"use strict";

const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { stripVTControlCharacters } = require("node:util");
const { assertIncludes } = require("../../utils/assert");
const { cleanStderr, run } = require("../../utils/test-utils");

describe("custom-webpack", () => {
  it("should use package from 'node_modules'", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [], {
      env: { WEBPACK_PACKAGE: "webpack" },
    });

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "main.js");
  });

  it("should use custom-webpack.js", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [], {
      env: { WEBPACK_PACKAGE: resolve(__dirname, "./custom-webpack.js") },
    });

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "main.js");
  });

  it("should fail without colors when webpack can't be loaded", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--color"], {
      env: { WEBPACK_PACKAGE: resolve(__dirname, "./missing-webpack.js") },
    });

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "missing-webpack.js");
    assert.strictEqual(stderr, stripVTControlCharacters(stderr));
    assert.strictEqual(stdout, "");
  });
});
