"use strict";

const path = require("node:path");
const { beforeEach, describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { getFreePort, normalizeStderr, runWatch } = require("../../utils/test-utils");

const testPath = path.resolve(__dirname);

describe("serve variable", () => {
  let port;

  beforeEach(async () => {
    port = await getFreePort();
  });

  it("compiles without flags and export variable", async (t) => {
    const { stdout, stderr } = await runWatch(testPath, ["serve", "--port", port], {
      stdoutKillStr: /webpack \d+\.\d+\.\d/,
      stderrKillStr: /Content not from webpack is served from/,
    });

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "main.js");
    assertIncludes(stdout, "PASS");
  });
});
