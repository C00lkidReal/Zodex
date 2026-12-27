import { agents, context, estimate, localDay, record } from './metrics.mjs';

const desktop = window.zodexDesktop;
const number = n => n.toLocaleString();
const usd = n => n == null ? 'Unpriced' : n.toLocaleString('en-US', { style:'currency', currency:'USD', maximumFractionDigits:5 });
const read = (key, fallback) => JSON.parse(localStorage.getItem('workspace.' + key) || 'null') ?? fallback;
const write = (key, value) => localStorage.setItem('workspace.' + key, JSON.stringify(value));
const ledger = () => read('usage', { threads:{}, days:{} });
let lastChat = "";
const routeChat = () => decodeURIComponent(location.pathname.match(/^\/local\/([^/]+)/)?.[1] || '');
function activeId() {
  const current = routeChat();
  if (current) lastChat = current;
  return current || (location.pathname.includes('/settings') ? lastChat : '');
}
const chat = () => manager?.getConversation(activeId());
let manager, unsubscribe, tab = 'Agents', busy = false, usageError = '';
const baselines = new Map();

function connect(next) {
  unsubscribe?.();
  manager = next;
  baselines.clear();
  for (const c of manager.getCachedConversations()) if (c.latestTokenUsageInfo) baselines.set(c.id, c.latestTokenUsageInfo);
  unsubscribe = manager.addNotificationCallback(['turn/started', 'thread/tokenUsage/updated'], ({ method, params }) => {
    const { threadId, tokenUsage } = params;
    const c = manager.getConversation(threadId);
    if (method === 'turn/started') {
      baselines.set(threadId, c?.latestTokenUsageInfo);
      return;
    }
    const day = localDay(), baseline = baselines.get(threadId);
    const model = c?.latestModel || c?.latestCollaborationMode?.settings?.model || 'Unknown model';
    const key = [c?.modelProvider, model].filter(Boolean).join(' / ');
    const save = () => {
      const data = ledger();
      record(data, threadId, tokenUsage, key, day, baseline);
      write('usage', data);
      if (panel.open && tab === 'Usage' && !body.querySelector('input:focus, form[data-dirty]')) showUsage();
    };
    (navigator.locks ? navigator.locks.request('zodex-usage', save) : Promise.resolve().then(save))
      .catch(err => { usageError = 'Could not save usage: ' + err.message; });
  });
}

function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function button(label, action, cls) {
  const b = node('button', label, cls);
  b.type = 'button';
  b.onclick = async () => {
    if (busy) return;
    busy = true; b.disabled = true; message.textContent = '';
    try { await action(); } catch (err) { message.textContent = err.message; }
    finally { busy = false; b.disabled = false; }
  };
  return b;
}
function block(title, details, ...actions) {
  const box = node('article'), text = node('div');
  text.append(node('strong', title), node('small', details));
  box.append(text, ...actions);
  return box;
}
const panel = node('dialog'), nav = node('nav'), body = node('section'), message = node('p');
panel.id = 'zx-workspace'; panel.setAttribute('aria-label', 'Workspace');
message.setAttribute('role', 'status');
const header = node('header');
header.append(node('h2', 'Workspace'), button('Close', () => panel.close()));
panel.append(header, nav, body, message);
const pages = { Agents: showAgents, Usage: showUsage, Checkpoints: showPoints, Updates: showUpdates };
for (const name of Object.keys(pages)) nav.append(button(name, () => openTab(name)));
function openTab(name) {
  tab = name;
  if (tab === 'Usage') selectedDay = localDay();
  for (const b of nav.children) b.setAttribute('aria-pressed', String(b.textContent === tab));
  pages[tab]();
  if (!panel.open) panel.showModal();
}
function visit(id) {
  panel.close(); history.pushState({}, '', '/local/' + encodeURIComponent(id));
  dispatchEvent(new PopStateEvent('popstate'));
}
function showAgents() {
  const rows = agents(manager);
  const items = rows.map(a => {
    const seconds = Math.max(0, Math.floor(a.elapsed / 1000));
    const time = Number.isFinite(seconds) ? `${Math.floor(seconds / 60)}m ${seconds % 60}s` : '';
    const parent = manager.getConversation(a.parent)?.title || a.parent.slice(0,8);
    const details = [a.running ? 'Running' : a.status, time, a.model, a.tokens != null && number(a.tokens) + ' tokens', 'From ' + parent].filter(Boolean).join(' · ');
    const item = block(a.name, details, button('Open', () => visit(a.id)));
    if (a.running) {
      item.className = 'running';
      item.append(button('Stop', async () => {
        await manager.interruptConversationSelf(a.id);
        message.textContent = 'Stop requested for ' + a.name;
      }));
    }
    return item;
  });
  const summary = `${rows.filter(a => a.running).length} running · ${rows.length} loaded`;
  body.replaceChildren(node('p', summary), ...(items.length ? items : [block('No agents yet', 'Subagents will appear here when a conversation starts one.')]));
}

