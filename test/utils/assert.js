"use strict";

const { AssertionError } = require("node:assert/strict");

/**
 * Checks that a string or an array includes a value, and shows both when it doesn't.
 * @param {string | unknown[]} actual string or array
 * @param {unknown} expected value
 */
const assertIncludes = (actual, expected) => {
  if (!actual || !actual.includes(expected)) {
    throw new AssertionError({
      message: `Expected to include:\n${expected}\n\nActual:\n${actual}`,
      actual,
      expected,
      operator: "includes",
      stackStartFn: assertIncludes,
    });
  }
};

/**
 * Checks that a string or an array doesn't include a value.
 * @param {string | unknown[]} actual string or array
 * @param {unknown} expected value
 */
const assertNotIncludes = (actual, expected) => {
  if (actual.includes(expected)) {
    throw new AssertionError({
      message: `Expected not to include:\n${expected}\n\nActual:\n${actual}`,
      actual,
      expected,
      operator: "notIncludes",
      stackStartFn: assertNotIncludes,
    });
  }
};

module.exports = { assertIncludes, assertNotIncludes };
