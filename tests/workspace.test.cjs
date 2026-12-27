const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { snapshot, repository, releaseInfo, download } = require('../app/.vite/build/workspace.cjs');
const metrics = import('../app/webview/assets/metrics.mjs');

function temp(t) {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'zodex-test-'));
  t.after(() => fs.rmSync(dir, { recursive:true, force:true }));
  return dir;
}

test('token accounting handles prior history, duplicates, midnight, cache discounts and compaction', async () => {
  const { record, context, estimate } = await metrics;
  const data = { threads:{}, days:{} };
  const usage = (inputTokens, cachedInputTokens, outputTokens) => ({ inputTokens, cachedInputTokens, outputTokens });
  const info = { total:usage(15000, 5000, 4000), last:usage(3000, 2000, 400) };
  record(data, 'thread', info, 'model', '2026-01-01');
  record(data, 'thread', info, 'model', '2026-01-01');
  const row = data.days['2026-01-01'][0];
  assert.deepEqual(row, { model:'model', input:3000, cached:2000, output:400 });
  assert.equal(estimate(row), null);
  assert.equal(estimate(row, { input:2, cached:1, output:10 }), 0.008);
  record(data, 'thread', { total:usage(15050,5010,4010) }, 'model', '2026-01-02');
  record(data, 'thread', { total:usage(10,0,2), last:usage(10,0,2) }, 'model', '2026-01-02');
  assert.deepEqual(data.days['2026-01-02'][0], { model:'model', input:60, cached:10, output:12 });
  assert.equal(context(info), null);
  assert.equal(context({ last:{ totalTokens:300 }, modelContextWindow:1000 }).remaining, 700);
  assert.equal(context({ last:{ totalTokens:1200 }, modelContextWindow:1000 }).remaining, 0);
});

test('agent list merges thread cache and live conversations, excluding parent chats', async () => {
  const { agents } = await metrics;
  const source = { subAgent:{ thread_spawn:{ parent_thread_id:'root', agent_nickname:'Scout' } } };
  const manager = { threadStore:{ threadsById:new Map([['child', { id:'child', source }]]) },
    getCachedConversations: () => [{ id:'root' }, { id:'child', turns:[{ status:'inProgress', turnStartedAtMs:1000 }] }] };
  const rows = agents(manager, 9500);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].elapsed, 8500);
  assert.equal(rows[0].name, 'Scout');
  assert.equal(rows[0].running, true);
});

test('file restore includes untracked paths, preserves staging and later files, and can be undone', async t => {
  const root = temp(t);
  const git = (...args) => execFileSync('git', args, {cwd:root,encoding:'utf8'}).trim();
  const write = (name, text) => fs.writeFileSync(path.join(root, name), text);
  const read = name => fs.readFileSync(path.join(root, name), 'utf8');
  git('init','-q'); write('file','initial'); write('.gitignore','ignored\n'); git('add','.');
  git('-c','user.name=Fixture','-c','user.email=test@example.invalid','commit','-qm','initial');
  write('file','staged'); git('add','file'); write('file','checkpoint'); write('new','included'); write('ignored','private');
  const id = await snapshot(await repository(root));
  write('file','later'); write('new','changed'); write('extra','keep'); write('ignored','changed');
  const backup = await snapshot(root, id);
  assert.equal(read('file'),'checkpoint'); assert.equal(read('new'),'included');
  assert.equal(read('extra'),'keep'); assert.equal(read('ignored'),'changed');
  assert.equal(git('show',':file'),'staged');
  await snapshot(root,backup);
  assert.equal(read('file'),'later'); assert.equal(read('new'),'changed');
});

test('update manager requires a newer matching package and checks the downloaded bytes', async t => {
  const payload = Buffer.from('demo payload');
  const asset = { name:'Zodex-26.616.81150-app.asar', size:payload.length, id:123,
    digest:'sha256:' + createHash('sha256').update(payload).digest('hex') };
  assert.equal(releaseInfo({tag_name:'v2.1.99'}).version, undefined);
  assert.throws(() => releaseInfo({tag_name:'v2.10.0', assets:[]}), /verified/);
  const info = releaseInfo({tag_name:'v2.10.0', assets:[asset]});
  const dir = temp(t);
  t.mock.method(global, 'fetch', async () => new Response(payload));
  await download(info, path.join(dir,'ok'));
  assert.deepEqual(fs.readFileSync(path.join(dir,'ok')), payload);
  await assert.rejects(download({...info, digest:'sha256:'+'0'.repeat(64)},path.join(dir,'bad')), /verification/);
});
