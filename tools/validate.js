const fs = require('fs');
var Validator = require('jsonschema').Validator;
var v = new Validator();
let filepath = '';
let expath = '';
const tried = [];
if (process.argv.length < 3) {
  console.log('usage: node validate.js <file-to-validate>');
}
process.argv.forEach(function (val, index, array) {
  if (index === 2) {
    expath = filepath = val;
    console.log(`filepath is ${filepath}`)
  } else {
    console.log('usage: node validate.js <file-to-validate>');
  }
});
if (!fs.existsSync(expath)) {
  tried.push(filepath);  
  expath = './sampleScores/' + filepath;
}
if (!fs.existsSync(expath)) {
  console.warn(`file ${filepath} not found, tried ${tried.join(', ')}`);
  process.exit(1);
}

const schema = JSON.parse(fs.readFileSync('smoosic-schema.json', 'utf8'));
const instance = JSON.parse(fs.readFileSync(expath, 'utf8'));
console.log(v.validate(instance, schema));

