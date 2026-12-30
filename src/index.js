'use strict';

// node src/index.js --hash   prints the hash to approve in console > App settings > Program hash
const fs = require('node:fs');
const readline = require('node:readline/promises');

const config = require('./config');
const { CCLicensesClient, LicenseError, UntrustedServerError } = require('./cclicenses');
const { LicenseGuard } = require('./guard');
const { hardwareId } = require('./hardware');
const { programHash } = require('./program-file');

const KEY_FILE = 'license.key';

async function main() {
  if (process.argv.includes('--hash')) {
    console.log(programHash());
    return 0;
  }

  const terminal = readline.createInterface({ input: process.stdin, output: process.stdout });
  const key = fs.existsSync(KEY_FILE) ? fs.readFileSync(KEY_FILE, 'utf8').trim() : (await terminal.question('License key: ')).trim();
  const client = new CCLicensesClient(config);
  const guard = new LicenseGuard({
    client, key, hwid: hardwareId(config.appName), version: config.version, programHash: programHash(),
    onLost: (reason) => {
      console.error(`License stopped: ${reason}`);
      process.exit(1); // in a real program: save the user's work first
    },
  });

  try {
    await guard.start(config.checkEvery);
  } catch (error) {
    if (error instanceof LicenseError) console.error(`Access denied: ${error.message}`);
    else if (error instanceof UntrustedServerError) console.error(`The license server cannot be trusted: ${error.message}`);
    else console.error(`Could not reach the license server: ${error.message}`);
    return 1;
  }

  fs.writeFileSync(KEY_FILE, key); // remember it only after it worked
  console.log(`License active until ${guard.expiresAt.toLocaleString()}`);

  // ---- Your program starts here ----
  // Tip: keep something it needs on the server, such as a variable or a file, and ask for it now:
  //   const settings = await client.variable('settings');
  await terminal.question('Running. Press Enter to exit.\n');

  guard.stop();
  await client.logout();
  return 0;
}

main().then((code) => process.exit(code), (error) => {
  console.error(error.message);
  process.exit(1);
});
