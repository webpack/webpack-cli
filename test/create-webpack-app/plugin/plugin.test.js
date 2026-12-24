const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { existsSync, mkdirSync, readFileSync } = require("node:fs");
const { join, resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { normalizeStdout, uniqueDirectoryForTest } = require("../test.utils");
const { createPathDependentUtils } = require("../test.utils");

const webpackCliUtils = createPathDependentUtils("webpack-cli");
const { runPromptWithAnswers, runPromptWithFailedInstall } =
  createPathDependentUtils("create-webpack-app");
const { run } = webpackCliUtils;

const ENTER = "\r";
const DOWN = "\u001B[B";

const firstPrompt = "? Plugin name";
const dataForTests = (rootAssetsPath) => ({
  pluginName: "test-plugin",
  pluginPath: join(rootAssetsPath, "test-plugin"),
  defaultPluginPath: join(rootAssetsPath, "my-webpack-plugin"),
  genPath: join(rootAssetsPath, "test-assets"),
  customPluginPath: join(rootAssetsPath, "test-assets", "test-plugin"),
  defaultTemplateFiles: [
    "package.json",
    "examples",
    "src",
    "test",
    "src/index.js",
    "examples/simple/webpack.config.js",
  ],
});

describe("plugin command", () => {
  it("should scaffold plugin with default name if no plugin name provided", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { defaultPluginPath, defaultTemplateFiles } = dataForTests(assetsPath);
    const { stdout } = await runPromptWithAnswers(assetsPath, ["plugin", "."], [ENTER, ENTER]);

    assertIncludes(normalizeStdout(stdout), firstPrompt);

    // Check if the output directory exists with the appropriate plugin name
    assert.ok(existsSync(defaultPluginPath));

    // Skip test in case installation fails
    if (!existsSync(resolve(defaultPluginPath, "./package-lock.json"))) {
      return;
    }

    // Test regressively files are scaffolded
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(join(defaultPluginPath, file)));
    }

    // Check if the generated plugin works successfully
    const { stdout: stdout2 } = await run(defaultPluginPath, [
      "--config",
      "./examples/simple/webpack.config.js",
    ]);
    assertIncludes(normalizeStdout(stdout2), "Hello World!");

    // The scaffolded tests have to pass too
    const { scripts } = JSON.parse(readFileSync(join(defaultPluginPath, "package.json"), "utf8"));
    const { status, stdout: testOutput } = spawnSync(
      process.execPath,
      scripts.test.split(" ").slice(1),
      {
        cwd: defaultPluginPath,
        encoding: "utf8",
        // These tests run on their own, not as a part of this file
        env: { ...process.env, NODE_TEST_CONTEXT: undefined },
      },
    );

    assert.match(testOutput, /fail 0/);
    assert.strictEqual(status, 0);
  });

  it("should scaffold plugin template with a given name", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { pluginName, pluginPath, defaultTemplateFiles } = dataForTests(assetsPath);
    const { stdout } = await runPromptWithAnswers(
      assetsPath,
      ["plugin", "."],
      [`${pluginName}${ENTER}`, ENTER],
    );

    assertIncludes(normalizeStdout(stdout), firstPrompt);

    // Check if the output directory exists with the appropriate plugin name
    assert.ok(existsSync(pluginPath));

    // Skip test in case installation fails
    if (!existsSync(resolve(pluginPath, "./package-lock.json"))) {
      return;
    }

    // Test regressively files are scaffolded
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(join(pluginPath, file)));
    }

    // Check if the generated plugin works successfully
    const { stdout: stdout2 } = await run(pluginPath, [
      "--config",
      "./examples/simple/webpack.config.js",
    ]);
    assertIncludes(normalizeStdout(stdout2), "Hello World!");
  });

  it("should scaffold plugin template in the specified path", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { pluginName, customPluginPath, defaultTemplateFiles } = dataForTests(assetsPath);
    const { stdout } = await runPromptWithAnswers(
      assetsPath,
      ["plugin", "test-assets"],
      [`${pluginName}${ENTER}`, ENTER],
    );

    assertIncludes(normalizeStdout(stdout), firstPrompt);

    // Check if the output directory exists with the appropriate plugin name
    assert.ok(existsSync(customPluginPath));

    // Skip test in case installation fails
    if (!existsSync(resolve(customPluginPath, "./package-lock.json"))) {
      return;
    }

    // Test regressively files are scaffolded
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(join(customPluginPath, file)));
    }

    // Check if the generated plugin works successfully
    const { stdout: stdout2 } = await run(customPluginPath, [
      "--config",
      "./examples/simple/webpack.config.js",
    ]);
    assertIncludes(normalizeStdout(stdout2), "Hello World!");
  });

  it("should scaffold plugin template in the current directory", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { genPath, customPluginPath, pluginName, defaultTemplateFiles } =
      dataForTests(assetsPath);

    if (!existsSync(genPath)) {
      mkdirSync(genPath);
    }

    const { stdout } = await runPromptWithAnswers(
      genPath,
      ["plugin", "./"],
      [`${pluginName}${ENTER}`, ENTER],
    );

    assertIncludes(normalizeStdout(stdout), firstPrompt);

    // Check if the output directory exists with the appropriate plugin name
    assert.ok(existsSync(customPluginPath));

    // Skip test in case installation fails
    if (!existsSync(resolve(customPluginPath, "./package-lock.json"))) {
      return;
    }

    // Test regressively files are scaffolded
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(join(customPluginPath, file)));
    }

    // Check if the generated plugin works successfully
    const { stdout: stdout2 } = await run(customPluginPath, [
      "--config",
      "./examples/simple/webpack.config.js",
    ]);
    assertIncludes(normalizeStdout(stdout2), "Hello World!");
  });

  it("should prompt on supplying an invalid template", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { defaultPluginPath, defaultTemplateFiles } = dataForTests(assetsPath);
    let { stdout, stderr } = await runPromptWithAnswers(
      assetsPath,
      ["plugin", "--template=unknown"],
      [ENTER, ENTER, ENTER],
    );

    assertIncludes(stderr, "unknown is not a valid template");
    assertIncludes(normalizeStdout(stdout), firstPrompt);

    // Check if the output directory exists with the appropriate plugin name
    assert.ok(existsSync(defaultPluginPath));

    // Skip test in case installation fails
    if (!existsSync(resolve(defaultPluginPath, "./package-lock.json"))) {
      return;
    }

    // Test regressively files are scaffolded
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(join(defaultPluginPath, file)));
    }

    // Check if the generated plugin works successfully
    ({ stdout } = await run(defaultPluginPath, [
      "--config",
      "./examples/simple/webpack.config.js",
    ]));
    assertIncludes(normalizeStdout(stdout), "Hello World!");
  });

  it("recognizes '-t' as an alias for '--template'", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { defaultPluginPath, defaultTemplateFiles } = dataForTests(assetsPath);
    const { stdout } = await runPromptWithAnswers(
      assetsPath,
      ["plugin", ".", "-t", "default"],
      [ENTER, ENTER],
    );

    assertIncludes(normalizeStdout(stdout), firstPrompt);

    // Check if the output directory exists with the appropriate plugin name
    assert.ok(existsSync(defaultPluginPath));

    // Skip test in case installation fails
    if (!existsSync(resolve(defaultPluginPath, "./package-lock.json"))) {
      return;
    }

    // Test regressively files are scaffolded
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(join(defaultPluginPath, file)));
    }

    // Check if the generated plugin works successfully
    const { stdout: stdout2 } = await run(defaultPluginPath, [
      "--config",
      "./examples/simple/webpack.config.js",
    ]);
    assertIncludes(normalizeStdout(stdout2), "Hello World!");
  });

  it("uses yarn as the package manager when opted", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { defaultPluginPath, defaultTemplateFiles } = dataForTests(assetsPath);
    const { stdout } = await runPromptWithAnswers(
      assetsPath,
      ["plugin", "."],
      [ENTER, `${DOWN}${ENTER}`],
    );

    assertIncludes(normalizeStdout(stdout), firstPrompt);

    // Check if the output directory exists with the appropriate plugin name
    assert.ok(existsSync(defaultPluginPath));

    // Skip test in case installation fails
    if (!existsSync(resolve(defaultPluginPath, "./yarn.lock"))) {
      return;
    }

    // Test regressively files are scaffolded
    const files = [
      ...defaultTemplateFiles.filter((file) => file !== "package-lock.json"),
      "yarn.lock",
    ];

    for (const file of files) {
      assert.ok(existsSync(join(defaultPluginPath, file)));
    }

    // Check if the generated plugin works successfully
    const { stdout: stdout2 } = await run(defaultPluginPath, [
      "--config",
      "./examples/simple/webpack.config.js",
    ]);
    assertIncludes(normalizeStdout(stdout2), "Hello World!");
  });

  it("should fail when packages can't be installed", async () => {
    const assetsPath = await uniqueDirectoryForTest();
    const { stderr } = await runPromptWithFailedInstall(
      assetsPath,
      ["plugin", "."],
      [ENTER, ENTER],
    );

    assertIncludes(stderr, "Failed to initialize the plugin template!");
    assertIncludes(stderr, "Error occurred while installing packages");
  });
});
