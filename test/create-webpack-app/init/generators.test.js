const { createRequire } = require("node:module");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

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
 * @param {string=} nodeVersion version of Node.js, the current one by default
 * @returns {Promise<string[]>} packages which are installed for `ts-loader`
 */
const tsLoaderPackages = async (nodeVersion) => {
  const module = await import(pathToFileURL(path.join(LIB, "utils/ts-loader-packages.js")));

  return module.default(nodeVersion);
};

/**
 * @param {string=} nodeVersion version of Node.js, the current one by default
 * @returns {Promise<string[]>} packages which are installed to load `webpack.config.ts`
 */
const typescriptConfigPackages = async (nodeVersion) => {
  const module = await import(pathToFileURL(path.join(LIB, "utils/typescript-config-packages.js")));

  return module.default(nodeVersion);
};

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

describe("create-webpack-app generators", () => {
  for (const template of TEMPLATES) {
    for (const { answer, extension, packages } of CSS_TOOLS) {
      it(`scaffolds the ${template} template with "${answer}"`, async () => {
        const actions = await actionsFor(template, { cssTool: answer });
        const files = filesFrom(actions);
        const installed = packagesFrom(actions);

        // the starter stylesheet is written in the language that was picked
        expect(files).toContain(STYLESHEETS[template](extension));

        for (const name of packages) {
          expect(installed).toContain(name);
        }

        // PostCSS is the only tool that needs a config file
        if (answer.includes("PostCSS")) {
          expect(files).toContain("postcss.config.js");
        } else {
          expect(files).not.toContain("postcss.config.js");
        }

        // whatever is picked, webpack's own CSS and HTML support stays untouched
        expect(installed).not.toContain("css-loader");
        expect(installed).not.toContain("style-loader");
        expect(installed).not.toContain("mini-css-extract-plugin");
        expect(installed).not.toContain("html-webpack-plugin");
        expect(files).toContain("index.html");
      });
    }
  }

  it("scaffolds TypeScript on webpack's own support, with a tsconfig to check against", async () => {
    const actions = await actionsFor("default", { langType: "Typescript", cssTool: "none" });
    const files = filesFrom(actions);
    const installed = packagesFrom(actions);

    expect(files).toContain("index.ts");
    expect(files).toContain("tsconfig.json");
    // `typescript` is for the editor and `check:types`, not for the build
    expect(installed).toContain("typescript");
    expect(installed.some((name) => name.startsWith("ts-loader"))).toBe(false);
  });

  it("keeps ts-loader reachable for what type stripping cannot do", async () => {
    const actions = await actionsFor("default", {
      langType: "Typescript",
      cssTool: "none",
      tsCompiler: "ts-loader",
    });
    const installed = packagesFrom(actions);

    expect(installed).toEqual(expect.arrayContaining(await tsLoaderPackages()));
    expect(installed).not.toContain("typescript");
  });

  it("requires a version of Node.js which can load the generated configuration", async () => {
    const answers = { langType: "Typescript", cssTool: "none" };
    const { actions } = await generatorFor("default");
    const withLoader = { ...BASE_ANSWERS, ...answers, tsCompiler: "ts-loader" };
    const builtIn = { ...BASE_ANSWERS, ...answers, tsCompiler: "built-in" };

    actions(withLoader);
    actions(builtIn);

    const usesLatest = (await tsLoaderPackages()).includes("ts-loader@10");
    const usesTsx = (await typescriptConfigPackages()).includes("tsx");
    const withoutTsx = "^22.18.0 || >=23.6.0";

    expect(withLoader.nodeVersion).toBe(
      usesTsx ? (usesLatest ? ">=22.12.0" : ">=20.9.0") : withoutTsx,
    );
    expect(builtIn.nodeVersion).toBe(usesTsx ? ">=20.9.0" : withoutTsx);
  });

  it("installs a loader for webpack.config.ts when Node.js can't load it", async () => {
    for (const version of ["20.9.0", "22.17.1", "23.0.0", "23.5.0"]) {
      expect(await typescriptConfigPackages(version)).toEqual(["tsx"]);
    }

    for (const version of ["22.18.0", "23.6.0", "24.0.0", "26.0.0"]) {
      expect(await typescriptConfigPackages(version)).toEqual([]);
    }
  });

  for (const template of TEMPLATES) {
    it(`installs what webpack.config.ts of the ${template} template needs`, async () => {
      const actions = await actionsFor(template, { langType: "Typescript", cssTool: "none" });
      const usesTsx = (await typescriptConfigPackages()).includes("tsx");

      expect(packagesFrom(actions).includes("tsx")).toBe(usesTsx);
    });
  }

  for (const template of TEMPLATES) {
    for (const langType of ["ES6", "Typescript"]) {
      // The dev server adds its client to the entry of the page, so both would emit the same file
      it(`names the page of the ${template} template unlike its script (${langType})`, async () => {
        const files = await renderedFiles(template, { langType, cssTool: "none" });
        const config = files[langType === "Typescript" ? "webpack.config.ts" : "webpack.config.js"];
        const [, entryName] = config.match(/entry: { (\w+): ".\/index.html" }/);
        const [, script] = files["index.html"].match(/<script[^>]* src="([^"]+)"/);

        expect(path.parse(script).name).not.toBe(entryName);
      });

      it(`registers the service worker only in production in the ${template} template (${langType})`, async () => {
        const answers = { langType, cssTool: "none", workboxWebpackPlugin: true };
        const files = Object.values(await renderedFiles(template, answers));
        const [file, ...rest] = files.filter((content) =>
          /serviceWorker\s*\.register/.test(content),
        );

        expect(rest).toHaveLength(0);
        expect(file).toMatch(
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

    expect(optionsOf(withLoader).erasableSyntaxOnly).toBeUndefined();
    expect(optionsOf(withLoader).jsx).toBe("react-jsx");
    // With `esnext` TypeScript keeps decorators, which webpack can't parse
    expect(optionsOf(withLoader).target).toBe("es2022");
    expect(withLoader["webpack.config.ts"]).toContain("extensionAlias");
    expect(optionsOf(builtIn).erasableSyntaxOnly).toBe(true);
    expect(optionsOf(builtIn).jsx).toBeUndefined();
    expect(builtIn["webpack.config.ts"]).not.toContain("extensionAlias");
  });

  for (const template of ["react", "vue"]) {
    it(`serves the page for every route of the ${template} template`, async () => {
      const files = await renderedFiles(template, { cssTool: "none" });

      expect(files["webpack.config.js"]).toContain("historyApiFallback: true");
    });

    it(`mentions the buttons of the ${template} template only when they exist`, async () => {
      const home = template === "vue" ? "Home.vue" : "Home.jsx";

      for (const hasState of [true, false]) {
        const files = await renderedFiles(template, {
          cssTool: "none",
          useReactState: hasState,
          useVueStore: hasState,
        });

        expect(files[home].includes("Click the buttons below")).toBe(hasState);
        expect(files[home].includes("<button")).toBe(hasState);
      }
    });
  }

  it("types the components of the TypeScript templates", async () => {
    const answers = { langType: "Typescript", cssTool: "none" };
    const vue = await renderedFiles("vue", answers);
    const svelte = await renderedFiles("svelte", answers);

    expect(vue["About.vue"]).toContain("defineProps<Props>()");
    expect(vue["index.d.ts"]).toContain('declare module "*.vue"');
    expect(svelte["HelloWorld.svelte"]).toContain("const { msg }: Props = $props();");
  });

  it("installs the versions of ts-loader and TypeScript which work together", async () => {
    const latest = ["typescript@7", "ts-loader@10"];
    const forOldNode = ["typescript@6", "ts-loader@9"];

    expect(await tsLoaderPackages("20.9.0")).toEqual(forOldNode);
    expect(await tsLoaderPackages("22.11.0")).toEqual(forOldNode);
    expect(await tsLoaderPackages("22.12.0")).toEqual(latest);
    expect(await tsLoaderPackages("24.0.0")).toEqual(latest);
  });

  // Only the default template can lean on webpack: type stripping handles neither
  // `.tsx` nor the single-file components the framework loaders produce.
  for (const template of ["react", "vue", "svelte"]) {
    it(`keeps a TypeScript loader for the ${template} template`, async () => {
      const actions = await actionsFor(template, { langType: "Typescript", cssTool: "none" });

      expect(packagesFrom(actions)).toEqual(expect.arrayContaining(await tsLoaderPackages()));
    });
  }
});
