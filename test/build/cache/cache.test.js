"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");
const url = require("node:url");
const { assertIncludes } = require("../../utils/assert");
const { isWindows, processKill, run, runWatch } = require("../../utils/test-utils");

describe("cache", () => {
  it("should work", async () => {
    fs.rmSync(
      path.join(__dirname, "../../../node_modules/.cache/webpack/cache-test-default-development"),
      { recursive: true, force: true },
    );

    let { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/No pack exists at/g).length, 1);
    assert.strictEqual(stderr.match(/Stored pack/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);

    ({ exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.js"]));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/restore cache container:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content metadata:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content \d+ \(.+\):/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);
  });

  it("should work in multi compiler mode", async () => {
    fs.rmSync(
      path.join(
        __dirname,
        "../../../node_modules/.cache/webpack/cache-test-first-development__compiler1__",
      ),
      { recursive: true, force: true },
    );
    fs.rmSync(
      path.join(
        __dirname,
        "../../../node_modules/.cache/webpack/cache-test-second-development__compiler2__",
      ),
      { recursive: true, force: true },
    );

    let { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./multi.config.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/No pack exists at/g).length, 2);
    assert.strictEqual(stderr.match(/Stored pack/g).length, 2);
    assert.ok(stderr);
    assert.ok(stdout);

    ({ exitCode, stderr, stdout } = await run(__dirname, ["-c", "./multi.config.js"]));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/restore cache container:/g).length, 2);
    assert.strictEqual(stderr.match(/restore cache content metadata:/g).length, 2);
    assert.strictEqual(stderr.match(/restore cache content \d+ \(.+\):/g).length, 2);
    assert.ok(stderr);
    assert.ok(stdout);
  });

  it("should work in multi compiler mode with the `--config-name` argument", async () => {
    fs.rmSync(
      path.join(
        __dirname,
        "../../../node_modules/.cache/webpack/cache-test-third-development__compiler1__",
      ),
      { recursive: true, force: true },
    );

    let { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "./multi.config.js",
      "--config-name",
      "cache-test-first",
      "--name",
      "cache-test-third",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/No pack exists at/g).length, 1);
    assert.strictEqual(stderr.match(/Stored pack/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);

    ({ exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "./multi.config.js",
      "--config-name",
      "cache-test-first",
      "--name",
      "cache-test-third",
    ]));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/restore cache container:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content metadata:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content \d+ \(.+\):/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);
  });

  it("should work with the `--merge` argument", async () => {
    fs.rmSync(
      path.join(__dirname, "../../../node_modules/.cache/webpack/cache-test-fourth-development"),
      { recursive: true, force: true },
    );

    let { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "./multi.config.js",
      "-c",
      "./webpack.config.js",
      "--merge",
      "--name",
      "cache-test-fourth",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/No pack exists at/g).length, 1);
    assert.strictEqual(stderr.match(/Stored pack/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);

    ({ exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "./multi.config.js",
      "-c",
      "./webpack.config.js",
      "--merge",
      "--name",
      "cache-test-fourth",
    ]));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/restore cache container:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content metadata:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content \d+ \(.+\):/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);
  });

  it("should work with the `--config-name` and `--merge` argument", async () => {
    fs.rmSync(
      path.join(__dirname, "../../../node_modules/.cache/webpack/cache-test-fifth-development"),
      { recursive: true, force: true },
    );

    let { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "./multi.config.js",
      "-c",
      "./webpack.config.js",
      "--merge",
      "--config-name",
      "cache-test-first",
      "--config-name",
      "cache-test-second",
      "--name",
      "cache-test-fifth",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/No pack exists at/g).length, 1);
    assert.strictEqual(stderr.match(/Stored pack/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);

    ({ exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "./multi.config.js",
      "-c",
      "./webpack.config.js",
      "--merge",
      "--config-name",
      "cache-test-first",
      "--config-name",
      "cache-test-second",
      "--name",
      "cache-test-fifth",
    ]));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/restore cache container:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content metadata:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content \d+ \(.+\):/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);
  });

  it("should work with autoloading configuration", async () => {
    fs.rmSync(
      path.join(
        __dirname,
        "../../../node_modules/.cache/webpack/cache-test-autoloading-development",
      ),
      { recursive: true, force: true },
    );

    let { exitCode, stderr, stdout } = await run(__dirname, ["--name", "cache-test-autoloading"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/No pack exists at/g).length, 1);
    assert.strictEqual(stderr.match(/Stored pack/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);

    ({ exitCode, stderr, stdout } = await run(__dirname, ["--name", "cache-test-autoloading"]));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/restore cache container:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content metadata:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content \d+ \(.+\):/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);
  });

  it("should work with relative path to configuration without build dependencies", async () => {
    fs.rmSync(
      path.join(
        __dirname,
        "../../../node_modules/.cache/webpack/no-build-dependencies-development",
      ),
      { recursive: true, force: true },
    );

    let { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "./no-build-dependencies.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/No pack exists at/g).length, 1);
    assert.strictEqual(stderr.match(/Stored pack/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);

    ({ exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "./no-build-dependencies.config.js",
    ]));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/restore cache container:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content metadata:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content \d+ \(.+\):/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);
  });

  it("should work with file path to configuration without build dependencies", async () => {
    fs.rmSync(
      path.join(
        __dirname,
        "../../../node_modules/.cache/webpack/no-build-dependencies-file-development",
      ),
      { recursive: true, force: true },
    );

    let { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      path.resolve(__dirname, "./no-build-dependencies-file.config.js"),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/No pack exists at/g).length, 1);
    assert.strictEqual(stderr.match(/Stored pack/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);

    ({ exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      path.resolve(__dirname, "./no-build-dependencies-file.config.js"),
    ]));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/restore cache container:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content metadata:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content \d+ \(.+\):/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);
  });

  it("should work with absolute path to configuration without build dependencies", async () => {
    fs.rmSync(
      path.join(
        __dirname,
        "../../../node_modules/.cache/webpack/no-build-dependencies-absolute-development",
      ),
      { recursive: true, force: true },
    );

    let { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      url
        .pathToFileURL(path.resolve(__dirname, "./no-build-dependencies-absolute.config.js"))
        .toString(),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/No pack exists at/g).length, 1);
    assert.strictEqual(stderr.match(/Stored pack/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);

    ({ exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      url
        .pathToFileURL(path.resolve(__dirname, "./no-build-dependencies-absolute.config.js"))
        .toString(),
    ]));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/restore cache container:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content metadata:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content \d+ \(.+\):/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);
  });

  it("should work with multiple configuration and merge", async () => {
    fs.rmSync(
      path.join(__dirname, "../../../node_modules/.cache/webpack/base-override-development"),
      { recursive: true, force: true },
    );

    let { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "./base.config.js",
      "-c",
      url.pathToFileURL(path.resolve(__dirname, "./base-override.config.js")).toString(),
      "--merge",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/No pack exists at/g).length, 1);
    assert.strictEqual(stderr.match(/Stored pack/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);

    ({ exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "./base.config.js",
      "-c",
      url.pathToFileURL(path.resolve(__dirname, "./base-override.config.js")).toString(),
      "--merge",
    ]));

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr.match(/restore cache container:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content metadata:/g).length, 1);
    assert.strictEqual(stderr.match(/restore cache content \d+ \(.+\):/g).length, 1);
    assert.ok(stderr);
    assert.ok(stdout);
  });

  if (!isWindows) {
    it("should graceful shutdown", async () => {
      fs.rmSync(
        path.join(
          __dirname,
          "../../../node_modules/.cache/webpack/cache-graceful-shutdown-development",
        ),
        {
          recursive: true,
          force: true,
        },
      );

      let stdout = "";

      await runWatch(__dirname, ["--config", "./graceful-exit.webpack.config.js", "--watch"], {
        handler: (proc) => {
          proc.stdout.on("data", (chunk) => {
            const data = chunk.toString();

            stdout += data;

            if (data.includes("app.bundle.js")) {
              processKill(proc);
            }
          });
        },
      });

      assertIncludes(
        stdout,
        "Gracefully shutting down. To force exit, press ^C again. Please wait...",
      );
    });

    it("should stop at once on the second signal", async () => {
      let isStopping = false;

      const { exitCode, timedOut } = await runWatch(
        __dirname,
        ["--config", "./graceful-exit.webpack.config.js", "--watch"],
        {
          env: { NEVER_SHUTDOWN: "true" },
          // Without the second signal, the process never ends
          timeout: 60000,
          handler: (proc) => {
            proc.stdout.on("data", (chunk) => {
              const data = chunk.toString();

              if (!isStopping && data.includes("app.bundle.js")) {
                isStopping = true;
                proc.kill("SIGINT");
              } else if (data.includes("Gracefully shutting down")) {
                proc.kill("SIGINT");
              }
            });
          },
        },
      );

      // The signal of the timeout ends the process too
      assert.strictEqual(timedOut, false);
      assert.strictEqual(exitCode, 0);
    });
  }
});
