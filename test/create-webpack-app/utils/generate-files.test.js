import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { pathToFileURL } from "node:url";
import { stripVTControlCharacters } from "node:util";

const LIB = path.resolve(import.meta.dirname, "../../../packages/create-webpack-app/lib");
// The version which `create-webpack-app` asks its questions with
const EXPAND = createRequire(path.join(LIB, "index.js")).resolve("@inquirer/expand");

let expand;
let spawn;
let spawnSync;

// eslint-disable-next-line node-test/prefer-context-mock -- All tests share the module
mock.module(pathToFileURL(EXPAND).href, { defaultExport: (...args) => expand(...args) });

// eslint-disable-next-line node-test/prefer-context-mock -- All tests share the module
mock.module("node:child_process", {
  namedExports: {
    spawn: (...args) => spawn(...args),
    spawnSync: (...args) => spawnSync(...args),
  },
});

// The mocks have to be registered before the module is loaded
const { default: generateFiles } = await import(
  pathToFileURL(path.join(LIB, "utils/generate-files.js"))
);

/**
 * Creates a process which exits with the code.
 * @param {number} code exit code
 * @returns {() => EventEmitter} process
 */
const processWith = (code) => () => {
  // eslint-disable-next-line unicorn/prefer-event-target -- Child processes are event emitters
  const child = new EventEmitter();

  process.nextTick(() => child.emit("exit", code));

  return child;
};

