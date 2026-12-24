"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { cli } = require("webpack");
const { assertIncludes } = require("../assert");
const { cleanStderr, run } = require("../test-utils");

describe("webpack-cli-test-plugin Test", () => {
  it("should log the webpack configuration", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "target: 'node'");

    if (typeof cli !== "undefined") {
      assertIncludes(stdout, "alias: { alias: [ 'alias1', 'alias2' ] }");
    }

    assertIncludes(stdout, "WebpackCLITestPlugin");
  });
});
