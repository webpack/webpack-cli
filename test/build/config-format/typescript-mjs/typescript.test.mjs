import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { cleanStderr, run } from "../../../utils/test-utils.js";

const __dirname = import.meta.dirname;

describe("typescript ecma modules configuration", () => {
  it("should support typescript ecma modules configuration (Node.js build-in support)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.ts"]);

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.strictEqual(exitCode, 0);
    assert.ok(existsSync(resolve(__dirname, "dist/foo.bundle.js")));
  });

  it("should support typescript ecma modules configuration (Node.js build-in support using `--experimental-transform-types`)", async () => {
    const [major] = process.versions.node.split(".").map(Number);
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.ts"], {
      // Node.js 26 removed the flag
      nodeOptions: ["--no-warnings", ...(major < 26 ? ["--experimental-transform-types"] : [])],
    });

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.strictEqual(exitCode, 0);
    assert.ok(existsSync(resolve(__dirname, "dist/foo.bundle.js")));
  });

  it("should support typescript ecma modules configuration (using `--import` and prefer `--import` over built-in feature)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.ts"]);

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.strictEqual(exitCode, 0);
    assert.ok(existsSync(resolve(__dirname, "dist/foo.bundle.js")));
  });

  it("should support typescript ecma modules configuration (using `--import=ts-node/esm`)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.ts"], {
      nodeOptions: [
        "--no-deprecation",
        "--import=data:text/javascript,import { register } from 'node:module'; import { pathToFileURL } from 'node:url'; register('ts-node/esm', pathToFileURL('./'));",
        "--no-experimental-strip-types",
      ],
    });

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.strictEqual(exitCode, 0);
    assert.ok(existsSync(resolve(__dirname, "dist/foo.bundle.js")));
  });

  it("should support typescript ecma modules configuration (using `--experimental-loader=ts-node/esm`)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.ts"], {
      env: {
        NODE_NO_WARNINGS: 1,
      },
      nodeOptions: [
        "--no-deprecation",
        "--experimental-loader=ts-node/esm",
        "--no-experimental-strip-types",
      ],
    });

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.strictEqual(exitCode, 0);
    assert.ok(existsSync(resolve(__dirname, "dist/foo.bundle.js")));
  });
});
