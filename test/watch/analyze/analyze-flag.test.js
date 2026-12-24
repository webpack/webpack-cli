"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { cleanStderr, runWatch } = require("../../utils/test-utils");

describe('"analyze" option', () => {
  it("should load webpack-bundle-analyzer plugin with --analyze flag", async () => {
    const { stderr, stdout } = await runWatch(__dirname, ["--analyze"], {
      killString: /Webpack Bundle Analyzer is started at/,
    });

    assert.strictEqual(cleanStderr(stderr), "");
    // webpack-bundle-analyzer moved its messages between stdout and stderr across releases,
    // so look for them in both
    assertIncludes(`${stdout}\n${stderr}`, "Webpack Bundle Analyzer is started at");
  });
});
