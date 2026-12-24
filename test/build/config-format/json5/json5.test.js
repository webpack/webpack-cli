const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");

const { cleanStderr, run } = require("../../../utils/test-utils");

// webpack-cli reads and parses JSON5 config files directly (without
// `interpret`), but it does not ship the parser. The `json5` package has to be
// installed by the user (here it is available as a dev dependency) and is
// imported on demand to parse `.json5` files.
describe("webpack cli", () => {
  it("should support JSON5 file as flag", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "webpack.config.json5"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.ok(existsSync(resolve(__dirname, "dist/foo.bundle.js")));
  });

  it("should load JSON5 file by default", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, []);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.ok(existsSync(resolve(__dirname, "dist/foo.bundle.js")));
  });
});
