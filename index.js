'use strict';
/**
 * The SMO schema and a validator for it.
 *
 *   const smoschema = require('smoschema');
 *   const result = smoschema.validate(score, { strict: true });
 *   if (!result.valid) console.log(smoschema.formatErrors(result.errors).join('\n'));
 *
 * Lenient mode (the default) accepts properties the schema doesn't define, so partial or extended
 * implementations still validate.  Strict mode accepts only the properties the schema defines.
 */
const Ajv2020 = require('ajv/dist/2020');
const schema = require('./smoosic-schema.json');

const isObject = (value) => value !== null && typeof (value) === 'object' && !Array.isArray(value);

/**
 * A copy of a schema that rejects undefined properties: every object schema that lists its
 * `properties` and says nothing about extra ones gets `unevaluatedProperties: false`.  Maps, which
 * declare `additionalProperties`, are left as they are.  `unevaluatedProperties` is used (not
 * `additionalProperties`) so properties accepted through `$ref`, `allOf` and `if`/`then` count as defined.
 * @param {object} source the lenient schema (default: the SMO schema)
 * @returns {object} the strict schema
 */
function strictSchema(source) {
  const copy = JSON.parse(JSON.stringify(source || schema));
  const visit = (node) => {
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (!isObject(node)) {
      return;
    }
    if (isObject(node.properties) && node.additionalProperties === undefined
      && node.unevaluatedProperties === undefined) {
      node.unevaluatedProperties = false;
    }
    Object.keys(node).forEach((key) => {
      // 'properties' and '$defs' map names to schemas; 'enum', 'const', 'examples' and 'default' hold values
      if (key === 'enum' || key === 'const' || key === 'examples' || key === 'default') {
        return;
      }
      visit(node[key]);
    });
  };
  visit(copy);
  return copy;
}

const compiled = {};
/**
 * Make a validator function.  Compiling takes a moment, so make one and use it for many scores.
 * @param {{strict?: boolean}} options strict rejects properties the schema doesn't define
 * @returns {(score: object) => {valid: boolean, errors: object[]}}
 */
function createValidator(options) {
  const strict = !!(options && options.strict);
  const key = strict ? 'strict' : 'lenient';
  if (!compiled[key]) {
    const ajv = new Ajv2020({ allErrors: true, strict: true, strictTypes: false });
    compiled[key] = ajv.compile(strict ? strictSchema(schema) : schema);
  }
  const check = compiled[key];
  return (score) => {
    const valid = check(score);
    return { valid: !!valid, errors: valid ? [] : (check.errors || []).slice() };
  };
}

/**
 * Validate one score document (the parsed JSON, not the text).
 * @param {object} score the score document
 * @param {{strict?: boolean}} options strict rejects properties the schema doesn't define
 * @returns {{valid: boolean, errors: object[]}}
 */
function validate(score, options) {
  return createValidator(options)(score);
}

/**
 * Readable lines for validation errors, one per error: '<path>: <message>'.  Errors from the
 * branches of a ctor dispatch that didn't apply ('if' failures) are left out.
 * @param {object[]} errors errors from validate()
 * @param {number} max the most lines to return (default 20)
 * @returns {string[]}
 */
function formatErrors(errors, max) {
  const limit = typeof (max) === 'number' ? max : 20;
  const lines = [];
  const seen = new Set();
  (errors || []).forEach((err) => {
    if (err.keyword === 'if') {
      return;
    }
    let detail = err.message || err.keyword;
    if (err.keyword === 'unevaluatedProperties' && err.params) {
      detail = `has a property the schema doesn't define: '${err.params.unevaluatedProperty}'`;
    } else if (err.keyword === 'enum' && err.params) {
      detail = `${detail}: ${JSON.stringify(err.params.allowedValues)}`;
    }
    const line = `${err.instancePath || '/'}: ${detail}`;
    if (!seen.has(line)) {
      seen.add(line);
      lines.push(line);
    }
  });
  if (lines.length > limit) {
    const more = lines.length - limit;
    return lines.slice(0, limit).concat([`... and ${more} more`]);
  }
  return lines;
}

module.exports = { schema, strictSchema, createValidator, validate, formatErrors };
