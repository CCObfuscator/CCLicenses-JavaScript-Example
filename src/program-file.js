'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');

/** SHA-256 of the file that is running: dist/app.js after "npm run bundle", or src/index.js before it. */
function programHash() {
  return crypto.createHash('sha256').update(fs.readFileSync(require.main?.filename ?? process.argv[1])).digest('hex');
}

module.exports = { programHash };
