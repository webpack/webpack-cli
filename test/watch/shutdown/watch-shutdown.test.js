"use strict";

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
  it.each(triggers)(
    "should preserve the failure exit code and close the compiler on %s",
    async (trigger) => {
      const { exitCode, stdout } = await runWatch(
        __dirname,
        ["watch", "--config", "./error.config.js", "--watch-options-stdin"],
        stopAfter(trigger, /compiled with \d+ errors?/),
      );

      expect(stdout).toContain("ERROR");
      expect(exitCode).toBe(1);
      expect(stdout.match(/Compiler shutdown/g)).toHaveLength(1);
    },
  );

  it.each(triggers)(
    "should preserve the failure exit code with '--fail-on-warnings' on %s",
    async (trigger) => {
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

      expect(stdout).toContain("WARNING");
      expect(exitCode).toBe(1);
      expect(stdout.match(/Compiler shutdown/g)).toHaveLength(1);
    },
  );

  it.each(triggers)("should exit successfully on %s after a successful build", async (trigger) => {
    const { exitCode, stdout } = await runWatch(
      __dirname,
      ["watch", "--config", "./success.config.js", "--watch-options-stdin"],
      stopAfter(trigger, /compiled successfully/),
    );

    expect(exitCode).toBe(0);
    expect(stdout.match(/Compiler shutdown/g)).toHaveLength(1);
  });
});
