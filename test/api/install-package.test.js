import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { stripVTControlCharacters } from "node:util";
import { assertIncludes } from "../utils/assert.js";

const readlineQuestionMock = mock.fn();

mock.module("node:readline", {
  namedExports: { createInterface: () => ({ question: readlineQuestionMock, close: () => {} }) },
});

// A process which exits successfully
const spawnMock = mock.fn(() => {
  // eslint-disable-next-line unicorn/prefer-event-target -- Child processes are event emitters
  const child = new EventEmitter();

  process.nextTick(() => child.emit("close", 0));

  return child;
});

mock.module("node:child_process", {
  defaultExport: { spawn: spawnMock },
  namedExports: { spawn: spawnMock },
});

// The mocks have to be registered before `webpack-cli` is loaded
const { default: CLI } = await import("../../packages/webpack-cli/lib/webpack-cli.mjs");

/**
 * Checks the command which installs the package.
 * @param {string} packageManager package manager
 * @param {string[]} args arguments
 */
const expectInstallCommand = (packageManager, args) => {
  assert.strictEqual(spawnMock.mock.callCount(), 1);

  if (process.platform === "win32") {
    // Package managers are `.cmd` files on Windows, so they run in a shell with escaped arguments
    assert.deepStrictEqual(spawnMock.mock.calls[0].arguments, [
      [packageManager, ...args.map((arg) => `^"${arg}^"`)].join(" "),
      [],
      { stdio: "inherit", shell: true },
    ]);
  } else {
    assert.deepStrictEqual(spawnMock.mock.calls[0].arguments, [
      packageManager,
      args,
      { stdio: "inherit" },
    ]);
  }
};

