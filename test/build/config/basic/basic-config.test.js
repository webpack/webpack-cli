"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { pathToFileURL } = require("node:url");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, run } = require("../../../utils/test-utils");

describe("basic config file", () => {
  it("should build and not throw error with a basic configuration file", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "webpack.config.js"]);
    console.log(stdout);
    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should build and not throw error with a basic configuration file using relative path", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.js"]);
    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should build and not throw error with a basic configuration file using absolute path", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      resolve(__dirname, "webpack.config.js"),
    ]);
    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should build and not throw error with a basic configuration file using file protocol", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      pathToFileURL(resolve(__dirname, "webpack.config.js")).toString(),
    ]);
    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should load a configuration path as a module specifier and not run it as code", async () => {
    const marker = path.join(
      fs.mkdtempSync(path.join(os.tmpdir(), "webpack-cli-config-path-")),
      "executed",
    );
    const configPath = `file:///webpack.config.js"),require("node:fs").writeFileSync(${JSON.stringify(marker)},""),import("file:///webpack.config.js`;

    try {
      const { exitCode, stderr } = await run(__dirname, ["-c", configPath]);

      assert.strictEqual(exitCode, 2);
      assertIncludes(stderr, "Failed to load");
      assert.strictEqual(fs.existsSync(marker), false);
    } finally {
      fs.rmSync(path.dirname(marker), { recursive: true, force: true });
    }
  });

  it("should build and not throw error with a basic using weird path", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "../basic/./webpack.config.js",
    ]);
    console.log(stdout);
    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });
});