describe("generate-files", () => {
  let directory;
  let file;
  let generate;
  let info;

  beforeEach(async (t) => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), "webpack-cli-generate-files-"));
    file = path.join(directory, "file.txt");

    expand = t.mock.fn(async () => {
      throw new Error("Unexpected question");
    });
    spawn = t.mock.fn(processWith(0));
    spawnSync = t.mock.fn(() => ({ status: 0 }));
    info = t.mock.method(console, "info", () => {});

    let action;

    await generateFiles({
      setPlopfilePath: () => {},
      setDefaultInclude: () => {},
      setActionType: (_name, handler) => {
        action = handler;
      },
    });

    generate = (config) =>
      action({ projectPath: directory, name: "new" }, { fileType: "text", path: file, ...config });
  });

  afterEach(() => {
    fs.rmSync(directory, { recursive: true, force: true });
  });

  const read = () => fs.readFileSync(file, "utf8");
  const answerWith = (...answers) => {
    expand.mock.mockImplementation(async () => answers.shift());
  };
  const infoMessages = () =>
    info.mock.calls.map((call) => stripVTControlCharacters(call.arguments[0]));

  it("should create a file in a new directory from a template", async () => {
    file = path.join(directory, "nested", "file.txt");

    assert.strictEqual(await generate({ template: "<%= name %> content" }), `create|${file}`);
    assert.strictEqual(read(), "new content");
  });

  it("should transform the content", async () => {
    await generate({
      template: "<%= name %>",
      transform: (content, answers) => `${content} by ${answers.name}`,
    });

    assert.strictEqual(read(), "new by new");
  });

  it("should fail without a template", async () => {
    await assert.rejects(generate({}), { message: "Template or templateFile is required" });
  });

  it("should not write a file which `skip` rejects", async () => {
    assert.strictEqual(
      await generate({ template: "new", skip: () => "not needed" }),
      `skip|${file}`,
    );
    assert.strictEqual(fs.existsSync(file), false);
    assert.match(infoMessages()[0], / - not needed$/);
  });

  it("should keep an existing file using `skipIfExists`", async () => {
    fs.writeFileSync(file, "old");

    assert.strictEqual(await generate({ template: "new", skipIfExists: true }), `skip|${file}`);
    assert.strictEqual(read(), "old");
  });

  it("should overwrite an existing file using `force`", async () => {
    fs.writeFileSync(file, "old");

    assert.strictEqual(await generate({ template: "new", force: true }), `overwrite|${file}`);
    assert.strictEqual(read(), "new");
  });

  it("should not ask about an identical text file", async () => {
    fs.writeFileSync(file, "new");

    assert.strictEqual(await generate({ template: "<%= name %>" }), `identical|${file}`);
    assert.strictEqual(expand.mock.callCount(), 0);
  });

  it("should not ask about an identical binary file", async () => {
    const templateFile = path.join(directory, "template.bin");

    fs.writeFileSync(templateFile, Buffer.from([0, 255, 1]));
    fs.writeFileSync(file, Buffer.from([0, 255, 1]));

    assert.strictEqual(await generate({ fileType: "binary", templateFile }), `identical|${file}`);
    assert.strictEqual(expand.mock.callCount(), 0);
  });

  it("should overwrite or keep a different file by the answer", async () => {
    fs.writeFileSync(file, "old");
    answerWith("skip", "overwrite");

    assert.strictEqual(await generate({ template: "new" }), `skip|${file}`);
    assert.strictEqual(read(), "old");
    assert.strictEqual(await generate({ template: "new" }), `overwrite|${file}`);
    assert.strictEqual(read(), "new");
  });

  it("should exit using `abort`", async (t) => {
    const exit = t.mock.method(process, "exit", () => {
      throw new Error("process.exit()");
    });

    t.mock.method(console, "error", () => {});
    fs.writeFileSync(file, "old");
    answerWith("abort");

    await t.assert.rejects(generate({ template: "new" }), { message: "process.exit()" });
    t.assert.deepStrictEqual(exit.mock.calls[0].arguments, [1]);
    t.assert.strictEqual(read(), "old");
  });

  it("should show sizes of different binary files", async () => {
    const templateFile = path.join(directory, "template.bin");

    fs.writeFileSync(templateFile, Buffer.from([1, 2, 3]));
    fs.writeFileSync(file, Buffer.from([1]));
    answerWith("diff", "skip");

    assert.strictEqual(await generate({ fileType: "binary", templateFile }), `skip|${file}`);

    const messages = infoMessages();

    assert.ok(messages.some((message) => /\| Existing File +\| 1 +\|/.test(message)));
    assert.ok(messages.some((message) => /\| New File +\| 3 +\|/.test(message)));
    assert.strictEqual(spawn.mock.callCount(), 0);
    assert.deepStrictEqual(fs.readdirSync(directory).toSorted(), ["file.txt", "template.bin"]);
  });

  it("should warn when the temporary file can't be removed", async (t) => {
    const warn = t.mock.method(console, "warn", () => {});

    fs.writeFileSync(file, "old");
    answerWith("diff", "skip");
    // The editor can remove the file
    spawn.mock.mockImplementation(() => {
      fs.rmSync(path.join(directory, ".temp_file.txt"));

      return processWith(0)();
    });

    t.assert.strictEqual(await generate({ template: "new" }), `skip|${file}`);
    t.assert.match(warn.mock.calls[0].arguments[0], /Failed to delete temporary file/);
  });

  describe("difference of text files", () => {
    let platform;

    beforeEach(() => {
      platform = Object.getOwnPropertyDescriptor(process, "platform");
      fs.writeFileSync(file, "old");
      answerWith("diff", "skip");
    });

    afterEach(() => {
      Object.defineProperty(process, "platform", platform);
    });

    for (const [name, value, status, command] of [
      ["VS Code", "linux", 0, "code --diff"],
      ["Vim without VS Code", "linux", 1, "vim -d"],
      ["VS Code on Windows", "win32", 0, "code --diff"],
    ]) {
      it(`should open ${name}`, async () => {
        Object.defineProperty(process, "platform", { value });
        spawnSync.mock.mockImplementation(() => ({ status }));

        const temporaryFile = path.join(directory, ".temp_file.txt");

        assert.strictEqual(await generate({ template: "new" }), `skip|${file}`);
        assert.strictEqual(spawn.mock.calls[0].arguments[0], `${command} ${file} ${temporaryFile}`);
        assert.strictEqual(fs.existsSync(temporaryFile), false);
      });
    }

    it("should fail on Windows without VS Code", async () => {
      Object.defineProperty(process, "platform", { value: "win32" });
      spawnSync.mock.mockImplementation(() => {
        throw new Error("spawnSync failed");
      });

      await assert.rejects(generate({ template: "new" }), /Visual Studio Code is not installed/);
    });

    it("should fail on an unsupported platform", async () => {
      Object.defineProperty(process, "platform", { value: "sunos" });

      await assert.rejects(generate({ template: "new" }), /Unsupported platform: sunos/);
    });

    it("should fail when the editor fails", async () => {
      Object.defineProperty(process, "platform", { value: "linux" });
      spawn.mock.mockImplementation(processWith(1));

      await assert.rejects(generate({ template: "new" }), /Error opening diff in editor/);
    });
  });

  // The module remembers this answer, so the test has to be the last one
  it("should overwrite all next files using `overwrite_all`", async () => {
    fs.writeFileSync(file, "old");
    answerWith("overwrite_all");

    assert.strictEqual(await generate({ template: "new" }), `overwrite|${file}`);
    fs.writeFileSync(file, "old");
    assert.strictEqual(await generate({ template: "new" }), `overwrite|${file}`);
    assert.strictEqual(read(), "new");
    assert.strictEqual(expand.mock.callCount(), 1);
  });
});