describe("installPackage", () => {
  let cli;
  let getDefaultPackageManagerSpy;

  beforeEach(() => {
    cli = new CLI();

    getDefaultPackageManagerSpy = mock.method(cli, "getDefaultPackageManager");
  });

  afterEach(() => {
    readlineQuestionMock.mock.resetCalls();
    spawnMock.mock.resetCalls();

    getDefaultPackageManagerSpy.mock.restore();
  });

  it("should prompt to install using npm if npm is package manager", async () => {
    readlineQuestionMock.mock.mockImplementation((_questionTest, cb) => cb("y"));
    getDefaultPackageManagerSpy.mock.mockImplementation(async () => "npm");

    const installResult = await cli.installPackage("test-package");

    assert.strictEqual(installResult, "test-package");
    assert.strictEqual(readlineQuestionMock.mock.callCount(), 1);
    assert.strictEqual(spawnMock.mock.callCount(), 1);
    assertIncludes(
      stripVTControlCharacters(readlineQuestionMock.mock.calls[0].arguments[0]),
      "Would you like to install 'test-package' package? (That will run 'npm install -D test-package')",
    );

    expectInstallCommand("npm", ["install", "-D", "test-package"]);
  });

  it("should prompt to install using yarn if yarn is package manager", async () => {
    readlineQuestionMock.mock.mockImplementation((_questionTest, cb) => cb("y"));
    getDefaultPackageManagerSpy.mock.mockImplementation(() => "yarn");

    const installResult = await cli.installPackage("test-package");

    assert.strictEqual(installResult, "test-package");
    assert.strictEqual(readlineQuestionMock.mock.callCount(), 1);
    assert.strictEqual(spawnMock.mock.callCount(), 1);
    assertIncludes(
      stripVTControlCharacters(readlineQuestionMock.mock.calls[0].arguments[0]),
      "Would you like to install 'test-package' package? (That will run 'yarn add -D test-package')",
    );

    expectInstallCommand("yarn", ["add", "-D", "test-package"]);
  });

  it("should prompt to install using pnpm if pnpm is package manager", async () => {
    readlineQuestionMock.mock.mockImplementation((_questionTest, cb) => cb("y"));
    getDefaultPackageManagerSpy.mock.mockImplementation(() => "pnpm");

    const installResult = await cli.installPackage("test-package");

    assert.strictEqual(installResult, "test-package");
    assert.strictEqual(readlineQuestionMock.mock.callCount(), 1);
    assert.strictEqual(spawnMock.mock.callCount(), 1);
    assertIncludes(
      stripVTControlCharacters(readlineQuestionMock.mock.calls[0].arguments[0]),
      "Would you like to install 'test-package' package? (That will run 'pnpm install -D test-package')",
    );

    expectInstallCommand("pnpm", ["install", "-D", "test-package"]);
  });

  describe("on Windows", () => {
    let directory;
    let platform;
    let env;

    beforeEach(() => {
      directory = fs.mkdtempSync(path.join(os.tmpdir(), "webpack-cli-install-package-"));
      platform = Object.getOwnPropertyDescriptor(process, "platform");
      env = { PATH: process.env.PATH, PATHEXT: process.env.PATHEXT };

      Object.defineProperty(process, "platform", { value: "win32" });
      process.env.PATH = directory;
      process.env.PATHEXT = ".exe;.cmd";
      readlineQuestionMock.mock.mockImplementation((_questionTest, cb) => cb("y"));
      getDefaultPackageManagerSpy.mock.mockImplementation(() => "npm");
    });

    afterEach(() => {
      Object.defineProperty(process, "platform", platform);

      for (const [name, value] of Object.entries(env)) {
        if (typeof value === "undefined") {
          delete process.env[name];
        } else {
          process.env[name] = value;
        }
      }

      fs.rmSync(directory, { recursive: true, force: true });
    });

    it("should escape the arguments for the shell", async () => {
      fs.writeFileSync(path.join(directory, "npm.cmd"), "");

      await cli.installPackage('a"b&c');

      assert.deepStrictEqual(spawnMock.mock.calls[0].arguments, [
        'npm ^"install^" ^"-D^" ^"a\\^"b^&c^"',
        [],
        {
          stdio: "inherit",
          shell: true,
        },
      ]);
    });

    it("should escape the arguments twice for the shims of packages", async () => {
      const bin = path.join(directory, "node_modules", ".bin");

      fs.mkdirSync(bin, { recursive: true });
      fs.writeFileSync(path.join(bin, "npm.cmd"), "");
      // eslint-disable-next-line node-test/no-process-env-mutation -- `afterEach` restores it
      process.env.PATH = bin;

      await cli.installPackage('a"b&c');

      assert.deepStrictEqual(spawnMock.mock.calls[0].arguments, [
        'npm ^^^"install^^^" ^^^"-D^^^" ^^^"a\\^^^"b^^^&c^^^"',
        [],
        { stdio: "inherit", shell: true },
      ]);
    });

    it("should run executables without a shell", async () => {
      fs.writeFileSync(path.join(directory, "npm.exe"), "");

      await cli.installPackage("test-package");

      assert.deepStrictEqual(spawnMock.mock.calls[0].arguments, [
        "npm",
        ["install", "-D", "test-package"],
        {
          stdio: "inherit",
        },
      ]);
    });
  });

  it("should support pre message", async () => {
    readlineQuestionMock.mock.mockImplementation((_questionTest, cb) => cb("y"));
    getDefaultPackageManagerSpy.mock.mockImplementation(() => "npm");

    const preMessage = mock.fn();
    const installResult = await cli.installPackage("test-package", { preMessage });

    assert.strictEqual(installResult, "test-package");
    assert.strictEqual(preMessage.mock.callCount(), 1);
    assert.strictEqual(readlineQuestionMock.mock.callCount(), 1);
    assert.strictEqual(spawnMock.mock.callCount(), 1);
    assertIncludes(
      stripVTControlCharacters(readlineQuestionMock.mock.calls[0].arguments[0]),
      "Would you like to install 'test-package' package? (That will run 'npm install -D test-package')",
    );

    expectInstallCommand("npm", ["install", "-D", "test-package"]);
  });

  it("should prompt to install and install using 'y'", async () => {
    readlineQuestionMock.mock.mockImplementation((_questionTest, cb) => cb("y"));
    getDefaultPackageManagerSpy.mock.mockImplementation(() => "npm");

    const installResult = await cli.installPackage("test-package");

    assert.strictEqual(installResult, "test-package");
    assert.strictEqual(readlineQuestionMock.mock.callCount(), 1);
    assert.strictEqual(spawnMock.mock.callCount(), 1);
    assertIncludes(
      stripVTControlCharacters(readlineQuestionMock.mock.calls[0].arguments[0]),
      "Would you like to install 'test-package' package? (That will run 'npm install -D test-package')",
    );

    expectInstallCommand("npm", ["install", "-D", "test-package"]);
  });

  it("should prompt to install and install using 'yes'", async () => {
    readlineQuestionMock.mock.mockImplementation((_questionTest, cb) => cb("yes"));
    getDefaultPackageManagerSpy.mock.mockImplementation(() => "npm");

    const installResult = await cli.installPackage("test-package");

    assert.strictEqual(installResult, "test-package");
    assert.strictEqual(readlineQuestionMock.mock.callCount(), 1);
    assert.strictEqual(spawnMock.mock.callCount(), 1);
    assertIncludes(
      stripVTControlCharacters(readlineQuestionMock.mock.calls[0].arguments[0]),
      "Would you like to install 'test-package' package? (That will run 'npm install -D test-package')",
    );

    expectInstallCommand("npm", ["install", "-D", "test-package"]);
  });

  it("should prompt to install and install using 'yEs'", async () => {
    readlineQuestionMock.mock.mockImplementation((_questionTest, cb) => cb("yEs"));
    getDefaultPackageManagerSpy.mock.mockImplementation(() => "npm");

    const installResult = await cli.installPackage("test-package");

    assert.strictEqual(installResult, "test-package");
    assert.strictEqual(readlineQuestionMock.mock.callCount(), 1);
    assert.strictEqual(spawnMock.mock.callCount(), 1);
    assertIncludes(
      stripVTControlCharacters(readlineQuestionMock.mock.calls[0].arguments[0]),
      "Would you like to install 'test-package' package? (That will run 'npm install -D test-package')",
    );

    expectInstallCommand("npm", ["install", "-D", "test-package"]);
  });

  for (const [name, fail, message] of [
    [
      "exits with an error",
      (child) => child.emit("close", 1),
      "'npm install -D test-package' exited with code 1",
    ],
    [
      "fails to start",
      (child) => child.emit("error", new Error("spawn npm ENOENT")),
      "spawn npm ENOENT",
    ],
  ]) {
    it(`should exit when the installation ${name}`, async () => {
      readlineQuestionMock.mock.mockImplementation((_questionTest, cb) => cb("y"));
      getDefaultPackageManagerSpy.mock.mockImplementation(() => "npm");
      spawnMock.mock.mockImplementationOnce(() => {
        // eslint-disable-next-line unicorn/prefer-event-target -- Child processes are event emitters
        const child = new EventEmitter();

        process.nextTick(() => fail(child));

        return child;
      });

      const mockExit = mock.method(process, "exit", () => {});
      const consoleMock = mock.method(console, "error", () => {});

      await cli.installPackage("test-package");

      assert.deepStrictEqual(mockExit.mock.calls[0].arguments, [2]);
      assert.strictEqual(consoleMock.mock.callCount(), 1);
      assertIncludes(stripVTControlCharacters(consoleMock.mock.calls[0].arguments[0]), message);

      mockExit.mock.restore();
      consoleMock.mock.restore();
    });
  }

  it("should not install if install is not confirmed", async () => {
    readlineQuestionMock.mock.mockImplementation((_questionTest, cb) => cb("n"));

    const mockExit = mock.method(process, "exit", () => {});
    const installResult = await cli.installPackage("test-package");

    assert.strictEqual(installResult, undefined);
    assert.strictEqual(readlineQuestionMock.mock.callCount(), 1);
    // runCommand should not be called, because the installation is not confirmed
    assert.strictEqual(spawnMock.mock.callCount(), 0);
    assert.strictEqual(mockExit.mock.calls[0].arguments[0], 2);

    mockExit.mock.restore();
  });

  it("should not install if install is not confirmed using 'n'", async () => {
    readlineQuestionMock.mock.mockImplementation((_questionTest, cb) => cb("n"));

    const mockExit = mock.method(process, "exit", () => {});
    const installResult = await cli.installPackage("test-package");

    assert.strictEqual(installResult, undefined);
    assert.strictEqual(readlineQuestionMock.mock.callCount(), 1);
    // runCommand should not be called, because the installation is not confirmed
    assert.strictEqual(spawnMock.mock.callCount(), 0);
    assert.strictEqual(mockExit.mock.calls[0].arguments[0], 2);

    mockExit.mock.restore();
  });

  it("should not install if install is not confirmed using 'no'", async () => {
    readlineQuestionMock.mock.mockImplementation((_questionTest, cb) => cb("no"));

    const mockExit = mock.method(process, "exit", () => {});
    const installResult = await cli.installPackage("test-package");

    assert.strictEqual(installResult, undefined);
    assert.strictEqual(readlineQuestionMock.mock.callCount(), 1);
    // runCommand should not be called, because the installation is not confirmed
    assert.strictEqual(spawnMock.mock.callCount(), 0);
    assert.strictEqual(mockExit.mock.calls[0].arguments[0], 2);

    mockExit.mock.restore();
  });

  it("should not install if install is not confirmed using 'no' #2", async () => {
    readlineQuestionMock.mock.mockImplementation((_questionTest, cb) => cb("No"));

    const mockExit = mock.method(process, "exit", () => {});
    const installResult = await cli.installPackage("test-package");

    assert.strictEqual(installResult, undefined);
    assert.strictEqual(readlineQuestionMock.mock.callCount(), 1);
    // runCommand should not be called, because the installation is not confirmed
    assert.strictEqual(spawnMock.mock.callCount(), 0);
    assert.strictEqual(mockExit.mock.calls[0].arguments[0], 2);

    mockExit.mock.restore();
  });
});
