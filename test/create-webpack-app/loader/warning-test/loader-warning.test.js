"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { createPathDependentUtils } = require("../../test.utils");

const { run } = createPathDependentUtils("webpack-cli");

describe("loader warning test", () => {
  it("should not ignore loader's warning and exit with a non zero exit code", async () => {
    const { stdout, exitCode } = await run(__dirname, [], false);

    assertIncludes(stdout, "[1 warning]");
    assertIncludes(stdout, "This is a warning");
    assert.strictEqual(exitCode, 0);
  });
});
