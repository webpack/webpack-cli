"use strict";

const assert = require("node:assert/strict");
const { writeFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../utils/assert");
const { cleanStderr, processKill, run, runWatch } = require("../../utils/test-utils");

const wordsInStatsv5 = ["asset", "index.js", "compiled successfully"];

describe("basic", () => {
  it("should work with negative value", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "./watch.config.js",
      "--no-watch",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should recompile upon file change using the `--watch` option", async () => {
    let modified = false;

    await runWatch(__dirname, ["--watch", "--mode", "development"], {
      handler: (proc) => {
        proc.stdout.on("data", (chunk) => {
          const data = chunk.toString();

          if (data.includes("index.js")) {
            for (const word of wordsInStatsv5) {
              assertIncludes(data, word);
            }

            if (!modified) {
              process.nextTick(() => {
                writeFileSync(
                  resolve(__dirname, "./src/index.js"),
                  "console.log('watch flag test');\n",
                );
              });

              modified = true;
            } else {
              processKill(proc);
            }
          }
        });

        proc.stderr.on("data", (chunk) => {
          const data = chunk.toString();

          assertNotIncludes(
            data,
            " No need to use the 'watch' command together with '{ watch: true | false }' or '--watch'/'--no-watch' configuration, it does not make sense.",
          );
        });
      },
    });

    assert.strictEqual(modified, true);
  });

  it("should recompile upon file change using the `watch` command", async () => {
    let modified = false;

    await runWatch(__dirname, ["watch", "--mode", "development"], {
      handler: (proc) => {
        proc.stdout.on("data", (chunk) => {
          const data = chunk.toString();

          if (data.includes("index.js")) {
            for (const word of wordsInStatsv5) {
              assertIncludes(data, word);
            }

            if (!modified) {
              process.nextTick(() => {
                writeFileSync(
                  resolve(__dirname, "./src/index.js"),
                  "console.log('watch flag test');\n",
                );
              });

              modified = true;
            } else {
              processKill(proc);
            }
          }
        });

        proc.stderr.on("data", (chunk) => {
          const data = chunk.toString();

          assertNotIncludes(
            data,
            " No need to use the 'watch' command together with '{ watch: true | false }' or '--watch'/'--no-watch' configuration, it does not make sense.",
          );
        });
      },
    });

    assert.strictEqual(modified, true);
  });

  it("should recompile upon file change using the `watch` command and entries syntax", async () => {
    const wordsInStatsv5Entries = ["asset", "entry.js", "compiled successfully"];

    let modified = false;

    await runWatch(__dirname, ["watch", "./src/entry.js", "--mode", "development"], {
      handler: (proc) => {
        proc.stdout.on("data", (chunk) => {
          const data = chunk.toString();

          if (data.includes("entry.js")) {
            for (const word of wordsInStatsv5Entries) {
              assertIncludes(data, word);
            }

            if (!modified) {
              process.nextTick(() => {
                writeFileSync(
                  resolve(__dirname, "./src/entry.js"),
                  'console.log("watch flag test");\n',
                );
              });

              modified = true;
            } else {
              processKill(proc);
            }
          }
        });
      },
    });

    assert.strictEqual(modified, true);
  });

  it("should log warning about the `watch` option in the configuration and recompile upon file change using the `watch` command", async () => {
    let modified = false;

    await runWatch(
      __dirname,
      ["--watch", "--mode", "development", "--config", "./watch.config.js"],
      {
        handler: (proc) => {
          proc.stdout.on("data", (chunk) => {
            const data = chunk.toString();

            if (data.includes("index.js")) {
              for (const word of wordsInStatsv5) {
                assertIncludes(data, word);
              }

              if (!modified) {
                process.nextTick(() => {
                  writeFileSync(
                    resolve(__dirname, "./src/index.js"),
                    "console.log('watch flag test');\n",
                  );
                });

                modified = true;
              } else {
                processKill(proc);
              }
            }
          });

          proc.stderr.on("data", (chunk) => {
            const data = chunk.toString();

            assertIncludes(
              data,
              " No need to use the 'watch' command together with '{ watch: true | false }' or '--watch'/'--no-watch' configuration, it does not make sense.",
            );
          });
        },
      },
    );

    assert.strictEqual(modified, true);
  });

  it("should log warning about the `watch` option in the configuration and recompile upon file change using the `watch` command #2", async () => {
    let modified = false;

    await runWatch(
      __dirname,
      ["--watch", "--mode", "development", "--config", "./no-watch.config.js"],
      {
        handler: (proc) => {
          proc.stdout.on("data", (chunk) => {
            const data = chunk.toString();

            if (data.includes("index.js")) {
              for (const word of wordsInStatsv5) {
                assertIncludes(data, word);
              }

              if (!modified) {
                process.nextTick(() => {
                  writeFileSync(
                    resolve(__dirname, "./src/index.js"),
                    "console.log('watch flag test');\n",
                  );
                });

                modified = true;
              } else {
                processKill(proc);
              }
            }
          });

          proc.stderr.on("data", (chunk) => {
            const data = chunk.toString();

            assertIncludes(
              data,
              "No need to use the 'watch' command together with '{ watch: true | false }' or '--watch'/'--no-watch' configuration, it does not make sense.",
            );
          });
        },
      },
    );

    assert.strictEqual(modified, true);
  });

  it("should log supplied config with watch", async () => {
    let stderr = "";

    await runWatch(__dirname, ["watch", "--config", "log.config.js"], {
      handler: (proc) => {
        proc.stderr.on("data", (chunk) => {
          const data = chunk.toString();

          stderr += data;

          if (/Compiler finished/.test(data)) {
            assertIncludes(stderr, "Compiler starting...");
            assertIncludes(stderr, "Compiler is using config: 'log.config.js'");
            assertIncludes(stderr, "Compiler finished");

            processKill(proc);
          }
        });
      },
    });
  });

  it("should recompile upon file change using the `command` option and the `--watch` option and log warning", async () => {
    let modified = false;

    await runWatch(__dirname, ["watch", "--watch", "--mode", "development"], {
      handler: (proc) => {
        proc.stdout.on("data", (chunk) => {
          const data = chunk.toString();

          if (data.includes("index.js")) {
            for (const word of wordsInStatsv5) {
              assertIncludes(data, word);
            }

            if (!modified) {
              process.nextTick(() => {
                writeFileSync(
                  resolve(__dirname, "./src/index.js"),
                  "console.log('watch flag test');\n",
                );
              });

              modified = true;
            } else {
              processKill(proc);
            }
          }
        });

        proc.stderr.on("data", (chunk) => {
          const data = chunk.toString();

          assertIncludes(
            data,
            "No need to use the 'watch' command together with '{ watch: true | false }' or '--watch'/'--no-watch' configuration, it does not make sense.",
          );
        });
      },
    });

    assert.strictEqual(modified, true);
  });

  it("should recompile upon file change using the `command` option and the `--watch` option and log warning #2", async () => {
    let modified = false;

    await runWatch(__dirname, ["watch", "--no-watch", "--mode", "development"], {
      handler: (proc) => {
        proc.stdout.on("data", (chunk) => {
          const data = chunk.toString();

          if (data.includes("index.js")) {
            for (const word of wordsInStatsv5) {
              assertIncludes(data, word);
            }

            if (!modified) {
              process.nextTick(() => {
                writeFileSync(
                  resolve(__dirname, "./src/index.js"),
                  "console.log('watch flag test');\n",
                );
              });

              modified = true;
            } else {
              processKill(proc);
            }
          }
        });

        proc.stderr.on("data", (chunk) => {
          const data = chunk.toString();

          assertIncludes(
            data,
            "No need to use the 'watch' command together with '{ watch: true | false }' or '--watch'/'--no-watch' configuration, it does not make sense.",
          );
        });
      },
    });

    assert.strictEqual(modified, true);
  });
});
