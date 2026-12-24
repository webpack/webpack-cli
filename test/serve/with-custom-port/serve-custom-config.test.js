"use strict";

const path = require("node:path");
const { beforeEach, describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../utils/assert");
const { getFreePort, normalizeStderr, runWatch } = require("../../utils/test-utils");

const testPath = path.resolve(__dirname);

describe("serve with devServer in config", () => {
  let port;

  beforeEach(async () => {
    port = await getFreePort();
  });

  it("should pick up the host and port from config", async (t) => {
    const { stdout, stderr } = await runWatch(testPath, ["serve"], {
      stdoutKillStr: /webpack \d+\.\d+\.\d/,
      stderrKillStr: /Content not from webpack is served from/,
    });

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it("port flag should override the config port", async (t) => {
    const { stdout, stderr } = await runWatch(testPath, ["serve", "--port", port], {
      stdoutKillStr: /webpack \d+\.\d+\.\d/,
      stderrKillStr: /Content not from webpack is served from/,
    });

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it("passing hot flag works alongside other server config", async (t) => {
    const { stdout, stderr } = await runWatch(testPath, ["serve", "--port", port, "--hot"], {
      stdoutKillStr: /webpack \d+\.\d+\.\d/,
      stderrKillStr: /Content not from webpack is served from/,
    });

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it("works fine when no-hot flag is passed alongside other server config", async (t) => {
    const { stdout, stderr } = await runWatch(testPath, ["serve", "--port", port, "--no-hot"], {
      stdoutKillStr: /webpack \d+\.\d+\.\d/,
      stderrKillStr: /Content not from webpack is served from/,
    });

    t.assert.snapshot(normalizeStderr(stderr));
    assertNotIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });
});
