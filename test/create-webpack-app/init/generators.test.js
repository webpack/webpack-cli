import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { assertIncludes, assertNotIncludes } from "../../utils/assert.js";

const __dirname = import.meta.dirname;

const LIB = path.resolve(__dirname, "../../../packages/create-webpack-app/lib");
// The version which `create-webpack-app` renders its templates with
const ejs = createRequire(path.join(LIB, "index.js"))("ejs");

const BASE_ANSWERS = {
  projectPath: "/tmp/create-webpack-app-generators",
  langType: "ES6",
  devServer: true,
  workboxWebpackPlugin: false,
  useReactState: true,
  useVueStore: true,
  packageManager: "npm",
};

// Each template scaffolds its stylesheet in a different place
const STYLESHEETS = {
  default: (extension) => `styles.${extension}`,
  react: (extension) => `global.${extension}`,
  vue: (extension) => `global.${extension}`,
  svelte: (extension) => `global.${extension}`,
};

const TEMPLATES = Object.keys(STYLESHEETS);

// Every choice of the CSS tool question, and what it has to pull in
const CSS_TOOLS = [
  { answer: "none", extension: "css", packages: [] },
  { answer: "PostCSS", extension: "css", packages: ["postcss-loader", "postcss", "autoprefixer"] },
  { answer: "SASS", extension: "scss", packages: ["sass-loader", "sass"] },
  {
    answer: "SASS with PostCSS",
    extension: "scss",
    packages: ["sass-loader", "sass", "postcss-loader"],
  },
  { answer: "LESS", extension: "less", packages: ["less-loader", "less"] },
  {
    answer: "LESS with PostCSS",
    extension: "less",
    packages: ["less-loader", "less", "postcss-loader"],
  },
  { answer: "Stylus", extension: "styl", packages: ["stylus-loader", "stylus"] },
  {
    answer: "Stylus with PostCSS",
    extension: "styl",
    packages: ["stylus-loader", "stylus", "postcss-loader"],
  },
];

/**
 * Registers a generator against the few plop methods it calls, so its answer
 * handling can be exercised without a plop instance.
 * @param {string} template template name
 * @returns {Promise<EXPECTED_ANY>} the generator config
 */
const generatorFor = async (template) => {
  const module = await import(pathToFileURL(path.join(LIB, "generators/init", `${template}.js`)));

  let config;

  await module.default({
    load: async () => {},
    setDefaultInclude: () => {},
    setPlopfilePath: () => {},
    // plop returns the directory of the plopfile
    getPlopfilePath: () => LIB,
    setGenerator: (name, generatorConfig) => {
      config = generatorConfig;
    },
  });

  return config;
};

// The action list is built without running any action, so no project is written
// and nothing is installed.
const actionsFor = async (template, answers) => {
  const generator = await generatorFor(template);

  return generator.actions({ ...BASE_ANSWERS, ...answers });
};

const filesFrom = (actions) =>
  actions
    .filter((action) => action.type === "generate-files")
    .map((action) => path.basename(action.path));

/**
 * @param {string} template template name
 * @param {EXPECTED_ANY} answers answers to the questions
 * @returns {Promise<Record<string, string>>} content of the text files by their name
 */
const renderedFiles = async (template, answers) => {
  const actions = await actionsFor(template, answers);
  const files = actions.filter((action) => action.fileType === "text");
  const contents = await Promise.all(
    files.map(async ({ data, path: filePath, templateFile }) => [
      path.basename(filePath),
      await ejs.renderFile(templateFile, data),
    ]),
  );

  return Object.fromEntries(contents);
};

const packagesFrom = (actions) =>
  actions.find((action) => action.type === "install-dependencies").packages;

/**
 * @param {string[]} expected expected items
 * @param {string[]} actual actual items
 * @returns {string[]} expected items which are missing
 */
const missingFrom = (expected, actual) => expected.filter((item) => !actual.includes(item));

