const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { cleanStderr, run } = require("../../../utils/test-utils");

const nodeOptions = ["--require=coffeescript/register"];

describe("webpack cli", () => {
  it("should support coffeescript file as flag", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "webpack.config.coffee"], {
      nodeOptions,
    });

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should load coffeescript file by default", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [], { nodeOptions });

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });
});
