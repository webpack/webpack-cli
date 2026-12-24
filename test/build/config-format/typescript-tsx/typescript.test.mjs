import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { cleanStderr, run } from "../../../utils/test-utils.js";

const __dirname = import.meta.dirname;

const nodeOptions = ["--import=tsx"];

describe("typescript configuration with tsx", () => {
  it("should load a `.ts` configuration using `--import=tsx`", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.ts"], {
      nodeOptions,
    });

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.strictEqual(exitCode, 0);
    assert.ok(existsSync(resolve(__dirname, "dist/foo.bundle.js")));
  });

  it("should load a `.mts` configuration using `--import=tsx`", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.mts"], {
      nodeOptions,
    });

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.strictEqual(exitCode, 0);
    assert.ok(existsSync(resolve(__dirname, "dist/bar.bundle.js")));
  });

  it("should load a `.cts` configuration using `--import=tsx`", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.cts"], {
      nodeOptions,
    });

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.strictEqual(exitCode, 0);
    assert.ok(existsSync(resolve(__dirname, "dist/qux.bundle.js")));
  });

  it("should load a `.tsx` configuration using `--import=tsx`", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.tsx"], {
      nodeOptions,
    });

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.strictEqual(exitCode, 0);
    assert.ok(existsSync(resolve(__dirname, "dist/quux.bundle.js")));
  });

  it("should load a `.jsx` configuration using `--import=tsx`", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.jsx"], {
      nodeOptions,
    });

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.strictEqual(exitCode, 0);
    assert.ok(existsSync(resolve(__dirname, "dist/baz.bundle.js")));
  });
});
