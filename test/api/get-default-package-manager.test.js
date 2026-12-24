import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { before, beforeEach, describe, it, mock } from "node:test";

const __dirname = import.meta.dirname;

/**
 * Creates a process which exits with the status, or fails to start with the error.
 * @param {number | Error} result exit status or error
 * @returns {() => EventEmitter} process
 */
const processWith = (result) => () => {
  // eslint-disable-next-line unicorn/prefer-event-target -- Child processes are event emitters
  const child = new EventEmitter();

  process.nextTick(() => child.emit(result instanceof Error ? "error" : "close", result));

  return child;
};

const installed = processWith(0);
const missing = processWith(Object.assign(new Error("spawn ENOENT"), { code: "ENOENT" }));

let spawnMock;

const spawn = (...args) => spawnMock(...args);

// eslint-disable-next-line node-test/prefer-context-mock -- All tests share the module
mock.module("node:child_process", {
  defaultExport: { spawn },
  namedExports: { spawn },
});

// The mocks have to be registered before `webpack-cli` is loaded
const { default: CLI } = await import("../../packages/webpack-cli/lib/webpack-cli.mjs");

describe("getPackageManager", () => {
  let cli;
  let cwdSpy;

  const testYarnLockPath = path.resolve(__dirname, "test-yarn-lock");
  const testNpmLockPath = path.resolve(__dirname, "test-npm-lock");
  const testPnpmLockPath = path.resolve(__dirname, "test-pnpm-lock");
  const testNpmAndPnpmPath = path.resolve(__dirname, "test-npm-and-pnpm");
  const testNpmAndYarnPath = path.resolve(__dirname, "test-npm-and-yarn");
  const testYarnAndPnpmPath = path.resolve(__dirname, "test-yarn-and-pnpm");
  const testAllPath = path.resolve(__dirname, "test-all-lock");
  const noLockPath = path.resolve(__dirname, "no-lock-files");

  before(() => {
    // package-lock.json is ignored by .gitignore, so we simply
    // write a lockfile here for testing
    if (!fs.existsSync(testNpmLockPath)) {
      fs.mkdirSync(testNpmLockPath);
    }

    fs.writeFileSync(path.resolve(testNpmLockPath, "package-lock.json"), "");
    fs.writeFileSync(path.resolve(testNpmAndPnpmPath, "package-lock.json"), "");
    fs.writeFileSync(path.resolve(testNpmAndYarnPath, "package-lock.json"), "");
    fs.writeFileSync(path.resolve(testAllPath, "package-lock.json"), "");
  });

  beforeEach((t) => {
    cli = new CLI();

    cwdSpy = t.mock.method(process, "cwd");
    spawnMock = t.mock.fn(installed);
  });

  it("should find yarn.lock", async () => {
    cwdSpy.mock.mockImplementation(() => testYarnLockPath);

    assert.strictEqual(await cli.getDefaultPackageManager(), "yarn");
    assert.strictEqual(spawnMock.mock.callCount(), 0);
  });

  it("should find package-lock.json", async () => {
    cwdSpy.mock.mockImplementation(() => testNpmLockPath);

    assert.strictEqual(await cli.getDefaultPackageManager(), "npm");
    assert.strictEqual(spawnMock.mock.callCount(), 0);
  });

  it("should find pnpm-lock.yaml", async () => {
    cwdSpy.mock.mockImplementation(() => testPnpmLockPath);

    assert.strictEqual(await cli.getDefaultPackageManager(), "pnpm");
    assert.strictEqual(spawnMock.mock.callCount(), 0);
  });

  it("should prioritize npm over pnpm", async () => {
    cwdSpy.mock.mockImplementation(() => testNpmAndPnpmPath);

    assert.strictEqual(await cli.getDefaultPackageManager(), "npm");
    assert.strictEqual(spawnMock.mock.callCount(), 0);
  });

  it("should prioritize npm over yarn", async () => {
    cwdSpy.mock.mockImplementation(() => testNpmAndYarnPath);

    assert.strictEqual(await cli.getDefaultPackageManager(), "npm");
    assert.strictEqual(spawnMock.mock.callCount(), 0);
  });

  it("should prioritize yarn over pnpm", async () => {
    cwdSpy.mock.mockImplementation(() => testYarnAndPnpmPath);

    assert.strictEqual(await cli.getDefaultPackageManager(), "yarn");
    assert.strictEqual(spawnMock.mock.callCount(), 0);
  });

  it("should prioritize npm with many lock files", async () => {
    cwdSpy.mock.mockImplementation(() => testAllPath);

    assert.strictEqual(await cli.getDefaultPackageManager(), "npm");
    assert.strictEqual(spawnMock.mock.callCount(), 0);
  });

  it("should prioritize global npm over other package managers", async () => {
    cwdSpy.mock.mockImplementation(() => noLockPath);

    assert.strictEqual(await cli.getDefaultPackageManager(), "npm");
    assert.strictEqual(spawnMock.mock.callCount(), 1);
  });

  it("should find yarn when npm is missing", async () => {
    cwdSpy.mock.mockImplementation(() => noLockPath);
    spawnMock.mock.mockImplementationOnce(missing);

    assert.strictEqual(await cli.getDefaultPackageManager(), "yarn");
    assert.strictEqual(spawnMock.mock.callCount(), 2);
  });

  it("should find pnpm when npm fails and yarn is missing", async () => {
    cwdSpy.mock.mockImplementation(() => noLockPath);
    // On Windows a missing command fails in the shell
    spawnMock.mock.mockImplementationOnce(processWith(1), 0);
    spawnMock.mock.mockImplementationOnce(missing, 1);

    assert.strictEqual(await cli.getDefaultPackageManager(), "pnpm");
    assert.strictEqual(spawnMock.mock.callCount(), 3);
  });

  it("should throw error if no package manager is found", async (t) => {
    cwdSpy.mock.mockImplementation(() => noLockPath);
    spawnMock.mock.mockImplementation(missing);
    const mockExit = t.mock.method(process, "exit", () => {});
    // Do not print warning in CI
    const consoleMock = t.mock.method(console, "error", () => {});

    t.assert.ok(!(await cli.getDefaultPackageManager()));
    t.assert.deepStrictEqual(mockExit.mock.calls[0].arguments, [2]);
    t.assert.strictEqual(consoleMock.mock.callCount(), 1);
    t.assert.strictEqual(spawnMock.mock.callCount(), 3); // 3 calls for npm, yarn and pnpm
  });
});
