const assert = require("node:assert/strict");
const { accessSync, constants, existsSync, mkdirSync, readFileSync } = require("node:fs");
const path = require("node:path");
const { join, resolve } = require("node:path");
const { beforeEach, describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../utils/assert");
const { createPathDependentUtils, isWindows, uniqueDirectoryForTest } = require("../test.utils");

const { run, runPromptWithAnswers, runPromptWithFailedInstall } =
  createPathDependentUtils("create-webpack-app");

const ENTER = "\r";
const DOWN = "\u001B[B";

const defaultTemplateFiles = [
  "package.json",
  "package-lock.json",
  "src",
  "src/index.js",
  "webpack.config.js",
  "README.md",
];

const reactTemplateFiles = [
  ...defaultTemplateFiles.slice(0, 3),
  "src/index.jsx",
  ...defaultTemplateFiles.slice(4),
];

const vueTemplateFiles = [
  ...defaultTemplateFiles.slice(0, 3),
  "src/main.js",
  ...defaultTemplateFiles.slice(4),
];

const svelteTemplateFiles = [
  ...defaultTemplateFiles.slice(0, 3),
  "src/main.js",
  ...defaultTemplateFiles.slice(4),
  "src/store/index.js",
];

const reactTypescriptTemplateFiles = [
  ...defaultTemplateFiles.slice(0, 3),
  "src/index.tsx",
  ...defaultTemplateFiles.slice(4).filter((file) => file !== "webpack.config.js"),
  "webpack.config.ts",
  "tsconfig.json",
];

const vueTypescriptTemplateFiles = [
  ...defaultTemplateFiles.slice(0, 3),
  "src/main.ts",
  ...defaultTemplateFiles.slice(4).filter((file) => file !== "webpack.config.js"),
  "webpack.config.ts",
  "tsconfig.json",
];

const svelteTypescriptTemplateFiles = [
  ...defaultTemplateFiles.slice(0, 3),
  "src/main.ts",
  ...defaultTemplateFiles.slice(4).filter((file) => file !== "webpack.config.js"),
  "webpack.config.ts",
  "tsconfig.json",
  "src/store/index.ts",
];

// helper function to resolve the path from the test directory to actual assets
// Helper to read from package.json in a given path
const readFromPkgJSON = (path) => {
  const pkgJSONPath = join(path, "package.json");

  if (!existsSync(pkgJSONPath)) {
    return {};
  }

  const pkgJSON = JSON.parse(readFileSync(pkgJSONPath, "utf8"));
  const { devDependencies: devDeps } = pkgJSON;

  // Update devDeps versions to be x.x.x to prevent frequent snapshot updates
  for (const dep of Object.keys(devDeps)) devDeps[dep] = "x.x.x";

  return { ...pkgJSON, devDependencies: devDeps };
};

// Helper to read from webpack.config.js or webpack.config.ts in a given path
const readFromWebpackConfig = (path, filename = "webpack.config.js") =>
  readFileSync(join(path, filename), "utf8");

describe("create-webpack-app cli", () => {
  let dir;

  beforeEach(async () => {
    dir = await uniqueDirectoryForTest();
  });

  it("should generate default project when nothing is passed", async (t) => {
    const { stdout } = await run(dir, ["init", "--force"]);

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.js");
    // Test files
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir));
  });

  it("should generate default project when nothing is passed and override when content exist", async (t) => {
    const { stdout } = await run(dir, ["init", "--force"]);

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.js");
    // Test files
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir));

    const { stdout: nextStdout } = await run(dir, ["init", "--force"]);

    assertIncludes(nextStdout, "Project has been initialised with webpack!");
    assertIncludes(nextStdout, "webpack.config.js");
    // Test files
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir));
  });

  it("should generate default project when nothing is passed and handle conflicts", async (t) => {
    const { stdout } = await run(dir, ["init", "--force"]);

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.js");

    // Test files
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir));

    const { stdout: nextStdout } = await runPromptWithAnswers(
      dir,
      ["init"],
      [
        `${DOWN}${ENTER}`,
        `n${ENTER}`,
        `n${ENTER}`,
        ENTER,
        ENTER,
        // test for conflicts
        `y${ENTER}`,
        `n${ENTER}`,
        `a${ENTER}`,
      ],
    );

    assertIncludes(nextStdout, "Project has been initialised with webpack!");
    assertIncludes(nextStdout, "webpack.config.js");

    // Test files
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir));
  });

  it("should generate project when generationPath is supplied", async (t) => {
    const { stdout } = await run(__dirname, ["init", dir, "--force"]);

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.js");

    // Test files
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));
  });

  it("should generate folders if non existing generation path is given", async (t) => {
    const assetsPath = path.resolve(
      __dirname,
      "../create-webpack-app-testing",
      Date.now().toString(),
    );
    const { stdout } = await run(__dirname, ["init", assetsPath, "--force"]);

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.js");

    // Test files
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(join(assetsPath, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(assetsPath));
  });

  it("should throw if the current path is not writable", async () => {
    if (isWindows) {
      return;
    }

    const projectPath = join(dir, "non-writable-path");

    mkdirSync(projectPath, 0o500);

    // Privileged users (e.g. root in containers) ignore the permission bits
    try {
      accessSync(projectPath, constants.W_OK);

      return;
    } catch {
      // Not writable, as the test expects
    }

    const { exitCode, stderr } = await run(projectPath, ["init", "my-app", "--force"], {
      reject: false,
    });

    assertIncludes(stderr, "Failed to initialize the project with webpack!");
    assert.strictEqual(exitCode, 2);
  });

  // We support more aliases - new/n and create/c, but to make tests faster we test only one alias
  it("should work with 'new' alias", async (t) => {
    const { stdout } = await run(dir, ["new", "--force"]);

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.js");

    // Test files
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));
  });

  it("recognizes '-t' as an alias for '--template' and '-f' as an alias for '--force'", async (t) => {
    const { stdout } = await run(dir, ["init", "-t", "default", "-f"]);

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.js");

    // Test files
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));
  });

  it("should ask question when wrong template is supplied", async (t) => {
    const { stdout, stderr } = await runPromptWithAnswers(
      dir,
      ["init", "--force", "--template=apple"],
      [ENTER],
    );

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stderr, "apple is not a valid template, please select one from below");
    assertIncludes(stdout, "webpack.config.js");

    // Test files
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));
  });

  it("should generate typescript project correctly", async (t) => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", "."],
      [`${DOWN}${DOWN}${ENTER}`, ENTER, `n${ENTER}`, `n${ENTER}`, ENTER, ENTER],
    );

    assertIncludes(stdout, "How should TypeScript be compiled?");
    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.ts");
    assertIncludes(stdout, "tsconfig.json");

    // Test files
    const files = [
      ...defaultTemplateFiles.filter(
        (file) => file !== "src/index.js" && file !== "webpack.config.js",
      ),
      "src/index.ts",
      "tsconfig.json",
      "webpack.config.ts",
    ];

    for (const file of files) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // webpack strips the types itself, so the project carries no TypeScript loader
    const { devDependencies } = readFromPkgJSON(dir);

    assertNotIncludes(readFromWebpackConfig(dir, "webpack.config.ts"), "ts-loader");
    assertNotIncludes(Object.keys(devDependencies), "ts-loader");
    assertIncludes(Object.keys(devDependencies), "typescript");

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir, "webpack.config.ts"));
  });

  it("should generate ES6 project correctly", async (t) => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", "."],
      [`${DOWN}${ENTER}`, `n${ENTER}`, `n${ENTER}`, ENTER, ENTER],
    );

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.js");
    assertIncludes(stdout, "babel.config.json");

    // Test files
    const files = [...defaultTemplateFiles, "babel.config.json"];

    for (const file of files) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir));
  });

  it("should configure WDS as opted", async (t) => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", "."],
      [ENTER, ENTER, `n${ENTER}`, ENTER, ENTER],
    );

    assertIncludes(stdout, "Would you like to use Webpack Dev server?");
    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.js");

    // Test files
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir));
  });

  it("should not ask about HTML and CSS, which webpack supports out of the box", async () => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", "."],
      [ENTER, ENTER, ENTER, ENTER, ENTER],
    );

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertNotIncludes(
      stdout,
      "Do you want to simplify the creation of HTML files for your bundle?",
    );
    assertNotIncludes(stdout, "Which of the following CSS solution do you want to use?");
    assertNotIncludes(stdout, "Will you be using CSS styles along with");
    assertNotIncludes(stdout, "Do you want to use PostCSS in your project?");
    assertNotIncludes(stdout, "Do you want to extract CSS into separate files?");

    // The page is the entry, and nothing loads HTML or CSS
    const config = readFromWebpackConfig(dir);

    assertIncludes(config, 'entry: { page: "./index.html" }');
    assertNotIncludes(config, "html-webpack-plugin");
    assertNotIncludes(config, '"css-loader"');
    assertNotIncludes(config, "mini-css-extract-plugin");

    const { devDependencies } = readFromPkgJSON(dir);

    assertNotIncludes(Object.keys(devDependencies), "html-webpack-plugin");
    assertNotIncludes(Object.keys(devDependencies), "css-loader");
    assert.ok(existsSync(resolve(dir, "src/styles.css")));
    assert.ok(!existsSync(resolve(dir, "postcss.config.js")));
  });

  it("should scaffold a preprocessor through the built-in CSS support when selected", async (t) => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", "."],
      [ENTER, `n${ENTER}`, `n${ENTER}`, `${DOWN}${DOWN}${ENTER}`, ENTER],
    );

    assertIncludes(stdout, "Which CSS tool do you want to use?");
    assertIncludes(stdout, "Project has been initialised with webpack!");

    // Sass is wired as a `css/auto` rule, so it needs no css-loader
    const config = readFromWebpackConfig(dir);

    assertIncludes(config, 'type: "css/auto"');
    assertIncludes(config, 'use: ["sass-loader"]');
    assertNotIncludes(config, '"css-loader"');
    assert.ok(existsSync(resolve(dir, "src/styles.scss")));

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir));
  });

  it("should scaffold PostCSS on top of the built-in CSS support when selected", async (t) => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", "."],
      [ENTER, `n${ENTER}`, `n${ENTER}`, `${DOWN}${ENTER}`, ENTER],
    );

    assertIncludes(stdout, "Project has been initialised with webpack!");

    // A loader for `.css` turns the auto detection off, so the config asks for
    // the built-in CSS support explicitly
    const config = readFromWebpackConfig(dir);

    assertIncludes(config, "experiments: {");
    assertIncludes(config, "css: true");
    assertIncludes(config, 'use: ["postcss-loader"]');
    assertNotIncludes(config, '"css-loader"');
    assert.ok(existsSync(resolve(dir, "postcss.config.js")));

    const { devDependencies } = readFromPkgJSON(dir);

    assertIncludes(Object.keys(devDependencies), "postcss-loader");
    assertIncludes(Object.keys(devDependencies), "autoprefixer");

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir));
  });

  it("should chain PostCSS after a preprocessor when both are selected", async (t) => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", "."],
      [ENTER, `n${ENTER}`, `n${ENTER}`, `${DOWN}${DOWN}${DOWN}${ENTER}`, ENTER],
    );

    assertIncludes(stdout, "Project has been initialised with webpack!");

    // `use` is applied right to left, so Sass compiles first and PostCSS runs over it
    const config = readFromWebpackConfig(dir);

    assertIncludes(config, 'use: ["postcss-loader", "sass-loader"]');
    assertIncludes(config, 'use: ["postcss-loader"]');
    assertIncludes(config, "css: true");
    assert.ok(existsSync(resolve(dir, "src/styles.scss")));
    assert.ok(existsSync(resolve(dir, "postcss.config.js")));

    const { devDependencies } = readFromPkgJSON(dir);

    assertIncludes(Object.keys(devDependencies), "sass-loader");
    assertIncludes(Object.keys(devDependencies), "postcss-loader");

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir));
  });

  it("should configure workbox-webpack-plugin as opted", async (t) => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", "."],
      [ENTER, `n${ENTER}`, ENTER, ENTER, ENTER],
    );

    assertIncludes(stdout, "Do you want to add PWA support?");
    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.js");

    // Test file
    for (const file of defaultTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir));
  });

  it("uses yarn as the package manager when opted", async (t) => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", "."],
      [ENTER, `n${ENTER}`, `n${ENTER}`, ENTER, `${DOWN}${ENTER}`],
    );

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.js");

    // Test files
    const files = [
      ...defaultTemplateFiles.filter((file) => file !== "package-lock.json"),
      "yarn.lock",
    ];

    for (const file of files) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));
  });

  it("should generate react template with state and routing support with prompt answers", async (t) => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", ".", "--template=react"],
      [ENTER, `y${ENTER}`, `y${ENTER}`, ENTER, ENTER],
    );

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.js");

    // Test files
    for (const file of reactTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir));
  });

  it("should generate react template with typescript", async (t) => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", ".", "--template=react"],
      [`${DOWN}${ENTER}`, `y${ENTER}`, `y${ENTER}`, ENTER, ENTER],
    );

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.ts");

    for (const file of reactTypescriptTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    t.assert.snapshot(readFromPkgJSON(dir));
    t.assert.snapshot(readFromWebpackConfig(dir, "webpack.config.ts"));
  });

  it("should generate vue template with store and router support on prompt answers", async (t) => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", ".", "--template=vue"],
      [ENTER, `y${ENTER}`, `y${ENTER}`, ENTER, ENTER],
    );

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.js");

    const files = [...vueTemplateFiles, "src/store/index.js"];

    // Test files
    for (const file of files) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir));
  });

  it("should generate vue template with typescript", async (t) => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", ".", "--template=vue"],
      [`${DOWN}${ENTER}`, `y${ENTER}`, `y${ENTER}`, ENTER, ENTER],
    );

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.ts");

    for (const file of vueTypescriptTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    t.assert.snapshot(readFromPkgJSON(dir));
    t.assert.snapshot(readFromWebpackConfig(dir, "webpack.config.ts"));
  });

  it("should generate svelte template with prompt answers", async (t) => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", ".", "--template=svelte"],
      [ENTER, `y${ENTER}`, ENTER, ENTER],
    );

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.js");

    // Test files
    for (const file of svelteTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    // Check if the generated package.json file content matches the snapshot
    t.assert.snapshot(readFromPkgJSON(dir));

    // Check if the generated webpack configuration matches the snapshot
    t.assert.snapshot(readFromWebpackConfig(dir));
  });

  it("should generate svelte template with typescript", async (t) => {
    const { stdout } = await runPromptWithAnswers(
      dir,
      ["init", ".", "--template=svelte"],
      [`${DOWN}${ENTER}`, `y${ENTER}`, ENTER, ENTER],
    );

    assertIncludes(stdout, "Project has been initialised with webpack!");
    assertIncludes(stdout, "webpack.config.ts");

    for (const file of svelteTypescriptTemplateFiles) {
      assert.ok(existsSync(resolve(dir, file)));
    }

    t.assert.snapshot(readFromPkgJSON(dir));
    t.assert.snapshot(readFromWebpackConfig(dir, "webpack.config.ts"));
  });

  it("should fail when packages can't be installed", async () => {
    const dir = await uniqueDirectoryForTest();
    const { stderr } = await runPromptWithFailedInstall(dir, ["init", ".", "--force"]);

    assertIncludes(stderr, "Failed to initialize the project with webpack!");
    assertIncludes(stderr, "Error occurred while installing packages");
  });
});
