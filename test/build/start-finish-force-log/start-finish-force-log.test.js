"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { run, runWatch } = require("../../utils/test-utils");

describe("start finish force log", () => {
  it("start finish force log when env is set", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [], {
      env: { WEBPACK_CLI_START_FINISH_FORCE_LOG: true },
    });

    assert.strictEqual(exitCode, 0);
    assertIncludes(stderr, "Compiler starting...");
    assertIncludes(stderr, "Compiler finished");
    assertIncludes(stdout, "compiled successfully");
  });

  it("should show name of the config", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--name", "log config"], {
      env: { WEBPACK_CLI_START_FINISH_FORCE_LOG: true },
    });

    assert.strictEqual(exitCode, 0);
    assertIncludes(stderr, "Compiler 'log config' starting...");
    assertIncludes(stderr, "Compiler 'log config' finished");
    assertIncludes(stdout, "compiled successfully");
  });

  it("should work with watch", async () => {
    const { stderr, stdout } = await runWatch(__dirname, ["watch"], {
      env: { WEBPACK_CLI_START_FINISH_FORCE_LOG: true },
      killString: /Compiler finished/,
    });
    assertIncludes(stderr, "Compiler starting...");
    assertIncludes(stderr, "Compiler finished");
    assertIncludes(stdout, "compiled successfully");
  });

  it("should work with multi compiler", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["--config", "./webpack.config.array.js"],
      {
        env: { WEBPACK_CLI_START_FINISH_FORCE_LOG: true },
      },
    );
    assert.strictEqual(exitCode, 0);
    assert.strictEqual(exitCode, 0);
    assertIncludes(stderr, "Compiler 'Gojou' starting...");
    assertIncludes(stderr, "Compiler 'Satoru' starting...");
    assertIncludes(stderr, "Compiler 'Gojou' finished");
    assertIncludes(stderr, "Compiler 'Satoru' finished");
    assertIncludes(stdout, "compiled successfully");
  });
});
