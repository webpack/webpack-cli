"use strict";

const [devServerVersion] = require("webpack-dev-server/package.json").version;
const { getFreePort, runWatch } = require("../../utils/test-utils");

const describeDevServer6 = devServerVersion === "5" ? describe.skip : describe;

const stdKillOptions = {
  stdoutKillStr: /webpack \d+\.\d+\.\d/,
  stderrKillStr: /Content not from webpack is served from/,
};

describe("dev server in plugins", () => {
  describeDevServer6("with webpack-dev-server@6", () => {
    let port;

    beforeEach(async () => {
      port = await getFreePort();
    });

    it("should not start another dev server when one is in plugins", async () => {
      const { stderr } = await runWatch(
        __dirname,
        ["serve", "--config", "plugin.config.js", "--env", `port=${port}`],
        stdKillOptions,
      );

      expect(stderr.match(/Project is running at/g)).toHaveLength(1);
      expect(stderr).toContain(`Loopback: http://127.0.0.1:${port}/`);
      expect(stderr).not.toContain("On Your Network");
    });

    it("should fail when dev server options can't be applied to a dev server in plugins", async () => {
      const { exitCode, stderr } = await runWatch(
        __dirname,
        ["serve", "--config", "plugin.config.js", "--env", `port=${port}`, "--hot"],
        stdKillOptions,
      );

      expect(exitCode).toBe(2);
      expect(stderr).toContain(
        "Dev server options from the command line can't be applied to a webpack-dev-server from 'plugins'",
      );
    });

    it("should respect dev server options set by plugins", async () => {
      const { stderr } = await runWatch(
        __dirname,
        ["serve", "--config", "host-from-plugin.config.js", "--port", port],
        stdKillOptions,
      );

      expect(stderr).toContain(`Loopback: http://127.0.0.1:${port}/`);
      expect(stderr).not.toContain("On Your Network");
    });
  });
});
