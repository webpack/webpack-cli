"use strict";

const assert = require("node:assert/strict");
const { writeFileSync } = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../utils/assert");
const { processKill, runWatch } = require("../../utils/test-utils");

const wordsInStatsv5 = ["asset", "index.js", "compiled successfully"];

describe("watch variable", () => {
  it("should pass `WEBPACK_WATCH` env variable and recompile upon file change using the `watch` command", async () => {
    let modified = false;

    await runWatch(__dirname, ["watch", "--mode", "development"], {
      handler: (proc) => {
        proc.stdout.on("data", (chunk) => {
          const data = chunk.toString();

          assertNotIncludes(data, "FAIL");

          if (data.includes("index.js")) {
            for (const word of wordsInStatsv5) {
              assertIncludes(data, word);
            }

            if (!modified) {
              process.nextTick(() => {
                writeFileSync(
                  path.resolve(__dirname, "./src/index.js"),
                  "console.log('watch flag test');",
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

  it("should pass `WEBPACK_WATCH` env variable and recompile upon file change using the `--watch` option", async () => {
    let modified = false;

    await runWatch(__dirname, ["--watch", "--mode", "development"], {
      handler: (proc) => {
        proc.stdout.on("data", (chunk) => {
          const data = chunk.toString();

          assertNotIncludes(data, "FAIL");

          if (data.includes("index.js")) {
            for (const word of wordsInStatsv5) {
              assertIncludes(data, word);
            }

            if (!modified) {
              process.nextTick(() => {
                writeFileSync(
                  path.resolve(__dirname, "./src/index.js"),
                  "console.log('watch flag test');",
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
});
