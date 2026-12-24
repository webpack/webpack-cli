"use strict";

const webpack = require("webpack");

const newOption = {
  configs: [{ type: "string", multiple: false, description: "New option.", path: "newOption" }],
  description: "New option.",
  simpleType: "string",
  multiple: false,
};

module.exports = Object.assign((...args) => webpack(...args), {
  version: webpack.version,
  cli: {
    ...webpack.cli,
    getArguments: (schema) => ({
      ...webpack.cli.getArguments(schema),
      ...(!schema && { "new-option": newOption }),
    }),
  },
});
