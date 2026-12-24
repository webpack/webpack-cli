import { runTest } from "../helpers.mjs";

const webpackBundleAnalyzerTest = () => {
  const packageName = "webpack-bundle-analyzer";
  const args = ["--analyze"];
  const logMessage = "It looks like webpack-bundle-analyzer is not installed.";

  return runTest(packageName, args, logMessage);
};

export const name = "Missing webpack-bundle-analyzer";
export const run = [webpackBundleAnalyzerTest];
