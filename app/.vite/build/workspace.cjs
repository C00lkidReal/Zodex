const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs/promises');
const { randomUUID, createHash } = require('node:crypto');
const { spawn, execFile } = require('node:child_process');
const exec = require('node:util').promisify(execFile);
const { pipeline } = require('node:stream/promises');
const VERSION = '2.2.0';
const RELEASES = 'https://api.github.com/repos/C00lkidReal/Zodex/releases/latest';
const ASSET = 'Zodex-26.616.81150-app.asar';

async function git(cwd, args, index) {
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
  if (index) env.GIT_INDEX_FILE = index;
  const result = await exec('git', args, { cwd, env, windowsHide: true, timeout: 120000 });
  return result.stdout.trim();
}

async function repository(cwd) {
  if (typeof cwd !== 'string' || !path.isAbsolute(cwd)) throw Error('Open a local project first.');
  const root = await git(cwd, ['rev-parse', '--show-toplevel']);
  if (await fs.realpath(root) !== await fs.realpath(cwd)) throw Error('Open the Git repository root for file checkpoints.');
  return root;
}

// Snapshot using a disposable index. Never stage changes in the user's index.
async function snapshot(root, restoreId) {
  if (restoreId !== undefined && !/^[a-f0-9-]{36}$/.test(restoreId)) throw Error('Invalid checkpoint.');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'zodex-'));
  const run = (...args) => git(root, args, path.join(tmp, 'index'));
  const id = randomUUID();
  const ref = key => 'refs/zodex/checkpoints/' + key;
  try {
    const target = restoreId && await run('rev-parse', '--verify', ref(restoreId) + '^{tree}');
    await run('read-tree', 'HEAD');
    await run('add', '-A', '--', '.');
    const tree = await run('write-tree');
    await run('update-ref', ref(id), tree);
    if (target) {
      // Only overwrite paths present at the checkpoint. Leave later files alone.
      await run('read-tree', target);
      await run('restore', '--worktree', '--source=' + target, '--', '.');
    }
    return id;
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
}

function releaseInfo(release) {
  const version = release.tag_name?.replace(/^v/, '');
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Unrecognized release version.');
  const current = VERSION.split('.').map(Number);
  const delta = version.split('.').map((v, i) => Number(v) - current[i]).find(n => n !== 0);
  if (!(delta > 0)) return { current: VERSION };
  const asset = release.assets?.find(a => a.name === ASSET);
  if (!asset || !/^sha256:[a-f0-9]{64}$/.test(asset.digest) || !Number.isSafeInteger(asset.id) ||
      !Number.isSafeInteger(asset.size) || asset.size < 1 || asset.size > 500_000_000) {
    throw Error(`Version ${version} has no verified update for this runtime.`);
  }
  return { current: VERSION, version, size: asset.size, digest: asset.digest, id: asset.id };
}

async function check() {
  const response = await fetch(RELEASES, { signal: AbortSignal.timeout(15000) });
  if (response.status === 404) return { current: VERSION, empty: true };
  if (!response.ok) throw Error(`GitHub returned ${response.status}`);
  return releaseInfo(await response.json());
}

async function download(info, file) {
  const response = await fetch(RELEASES.replace('/latest', '/assets/' + info.id), {
    headers: { Accept: 'application/octet-stream' }, signal: AbortSignal.timeout(600000)
  });
  if (!response.ok) throw Error(`Download failed (${response.status})`);
  const hash = createHash('sha256');
  let size = 0;
  await pipeline(response.body, async function* (chunks) {
    for await (const chunk of chunks) {
      size += chunk.length;
      if (size > info.size) throw Error('Unexpected package size.');
      hash.update(chunk);
      yield chunk;
    }
  }, require('node:fs').createWriteStream(file, { flags: 'wx' }));
  if (size !== info.size || 'sha256:' + hash.digest('hex') !== info.digest) throw Error('Package verification failed.');
}

// This child outlives Electron. Paths are passed as environment values, not code.
const swap = `
$ErrorActionPreference = 'Stop'
Wait-Process -Id $env:ZY_PID -ErrorAction SilentlyContinue
$target = Join-Path (Split-Path $env:ZY_NEXT) 'app.asar'
try {
  if ((Get-FileHash -LiteralPath $env:ZY_NEXT).Hash -ne $env:ZY_HASH) { throw 'Checksum mismatch' }
  [IO.File]::Replace($env:ZY_NEXT, $target, "$target.previous")
} catch {
  Add-Type -AssemblyName System.Windows.Forms
  [Windows.Forms.MessageBox]::Show($_.Exception.Message, 'Zodex update failed')
}
Start-Process -FilePath $env:ZY_EXE`;

function register({ ipcMain, dialog, app, BrowserWindow }) {
  let busy = false;
  const handle = (action, fn) => ipcMain.handle('zodex:' + action, async (event, ...args) => {
    const frame = event.senderFrame;
    if (!frame || frame !== event.sender.mainFrame || !frame.url.startsWith('app://-/')) throw Error('Invalid app window.');
    if (busy) throw Error('Another workspace operation is running.');
    busy = true;
    try { return await fn(BrowserWindow.fromWebContents(event.sender), ...args); }
    finally { busy = false; }
  });
  const confirm = async (win, message, detail, action) => (await dialog.showMessageBox(win, {
    type: 'question', message, detail, buttons: ['Cancel', action], defaultId: 0, cancelId: 0
  })).response === 1;
  for (const action of ['snapshot', 'restore']) handle(action, async (win, cwd, id) => {
    const root = await repository(cwd);
    const restore = action === 'restore';
    if (!await confirm(win, restore ? 'Restore checkpoint files?' : 'Save a local file checkpoint?', root + '\n\n' +
      (restore ? 'Overwrite checkpoint paths and keep later files. Current files will be backed up first. Your Git index stays unchanged.' :
        'Includes tracked and non-ignored untracked files in a local Git ref. Requires an initial commit.'), restore ? 'Restore' : 'Save')) return null;
    return snapshot(root, restore ? id : undefined);
  });
  handle('check', check);
  handle('update', async (win, version) => {
    if (process.platform !== 'win32' || !app.isPackaged) throw Error('Updates require packaged Windows Zodex.');
    const info = await check();
    if (!info.version || info.version !== version) throw Error('Release changed. Check again.');
    if (!await confirm(win, `Install Zodex ${version} from C00lkidReal/Zodex?`, 'Finish active work first. Zodex will download the app package, quit and restart.', 'Update and restart')) return false;
    const file = path.join(process.resourcesPath, 'zodex-' + randomUUID() + '.download');
    try {
      await download(info, file);
      const child = spawn(path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
        ['-NoProfile', '-NonInteractive', '-Command', swap], { detached: true, windowsHide: true, stdio: 'ignore',
          env: { ...process.env, ZY_PID: String(process.pid), ZY_EXE: process.execPath, ZY_NEXT: file, ZY_HASH: info.digest.slice(7) } });
      await require('node:events').once(child, 'spawn');
      child.unref();
      setImmediate(() => app.quit());
      return true;
    } catch (err) { await fs.rm(file, { force: true }); throw err; }
  });
}
module.exports = { register, snapshot, repository, releaseInfo, download };