describe("create-webpack-app generators", () => {
  for (const template of TEMPLATES) {
    for (const { answer, extension, packages } of CSS_TOOLS) {
      it(`scaffolds the ${template} template with "${answer}"`, async () => {
        const actions = await actionsFor(template, { cssTool: answer });
        const files = filesFrom(actions);
        const installed = packagesFrom(actions);

        // the starter stylesheet is written in the language that was picked
        const expectedFiles = ["index.html", STYLESHEETS[template](extension)];

        assert.deepStrictEqual(missingFrom(expectedFiles, files), []);
        assert.deepStrictEqual(missingFrom(packages, installed), []);
        // PostCSS is the only tool that needs a config file
        assert.strictEqual(files.includes("postcss.config.js"), answer.includes("PostCSS"));

        // whatever is picked, webpack's own CSS and HTML support stays untouched
        const unexpected = [
          "css-loader",
          "style-loader",
          "mini-css-extract-plugin",
          "html-webpack-plugin",
        ];

        assert.deepStrictEqual(missingFrom(unexpected, installed), unexpected);
      });
    }
  }

  it("scaffolds TypeScript on webpack's own support, with a tsconfig to check against", async () => {
    const actions = await actionsFor("default", { langType: "Typescript", cssTool: "none" });
    const files = filesFrom(actions);
    const installed = packagesFrom(actions);

    assertIncludes(files, "index.ts");
    assertIncludes(files, "tsconfig.json");
    // `typescript` is for the editor and `check:types`, not for the build
    assertIncludes(installed, "typescript");
    assert.strictEqual(
      installed.some((name) => name.startsWith("ts-loader")),
      false,
    );
  });

  it("keeps ts-loader reachable for what type stripping cannot do", async () => {
    const actions = await actionsFor("default", {
      langType: "Typescript",
      cssTool: "none",
      tsCompiler: "ts-loader",
    });
    const installed = packagesFrom(actions);

    assert.deepStrictEqual(missingFrom(["typescript", "ts-loader"], installed), []);
  });

  it("requires a version of Node.js which can load the generated configuration", async () => {
    const { engines } = createRequire(import.meta.url)(
      "../../../packages/webpack-cli/package.json",
    );

    for (const tsCompiler of ["built-in", "ts-loader"]) {
      const answers = { langType: "Typescript", cssTool: "none", tsCompiler };
      const files = await renderedFiles("default", answers);

      assert.deepStrictEqual(JSON.parse(files["package.json"]).engines, engines);
    }
  });

  for (const template of TEMPLATES) {
    for (const langType of ["ES6", "Typescript"]) {
      // The dev server adds its client to the entry of the page, so both would emit the same file
      it(`names the page of the ${template} template unlike its script (${langType})`, async () => {
        const files = await renderedFiles(template, { langType, cssTool: "none" });
        const config = files[langType === "Typescript" ? "webpack.config.ts" : "webpack.config.js"];
        const [, entryName] = config.match(/entry: { (\w+): ".\/index.html" }/);
        const [, script] = files["index.html"].match(/<script[^>]* src="([^"]+)"/);

        assert.notStrictEqual(path.parse(script).name, entryName);
      });

      it(`registers the service worker only in production in the ${template} template (${langType})`, async () => {
        const answers = { langType, cssTool: "none", workboxWebpackPlugin: true };
        const files = Object.values(await renderedFiles(template, answers));
        const [file, ...rest] = files.filter((content) =>
          /serviceWorker\s*\.register/.test(content),
        );

        assert.strictEqual(rest.length, 0);
        assert.match(
          file,
          /process\.env\.NODE_ENV === ["']production["'] && ["']serviceWorker["']/,
        );
      });
    }
  }

  it("allows with ts-loader what the question promises", async () => {
    const answers = { langType: "Typescript", cssTool: "none" };
    const withLoader = await renderedFiles("default", { ...answers, tsCompiler: "ts-loader" });
    const builtIn = await renderedFiles("default", { ...answers, tsCompiler: "built-in" });
    const optionsOf = (files) => JSON.parse(files["tsconfig.json"]).compilerOptions;

    assert.strictEqual(optionsOf(withLoader).erasableSyntaxOnly, undefined);
    assert.strictEqual(optionsOf(withLoader).jsx, "react-jsx");
    // With `esnext` TypeScript keeps decorators, which webpack can't parse
    assert.strictEqual(optionsOf(withLoader).target, "es2022");
    assertIncludes(withLoader["webpack.config.ts"], "extensionAlias");
    assert.strictEqual(optionsOf(builtIn).erasableSyntaxOnly, true);
    assert.strictEqual(optionsOf(builtIn).jsx, undefined);
    assertNotIncludes(builtIn["webpack.config.ts"], "extensionAlias");
  });

  for (const template of ["react", "vue"]) {
    it(`serves the page for every route of the ${template} template`, async () => {
      const files = await renderedFiles(template, { cssTool: "none" });

      assert.match(files["webpack.config.js"], /historyApiFallback: true/);
    });

    it(`mentions the buttons of the ${template} template only when they exist`, async () => {
      const home = template === "vue" ? "Home.vue" : "Home.jsx";

      for (const hasState of [true, false]) {
        const files = await renderedFiles(template, {
          cssTool: "none",
          useReactState: hasState,
          useVueStore: hasState,
        });

        assert.strictEqual(files[home].includes("Click the buttons below"), hasState);
        assert.strictEqual(files[home].includes("<button"), hasState);
      }
    });
  }

  it("types the components of the TypeScript templates", async () => {
    const answers = { langType: "Typescript", cssTool: "none" };
    const vue = await renderedFiles("vue", answers);
    const svelte = await renderedFiles("svelte", answers);

    assert.match(vue["About.vue"], /defineProps<Props>\(\)/);
    assert.match(vue["index.d.ts"], /declare module "\*\.vue"/);
    assert.match(svelte["HelloWorld.svelte"], /const \{ msg \}: Props = \$props\(\);/);
  });

  // Only the default template can lean on webpack: type stripping handles neither
  // `.tsx` nor the single-file components the framework loaders produce.
  for (const template of ["react", "vue", "svelte"]) {
    it(`keeps a TypeScript loader for the ${template} template`, async () => {
      const actions = await actionsFor(template, { langType: "Typescript", cssTool: "none" });

      const installed = packagesFrom(actions);

      assert.deepStrictEqual(missingFrom(["typescript", "ts-loader"], installed), []);
    });
  }
});
