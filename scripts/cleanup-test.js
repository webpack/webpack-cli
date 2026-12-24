const fs = require("node:fs");
const { join } = require("node:path");
const collectTestFolders = require("./utils");

const outputDirectories = [
  "bin",
  "binary",
  "dist",
  "test",
  "test-assets",
  "test-plugin",
  "test-loader",
  "test-cache-path",
  "test-locate-cache",
  "stats.json",
];

const folderStrategy = (stats, file) => stats.isDirectory() && outputDirectories.includes(file);

// The tests generate projects with installed packages there
const generatedProjects = [
  "../test/create-webpack-app-testing",
  "../test/create-webpack-app/create-webpack-app-testing",
];

const cleanupOutputDirs = () => {
  for (const directory of generatedProjects) {
    fs.rmSync(join(__dirname, directory), { recursive: true, force: true });
  }

  for (const outputFolder of collectTestFolders(folderStrategy)) {
    for (const dir of outputDirectories) {
      fs.rmSync(join(outputFolder, dir), { recursive: true, force: true });
    }
  }
};

module.exports = cleanupOutputDirs;
