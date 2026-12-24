"use strict";

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { existsSync, readFileSync } = require("node:fs");
const { join, resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");

const {
  createPathDependentUtils,
  normalizeStdout,
  uniqueDirectoryForTest,
} = require("../test.utils");

const { runPromptWithAnswers, runPromptWithFailedInstall } =
  createPathDependentUtils("create-webpack-app");
const { run } = createPathDependentUtils("webpack-cli");
const firstPrompt = "? Loader name? (my-loader)";
const ENTER = "\r";
const DOWN = "\u001B[B";

const dataForTests = (rootAssetsPath) => ({
  loaderName: "test-loader",
  loaderPath: join(rootAssetsPath, "test-loader"),
  defaultLoaderPath: join(rootAssetsPath, "my-loader"),
  genPath: join(rootAssetsPath, "test-assets"),
  customLoaderPath: join(rootAssetsPath, "test-assets", "loaderName"),
  defaultTemplateFiles: [
    "package.json",
    "package-lock.json",
    "examples",
    "src",
    "test",
    "src/index.js",
    "examples/simple/webpack.config.js",
  ],
});

describe("loader command", () => {
  it("should scaffold loader with default name if no loader name provided", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { defaultLoaderPath, defaultTemplateFiles } = dataForTests(assetsPath);
    let { stdout } = await runPromptWithAnswers(assetsPath, ["loader", "."], [ENTER, ENTER]);

    assertIncludes(normalizeStdout(stdout), firstPrompt);

    // Skip test in case installation fails
    if (!existsSync(resolve(defaultLoaderPath, "./package-lock.json"))) {
      return;
    }

    // Check if the output directory exists with the appropriate loader name
    assert.ok(existsSync(defaultLoaderPath));

    // All test files are scaffolded
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(defaultLoaderPath, file)));
    }

    // Check if the generated loader works successfully
    const path = resolve(defaultLoaderPath, "./examples/simple/");

    ({ stdout } = await run(path, []));

    assertIncludes(stdout, "my-loader");

    // The scaffolded tests have to pass too
    const { scripts } = JSON.parse(readFileSync(join(defaultLoaderPath, "package.json"), "utf8"));
    const { status, stdout: testOutput } = spawnSync(
      process.execPath,
      scripts.test.split(" ").slice(1),
      {
        cwd: defaultLoaderPath,
        encoding: "utf8",
        // These tests run on their own, not as a part of this file
        env: { ...process.env, NODE_TEST_CONTEXT: undefined },
      },
    );

    assert.match(testOutput, /fail 0/);
    assert.strictEqual(status, 0);
  });

  it("should scaffold loader template with a given name", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { loaderName, loaderPath, defaultTemplateFiles } = dataForTests(assetsPath);
    let { stdout } = await runPromptWithAnswers(
      assetsPath,
      ["loader", "."],
      [`${loaderName}${ENTER}`, ENTER],
    );

    assertIncludes(normalizeStdout(stdout), firstPrompt);

    // Skip test in case installation fails
    if (!existsSync(resolve(loaderPath, "./package-lock.json"))) {
      return;
    }

    // Check if the output directory exists with the appropriate loader name
    assert.ok(existsSync(loaderPath));

    // All test files are scaffolded
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(loaderPath, file)));
    }

    // Check if the generated loader works successfully
    const path = resolve(loaderPath, "./examples/simple/");

    ({ stdout } = await run(path, []));

    assertIncludes(stdout, "test-loader");
  });

  it("should scaffold loader template in the specified path", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { loaderName, customLoaderPath, defaultTemplateFiles } = dataForTests(assetsPath);
    let { stdout } = await runPromptWithAnswers(
      assetsPath,
      ["loader", "test-assets"],
      [`${loaderName}${ENTER}`, ENTER],
    );

    assertIncludes(normalizeStdout(stdout), firstPrompt);

    // Skip test in case installation fails
    if (!existsSync(resolve(customLoaderPath, "./package-lock.json"))) {
      return;
    }

    // Check if the output directory exists with the appropriate loader name
    assert.ok(existsSync(customLoaderPath));

    // All test files are scaffolded
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(customLoaderPath, file)));
    }

    // Check if the generated loader works successfully
    const path = resolve(customLoaderPath, "./examples/simple/");

    ({ stdout } = await run(path, []));

    assertIncludes(stdout, "test-loader");
  });

  it("should scaffold loader template in the current directory", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { loaderName, customLoaderPath, defaultTemplateFiles } = dataForTests(assetsPath);

    let { stdout } = await runPromptWithAnswers(
      assetsPath,
      ["loader", "./"],
      [`${loaderName}${ENTER}`, ENTER],
    );

    assertIncludes(normalizeStdout(stdout), firstPrompt);

    // Skip test in case installation fails
    if (!existsSync(resolve(customLoaderPath, "./package-lock.json"))) {
      return;
    }

    // Check if the output directory exists with the appropriate loader name
    assert.ok(existsSync(customLoaderPath));

    // All test files are scaffolded
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(customLoaderPath, file)));
    }

    // Check if the generated loader works successfully
    const path = resolve(customLoaderPath, "./examples/simple/");

    ({ stdout } = await run(path, []));

    assertIncludes(stdout, "test-loader");
  });

  it("should prompt on supplying an invalid template", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { defaultLoaderPath, defaultTemplateFiles } = dataForTests(assetsPath);
    let { stdout, stderr } = await runPromptWithAnswers(
      assetsPath,
      ["loader", ".", "--template=unknown"],
      [ENTER, ENTER, ENTER],
    );

    assertIncludes(stderr, "unknown is not a valid template");
    assertIncludes(normalizeStdout(stdout), firstPrompt);

    // Skip test in case installation fails
    if (!existsSync(resolve(defaultLoaderPath, "./package-lock.json"))) {
      return;
    }

    // Check if the output directory exists with the appropriate loader name
    assert.ok(existsSync(defaultLoaderPath));

    // All test files are scaffolded
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(defaultLoaderPath, file)));
    }

    // Check if the generated loader works successfully
    const path = resolve(assetsPath, "./my-loader/examples/simple/");

    ({ stdout } = await run(path, []));

    assertIncludes(stdout, "my-loader");
  });

  it("recognizes '-t' as an alias for '--template'", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { defaultLoaderPath, defaultTemplateFiles } = dataForTests(assetsPath);
    let { stdout } = await runPromptWithAnswers(
      assetsPath,
      ["loader", ".", "-t", "default"],
      [ENTER, ENTER],
    );

    assertIncludes(normalizeStdout(stdout), firstPrompt);

    // Skip test in case installation fails
    if (!existsSync(resolve(defaultLoaderPath, "./package-lock.json"))) {
      return;
    }

    // Check if the output directory exists with the appropriate loader name
    assert.ok(existsSync(defaultLoaderPath));

    // All test files are scaffolded
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(defaultLoaderPath, file)));
    }

    // Check if the generated loader works successfully
    const path = resolve(assetsPath, "./my-loader/examples/simple/");

    ({ stdout } = await run(path, []));

    assertIncludes(stdout, "my-loader");
  });

  it("uses yarn as the package manager when opted", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { defaultLoaderPath, defaultTemplateFiles } = dataForTests(assetsPath);
    let { stdout } = await runPromptWithAnswers(
      assetsPath,
      ["loader", ".", "-t", "default"],
      [ENTER, `${DOWN}${ENTER}`],
    );

    assertIncludes(normalizeStdout(stdout), firstPrompt);

    // Skip test in case installation fails
    if (!existsSync(resolve(defaultLoaderPath, "./yarn.lock"))) {
      return;
    }

    // Check if the output directory exists with the appropriate loader name
    assert.ok(existsSync(defaultLoaderPath));

    // All test files are scaffolded
    const files = [
      ...defaultTemplateFiles.filter((file) => file !== "package-lock.json"),
      "yarn.lock",
    ];

    for (const file of files) {
      assert.ok(existsSync(resolve(defaultLoaderPath, file)));
    }

    // Check if the generated loader works successfully
    const path = resolve(assetsPath, "./my-loader/examples/simple/");

    ({ stdout } = await run(path, []));

    assertIncludes(stdout, "my-loader");
  });

  it("should fail when packages can't be installed", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { stderr } = await runPromptWithFailedInstall(
      assetsPath,
      ["loader", "."],
      [ENTER, ENTER],
    );

    assertIncludes(stderr, "Failed to initialize the loader template!");
    assertIncludes(stderr, "Error occurred while installing packages");
  });
});
