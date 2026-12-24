"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../utils/assert");
const { getFreePort, run, runWatch } = require("../utils/test-utils");

const ROOT_PATH = path.resolve(__dirname, "../..");

// `npx webpack` starts the bin of `webpack`, which loads the bin of `webpack-cli`
for (const [command, executorPath] of [
  ["webpack-cli", path.resolve(ROOT_PATH, "./packages/webpack-cli/bin/cli.js")],
  ["webpack", path.resolve(ROOT_PATH, "./node_modules/webpack/bin/webpack.js")],
]) {
  describe(`bin of '${command}'`, () => {
    it("should build", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [], { executorPath });

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(stderr, "");
      assertIncludes(stdout, "compiled successfully");
    });

    it("should build using the installed command", async () => {
      // Uses the link or, on Windows, the `.cmd` file in `node_modules/.bin`
      const { exitCode, stderr, stdout } = await run(__dirname, ["build"], {
        executorPath: command,
        preferLocal: true,
        localDir: ROOT_PATH,
      });

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(stderr, "");
      assertIncludes(stdout, "compiled successfully");
    });

    it("should pass arguments", async () => {
      const { exitCode, stderr, stdout } = await run(
        __dirname,
        ["build", "--mode", "production", "--env", "a=b", "--json"],
        { executorPath },
      );

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(stderr, "");
      assert.strictEqual(JSON.parse(stdout).errors.length, 0);
    });

    it("should print the version", async () => {
      const { exitCode, stderr, stdout } = await run(ROOT_PATH, ["--version"], { executorPath });

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(stderr, "");
      assertIncludes(stdout, "webpack:");
    });

    it("should print the help", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--help"], { executorPath });

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(stderr, "");
      assertIncludes(stdout, "Usage: webpack");
    });

    it("should keep the exit code of a failed build", async () => {
      const { exitCode, stdout } = await run(__dirname, ["--entry", "./src/missing.js"], {
        executorPath,
      });

      assert.strictEqual(exitCode, 1);
      assertIncludes(stdout, "Can't resolve './src/missing.js'");
    });

    it("should keep the exit code of an unknown option", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--unknown"], { executorPath });

      assert.strictEqual(exitCode, 2);
      assertIncludes(stderr, "Unknown option '--unknown'");
      assert.strictEqual(stdout, "");
    });

    it("should watch until stdin ends", async () => {
      const { exitCode, stdout } = await runWatch(__dirname, ["watch", "--watch-options-stdin"], {
        executorPath,
        handler: (proc) => {
          proc.stdout.on("data", (chunk) => {
            if (chunk.toString().includes("compiled successfully")) {
              proc.stdin.end();
            }
          });
        },
      });

      assert.strictEqual(exitCode, 0);
      assertIncludes(stdout, "compiled successfully");
    });

    it("should serve until stdin ends", async () => {
      const port = await getFreePort();
      let status;

      const { exitCode, stderr } = await runWatch(
        __dirname,
        ["serve", "--watch-options-stdin", "--port", port],
        {
          executorPath,
          handler: (proc) => {
            let requested = false;

            proc.stdout.on("data", (chunk) => {
              if (requested || !chunk.toString().includes("compiled successfully")) {
                return;
              }

              requested = true;

              const request = async (attempts) => {
                try {
                  ({ status } = await fetch(`http://127.0.0.1:${port}/main.js`));
                } catch (error) {
                  // The dev server starts listening right after the first compilation
                  if (attempts > 0) {
                    await new Promise((resolve) => {
                      setTimeout(resolve, 100);
                    });

                    return request(attempts - 1);
                  }

                  status = error;
                }

                proc.stdin.end();
              };

              request(50);
            });
          },
        },
      );

      assert.strictEqual(status, 200);
      assertIncludes(stderr, "Project is running at:");
      assert.strictEqual(exitCode, 0);
    });
  });
}
