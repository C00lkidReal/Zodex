// Zodex settings integration for Codex desktop (English UI).
// - Account chip (name + plan) under "Settings" in the main sidebar.
// - "Zodex" tab pinned at the bottom of the Settings sidebar.
// - Native-looking settings page; any endpoint, key, account, plan, models.
(function () {
  const API = 'http://127.0.0.1:47801';
  const DEFAULTS = {
    baseUrl: '',
    apiKey: '',
    model: '',
    models: '',
    userAgent: '',
    account: 'user',
    plan: 'plus',
    discordRpc: 'off',
    discordClientId: '',
    discordDetails: '',
    discordState: ''
  };
  let cfg = { ...DEFAULTS };
  let profile = { email: 'user', planType: 'plus' };
  let active = false;

  const PLAN_LABEL = {
    plus: 'Plus', pro: 'Pro', prolite: 'Pro Lite', go: 'Go', free: 'Free',
    team: 'Team', business: 'Business', enterprise: 'Enterprise', edu: 'Edu'
  };
  function prettyModel(id) {
    return String(id || "").split("-").map((p, i) => i === 0 && /^gpt$/i.test(p) ? "GPT" : (p ? p.charAt(0).toUpperCase() + p.slice(1) : p)).join("-");
  }
  function modelList() {
    const ids = String(cfg.models || "").split(",").map(s => s.trim()).filter(Boolean);
    if (!ids.length && cfg.model) ids.push(cfg.model);
    return ids;
  }

  const CSS = `
  .zylo-hidden { display: none !important; }
  #zylo-account {
    display: flex; align-items: center; gap: 10px;
    margin: 0 8px 4px; padding: 8px 10px; border-radius: 10px;
    min-width: 0; cursor: default; user-select: none;
  }
  #zylo-account:hover { background: rgba(255,255,255,.06); }
  #zylo-avatar {
    width: 32px; height: 32px; border-radius: 50%; flex: 0 0 auto;
    display: flex; align-items: center; justify-content: center;
    background: #63636d; color: #fff; font-size: 12px; font-weight: 700; letter-spacing: .2px;
  }
  #zylo-account-text { display: flex; flex-direction: column; min-width: 0; flex: 1 1 auto; }
  #zylo-account-name {
    font-size: 14px; font-weight: 600; line-height: 1.2; color: var(--vscode-foreground, #ececf2);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  #zylo-account-plan { font-size: 12.5px; line-height: 1.25; margin-top: 1px; color: #4895FF; font-weight: 500; }
  .zy-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .zy-label { font-size: 13px; font-weight: 500; color: var(--vscode-descriptionForeground, rgba(255,255,255,.65)); }
  .zy-input {
    width: 100%; height: 34px; padding: 0 10px; border-radius: 8px; box-sizing: border-box;
    border: 1px solid rgba(255,255,255,.13); background: rgba(255,255,255,.04);
    color: var(--vscode-foreground, #ececf2); font-size: 13px; outline: none; font-family: inherit;
  }
  .zy-input:focus { border-color: #4895FF; box-shadow: 0 0 0 2px rgba(72,149,255,.25); }
  .zy-input::placeholder { color: rgba(255,255,255,.32); }
  .zy-select option { background: #1f1f23; color: #f3f3fa; }
  .zy-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  @media (max-width: 560px) { .zy-row { grid-template-columns: 1fr; } }
  .zy-keyrow { display: flex; gap: 8px; align-items: center; }
  .zy-keyrow .zy-input { flex: 1 1 auto; }
  .zy-btn {
    height: 34px; padding: 0 14px; border-radius: 8px; font-size: 13px; font-weight: 500; cursor: pointer;
    border: 1px solid rgba(255,255,255,.14); color: var(--vscode-foreground, #ececf2);
    background: transparent; font-family: inherit;
  }
  .zy-btn:hover { background: rgba(255,255,255,.07); }
  .zy-btn.zy-primary { background: #ececf2; border-color: #ececf2; color: #17171a; }
  .zy-btn.zy-primary:hover { background: #ffffff; }
  .zy-actions { display: flex; gap: 8px; align-items: center; padding-top: 2px; }
  .zy-status { font-size: 12.5px; min-height: 17px; color: var(--vscode-descriptionForeground, rgba(255,255,255,.55)); }
  .zy-status.ok { color: #3ecf8e; }
  .zy-status.err { color: #ff6b7a; }
  @media (prefers-color-scheme: light) {
    #zylo-account:hover { background: rgba(0,0,0,.05); }
    #zylo-account-name { color: #1b1b1f; }
    .zy-label { color: rgba(0,0,0,.6); }
    .zy-input { background: rgba(0,0,0,.03); border-color: rgba(0,0,0,.15); color: #1b1b1f; }
    .zy-input::placeholder { color: rgba(0,0,0,.35); }
    .zy-select option { background: #ffffff; color: #1b1b1f; }
    .zy-btn { border-color: rgba(0,0,0,.15); color: #1b1b1f; }
    .zy-btn:hover { background: rgba(0,0,0,.05); }
    .zy-btn.zy-primary { background: #1b1b1f; border-color: #1b1b1f; color: #ffffff; }
    .zy-btn.zy-primary:hover { background: #000000; }
    .zy-status { color: rgba(0,0,0,.55); }
  }
  `;

  function ensureStyle() {
    if (document.getElementById('zylo-global-style')) return;
    const st = document.createElement('style');
    st.id = 'zylo-global-style';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function el(tag, attrs = {}, children = []) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'style') n.style.cssText = v;
      else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
      else if (k === 'text') n.textContent = v;
      else if (k === 'html') n.innerHTML = v;
      else if (v !== undefined && v !== null) n.setAttribute(k, v);
    }
    for (const c of children) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    return n;
  }

  function planLabel(p) { return PLAN_LABEL[p] || (p ? p[0].toUpperCase() + p.slice(1) : 'Plus'); }
  function modelLabel(m) { return prettyModel(m); }
  function initials(name) {
    const clean = String(name || '').replace(/[^A-Za-z0-9]+/g, '');
    return (clean.slice(0, 2) || 'ZY').toUpperCase();
  }

  // ---------- profile / config IO ----------
  async function loadProfile() {
    try {
      const r = await fetch(API + '/profile');
      if (r.ok) {
        const j = await r.json();
        if (j && j.email) profile.email = j.email;
        if (j && j.planType) profile.planType = j.planType;
      }
    } catch {}
    renderAccountChip();
  }
  async function loadConfig() {
    try {
      const r = await fetch(API + '/config');
      if (r.ok) {
        const j = await r.json();
        cfg = { ...DEFAULTS, ...j };
      }
    } catch {}
    fillForm();
    if (cfg.discordRpc === 'on' && !cfg.discordClientId) {
      setStatus('Discord RPC needs an Application ID from discord.com/developers.', 'err');
    }
  }
  async function saveConfig(restart, silent) {
    const s = readForm();
    cfg = s;
    try {
      if (!silent) setStatus('Saving…');
      const r = await fetch(API + '/config', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(s) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      profile.email = s.account; profile.planType = s.plan;
      renderAccountChip();
      if (s.discordRpc === 'on' && !s.discordClientId) {
        setStatus('Discord RPC needs an Application ID from discord.com/developers.', 'err');
        return;
      }
      if (restart) {
        setStatus('Saved. Restarting Codex…', 'ok');
        await fetch(API + '/restart', { method: 'POST' }).catch(() => {});
      } else if (!silent) {
        setStatus('Saved. Reopen Codex to apply.', 'ok');
      } else {
        setStatus('Saved automatically.', 'ok');
      }
    } catch (e) {
      if (!silent) setStatus('Save failed: ' + (e && e.message ? e.message : e), 'err');
    }
  }

  // ---------- main sidebar account chip ----------
  function renderAccountChip() {
    const chip = document.getElementById('zylo-account');
    if (!chip) return;
    const av = chip.querySelector('#zylo-avatar');
    const nm = chip.querySelector('#zylo-account-name');
    const pl = chip.querySelector('#zylo-account-plan');
    if (av) av.textContent = initials(profile.email);
    if (nm) { nm.textContent = profile.email; nm.title = profile.email; }
    if (pl) pl.textContent = planLabel(profile.planType);
  }
  function buildAccountChip() {
    return el('div', { id: 'zylo-account', title: 'Account' }, [
      el('div', { id: 'zylo-avatar', text: initials(profile.email) }),
      el('div', { id: 'zylo-account-text' }, [
        el('div', { id: 'zylo-account-name', text: profile.email }),
        el('div', { id: 'zylo-account-plan', text: planLabel(profile.planType) }),
      ]),
    ]);
  }

  function findMainFooter() {
    const btns = [...document.querySelectorAll('button')].filter(b => /^(Settings|Настройки)$/.test(b.textContent.trim()));
    for (const b of btns) {
      const footer = b.closest('div.mt-auto');
      if (footer && footer.parentElement) return footer;
    }
    return null;
  }
  function ensureAccountChip() {
    const footer = findMainFooter();
    const existing = document.getElementById('zylo-account');
    if (!footer) return;
    if (existing && existing.previousElementSibling === footer && existing.parentElement === footer.parentElement) return;
    if (existing) existing.remove();
    footer.parentElement.insertBefore(buildAccountChip(), footer.nextSibling);
    renderAccountChip();
  }

  // ---------- settings navigation ----------
  function findNavParts() {
    const nav = [...document.querySelectorAll('nav')].find(n => /Archive chats|Архив чатов|Back to app|Вернуться в приложение/.test(n.textContent || ''));
    if (!nav) return null;
    let column = null, scroll = null;
    for (const child of nav.children) {
      const found = [...child.querySelectorAll('div')].find(d => d.className && String(d.className).includes('overflow-y-auto'));
      if (found) { scroll = found; column = found.parentElement; break; }
    }
    if (!scroll || !column) return null;
    return { nav, scroll, column };
  }

  const NAV_BTN_CLASS = 'focus-visible:outline-token-border relative h-token-nav-row px-row-x py-row-y cursor-interaction shrink-0 items-center overflow-hidden rounded-lg text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 gap-2 flex w-full hover:bg-token-list-hover-background font-normal';
  const NAV_INNER_CLASS = 'flex min-w-0 items-center text-base gap-2 flex-1 text-token-foreground';

  function buildNavFooter() {
    const btn = el('button', { id: 'zylo-nav-btn', type: 'button', class: NAV_BTN_CLASS, 'aria-label': 'Zodex' }, [
      el('div', { class: NAV_INNER_CLASS }, [
        el('span', { class: 'zylo-ico', html: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="icon-sm inline-block align-middle"><path d="M12.5 3.5a4.5 4.5 0 0 0-4.29 5.86L3.5 14.07V16.5h2.43l4.71-4.71A4.5 4.5 0 1 0 12.5 3.5Zm0 1.8a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4Z" fill="currentColor"/></svg>' }),
        el('span', { class: 'truncate', text: 'Zodex' }),
      ]),
    ]);
    btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); activate(); });
    return el('div', { id: 'zylo-nav-footer', class: 'px-row-x pb-2 pt-1 shrink-0' }, [btn]);
  }

  function ensureSettingsNav() {
    const parts = findNavParts();
    if (!parts) return;
    if (parts.column.querySelector('#zylo-nav-footer')) return;
    parts.column.appendChild(buildNavFooter());
    if (active && !document.getElementById('zylo-settings-pane')) activate();
  }

  function setStatus(msg, cls) {
    const st = document.getElementById('zylo-status');
    if (!st) return;
    st.textContent = msg || '';
    st.className = 'zy-status' + (cls ? ' ' + cls : '');
  }

  function field(label, control) {
    return el('div', { class: 'zy-field' }, [el('label', { class: 'zy-label', text: label }), control]);
  }
  function section(title, desc, content) {
    return el('section', { class: 'flex flex-col gap-4' }, [
      el('div', { class: 'flex min-w-0 flex-col gap-1' }, [
        el('div', { class: 'text-base font-medium text-token-text-primary', text: title }),
        el('div', { class: 'text-base font-normal text-token-text-tertiary', text: desc }),
      ]),
      content,
    ]);
  }

  let inAccount, inPlan, inBase, inKey, inModel, inModels, inUA, inRpc, inClient, inDetails, inState;
  function fillForm() {
    if (!inAccount) return;
    inAccount.value = cfg.account || DEFAULTS.account;
    inPlan.value = cfg.plan || DEFAULTS.plan;
    inBase.value = cfg.baseUrl || DEFAULTS.baseUrl;
    inKey.value = cfg.apiKey || '';
    inModel.value = cfg.model || '';
    inModels.value = cfg.models || '';
    inUA.value = cfg.userAgent || DEFAULTS.userAgent;
    inRpc.value = cfg.discordRpc === 'on' ? 'on' : 'off';
    inClient.value = cfg.discordClientId || '';
    inDetails.value = cfg.discordDetails || '';
    inState.value = cfg.discordState || '';
  }
  function readForm() {
    const model = (inModel.value || '').trim();
    const models = (inModels.value || '').trim();
    return {
      account: (inAccount.value || '').trim() || DEFAULTS.account,
      plan: (inPlan.value || '').trim() || DEFAULTS.plan,
      baseUrl: (inBase.value || '').trim() || DEFAULTS.baseUrl,
      apiKey: (inKey.value || '').trim(),
      model,
      models: models || model,
      userAgent: (inUA.value || '').trim() || DEFAULTS.userAgent,
      discordRpc: inRpc.value === 'on' ? 'on' : 'off',
      discordClientId: (inClient.value || '').trim(),
      discordDetails: (inDetails.value || '').trim(),
      discordState: (inState.value || '').trim(),
    };
  }

  function buildSettingsPane() {
    const pane = el('div', { id: 'zylo-settings-pane', class: 'scrollbar-stable flex-1 overflow-y-auto p-panel' });
    const wrap = el('div', { class: 'mx-auto flex w-full flex-col max-w-2xl' });

    const header = el('div', { class: 'flex items-center justify-between gap-3 pb-panel' }, [
      el('div', { class: 'flex min-w-0 flex-1 flex-col gap-1.5 pb-panel' }, [
        el('div', { class: 'electron:heading-lg heading-base truncate', text: 'Zodex' }),
        el('div', { class: 'text-sm font-normal text-token-text-tertiary', text: 'Configure the API endpoint, key, and default model.' }),
      ]),
    ]);

    inAccount = el('input', { class: 'zy-input', type: 'text', placeholder: 'user', spellcheck: 'false' });
    inPlan = el('input', { class: 'zy-input', type: 'text', placeholder: 'plus', spellcheck: 'false', list: 'zy-plan-list' });
    const planList = el('datalist', { id: 'zy-plan-list' });
    for (const p of ['free', 'plus', 'pro', 'prolite', 'go', 'team', 'business', 'enterprise', 'edu']) planList.appendChild(el('option', { value: p }));
    wrap.appendChild(planList);
    inBase = el('input', { class: 'zy-input', type: 'text', placeholder: 'https://your-endpoint.example/v1', spellcheck: 'false' });
    inKey = el('input', { class: 'zy-input', type: 'password', placeholder: 'sk-...', spellcheck: 'false', autocomplete: 'off' });
    inModel = el('input', { class: 'zy-input', type: 'text', placeholder: 'gpt-6.3-astra', spellcheck: 'false' });
    inModels = el('input', { class: 'zy-input', type: 'text', placeholder: 'gpt-6.3-astra, gpt-6.2-astra, gpt-6-sol', spellcheck: 'false' });
    inUA = el('input', { class: 'zy-input', type: 'text', placeholder: 'dsh/0.1.5', spellcheck: 'false' });

    inRpc = el('select', { class: 'zy-input zy-select' }, [
      el('option', { value: 'off', text: 'Off' }),
      el('option', { value: 'on', text: 'On' }),
    ]);
    inClient = el('input', { class: 'zy-input', type: 'text', placeholder: 'Discord application Client ID', spellcheck: 'false' });
    inDetails = el('input', { class: 'zy-input', type: 'text', placeholder: 'Zodex', spellcheck: 'false' });
    inState = el('input', { class: 'zy-input', type: 'text', placeholder: 'Using: GPT-6.3-Astra', spellcheck: 'false' });

    for (const c of [inAccount, inPlan, inBase, inKey, inModel, inModels, inUA, inRpc, inClient, inDetails, inState]) {
      c.addEventListener('change', () => saveConfig(false, true));
    }

    const showKey = el('button', {
      class: 'zy-btn', type: 'button', text: 'Show',
      onclick: () => {
        inKey.type = inKey.type === 'password' ? 'text' : 'password';
        showKey.textContent = inKey.type === 'password' ? 'Show' : 'Hide';
      }
    });

    const saveBtn = el('button', { class: 'zy-btn zy-primary', type: 'button', text: 'Save', onclick: () => saveConfig(false, false) });

    wrap.appendChild(header);
    wrap.appendChild(el('div', { class: 'flex flex-col gap-[var(--padding-panel)]' }, [
      section('Connection', 'OpenAI-compatible endpoint used by Codex.',
        el('div', { class: 'flex flex-col gap-3' }, [
          field('Base URL', inBase),
          field('API key', el('div', { class: 'zy-keyrow' }, [inKey, showKey])),
        ])),
      section('Account', 'Shown in the sidebar. Does not contact OpenAI.',
        el('div', { class: 'zy-row' }, [field('Account', inAccount), field('Plan', inPlan)])),
      section('Model', 'The model list exposed in the composer picker.',
        el('div', { class: 'flex flex-col gap-3' }, [
          field('Default model', inModel),
          field('Models in picker (comma separated)', inModels),
          field('User-Agent', inUA),
        ])),
      section('Discord Rich Presence', 'Name the Discord application Zodex and upload the logo there, then paste its Application ID here.',
        el('div', { class: 'flex flex-col gap-3' }, [
          el('div', { class: 'zy-row' }, [field('Status', inRpc), field('Client ID', inClient)]),
          el('div', { class: 'zy-row' }, [field('Details', inDetails), field('State', inState)]),
        ])),
      el('div', { class: 'flex flex-col gap-2 pt-1' }, [
        el('div', { class: 'zy-actions' }, [saveBtn]),
        el('div', { id: 'zylo-status', class: 'zy-status' }),
      ]),
    ]));
    pane.appendChild(wrap);
    fillForm();
    return pane;
  }

  function activate() {
    const main = document.querySelector('div.main-surface');
    if (!main) return;
    active = true;
    const btn = document.getElementById('zylo-nav-btn');
    if (btn) btn.classList.add('bg-token-list-hover-background');
    let pane = document.getElementById('zylo-settings-pane');
    if (!pane) {
      for (const child of [...main.children]) {
        if (child.id !== 'zylo-settings-pane' && child.className && String(child.className).includes('scrollbar-stable')) {
          child.classList.add('zylo-hidden');
        }
      }
      pane = buildSettingsPane();
      main.appendChild(pane);
    }
    loadConfig();
  }
  function deactivate() {
    active = false;
    const btn = document.getElementById('zylo-nav-btn');
    if (btn) btn.classList.remove('bg-token-list-hover-background');
    const pane = document.getElementById('zylo-settings-pane');
    if (pane) pane.remove();
    document.querySelectorAll('.zylo-hidden').forEach(e => e.classList.remove('zylo-hidden'));
  }

  document.addEventListener('click', (e) => {
    if (!active) return;
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest('#zylo-settings-pane') || t.closest('#zylo-nav-btn')) return;
    const parts = findNavParts();
    if (t.closest('nav') || (parts && parts.scroll.contains(t))) deactivate();
  }, true);

  // ---------- keep injected nodes alive across React renders ----------
  let scheduled = false;
  function ensureAll() {
    scheduled = false;
    ensureStyle();
    if (active && !document.getElementById('zylo-settings-pane')) active = false;
    ensureAccountChip();
    ensureSettingsNav();
    if (active) {
      const main = document.querySelector('div.main-surface');
      if (main && !document.getElementById('zylo-settings-pane')) activate();
    }
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(ensureAll, 120);
  }
  function start() {
    ensureStyle();
    ensureAll();
    loadProfile();
    const mo = new MutationObserver(schedule);
    mo.observe(document.documentElement, { childList: true, subtree: true });
    setInterval(ensureAll, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

/* Zylo: /rpc slash commands in the composer */
(() => {
  const API = 'http://127.0.0.1:47801';
  if (window.__zyRpcCmd) return;
  window.__zyRpcCmd = true;

  function pretty(id) {
    return String(id || '').split('-').map((p, i) => i === 0 && /^gpt$/i.test(p) ? 'GPT' : (p ? p.charAt(0).toUpperCase() + p.slice(1) : p)).join('-');
  }

  function toast(text, bad) {
    let t = document.getElementById('zy-rpc-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'zy-rpc-toast';
      t.style.cssText = 'position:fixed;left:50%;bottom:104px;transform:translateX(-50%);z-index:2147483647;padding:8px 14px;border-radius:10px;font:500 13px ui-sans-serif,system-ui,sans-serif;background:rgba(24,24,27,.96);color:#e9e9ea;box-shadow:0 8px 30px rgba(0,0,0,.35);opacity:0;transition:opacity .15s;pointer-events:none;border:1px solid rgba(255,255,255,.08);max-width:70vw;text-align:center';
      document.body.appendChild(t);
    }
    t.textContent = text;
    t.style.color = bad ? '#ff9a9a' : '#e9e9ea';
    t.style.opacity = '1';
    clearTimeout(t.__zyTid);
    t.__zyTid = setTimeout(() => { t.style.opacity = '0'; }, 2400);
  }

  async function getCfg() {
    const r = await fetch(API + '/config');
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  }
  async function save(patch) {
    const cfg = await getCfg();
    Object.assign(cfg, patch);
    const r = await fetch(API + '/config', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(cfg)
    });
    if (!r.ok) throw new Error('http ' + r.status);
    return cfg;
  }

  function editorText(el) {
    if (!el) return '';
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return el.value || '';
    return el.innerText || el.textContent || '';
  }

  function setNativeValue(el, v) {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) desc.set.call(el, v); else el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function clearEditor(el) {
    if (!el) return;
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') { setNativeValue(el, ''); return; }
    try {
      el.focus();
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
      document.execCommand('delete', false);
    } catch (e) {}
    if (editorText(el).trim()) {
      el.textContent = '';
      try { el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' })); } catch (e) {}
    }
  }

  const HELP = '/rpc on | off | id <app id> | model <id> | details <text> | status';

  async function run(args) {
    const sub = (args[0] || 'status').toLowerCase();
    if (sub === 'on') {
      await save({ discordRpc: 'on' });
      toast('Discord RPC: on');
      return;
    }
    if (sub === 'off') {
      await save({ discordRpc: 'off' });
      toast('Discord RPC: off');
      return;
    }
    if (sub === 'id') {
      const id = (args[1] || '').trim();
      if (!/^\d{15,25}$/.test(id)) { toast('/rpc id <application id>', true); return; }
      await save({ discordClientId: id, discordRpc: 'on' });
      toast('Discord app set: ' + id);
      return;
    }
    if (sub === 'model') {
      const m = (args[1] || '').trim();
      if (!m) { toast('/rpc model <model id>', true); return; }
      await save({ model: m, models: m });
      toast('Model: ' + pretty(m));
      return;
    }
    if (sub === 'details') {
      const t = args.slice(1).join(' ').trim();
      await save({ discordDetails: t });
      toast(t ? 'Details: ' + t : 'Details cleared');
      return;
    }
    if (sub === 'status') {
      const cfg = await getCfg();
      let st = { ready: false, connecting: false };
      try { st = await (await fetch(API + '/discord')).json(); } catch (e) {}
      const state = 'RPC ' + (cfg.discordRpc === 'on' ? 'on' : 'off')
        + ' · ' + (st.ready ? 'connected' : (st.connecting ? 'connecting' : 'idle'))
        + ' · id ' + (cfg.discordClientId ? cfg.discordClientId.slice(0, 6) + '…' : 'none')
        + ' · ' + pretty(cfg.model);
      toast(state, !st.ready);
      return;
    }
    toast(HELP, true);
  }

  window.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' || ev.shiftKey || ev.isComposing) return;
    const el = ev.target;
    if (!el) return;
    const editable = el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' || el.isContentEditable;
    if (!editable) return;
    const txt = editorText(el).trim();
    if (!/^\/rpc(\s|$)/i.test(txt)) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    const args = txt.replace(/^\/rpc\s*/i, '').split(/\s+/).filter(Boolean);
    clearEditor(el);
    run(args).catch(() => toast('Zodex server not reachable', true));
  }, true);
})();

/* Zylo: smooth fade-in for message content */
(() => {
  if (window.__zyFade) return;
  window.__zyFade = true;
  const css = '@keyframes zyFadeUp{from{opacity:0;transform:translateY(6px);filter:blur(3px)}to{opacity:1;transform:none;filter:none}}'
    + '.zy-fade-in{animation:zyFadeUp .55s cubic-bezier(.22,.68,.24,1) both}'
    + '@media (prefers-reduced-motion: reduce){.zy-fade-in{animation:none}}';
  const st = document.createElement('style');
  st.id = 'zy-fade-style';
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  const marked = new WeakSet();
  function scan() {
    const els = document.querySelectorAll('[class*="_markdownContent_"]');
    for (const el of els) {
      if (marked.has(el)) continue;
      if (!(el.innerText || '').trim()) continue;
      marked.add(el);
      el.classList.add('zy-fade-in');
    }
  }
  // don't animate history loaded with the app
  function prime() {
    document.querySelectorAll('[class*="_markdownContent_"]').forEach(el => marked.add(el));
  }
  const start = () => {
    prime();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    setInterval(scan, 300);
  };
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
