const assert = require("node:assert/strict");
const net = require("node:net");
const { afterEach, beforeEach, describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../utils/assert");
const { getFreePort, runWatch } = require("../../utils/test-utils");

describe("automatic dev server ports", () => {
  let occupied;
  let basePort;

  beforeEach(async () => {
    occupied = net.createServer();
    basePort = await getFreePort();
    await new Promise((resolve, reject) => {
      occupied.once("error", reject);
      occupied.listen(basePort, "127.0.0.1", resolve);
    });
  });

  afterEach(async () => {
    await new Promise((resolve, reject) => {
      occupied.close((error) => (error ? reject(error) : resolve()));
    });
  });

  for (const mode of ["omitted", "auto", "explicit"]) {
    it(`should assign distinct available ports with ${mode} ports`, async () => {
      const explicitPort = await getFreePort();
      const args = ["serve", "--watch-options-stdin"];

      if (mode === "auto") {
        args.push("--env", "auto=true");
      } else if (mode === "explicit") {
        args.push("--env", `explicit=${explicitPort}`);
      }

      const { exitCode, stdout, stderr } = await runWatch(__dirname, args, {
        env: {
          WEBPACK_DEV_SERVER_BASE_PORT: String(mode === "explicit" ? explicitPort : basePort),
        },
        handler: (proc) => {
          let output = "";
          let stopping = false;
          const stop = () => {
            stopping = true;
            proc.stdin.end();
          };

          proc.stdout.on("data", (chunk) => {
            output += chunk.toString();

            if (!stopping && output.matchAll(/Listening \d: \d+\n/g).toArray().length === 2) {
              stop();
            }
          });
          // Fail fast when a server can't listen instead of waiting for the test timeout
          proc.stderr.on("data", (chunk) => {
            if (!stopping && chunk.toString().includes("EADDRINUSE")) {
              stop();
            }
          });
        },
      });

      const ports = stdout
        .matchAll(/Listening \d: (\d+)/g)
        .map((match) => Number(match[1]))
        .toArray();
      assert.strictEqual(exitCode, 0);
      assert.strictEqual(ports.length, 2);
      assert.strictEqual(new Set(ports).size, 2);
      assertNotIncludes(ports, basePort);
      assertNotIncludes(stderr, "EADDRINUSE");

      if (mode === "explicit") {
        assertIncludes(ports, explicitPort);
      }
    });
  }
});
