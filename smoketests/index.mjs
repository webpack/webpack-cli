import * as webpackBundleAnalyzer from "./missing-packages/webpack-bundle-analyzer.test.mjs";
import * as webpackDevServer from "./missing-packages/webpack-dev-server.test.mjs";
import * as webpack from "./missing-packages/webpack.test.mjs";

const tests = [webpackDevServer, webpack, webpackBundleAnalyzer];

let isAllPassed = true;
const passResults = [];
const failResults = [];

for (const test of tests) {
  console.log(`RUN ${test.name}`);

  let isPass = true;

  for (const testCase of test.run) {
    console.log(`RUN case ${testCase.name}`);
    isPass &&= await testCase();
  }

  if (!isPass) {
    const result = `FAIL  ${test.name}`;
    failResults.push(result);
    console.log(result);
    isAllPassed = false;
  } else {
    const result = `PASS  ${test.name}`;
    passResults.push(result);
    console.log(result);
  }
}

console.log("\nSummary of smoke tests run:");
console.log(`${failResults.length} tests failed, ${passResults.length} tests passed`);

for (const result of failResults) {
  console.log(result);
}
for (const result of passResults) {
  console.log(result);
}

if (!isAllPassed) {
  process.exit(2);
}

process.exit(0);
