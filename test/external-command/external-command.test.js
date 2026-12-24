const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../utils/assert");
const { cleanStderr, run } = require("../utils/test-utils");

describe("external command", () => {
  it("should work", async () => {
    const { exitCode, stdout, stderr } = await run(__dirname, ["custom-command"], {
      nodeOptions: ["--import=./register-loader.mjs"],
    });

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "custom unknown");
  });

  it("should work with options", async () => {
    const { exitCode, stdout, stderr } = await run(__dirname, ["custom-command", "--output=json"], {
      nodeOptions: ["--import=./register-loader.mjs"],
    });

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "custom json");
  });

  it("should work with help", async () => {
    const { exitCode, stdout, stderr } = await run(__dirname, ["help", "custom-command"], {
      nodeOptions: ["--import=./register-loader.mjs"],
    });

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "Usage: webpack custom-command|cc [options]");
    assertIncludes(stdout, "-o, --output <value>  To get the output in a specified format");
  });

  it("should work with help for option", async () => {
    const { exitCode, stdout, stderr } = await run(
      __dirname,
      ["help", "custom-command", "--output"],
      {
        nodeOptions: ["--import=./register-loader.mjs"],
      },
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "Usage: webpack custom-command --output <value>");
    assertIncludes(stdout, "Description: To get the output in a specified format");
  });

  it("should handle errors in external commands", async () => {
    const { exitCode, stdout, stderr } = await run(__dirname, ["errored-custom-command"], {
      nodeOptions: ["--import=./register-loader.mjs"],
    });

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Unable to load 'errored-custom-command' command");
    assertIncludes(stderr, "Error: error in apply");
    assert.strictEqual(stdout, "");
  });

  it("should handle errors in external commands when loading", async () => {
    const { exitCode, stdout, stderr } = await run(__dirname, ["errored-loading-custom-command"], {
      nodeOptions: ["--import=./register-loader.mjs"],
    });

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Unable to load 'errored-loading-custom-command' command");
    assertIncludes(stderr, "Error: error in loading");
    assert.strictEqual(stdout, "");
  });
});
