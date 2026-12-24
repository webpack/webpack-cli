const assert = require("node:assert/strict");
const { existsSync, unlinkSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");

const { cleanStderr, run } = require("../../../utils/test-utils");

describe("webpack cli", () => {
  it('should work with the "disable-interpret" option from flags', async () => {
    const configFileName = "webpack.config";
    const { execa } = await import("execa");

    await execa("tsc", [], { cwd: __dirname });

    const { exitCode, stderr, stdout } = await run(__dirname, ["--disable-interpret"]);
    unlinkSync(resolve(__dirname, `${configFileName}.js`));

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.strictEqual(exitCode, 0);
    assert.ok(existsSync(resolve(__dirname, "dist/foo.bundle.js")));
  });

  it("should log error without transpilation", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--disable-interpret"], {
      nodeOptions: [
        // Disable typescript strip types for tests
        "--no-experimental-strip-types",
      ],
    });

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, `Failed to load '${resolve(__dirname, "webpack.config.ts")}' config`);
    assert.strictEqual(stdout, "");
  });
});
