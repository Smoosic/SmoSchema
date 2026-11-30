# Introduction
This is the JSON schema that goes along with Smoosic.  Smoosic is an open-source music editor written in typescript.

The 'Smo' in Smoosic stands for _s_ erializable _m_ usical _o_ bjects.  It is the storage format for the Smoosic application, or maybe Smoosic a demonstration of the SMO specification, depending on your perspective.

Let me just start off by saying, I don't know if there are already better JSON schemas for music.  I did a bit of searching, and I didn't find anything specifically intended to store the contents of a score for the purposes of notation, which is the primary purpose of Smoosic.

## About SMO
Is it SMO or Smo?  I usually use the latter, although it is an acronym.

## Repository Files

```
smoosic-schema.json  - the schema (JSON Schema draft 2020-12)
index.js             - the validator, for use as a library
tools/
  validate.js        - validates scores from the command line
samples/
  jsonScores/
    - sample scores that validate against the schema, in lenient and strict mode
  sampleSchema
    - Some json schema samples that I found useful (not specific to Smoosic)
```

The schema's `$id` is `https://smoosic.github.io/SmoSchema/smoosic-schema.json`.  Its definitions are under `$defs`, named after the Smoosic classes (`SmoNote`, `SmoMeasure`, `SmoSystemStaff`...), so a measure or note on its own can be checked against `#/$defs/SmoMeasure` or `#/$defs/SmoNote`.

## Lenient and strict mode

By default the schema is lenient: a score may have properties the schema doesn't define, so a partial implementation, or one that adds its own properties, still validates.  Strict mode rejects any property the schema doesn't define.  Smoosic's own tests use strict mode, so everything Smoosic saves is described here.

Both modes check the types and values of the properties the schema defines.  A few conventions:

* Enumerations are saved as names, such as `"endRepeat"` for a barline or `"CRESCENDO"` for a hairpin.  The names are the ones Smoosic's code uses.
* Coordinates and offsets are whole numbers.  Font sizes, scales, page sizes and margins can have fractions.
* Properties with a default value can be left out, and Smoosic leaves most of them out.

## Using the validator

From the command line:

```
npm install
node tools/validate.js samples/jsonScores/invent.json
node tools/validate.js --strict samples/jsonScores/invent.json
```

It takes any number of files and prints `PASS` or `FAIL` for each, with the errors.  It exits with 0 when every file passes.  `npm test` checks the sample scores in both modes.

As a library, for example as a dev dependency of another project:

```
npm install --save-dev github:Smoosic/SmoSchema
```

```js
const smoschema = require('smoschema');

const result = smoschema.validate(score, { strict: true });   // score is the parsed JSON
if (!result.valid) {
  console.log(smoschema.formatErrors(result.errors).join('\n'));
}

// to check many scores, compile once
const check = smoschema.createValidator({ strict: true });
```

`smoschema.schema` is the schema itself, and `smoschema.strictSchema()` returns the strict form of it.

Smoosic saves scores as `.smz` files, which are zip files with the score in `score.json`.  Unzip one to validate it.

### Goals
The goal of SMO was to capture an abstract representation of music in a way that would be familiar to anyone who is familiar with both music and programming languages.

As an example, let's say I wanted to make a container of measures, but not part of a full score, to store selections or snippets.   Or define a selection of music that could be shared between applications.  How would I do this in Music XML?  I suppose you could create stylesheets, etc. that create a new schema out of parts of the existing, but there's really no way to validate against both at the same time.

Partially because of the simpler format that JSON offers, and also because of the flexibility of JSON schema, you could produce your own versions of these things, in your own type of container.  Or you could choose to implement a small subset of SMO in an application, since there are reasonable defaults for almost everything.  You can read scores and focus on only the bits you care about.

### Requirements
This json schema should be:

1. A formalized specification for interoperability and validation, that can also be extended and mixed with other schemas.
2. A _modular_, _scalable_ schema.  The JSON defines containers at many levels, so you could serialize a note measure, group of measures, stave, or a full score and it still validates.  This is used in the application in cut/paste and undo, but could be used between different applications, or as storage.
3. Simple to implement.  Wherever possible, entities should contain reasonable defaults.  So you could implement a very small subset and still be valid in the schema, and useful for your application.

In music notation, there is always some ambiguity, e.g. if the measures have different numbers of beats.  The specification doesn't specify how these are to be handled.


## Schema Status
My first attempt at serialization was to just take the saved score, and `JSON.stringify`.  But this has the problem of duplicating a lot of information such as key signatures, which creates a lot of confusion in the code and makes the schema a lot bigger than it has to be. It makes more sense to have time and key signatures in a map, and the map concept applies to other entities such as instruments and parts which were added later.

There are some things I'm indecisive about.  Mangling 'Smo' into objects like 'Note' make sense for the code, to avoid namespace conflicts.  But is it needed for a schema that already has a namespace?

Older versions of Smoosic shortened the property names with a dictionary to make files smaller.  That form isn't part of the specification.  Smoosic now saves the full names and compresses the file instead (`.smz`), and it still reads the older form.

When a Smoosic feature changes what is saved, this schema is updated with it, and Smoosic's strict schema tests keep the two in step.
