{
  "version": "1.0.0",
  "description": "webpack loader",
  "name": "<%= name %>",
  "main": "src/index.js",
  "scripts": {
    "build:example": "webpack --mode=development --config examples/simple/webpack.config.js",
    "test": "node --test test/functional.test.js test/unit.test.js"
  }
}
