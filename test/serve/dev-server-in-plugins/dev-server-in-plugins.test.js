"use strict";

const assert = require("node:assert/strict");
const net = require("node:net");
const { beforeEach, describe, it } = require("node:test");
const { stripVTControlCharacters } = require("node:util");
const { assertIncludes, assertNotIncludes } = require("../../utils/assert");
const { getFreePort, processKill, runWatch } = require("../../utils/test-utils");

const stdKillOptions = {
  stdoutKillStr: /webpack \d+\.\d+\.\d/,
  stderrKillStr: /Content not from webpack is served from/,
};

describe("dev server in plugins", () => {
  describe("with webpack-dev-server@6", () => {
    let port;
    let port2;

    beforeEach(async () => {
      port = await getFreePort();
      port2 = await getFreePort();

      while (port2 === port) {
        port2 = await getFreePort();
      }
    });

    it("should not start another dev server when one is in plugins", async () => {
      const { stderr } = await runWatch(
        __dirname,
        ["serve", "--config", "plugin.config.js", "--env", `port=${port}`],
        stdKillOptions,
      );

      assert.strictEqual(stderr.match(/Project is running at/g).length, 1);
      assertIncludes(stderr, `Loopback: http://127.0.0.1:${port}/`);
      assertNotIncludes(stderr, "On Your Network");
    });

    it("should not start another dev server when an ESM config has one in plugins", async () => {
      const { stderr } = await runWatch(
        __dirname,
        ["serve", "--config", "plugin.config.mjs", "--env", `port=${port}`],
        stdKillOptions,
      );

      assert.strictEqual(stderr.match(/Project is running at/g).length, 1);
      assertIncludes(stderr, `Loopback: http://127.0.0.1:${port}/`);
      assertNotIncludes(stderr, "On Your Network");
    });

    it("should fail when dev server options can't be applied to a dev server in plugins", async () => {
      const { exitCode, stderr } = await runWatch(
        __dirname,
        ["serve", "--config", "plugin.config.js", "--env", `port=${port}`, "--hot"],
        stdKillOptions,
      );

      assert.strictEqual(exitCode, 2);
      assertIncludes(
        stderr,
        "Dev server options from the command line can't be applied to a webpack-dev-server from 'plugins'",
      );
    });

    it("should respect dev server options set by plugins", async () => {
      const { stderr } = await runWatch(
        __dirname,
        ["serve", "--config", "host-from-plugin.config.js", "--port", port],
        stdKillOptions,
      );

      assertIncludes(stderr, `Loopback: http://127.0.0.1:${port}/`);
      assertNotIncludes(stderr, "On Your Network");
    });

    it("should respect dev server options set by plugins and keep the watch option", async () => {
      const { stderr, stdout } = await runWatch(
        __dirname,
        ["serve", "--config", "plugin-options.config.js", "--port", port],
        stdKillOptions,
      );

      assertIncludes(stdout, "watch: true");
      // `devMiddleware.stats` from the plugin
      assertIncludes(stdout, "1 asset");
      assertNotIncludes(stdout, "main.js");
      assertIncludes(stderr, `Loopback: http://127.0.0.1:${port}/`);
      assertNotIncludes(stderr, "On Your Network");
    });

    it("should not start another dev server when the multi compiler has one in plugins", async () => {
      const { stderr } = await runWatch(
        __dirname,
        [
          "serve",
          "--config",
          "multi-compiler-plugin.config.js",
          "--env",
          `port=${port}`,
          "--env",
          `port2=${port2}`,
        ],
        stdKillOptions,
      );

      assert.strictEqual(stderr.match(/Project is running at/g).length, 1);
      assertIncludes(stderr, `Loopback: http://127.0.0.1:${port}/`);
      assertNotIncludes(stderr, String(port2));
    });

    it("should not serve a compiler with a dev server in plugins by another dev server", async () => {
      const responses = {};
      let requestError;

      await runWatch(
        __dirname,
        [
          "serve",
          "--config",
          "mixed.config.js",
          "--env",
          `port=${port}`,
          "--env",
          `port2=${port2}`,
        ],
        {
          handler(childProcess) {
            let stderr = "";
            let isRequested = false;

            childProcess.stderr.on("data", async (chunk) => {
              stderr += stripVTControlCharacters(chunk.toString("utf8"));

              if (isRequested || (stderr.match(/Content not from webpack/g) || []).length < 2) {
                return;
              }

              isRequested = true;

              try {
                for (const url of [
                  `http://127.0.0.1:${port}/a.js`,
                  `http://127.0.0.1:${port}/b.js`,
                  `http://127.0.0.1:${port2}/a.js`,
                  `http://127.0.0.1:${port2}/b.js`,
                ]) {
                  responses[url] = (await fetch(url)).status;
                }
              } catch (error) {
                requestError = error;
              } finally {
                // The dev server keeps running until it is killed
                processKill(childProcess);
              }
            });
          },
        },
      );

      assert.strictEqual(requestError, undefined);
      assert.deepStrictEqual(responses, {
        [`http://127.0.0.1:${port}/a.js`]: 200,
        [`http://127.0.0.1:${port}/b.js`]: 404,
        [`http://127.0.0.1:${port2}/a.js`]: 404,
        [`http://127.0.0.1:${port2}/b.js`]: 200,
      });
    });

    it("should exit when a dev server from plugins fails to listen", async () => {
      const server = net.createServer();

      await new Promise((resolve) => {
        server.listen(port, "127.0.0.1", resolve);
      });

      try {
        const { exitCode, stderr } = await runWatch(
          __dirname,
          ["serve", "--config", "plugin.config.js", "--env", `port=${port}`],
          { killString: /a^/ },
        );

        assert.strictEqual(exitCode, 2);
        assertIncludes(stderr, "EADDRINUSE");
      } finally {
        await new Promise((resolve) => {
          server.close(resolve);
        });
      }
    });
  });
});
