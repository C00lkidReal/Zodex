(() => {
  const API = 'http://127.0.0.1:47831';
  const PRETTY = {
    'gpt-6.3-astra': 'GPT-6.3 Astra',
    'gpt-6.2-astra': 'GPT-6.2 Astra',
    'gpt-6-astra': 'GPT-6 Astra',
    'gpt-6.2-sol': 'GPT-6.2 Sol',
    'gpt-6.1-sol': 'GPT-6.1 Sol',
    'gpt-6-sol': 'GPT-6 Sol'
  };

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

  const MODEL_HELP = '/model [model-id]';
  const CONNECT_HELP = '/connect <base-url> [api-key] [provider-name] [wire_api=chat|responses] | /connect status';

  function providerLabel(cfg) {
    return cfg.provider?.name || 'Xingchi API';
  }
  function modelDisplay(cfg) {
    const id = cfg && cfg.model;
    return providerLabel(cfg) + ' / ' + (PRETTY[id] || id);
  }
  async function handleConnect(args) {
    const raw = args.join(' ').trim();
    if (!raw) return window.zyPicker(true);
    if (raw.toLowerCase() === 'status') {
      const cfg = await getCfg();
      toast(modelDisplay(cfg) + ' (' + cfg.baseUrl + ')');
      return;
    }
    const tokens = raw.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
    const unquote = (v) => String(v || '').replace(/^"|"$/g, '');
    let baseUrl = unquote(tokens[0] || '');
    let apiKey = '';
    let name = '';
    let wireApi = '';
    for (let i = 1; i < tokens.length; i++) {
      const value = unquote(tokens[i]);
      if (/^wire_api=/i.test(value)) {
        wireApi = value.split('=').slice(1).join('=').trim().toLowerCase();
        continue;
      }
      if (i===1) apiKey = value === '-' ? '' : value.replace(/^Bearer\s+/i, '');
      else name = name ? name + ' ' + value : value;
    }
    if (!/^https?:\/\//i.test(baseUrl)) {
      toast(CONNECT_HELP, true);
      return;
    }
    toast('Detecting models for ' + baseUrl + '...');
    const res = await fetch(API + '/connect', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ baseUrl, apiKey, name: name || baseUrl.replace(/^https?:\/\//i, '').split('/')[0], wireApi: wireApi || undefined })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Could not connect');
    toast('Connected ' + data.provider.name + ' | ' + data.models.length + ' models | restarting...');
    setTimeout(() => { fetch(API + '/restart', { method: 'POST' }).catch(() => {}); }, 1200);
  }

  async function handleModel(args) {
    const raw = args.join(' ').trim();
    if (!raw) {
      return window.zyPicker();
    }
    const cfg = await getCfg();
    const MODELS = cfg.models;
    const model = MODELS.find(id=>id===raw) || MODELS.find(id=>[id,PRETTY[id],providerLabel(cfg)+' / '+(PRETTY[id]||id)].some(v=>v?.toLowerCase()===raw.toLowerCase()));
    if (!model) {
      toast(MODEL_HELP + ' | ' + MODELS.join(', '), true);
      return;
    }
    await window.zyPicker(false,model);
  }
  window.__zyToast = toast;

  window.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' || ev.shiftKey || ev.isComposing) return;
    const el = ev.target;
    if (!el || el.closest('#zy-picker,#zylo-settings-pane')) return;
    const editable = el.tagName === 'TEXTAREA' || el.isContentEditable;
    if (!editable) return;
    const txt = editorText(el).trim();
    const m = txt.match(/^\/(model|models|connect)(\s|$)/i);
    if (!m) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    const cmd = m[1].toLowerCase() === 'models' ? 'model' : m[1].toLowerCase();
    const args = txt.replace(/^\/[a-z]+\s*/i, '').split(/\s+/).filter(Boolean);
    clearEditor(el);
    if (cmd === 'model') {
      handleModel(args).catch(() => toast('Zylo server not reachable', true));
      return;
    }
    if (cmd === 'connect') {
      handleConnect(args).catch((err) => toast(err && err.message || 'Zylo server not reachable', true));
      return;
    }
  }, true);
})();
  globalThis.__ZY_CMDS = [...(globalThis.__ZY_CMDS||[]).filter(c=>!['model','connect'].includes(c.id)),
    {id:'model',title:'Model',description:'Choose a provider and model',requiresEmptyComposer:false,enabled:true,onSelect:()=>window.zyPicker()},
    {
      id: 'connect',
      title: 'Connect',
      description: 'Add an AI provider and auto-detect its models',
      requiresEmptyComposer: false,
      enabled: true,
      onSelect: () => window.zyPicker(true)
    },
];
