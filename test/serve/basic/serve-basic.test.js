"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const { beforeEach, describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../utils/assert");
const {
  getFreePort,
  normalizeStderr,
  normalizeStdout,
  run,
  runWatch,
} = require("../../utils/test-utils");

const testPath = path.resolve(__dirname);

const normalStdKillOptions = {
  stdoutKillStr: /webpack \d+\.\d+\.\d/,
  stderrKillStr: /Content not from webpack is served from/,
};

describe("basic serve usage", () => {
  let port;

  beforeEach(async () => {
    port = await getFreePort();
  });

  it("should work", async (t) => {
    const { stderr, stdout } = await runWatch(__dirname, ["serve"], normalStdKillOptions);

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it('should work with the "--config" option', async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--config", "serve.config.js", "--port", port],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it('should work with the "--config" and "--env" options', async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--config", "function-with-env.config.js", "--env", "foo=bar", "--port", port],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "WEBPACK_SERVE: true");
    assertIncludes(stdout, "foo: 'bar'");
    assertIncludes(stdout, "development");
  });

  it('should work with the "--config" and "--env" options and expose dev server options', async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      [
        "serve",
        "--config",
        "function-with-argv.config.js",
        "--env",
        "foo=bar",
        "--hot",
        "--port",
        port,
      ],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "hot: true");
    assertIncludes(stdout, "WEBPACK_SERVE: true");
    assertIncludes(stdout, "foo: 'bar'");
    assertIncludes(stdout, "development");
  });

  it("should work in multi compiler mode", async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--config", "multi.config.js", "--port", port],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "one");
    assertIncludes(stdout, "first-output/main.js");
    assertIncludes(stdout, "two");
    assertIncludes(stdout, "second-output/main.js");
  });

  describe("with multiple dev servers", () => {
    it("should work in multi compiler mode without ports", async () => {
      const ports = [];
      const responses = {};
      const { exitCode, stdout } = await runWatch(
        __dirname,
        ["serve", "--config", "multi-dev-server.config.js", "--watch-options-stdin"],
        {
          // Automatic ports start from the base one
          env: { WEBPACK_DEV_SERVER_BASE_PORT: String(port) },
          handler: (proc) => {
            let output = "";

            proc.stderr.on("data", (chunk) => {
              output += chunk.toString();

              if (ports.length > 0) {
                return;
              }

              const found = output
                .matchAll(/Loopback: http:\/\/localhost:(\d+)\//g)
                .map(([, found]) => found)
                .toArray();

              if (found.length < 2) {
                return;
              }

              ports.push(...found);

              // Every dev server serves all compilers
              Promise.all(
                ports.flatMap((port) =>
                  ["first-output", "second-output"].map((directory) =>
                    fetch(
                      `http://127.0.0.1:${port}/dev-server-my-public-path/${directory}/main.js`,
                    ).then((response) => {
                      responses[`${port}:${directory}`] = response.status;
                    }),
                  ),
                ),
              ).finally(() => {
                proc.stdin.end();
              });
            });
          },
        },
      );

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(new Set(ports).size, 2);
      assert.deepStrictEqual(Object.values(responses), [200, 200, 200, 200]);
      assertIncludes(stdout, "HotModuleReplacementPlugin");
      assertIncludes(stdout, "first-output/main.js");
      assertIncludes(stdout, "second-output/main.js");
    });
  });

  it('should work with the "--mode" option', async (t) => {
    const { stderr, stdout } = await runWatch(__dirname, ["serve"], normalStdKillOptions);

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "development");
    assertIncludes(stdout, "main.js");
  });

  it("should not start dev server when supplied false", async () => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--config", "dev-server-false.config.js"],
      normalStdKillOptions,
    );
    assert.strictEqual(stdout, "");
    assertIncludes(stderr, "No dev server configurations to run");
  });

  it("should not start dev server when supplied false #1", async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--config", "dev-server-false.multi.config.js"],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "app:");
    assertIncludes(stdout, "worker:");
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "compiled successfully");
  });

  it('should work with the "--stats" option', async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--stats"],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "compiled successfully");
  });

  it('should work with the "--stats verbose" option', async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--stats", "verbose"],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");

    const isMacOS = process.platform === "darwin";

    if (!isMacOS) {
      assertIncludes(stdout, "from webpack.Compiler");
    }
    assertIncludes(stdout, "main.js");
  });

  it('should work with the "--mode" option #2', async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--mode", "production"],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "production");
    assertIncludes(stdout, "main.js");
  });

  it('should work with the "--mode" option #3', async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--mode", "development"],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "compiled successfully");
    assertIncludes(stdout, "development");
    assertIncludes(stdout, "main.js");
  });

  it('should work with the "--progress" option', async () => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--progress"],
      normalStdKillOptions,
    );

    assertIncludes(stderr, "webpack.Progress");
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stderr, "webpack.Progress");
    assertIncludes(stdout, "main.js");
  });

  it('should work with the "--progress" option using the "profile" value', async () => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--progress", "profile"],
      normalStdKillOptions,
    );

    assertIncludes(stderr, "webpack.Progress");
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it('should work with the "--client-log-level" option', async (t) => {
    const { stdout, stderr } = await runWatch(
      testPath,
      ["serve", "--client-logging", "info"],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it('should work with the "--port" option', async (t) => {
    const { stdout, stderr } = await runWatch(
      testPath,
      ["serve", "--port", port],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it('should work with the "--hot" option', async (t) => {
    const { stderr, stdout } = await runWatch(__dirname, ["serve", "--hot"], normalStdKillOptions);

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it('should work with the "--no-hot" option', async (t) => {
    const { stdout, stderr } = await runWatch(
      testPath,
      ["serve", "--port", port, "--no-hot"],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertNotIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it('should work with the "--hot" option using the "only" value', async (t) => {
    const { stdout, stderr } = await runWatch(
      testPath,
      ["serve", "--port", port, "--hot=only"],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it('should work with "--hot" and "--port" options', async (t) => {
    const { stdout, stderr } = await runWatch(
      testPath,
      ["serve", "--port", port, "--hot"],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it('should work with the "--hot" and "--progress" options', async () => {
    const { stdout, stderr } = await runWatch(
      testPath,
      ["serve", "--port", port, "--hot", "--progress"],
      normalStdKillOptions,
    );

    assertIncludes(stderr, "webpack.Progress");
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it('should work with the default "publicPath" option', async (t) => {
    const { stderr, stdout } = await runWatch(__dirname, ["serve"], normalStdKillOptions);

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it('should work with the "--output-public-path" option', async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--output-public-path", "/my-public-path/", "--stats", "verbose"],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "/my-public-path/");
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it('should respect the "publicPath" option from configuration', async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--config", "output-public-path.config.js"],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
    assertIncludes(stdout, "/my-public-path/");
  });

  it('should respect the "publicPath" option from configuration using multi compiler mode', async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--config", "multi-output-public-path.config.js", "--port", port],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "one");
    assertIncludes(stdout, "first-output/main.js");
    assertIncludes(stdout, "two");
    assertIncludes(stdout, "second-output/main.js");
    assertIncludes(stdout, "/my-public-path/");
  });

  it('should respect the "publicPath" option from configuration (from the "devServer" options)', async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--config", "dev-server-output-public-path.config.js"],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it('should work with the "--open" option', async (t) => {
    const { stdout, stderr } = await runWatch(
      testPath,
      ["serve", "--open", "--port", port],
      normalStdKillOptions,
    );

    let normalizedStderr = normalizeStderr(stderr);

    if (/wait until bundle finished/.test(normalizedStderr)) {
      normalizedStderr = normalizedStderr.split("\n");

      const waitIndex = normalizedStderr.findIndex((item) =>
        /wait until bundle finished/.test(item),
      );

      if (waitIndex !== -1) {
        normalizedStderr.splice(waitIndex, 1);
      }

      normalizedStderr = normalizedStderr.join("\n");
    }

    t.assert.snapshot(normalizedStderr);
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it('should respect the "publicPath" option from configuration using multi compiler mode (from the "devServer" options)', async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--config", "multi-dev-server-output-public-path.config.js", "--port", port],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "one");
    assertIncludes(stdout, "first-output/main.js");
    assertIncludes(stdout, "two");
    assertIncludes(stdout, "second-output/main.js");
  });

  it("should work with entries syntax", async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "./src/entry.js", "--port", port],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "development");
  });

  it("should work and log warning on the 'watch' option in a configuration", async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--config", "./watch.config.js", "--port", port],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "development");
  });

  it("should log error on using '--watch' flag with serve", async (t) => {
    const { stdout, stderr } = await runWatch(
      __dirname,
      ["serve", "--watch", "--port", port],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it("should log warning on using '-w' alias with serve", async (t) => {
    const { stdout, stderr } = await runWatch(
      __dirname,
      ["serve", "-w", "--port", port],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "HotModuleReplacementPlugin");
    assertIncludes(stdout, "main.js");
  });

  it("should log an error on unknown flag", async (t) => {
    const { exitCode, stdout, stderr } = await runWatch(testPath, [
      "serve",
      "--port",
      port,
      "--unknown-flag",
    ]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it('should work with the "stats" option in config', async (t) => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--config", "stats.config.js"],
      normalStdKillOptions,
    );

    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "compiled successfully");
    assert.strictEqual(stdout.match(/HotModuleReplacementPlugin/g), null);
  });

  it("should log used supplied config with serve", async () => {
    const { stderr, stdout } = await runWatch(
      __dirname,
      ["serve", "--config", "log.config.js", "--port", port],
      {
        killString: /Compiler is watching files for updates\.\.\./,
      },
    );

    // Check the raw output: the "serving events at ..." log of webpack-dev-middleware confuses
    // the stack trace normalization, which then removes the line with the config path
    assertIncludes(stderr, "log.config.js");
    assertIncludes(normalizeStdout(stdout), "compiled successfully");
  });

  it("should throw error when same ports in multicompiler", async (t) => {
    const { stderr } = await runWatch(__dirname, [
      "serve",
      "--config",
      "same-ports-dev-server.config.js",
    ]);

    t.assert.snapshot(normalizeStderr(stderr));
    // Due to racing logic, first dev server can be started and compiled, but then the second always fails
    // expect(normalizeStdout(stdout)).toMatchSnapshot("stdout");
  });

  it("should log an error when webpack-dev-server has no plugin support", async () => {
    const { exitCode, stderr } = await run(__dirname, ["serve"], {
      env: { WEBPACK_DEV_SERVER_PACKAGE: path.resolve(__dirname, "./old-dev-server.js") },
    });

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "The 'serve' command requires webpack-dev-server 6.2 or later");
  });
});
