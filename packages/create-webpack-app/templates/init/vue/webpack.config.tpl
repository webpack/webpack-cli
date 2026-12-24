// Generated using webpack-cli https://github.com/webpack/webpack-cli

import { VueLoaderPlugin } from "vue-loader";
import path from "node:path";
import { fileURLToPath } from "node:url";
import webpack<% if (langType === "Typescript") { %>, { type Configuration }<% } %> from "webpack";<% if (langType === "Typescript") { %><% if (devServer) { %>
import "webpack-dev-server";<% } %><% } %><% if (workboxWebpackPlugin) { %>
import WorkboxWebpackPlugin from "workbox-webpack-plugin";<% } %>

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === "production";

/** @type {import("webpack").Configuration} */
const config <% if (langType === "Typescript") { %>: Configuration <% } %>= {
    // The page itself is the entry: webpack bundles the scripts and stylesheets
    // it references and emits it as `dist/index.html`. The name of the entry must
    // differ from the names of the scripts on the page, the dev server adds its own.
    entry: { page: "./index.html" },
    output: {
        path: path.resolve(__dirname, "dist"),
    },<% if (devServer) { %>
    devServer: {
        open: true,
        // Serves the page for every route of the application
        historyApiFallback: true,
    },<% } %>
    // vue-loader rewrites `module.rules`, which hides from webpack that no rule
    // handles `.html`/`.css` — so ask for the built-in support explicitly
    experiments: {
        css: true,
        html: true,
    },
    plugins: [
        new VueLoaderPlugin(),
        // Vue asks bundlers to define these flags, https://link.vuejs.org/feature-flags
        new webpack.DefinePlugin({
            __VUE_OPTIONS_API__: true,
            __VUE_PROD_DEVTOOLS__: false,
            __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
        }),
        // Add your plugins here
        // Learn more about plugins from https://webpack.js.org/configuration/plugins/
    ],
    module: {
        rules: [
            {
                test: /\.vue$/,
                loader: "vue-loader",
                options: {
                    experimentalInlineMatchResource: true,
                },
            },<% if (langType == "ES6") { %>
            {
                test: /\.js$/,
                exclude: /node_modules/,
                use: {
                    loader: "babel-loader",
                    options: {
                        presets: ["@babel/preset-env"],
                    },
                },
            },<% } %><% if (langType == "Typescript") { %>
            {
                test: /\.(ts|tsx)$/i,
                loader: "ts-loader",
                options: {
                    appendTsSuffixTo: [/\.vue$/],
                    transpileOnly: true,
                },
                exclude: /node_modules/,
            },<% } %><%  if (usePostCSS) { %>
            {
                test: /\.css$/i,
                type: "css/auto",
                use: ["postcss-loader"],
            },<% } %><%  if (useSASS) { %>
            {
                test: /\.s[ac]ss$/i,
                type: "css/auto",
                use: [<% if (usePostCSS) { %>"postcss-loader", <% } %>"sass-loader"],
            },<% } %><%  if (useLESS) { %>
            {
                test: /\.less$/i,
                type: "css/auto",
                use: [<% if (usePostCSS) { %>"postcss-loader", <% } %>"less-loader"],
            },<% } %><%  if (useStylus) { %>
            {
                test: /\.styl$/i,
                type: "css/auto",
                use: [<% if (usePostCSS) { %>"postcss-loader", <% } %>"stylus-loader"],
            },<% } %>
            {
                test: /\.(eot|svg|ttf|woff|woff2|png|jpg|gif)$/i,
                type: "asset",
            },
            // HTML and CSS need no loader — webpack supports them out of the box
            // Add your rules for custom modules here
            // Learn more about loaders from https://webpack.js.org/loaders/
        ],
    },
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src/")
        },<% if (langType == "Typescript") {%>
        extensions: [".tsx", ".ts", ".js", ".vue", ".json"],
        // TypeScript emits `import "./file.ts"` as `import "./file.js"`
        extensionAlias: { ".js": [".ts", ".tsx", ".js"], ".jsx": [".tsx", ".jsx"] },<% } %>
    },
};

export default () => {
    if (isProduction) {
        config.mode = "production";<% if (workboxWebpackPlugin) { %>
        config.plugins?.push(new WorkboxWebpackPlugin.GenerateSW());<% } %>
    } else {
        config.mode = "development";
    }
    return config;
};
