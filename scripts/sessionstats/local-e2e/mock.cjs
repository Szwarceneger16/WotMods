'use strict';

const {spawn} = require('node:child_process');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {serve, startBackend} = require('./host.cjs');

function openBrowser(url) {
  const opener = process.platform === 'win32' ? ['rundll32.exe', 'url.dll,FileProtocolHandler'] :
    process.platform === 'darwin' ? ['open'] : ['xdg-open'];
  const child = spawn(opener[0], [...opener.slice(1), url], {stdio:'ignore', windowsHide:true});
  child.on('error', error => console.error(`Open ${url} in a browser (${error.message}).`));
  child.unref();
}

async function main() {
  const {values} = parseArgs({options:{
    source:{type:'string', default:path.resolve(__dirname, '../../../mods/sessionstats')},
    python:{type:'string', default:process.env.SESSIONSTATS_PYTHON || 'python'},
    version:{type:'string', default:process.env.SESSIONSTATS_VERSION},
    language:{type:'string', default:'pl'},
    open:{type:'boolean'}, help:{type:'boolean'}
  }});
  if (values.help) {
    console.log('node mock.cjs [--open] [--language pl] [--python python] [--version 0.9.42] [--source path]');
    return;
  }
  if (values.version && !/^\d+\.\d+\.\d+$/.test(values.version)) throw new Error('Expected a Session Stats version such as 0.9.42.');
  const source = path.resolve(values.source);
  const backend = startBackend(values.python, source, {manual:true, version:values.version});
  let web;
  try {
    const inventory = await backend.ask('inventory');
    await backend.ask('setup', {range:'history', group:'vehicles', language:values.language});
    web = await serve(source, inventory, {manualBackend:backend});
    console.log(`Session Stats ${inventory.version} · GitHub Actions fixture (${inventory.fixture})\n${web.url}\nCtrl+C to stop.`);
    if (values.open) openBrowser(web.url);
    await new Promise(resolve => {
      process.once('SIGINT', resolve);
      process.once('SIGTERM', resolve);
    });
  } finally {
    await web?.close();
    await backend.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