let selectedDay = localDay();
function showUsage() {
  const { days } = ledger(), prices = read('prices', {});
  const dates = node('select'); dates.setAttribute('aria-label','Usage date');
  for (const d of [...new Set([localDay(), ...Object.keys(days)])].sort().reverse()) dates.add(new Option(d === localDay() ? 'Today · ' + d : d, d));
  dates.value = selectedDay;
  dates.onchange = () => { selectedDay = dates.value; showUsage(); };
  const rows = days[selectedDay] || [];
  const costs = rows.map(r => estimate(r, prices[r.model]));
  const tokens = rows.reduce((sum, r) => sum + r.input + r.output, 0);
  const priced = costs.reduce((a,b) => a + (b || 0), 0);
  const metrics = node('div', null, 'metrics');
  const ctx = context(chat()?.latestTokenUsageInfo);
  for (const [label, value] of [['Daily tokens', number(tokens)], ['Estimated cost', costs.includes(null) ? (costs.some(v => v != null) ? usd(priced) + ' partial' : 'Set rates') : usd(priced)], ['Context left', ctx ? number(ctx.remaining) : '—']]) {
    const box = node('div'); box.append(node('small', label), node('strong', value)); metrics.append(box);
  }
  body.replaceChildren(dates, metrics);
  if (ctx) body.append(node('p', `${number(ctx.used)} of ${number(ctx.capacity)} context tokens used in this chat (${ctx.percent}%).`));
  body.append(node('p', usageError || 'Local usage since tracking started, including subagents. Rates are USD per million tokens. Estimates use your current rates, not provider invoices.'));
  for (const [i, row] of rows.entries()) {
    const card = block(row.model, `${number(row.input)} input · ${number(row.cached)} cached · ${number(row.output)} output`, node('strong', usd(costs[i])));
    const form = node('form');
    form.oninput = () => { form.dataset.dirty = 'true'; };
    for (const key of ['input', 'cached', 'output']) {
      const label = node('label', key), input = node('input');
      input.name = key; input.type = 'number'; input.required = true; input.min = '0'; input.step = 'any';
      input.placeholder = 'USD'; input.value = prices[row.model]?.[key] ?? '';
      label.append(input); form.append(label);
    }
    form.append(node('button', 'Save rates'));
    form.onsubmit = e => {
      e.preventDefault();
      const rates = Object.fromEntries([...new FormData(form)].map(([k,v]) => [k, Number(v)]));
      write('prices', { ...read('prices', {}), [row.model]: rates }); showUsage();
    };
    body.append(card, form);
  }
}

