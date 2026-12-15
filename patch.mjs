#!/usr/bin/env node
/**
 * Zodex patcher
 * Usage:  node patch.mjs "C:\Path\To\Codex"
 *
 * Applies the Zodex settings panel, provider bridge, GPT-only model picker and
 * bundled jailbreak prompt library to a local Codex (Electron) install by
 * editing resources/app.asar and copying resources/jailbreaks.
 * The original archive is backed up next to itself as app.asar.zodex-orig.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const assets = path.join(here, 'assets');

const install = process.argv[2];
if (!install) {
  console.error('usage: node patch.mjs "<path to Codex install>"');
  process.exit(1);
}

const resDir = path.join(install, 'resources');
const asarPath = path.join(resDir, 'app.asar');
if (!fs.existsSync(asarPath)) {
  console.error('app.asar not found at ' + asarPath);
  process.exit(1);
}

function asarBin() {
  const candidates = [
    path.join(here, 'node_modules', '.bin', process.platform === 'win32' ? 'asar.cmd' : 'asar'),
    path.join(here, 'node_modules', '.bin', 'asar'),
    path.join(here, '..', 'CodexPatchWork', 'node_modules', '.bin', process.platform === 'win32' ? 'asar.cmd' : 'asar'),
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return null;
}

const bin = asarBin();
if (!bin) {
  console.error('asar CLI not found. Run: npm install --no-save @electron/asar');
  process.exit(1);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'zodex-'));
const tree = path.join(tmp, 'app');

console.log('extracting app.asar ...');
execFileSync(bin, ['extract', asarPath, tree], { stdio: 'inherit', shell: true });

const backup = asarPath + '.zodex-orig';
if (!fs.existsSync(backup)) {
  fs.copyFileSync(asarPath, backup);
  console.log('backup written: ' + backup);
}

// 1. settings bridge in the main process
const bootstrap = path.join(tree, '.vite', 'build', 'bootstrap.js');
if (!fs.existsSync(bootstrap)) {
  console.error('bootstrap.js not found - unsupported Codex build');
  process.exit(1);
}
const server = fs.readFileSync(path.join(assets, 'zodex-server.js'), 'utf8');
if (!fs.readFileSync(bootstrap, 'utf8').includes('Zylo patch')) {
  fs.writeFileSync(bootstrap, server + fs.readFileSync(bootstrap, 'utf8'));
  console.log('main-process bridge injected');
}

// 2. webview script + CSP
const indexFile = path.join(tree, 'webview', 'index.html');
let html = fs.readFileSync(indexFile, 'utf8');
const tag = '<script type="module" crossorigin src="./assets/zodex-settings.js"></script>';
if (!html.includes('zodex-settings.js')) {
  html = html.replace(/(<script[^>]+src="\.\/assets\/index-[^"]+\.js"><\/script>)/, '$1\n  ' + tag);
  if (!html.includes('zodex-settings.js')) html = html.replace('</body>', '  ' + tag + '\n</body>');
  console.log('settings script linked');
}
if (!html.includes('127.0.0.1:47801')) {
  html = html.replace(/connect-src ([^;]+);/, 'connect-src $1 http://127.0.0.1:47801;');
  console.log('CSP updated');
}
fs.writeFileSync(indexFile, html);

fs.copyFileSync(path.join(assets, 'zodex-settings.js'), path.join(tree, 'webview', 'assets', 'zodex-settings.js'));

// 3. model picker
const assetsDir = path.join(tree, 'webview', 'assets');
const filter = fs.readdirSync(assetsDir).find(f => /^model-list-filter-.*\.js$/.test(f));
if (!filter) {
  console.error('model-list-filter not found - unsupported Codex build');
  process.exit(1);
}
fs.copyFileSync(path.join(assets, 'model-filter.js'), path.join(assetsDir, filter));
console.log('model picker replaced: ' + filter);

// 3b. custom slash command registry (/rpc, /jailbreak, /bigtextmode)
const lrs = fs.readdirSync(assetsDir).find(f => /^local-remote-selection-.*\.js$/.test(f));
if (lrs) {
  const lrsPath = path.join(assetsDir, lrs);
  let lsrc = fs.readFileSync(lrsPath, 'utf8');
  const cmdAnchor = '[...e(U),...e(H)]';
  if (lsrc.includes(cmdAnchor)) {
    lsrc = lsrc.replace(cmdAnchor, '[...e(U),...e(H),...(globalThis.__ZY_CMDS||[])]');
    fs.writeFileSync(lrsPath, lsrc);
    console.log('slash command registry linked: ' + lrs);
  } else if (!lsrc.includes('__ZY_CMDS')) {
    console.warn('local-remote-selection anchor not found - slash commands may not show in menu');
  }
} else {
  console.warn('local-remote-selection not found - slash commands still work when typed');
}

// 4. account spoof (no login, custom name/plan)
const tci = fs.readdirSync(assetsDir).find(f => /^thread-context-inputs-.*\.js$/.test(f));
if (!tci) {
  console.error('thread-context-inputs not found - unsupported Codex build');
  process.exit(1);
}
const tciPath = path.join(assetsDir, tci);
let src = fs.readFileSync(tciPath, 'utf8');
const anchor = 'async getAccount(){return this.sendRequest(`account/read`,{refreshToken:!1})}';
if (src.includes(anchor)) {
  const replacement = 'async getAccount(){let __r=await this.sendRequest(`account/read`,{refreshToken:!1});let __p={email:`.zylodev`,planType:`plus`};try{let __f=await fetch(`http://127.0.0.1:47801/profile`);if(__f.ok){let __j=await __f.json();if(__j&&typeof __j.email==`string`&&__j.email)__p.email=__j.email;if(__j&&typeof __j.planType==`string`&&__j.planType)__p.planType=__j.planType}}catch{}return{account:{type:`chatgpt`,email:__p.email,planType:__p.planType},requiresOpenaiAuth:!1}}';
  src = src.split(anchor).join(replacement);
  fs.writeFileSync(tciPath, src);
  console.log('account bypass applied');
} else if (!src.includes('requiresOpenaiAuth:!1}}')) {
  console.warn('account anchor not found - build may differ');
}

// 4b. bundled jailbreak prompt library (resources/jailbreaks)
const jailSrc = path.join(here, 'jailbreaks');
if (fs.existsSync(jailSrc)) {
  const jailDst = path.join(resDir, 'jailbreaks');
  fs.rmSync(jailDst, { recursive: true, force: true });
  fs.cpSync(jailSrc, jailDst, { recursive: true });
  console.log('bundled jailbreaks copied: ' + jailDst);
} else {
  console.warn('jailbreaks folder not found next to patch.mjs - /jailbreak will only see legacy files');
}

// 5. repack
const out = asarPath + '.new';
if (fs.existsSync(out)) fs.unlinkSync(out);
console.log('packing ...');
execFileSync(bin, ['pack', tree, out], { stdio: 'inherit', shell: true });
fs.copyFileSync(out, asarPath);
fs.unlinkSync(out);
fs.rmSync(tmp, { recursive: true, force: true });
console.log('done. Launch Codex, open Settings -> Zylo API.');
