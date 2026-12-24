"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { runWatch } = require("../../utils/test-utils");

const triggers = process.platform === "win32" ? ["stdin"] : ["SIGINT", "SIGTERM", "stdin"];

const stopAfter = (trigger, pattern) => ({
  // execa kills with `SIGKILL` when the process is still alive 5 seconds after
  // `SIGTERM`, a graceful shutdown can take longer on slow machines
  forceKillAfterDelay: false,
  handler: (proc) => {
    let output = "";
    let stopping = false;

    proc.stdout.on("data", (chunk) => {
      output += chunk.toString();

      if (stopping || !pattern.test(output)) {
        return;
      }

      stopping = true;

      if (trigger === "stdin") {
        proc.stdin.end();
      } else {
        proc.kill(trigger);
      }
    });
  },
});

describe("watch shutdown", () => {
  for (const trigger of triggers) {
    it(`should preserve the failure exit code and close the compiler on ${trigger}`, async () => {
      const { exitCode, stdout } = await runWatch(
        __dirname,
        ["watch", "--config", "./error.config.js", "--watch-options-stdin"],
        stopAfter(trigger, /compiled with \d+ errors?/),
      );

      assertIncludes(stdout, "ERROR");
      assert.strictEqual(exitCode, 1);
      assert.strictEqual(stdout.match(/Compiler shutdown/g).length, 1);
    });
  }

  for (const trigger of triggers) {
    it(`should preserve the failure exit code with '--fail-on-warnings' on ${trigger}`, async () => {
      const { exitCode, stdout } = await runWatch(
        __dirname,
        [
          "watch",
          "--config",
          "./success.config.js",
          "--mode",
          "production",
          "--performance-hints",
          "warning",
          "--performance-max-entrypoint-size",
          "1",
          "--performance-max-asset-size",
          "1",
          "--fail-on-warnings",
          "--watch-options-stdin",
        ],
        stopAfter(trigger, /compiled with \d+ warnings?/),
      );

      assertIncludes(stdout, "WARNING");
      assert.strictEqual(exitCode, 1);
      assert.strictEqual(stdout.match(/Compiler shutdown/g).length, 1);
    });
  }

  for (const trigger of triggers) {
    it(`should exit successfully on ${trigger} after a successful build`, async () => {
      const { exitCode, stdout } = await runWatch(
        __dirname,
        ["watch", "--config", "./success.config.js", "--watch-options-stdin"],
        stopAfter(trigger, /compiled successfully/),
      );

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(stdout.match(/Compiler shutdown/g).length, 1);
    });
  }
});
