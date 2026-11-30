#!/usr/bin/env node
'use strict';
/**
 * Validate score documents against the SMO schema.
 *
 *   node tools/validate.js [--strict] <file> [<file> ...]
 *
 * Exit code: 0 if every file passes, 1 if any fails or can't be read, 2 for a usage error.
 */
const fs = require('fs');
const path = require('path');
const { createValidator, formatErrors } = require(path.join(__dirname, '..', 'index.js'));

const usage = 'usage: node tools/validate.js [--strict] <file> [<file> ...]';
const args = process.argv.slice(2);
const strict = args.includes('--strict');
const files = args.filter((arg) => arg !== '--strict');
const unknown = files.filter((arg) => arg.startsWith('--'));
if (unknown.length || files.length === 0) {
  if (unknown.length) {
    console.error(`unknown option ${unknown.join(', ')}`);
  }
  console.error(usage);
  process.exit(2);
}

const check = createValidator({ strict });
let passed = 0;
let failed = 0;
files.forEach((file) => {
  let score = null;
  try {
    let text = fs.readFileSync(file, 'utf8');
    if (text.charCodeAt(0) === 0xfeff) {
      text = text.substring(1);
    }
    score = JSON.parse(text);
  } catch (e) {
    failed += 1;
    console.log(`FAIL ${file}`);
    console.log(`  could not read the file as JSON: ${e.message}`);
    return;
  }
  const result = check(score);
  if (result.valid) {
    passed += 1;
    console.log(`PASS ${file}`);
  } else {
    failed += 1;
    console.log(`FAIL ${file}`);
    formatErrors(result.errors, 20).forEach((line) => console.log(`  ${line}`));
  }
});
console.log(`${passed} passed, ${failed} failed (${strict ? 'strict' : 'lenient'})`);
process.exit(failed ? 1 : 0);
