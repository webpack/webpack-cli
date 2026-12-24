const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../utils/assert");
const { runWatch } = require("../../utils/test-utils");

for (const multi of [false, true]) {
  describe(`middleware stats (multi: ${multi})`, () => {
    for (const kind of ["none", "false", "true", "assets", "fallback"]) {
      it(`should respect ${kind} stats`, async () => {
        const args = ["serve", "--watch-options-stdin", "--env", `kind=${kind}`];
        if (multi) {
          args.push("--env", "multi=true");
        }
        const { exitCode, stdout } = await runWatch(__dirname, args, {
          handler: (proc) => {
            let output = "";
            let stopping = false;
            proc.stderr.on("data", (chunk) => {
              output += chunk.toString();
              if (
                !stopping &&
                output.includes("Server ready") &&
                output.includes("Built first") &&
                (!multi || output.includes("Built second"))
              ) {
                stopping = true;
                proc.stdin.end();
              }
            });
          },
        });
        assert.strictEqual(exitCode, 0);
        if (kind === "none" || kind === "false" || kind === "fallback") {
          assert.strictEqual(stdout, "");
        } else {
          assertIncludes(stdout, "first.js");
          if (multi) {
            assertIncludes(stdout, "second.js");
          }
          if (kind === "assets") {
            assertNotIncludes(stdout, "compiled successfully");
          } else {
            assertIncludes(stdout, "compiled successfully");
          }
        }
      });
    }
  });
}
