"use strict";

const path = require("node:path");
const { getFreePort, run, runWatch } = require("../utils/test-utils");

const ROOT_PATH = path.resolve(__dirname, "../..");

// `npx webpack` starts the bin of `webpack`, which loads the bin of `webpack-cli`
describe.each([
  ["webpack-cli", path.resolve(ROOT_PATH, "./packages/webpack-cli/bin/cli.js")],
  ["webpack", path.resolve(ROOT_PATH, "./node_modules/webpack/bin/webpack.js")],
])("bin of '%s'", (command, executorPath) => {
  it("should build", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [], { executorPath });

    expect(exitCode).toBe(0);
    expect(stderr).toBeFalsy();
    expect(stdout).toContain("compiled successfully");
  });

  it("should build using the installed command", async () => {
    // Uses the link or, on Windows, the `.cmd` file in `node_modules/.bin`
    const { exitCode, stderr, stdout } = await run(__dirname, ["build"], {
      executorPath: command,
      preferLocal: true,
      localDir: ROOT_PATH,
    });

    expect(exitCode).toBe(0);
    expect(stderr).toBeFalsy();
    expect(stdout).toContain("compiled successfully");
  });

  it("should pass arguments", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["build", "--mode", "production", "--env", "a=b", "--json"],
      { executorPath },
    );

    expect(exitCode).toBe(0);
    expect(stderr).toBeFalsy();
    expect(JSON.parse(stdout).errors).toHaveLength(0);
  });

  it("should print the version", async () => {
    const { exitCode, stderr, stdout } = await run(ROOT_PATH, ["--version"], { executorPath });

    expect(exitCode).toBe(0);
    expect(stderr).toBeFalsy();
    expect(stdout).toContain("webpack:");
  });

  it("should print the help", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help"], { executorPath });

    expect(exitCode).toBe(0);
    expect(stderr).toBeFalsy();
    expect(stdout).toContain("Usage: webpack");
  });

  it("should keep the exit code of a failed build", async () => {
    const { exitCode, stdout } = await run(__dirname, ["--entry", "./src/missing.js"], {
      executorPath,
    });

    expect(exitCode).toBe(1);
    expect(stdout).toContain("Can't resolve './src/missing.js'");
  });

  it("should keep the exit code of an unknown option", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--unknown"], { executorPath });

    expect(exitCode).toBe(2);
    expect(stderr).toContain("Unknown option '--unknown'");
    expect(stdout).toBeFalsy();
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

    expect(exitCode).toBe(0);
    expect(stdout).toContain("compiled successfully");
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

    expect(status).toBe(200);
    expect(stderr).toContain("Project is running at:");
    expect(exitCode).toBe(0);
  });
});
