"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const { enableCompileCache } = require("node:module");
const os = require("node:os");
const path = require("node:path");
const { describe, it } = require("node:test");
const { run } = require("../../utils/test-utils");

/**
 * Runs the CLI on a configuration that reports the compile cache directory of the
 * child process and the worker thread it starts.
 * @param {Record<string, string>} env variables to set on top of a clean environment
 * @returns {Promise<{ variable: string | null, child: string | null, worker: string | null }>} what it reported
 */
const report = async (env) => {
  const cleanEnv = Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => !name.startsWith("NODE_COMPILE_CACHE") && name !== "NODE_DISABLE_COMPILE_CACHE",
    ),
  );
  // The default compile cache directory lives in the temporary directory, so give each run
  // a fresh one: a `node-compile-cache` left on the machine (e.g. by another user or Node.js
  // version) can make the cache fail to enable
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "webpack-cli-tmp-"));

  try {
    const { exitCode, stdout } = await run(__dirname, [], {
      env: {
        ...cleanEnv,
        // Node.js >= 26.15.1 disables the compile cache while collecting coverage. It has to be
        // empty, because Node.js hands the variable to child processes when it is missing
        NODE_V8_COVERAGE: "",
        TMPDIR: temporaryDirectory,
        TMP: temporaryDirectory,
        TEMP: temporaryDirectory,
        ...env,
      },
      extendEnv: false,
    });

    assert.strictEqual(exitCode, 0);

    return JSON.parse(stdout.slice(stdout.indexOf("REPORT") + 6).split("\n", 1)[0]);
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
};

describe("compile cache", () => {
  // `module.enableCompileCache` is only available on Node.js >= 22.8.0
  if (!enableCompileCache) {
    it("should hand nothing on without a compile cache", async () => {
      assert.deepStrictEqual(await report({}), { variable: null, child: null, worker: null });
    });

    return;
  }

  it("should hand the compile cache to child processes and worker threads", async () => {
    const { variable, child, worker } = await report({});

    assert.strictEqual(typeof variable, "string");
    assert.strictEqual(child.startsWith(variable), true);
    assert.strictEqual(worker.startsWith(variable), true);
  });

  it("should keep a directory the environment already names", async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "webpack-cli-compile-cache-"));

    try {
      const { variable, child, worker } = await report({ NODE_COMPILE_CACHE: directory });

      assert.strictEqual(variable, directory);
      assert.strictEqual(child.startsWith(directory), true);
      assert.strictEqual(worker.startsWith(directory), true);
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });

  it("should hand nothing on when a preload has already enabled the compile cache", async () => {
    const { variable, child, worker } = await report({
      NODE_OPTIONS: `--require ${path.resolve(__dirname, "preload.js")}`,
    });

    // The preload's directory is already version-tagged; handing it on would tag it twice.
    assert.strictEqual(variable, null);
    assert.strictEqual(child, worker);
    assert.strictEqual(child.match(/v\d+\.\d+\.\d+-/g).length, 1);
  });

  it("should hand nothing on where the compile cache is disabled", async () => {
    assert.deepStrictEqual(await report({ NODE_DISABLE_COMPILE_CACHE: "1" }), {
      variable: null,
      child: null,
      worker: null,
    });
  });
});
