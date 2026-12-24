"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { createPathDependentUtils } = require("../../test.utils");

const { run } = createPathDependentUtils("webpack-cli");

describe("loader error regression test for #1581", () => {
  it("should not ignore loader's error produce a failing build", async () => {
    // Ignoring assertion on stderr because ts-loader is producing depreciation warnings
    // with webpack@v5.0.0-beta.24 -> https://github.com/TypeStrong/ts-loader/issues/1169
    const { stdout, exitCode } = await run(__dirname, []);
    assert.notStrictEqual(exitCode, 0);
    assertIncludes(stdout, "[1 error]");
    assertIncludes(stdout, "Cannot assign to 'foobar' because it is a constant");
  });
});
