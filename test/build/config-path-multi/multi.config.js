const LogConfigPathPlugin = require("./log-config-path-plugin");

module.exports = [
  {
    name: "first",
    mode: "development",
    cache: {
      type: "filesystem",
    },
    plugins: [new LogConfigPathPlugin()],
  },
  {
    name: "second",
    mode: "development",
    cache: {
      type: "filesystem",
    },
    plugins: [new LogConfigPathPlugin()],
  },
];
