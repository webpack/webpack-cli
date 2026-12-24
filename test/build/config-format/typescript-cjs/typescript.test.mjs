import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { cleanStderr, run } from "../../../utils/test-utils.js";

const __dirname = import.meta.dirname;

describe("typescript commonjs configuration", () => {
  it("should support typescript commonjs configuration (Node.js build-in support)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.ts"]);

    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toBeTruthy();
    expect(exitCode).toBe(0);
    expect(existsSync(resolve(__dirname, "dist/foo.bundle.js"))).toBeTruthy();
  });

  it("should support typescript commonjs configuration (using `--require=ts-node/register`)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.ts"], {
      nodeOptions: [
        "--require=ts-node/register",
        // Disable typescript strip types for tests
        "--no-experimental-strip-types",
      ],
    });

    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toBeTruthy();
    expect(exitCode).toBe(0);
    expect(existsSync(resolve(__dirname, "dist/foo.bundle.js"))).toBeTruthy();
  });

  it("should support typescript commonjs configuration (using `--require=ts-node/register` and disable `interpret`)", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["-c", "./webpack.config.ts", "--disable-interpret"],
      {
        nodeOptions: [
          "--require=ts-node/register",
          // Disable typescript strip types for tests
          "--no-experimental-strip-types",
        ],
      },
    );

    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toBeTruthy();
    expect(exitCode).toBe(0);
    expect(existsSync(resolve(__dirname, "dist/foo.bundle.js"))).toBeTruthy();
  });

  it("should support typescript commonjs configuration (using `--import=ts-node/register` and disable `interpret`)", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["-c", "./webpack.config.ts", "--disable-interpret"],
      {
        nodeOptions: [
          "--import=ts-node/register",
          // Disable typescript strip types for tests
          "--no-experimental-strip-types",
        ],
      },
    );

    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toBeTruthy();
    expect(exitCode).toBe(0);
    expect(existsSync(resolve(__dirname, "dist/foo.bundle.js"))).toBeTruthy();
  });

  it("should support typescript commonjs configuration (using `interpret`)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.ts"], {
      nodeOptions: [
        "--no-experimental-strip-types",
        // avoid problems with nyc
        "--import=ts-node/register",
      ],
    });

    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toBeTruthy();
    expect(exitCode).toBe(0);
    expect(existsSync(resolve(__dirname, "dist/foo.bundle.js"))).toBeTruthy();
  });

  it("should support typescript commonjs configuration (using `ts-node` found by `interpret`)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.ts"], {
      nodeOptions: ["--no-experimental-strip-types"],
    });

    expect(cleanStderr(stderr)).toBeFalsy();
    expect(stdout).toBeTruthy();
    expect(exitCode).toBe(0);
  });
});