const points = () => read('checkpoints', []);
function remember(point) { write('checkpoints', [point, ...points()]); }
function showPoints() {
  const c = chat();
  body.replaceChildren(node('p', 'Save a chat fork at the latest message. Optionally snapshot files at a Git project root. Restoring files keeps files added later.'));
  if (c) {
    const name = node('input'); name.placeholder = 'Checkpoint name'; name.maxLength = 80;
    const files = node('input'); files.type = 'checkbox'; files.disabled = !c.cwd;
    const label = node('label','Include project files '); label.append(files);
    const create = button('Save checkpoint', async () => {
      if (c.id !== activeId() || chat()?.turns?.at(-1)?.status === 'inProgress') throw Error('Wait for this chat to finish and reopen Checkpoints.');
      const git = files.checked ? await desktop.snapshot(c.cwd) : null;
      if (files.checked && !git) return;
      const point = { name: name.value.trim() || c.title || 'Checkpoint', date: Date.now(), cwd:c.cwd, git };
      try {
        point.fork = await manager.forkConversationFromLatest({ sourceConversationId:c.id, cwd:c.cwd, workspaceRoots:c.cwd ? [c.cwd] : [], collaborationMode:c.latestCollaborationMode });
        if (!point.fork) throw Error('Could not fork the chat.');
      } finally { if (git || point.fork) { remember(point); showPoints(); } }
    }, 'primary');
    const controls = node('div', null, 'controls'); controls.append(name,label,create); body.append(controls);
  } else body.append(node('p', 'Open a local chat to save a checkpoint.'));
  for (const p of points()) {
    const item = block(p.name, new Date(p.date).toLocaleString() + ' · ' + (p.cwd || 'Chat only'));
    if (p.fork) item.append(button('Resume copy', async () => {
      const id = await manager.forkConversationFromLatest({ sourceConversationId:p.fork, cwd:p.cwd,
        workspaceRoots:p.cwd ? [p.cwd] : [], addForkedSyntheticItem:false });
      if (!id) throw Error('Could not resume this checkpoint.');
      visit(id);
    }));
    if (p.git) item.append(button('Restore files', async () => {
      if (manager?.getCachedConversations().some(t => t.cwd === p.cwd && t.turns?.at(-1)?.status === 'inProgress')) throw Error('Finish active tasks in this project first.');
      const git = await desktop.restore(p.cwd, p.git);
      if (git) {
        remember({ name:'Before restoring ' + p.name, cwd:p.cwd, git, date:Date.now() });
        showPoints(); message.textContent = 'Files restored. A backup was added to Checkpoints.';
      }
    }));
    body.append(item);
  }
}
function showUpdates() {
  const check = button('Check for updates', async () => {
    message.textContent = 'Checking GitHub…';
    const info = await desktop.check();
    if (!info.version) { message.textContent = info.empty ? 'No releases published yet.' : 'You’re up to date.'; return; }
    message.textContent = '';
    body.replaceChildren(block('Zodex ' + info.version, `${(info.size / 1048576).toFixed(1)} MB · App package only`, button('Update and restart', async () => {
      if (manager?.getCachedConversations().some(c => c.turns?.at(-1)?.status === 'inProgress')) throw Error('Wait for running tasks to finish.');
      message.textContent = 'Waiting for confirmation, download and verification…';
      message.textContent = await desktop.update(info.version) ? 'Restarting…' : 'Canceled.';
    }, 'primary')));
  });
  body.replaceChildren(block('Zodex 2.2.0', 'Stable releases · C00lkidReal/Zodex', check), node('p', 'Downloads only the app package. Verifies its SHA-256 before restarting and keeps the previous package as app.asar.previous.'));
}

window.zodexOpenWorkspace = name => {
  if (!busy && Object.hasOwn(pages,name)) {
    message.textContent = '';
    openTab(name);
  }
};
const meter = button('', () => openTab('Usage'));
meter.id = 'zx-meter';
function tick() {
  if (document.hidden) return;
  if (window.zyloLocalManager && manager !== window.zyloLocalManager) connect(window.zyloLocalManager);
  const trigger = Array.from(document.querySelectorAll('button[data-codex-intelligence-trigger]')).find(b => b.getClientRects().length);
  if (trigger && trigger.nextElementSibling !== meter) trigger.after(meter);
  if (!trigger) meter.remove();
  const info = context(chat()?.latestTokenUsageInfo);
  const text = info ? `${info.percent}%` : '—';
  const title = info ? `${number(info.remaining)} tokens left · ${number(info.used)} / ${number(info.capacity)} used` : 'Context not reported yet · Open Usage';
  if (meter.title !== title) {
    meter.textContent = text;
    meter.style.setProperty('--fill', (info?.percent || 0) + '%');
    meter.dataset.level = info?.percent >= 90 ? 'high' : info?.percent >= 75 ? 'medium' : 'low';
    meter.title = title;
    meter.setAttribute('aria-label', title);
  }
  if (panel.open && !busy && tab === 'Agents' && !body.contains(document.activeElement)) showAgents();
}
if (window === window.top && !document.documentElement.matches('.compact-window')) {
  document.body.append(panel); tick(); setInterval(tick, 1000);
}
