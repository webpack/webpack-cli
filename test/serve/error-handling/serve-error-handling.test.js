"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const { beforeEach, describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../utils/assert");
const { getFreePort, run, runWatch } = require("../../utils/test-utils");

// webpack >= 5.114 prints the code of an error too, e.g. `ERROR[ERR_WEBPACK_MODULE_PARSE] in`
const ERROR_RE = /ERROR(\[\w+\])? in/;

// Only plugin mode uses the CLI's watch callback.

describe("serve error handling", () => {
  let port;

  beforeEach(async () => {
    port = await getFreePort();
  });

  it("should print the stats with errors and keep serving when the compilation fails", async () => {
    const { exitCode, stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--config", "error.config.js", "--port", port],
      {
        stdoutKillStr: /ERROR/,
        stderrKillStr: /Project is running at:/,
      },
    );

    assert.match(stdout, ERROR_RE);
    assertIncludes(stderr, "Project is running at:");
    assert.strictEqual(exitCode, 1);
  });

  it("should reset the failure exit code after a successful rebuild", async () => {
    // The real path, on macOS the temporary directory is behind a symlink the watcher can miss
    const directory = fs.mkdtempSync(
      path.join(fs.realpathSync(os.tmpdir()), "webpack-cli-serve-recover-"),
    );
    const entry = path.join(directory, "index.js");

    fs.writeFileSync(entry, "const broken = {;");

    try {
      const { exitCode, stdout } = await runWatch(
        __dirname,
        [
          "serve",
          "--config",
          "recover.config.js",
          "--env",
          `entry=${entry}`,
          "--watch-options-stdin",
          "--port",
          port,
        ],
        {
          handler: (proc) => {
            let output = "";
            let fixing;

            proc.stdout.on("data", (chunk) => {
              output += chunk.toString();

              if (!fixing && ERROR_RE.test(output)) {
                // Rewrite until the watcher picks the fix up, it can start after the first write
                const fix = () => fs.writeFileSync(entry, `console.log(${Date.now()});`);

                fix();
                fixing = setInterval(fix, 500);
              } else if (fixing && output.includes("compiled successfully")) {
                clearInterval(fixing);
                proc.stdin.end();
              }
            });
            proc.nodeChildProcess.on("exit", () => clearInterval(fixing));
          },
        },
      );

      assert.match(stdout, ERROR_RE);
      assertIncludes(stdout, "compiled successfully");
      assert.strictEqual(exitCode, 0);
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });

  it("should print the stats with warnings using the '--fail-on-warnings' option", async () => {
    const { exitCode, stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--config", "warning.config.js", "--fail-on-warnings", "--port", port],
      {
        stdoutKillStr: /WARNING/,
        stderrKillStr: /Project is running at:/,
      },
    );

    assertIncludes(stdout, "WARNING");
    assertIncludes(stderr, "Project is running at:");
    assert.strictEqual(exitCode, 1);
  });

  for (const trigger of process.platform === "win32" ? ["stdin"] : ["SIGINT", "SIGTERM", "stdin"]) {
    it(`should preserve failure status and close the compiler on ${trigger}`, async () => {
      const { exitCode, stdout, stderr } = await runWatch(
        __dirname,
        [
          "serve",
          "--config",
          "shutdown.config.js",
          "--fail-on-warnings",
          "--watch-options-stdin",
          "--port",
          port,
        ],
        {
          // execa kills with `SIGKILL` when the process is still alive 5 seconds after
          // `SIGTERM`, a graceful shutdown can take longer on slow machines
          forceKillAfterDelay: false,
          handler: (proc) => {
            let output = "";
            let serverOutput = "";
            let stopping = false;
            const stop = () => {
              if (
                stopping ||
                !output.includes("WARNING") ||
                !serverOutput.includes("Server ready")
              ) {
                return;
              }

              stopping = true;

              if (trigger === "stdin") {
                proc.stdin.end();
              } else {
                proc.kill(trigger);
              }
            };

            proc.stdout.on("data", (chunk) => {
              output += chunk.toString();
              stop();
            });
            proc.stderr.on("data", (chunk) => {
              serverOutput += chunk.toString();
              stop();
            });
          },
        },
      );

      assert.strictEqual(exitCode, 1);
      assertIncludes(stderr, "Server ready: 1 SIGINT, 1 SIGTERM");
      assert.strictEqual(stdout.match(/Compiler shutdown/g).length, 1);
    });
  }

  it("should log the error and exit when the dev server fails inside the watch run", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "serve",
      "--config",
      "setup-failure.config.js",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Injected middleware failure");
    assert.strictEqual(stdout, "");
  });

  it("should log the error and exit when the port is already in use", async () => {
    const server = net.createServer();

    await new Promise((resolve) => {
      server.listen(port, "127.0.0.1", resolve);
    });

    try {
      const { exitCode, stderr, stdout } = await run(__dirname, [
        "serve",
        "--config",
        "shutdown.config.js",
        "--host",
        "127.0.0.1",
        "--port",
        port,
      ]);

      assert.strictEqual(exitCode, 2);
      assertIncludes(stderr, "EADDRINUSE");
      assert.strictEqual(stdout.match(/Compiler shutdown/g).length, 1);
    } finally {
      server.close();
    }
  });

  it("should log the validation error and exit when a middleware option is invalid", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "serve",
      "--config",
      "bad-middleware.config.js",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(
      stderr,
      "Dev Middleware has been initialized using an options object that does not match the API schema",
    );
    assertNotIncludes(stderr, "at Server.setupMiddlewares");
    assert.strictEqual(stdout, "");
  });
});
