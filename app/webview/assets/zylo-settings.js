// Zylo custom API settings integration for Codex desktop (English UI).
// - Account chip (name + plan) under "Settings" in the main sidebar.
// - "Zylo API" tab pinned at the bottom of the Settings sidebar.
// - Native-looking settings page with the XINGCHIAPI model catalog.
(function () {
  const API = 'http://127.0.0.1:47831';
  const MODELS = ["gpt-6.3-astra","gpt-6.2-astra","gpt-6.2-sol","gpt-6.1-terra","gpt-6.1-sol","gpt-6-astra","gpt-6-sol","gpt-6-luna","gpt-6"];
  const IMAGE_MODELS = ['gpt-image-2.6-sunburst', 'gpt-image-2.6-flare', 'gpt-image-2.5-sunburst', 'gpt-image-2.5-flare', 'gpt-image-2', 'gpt-image-1.5', 'gpt-image-1'];
  const DEFAULTS = {
    baseUrl: 'https://xingchiapi.com/v1',
    apiKey: '',
    model: 'gpt-6.3-astra',
    imageModel: 'gpt-image-2.5-sunburst',
    userAgent: 'codex_cli_rs/26.616.81150',
    account: 'Local user',
    plan: 'free',
    discordRpc: 'on',
    discordClientId: '1582076265010045011',
    discordDetails: '',
    discordState: '',
    discordLargeImage: 'codex',
    bigTextMode: 'direct',
    disableSafety: 'off',
    imageSize: 'auto'
  };
  let cfg = { ...DEFAULTS };
  let profile = { email: 'Local user', planType: 'free' };
  let active = false;

  const PLAN_LABEL = {
    signedout:'Local profiles', plus: 'Plus', pro: 'Pro', prolite: 'Pro Lite', go: 'Go', free: 'Free',
    team: 'Team', business: 'Business', enterprise: 'Enterprise', edu: 'Edu'
  };
  const MODEL_LABEL = {
    'gpt-6.3-astra': 'GPT-6.3 Astra',
    'gpt-6.2-astra': 'GPT-6.2 Astra',
    'gpt-6.2-sol': 'GPT-6.2 Sol',
    'gpt-6.1-terra': 'GPT-6.1 Terra',
    'gpt-6.1-sol': 'GPT-6.1 Sol',
    'gpt-6-astra': 'GPT-6 Astra',
    'gpt-6-sol': 'GPT-6 Sol',
    'gpt-6-luna': 'GPT-6 Luna',
    'gpt-6': 'GPT-6',
    'gpt-5.6-terra': 'GPT-5.6 Terra',
    'gpt-5.6-sol': 'GPT-5.6 Sol',
    'gpt-5.6-luna': 'GPT-5.6 Luna',
    'gpt-5.6': 'GPT-5.6',
    'gpt-5.5': 'GPT-5.5',
    'gpt-5.4': 'GPT-5.4',
    'gpt-5.4-mini': 'GPT-5.4 Mini',
    'gpt-5.3-codex-spark': 'GPT-5.3 Codex Spark',
    'codex-auto-review': 'Codex Auto Review',
    'gpt-5.2': 'GPT-5.2',
    'gpt-image-1': 'GPT Image 1',
    'gpt-image-1.5': 'GPT Image 1.5',
    'gpt-image-2': 'GPT Image 2',
    'gpt-image-2.5-flare': 'GPT Image 2.5 Flare',
    'gpt-image-2.5-sunburst': 'GPT Image 2.5 Sunburst',
    'gpt-image-2.6-flare': 'GPT Image 2.6 Flare',
    'gpt-image-2.6-sunburst': 'GPT Image 2.6 Sunburst'
  };

  const CSS = `
#zylo-account[role=button] {cursor:pointer}

.zy-profile-dialog {margin:auto;width:min(480px,94vw);padding:24px;border:1px solid #8884;border-radius:20px;background:var(--bg-canvas,Canvas);color:var(--text-primary,CanvasText);box-shadow:0 20px 90px #0005}
.zy-profile-dialog::backdrop {background:#0006;backdrop-filter:blur(4px)}
.zy-profile-dialog strong {font-size:18px}
.zy-profile-dialog p {margin:8px 0 18px;font-size:13px;opacity:.75}
.zy-profile-editor {display:grid;gap:14px;min-width:0}
.zy-profile-row {display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.zy-profile-row select {flex:1 1 130px;min-width:0}
.zy-profile-editor button:disabled {opacity:.42;cursor:default}
.zy-portrait {display:grid;place-items:center;width:68px;height:68px;border-radius:50%;background:linear-gradient(130deg,#7257dd,#33879b);color:white;font-size:21px;font-weight:600;box-shadow:0 0 0 3px #8981ef33;margin:4px 8px 4px 2px}
.zy-profile-notice {font-size:12px;opacity:.8;min-height:18px}
#zylo-settings-pane .zy-shell {
  --zy-line: color-mix(in srgb,currentColor 12%,transparent);
  --zy-hue: var(--accent,#8c91ff);
  max-width: 740px; padding: 16px 0 54px; container-type:inline-size;
}
#zylo-settings-pane .zy-intro {
  padding: 25px 24px; border: 1px solid var(--zy-line); border-radius: 20px;
  background: radial-gradient(ellipse at 95% 110%,#4bd3c532,transparent 50%),
    linear-gradient(115deg,color-mix(in srgb,var(--zy-hue) 16%,transparent),#9f71ff12);
}
#zylo-settings-pane .zy-heading > :first-child {font-size:26px;letter-spacing:-.9px;font-weight:650;line-height:1.3;margin-bottom:5px}
#zylo-settings-pane .zy-switch {display:flex;flex-wrap:wrap;gap:4px;padding:16px 0}
#zylo-settings-pane .zy-switch button {padding:8px 13px;font-size:13px;font-weight:550;border-radius:10px;cursor:pointer;opacity:.72}
#zylo-settings-pane .zy-switch button:hover {background:var(--zy-line);opacity:1}
#zylo-settings-pane .zy-switch [aria-pressed=true] {background:color-mix(in srgb,var(--zy-hue) 22%,transparent);opacity:1}
#zylo-settings-pane .zy-shell > :last-child {gap:14px}
#zylo-settings-pane section {padding:21px;border:1px solid var(--zy-line);border-radius:17px;background:color-mix(in srgb,currentColor 3%,transparent)}
#zylo-settings-pane section[hidden] {display:none!important}
#zylo-settings-pane section > :first-child > :first-child {font-size:16px;font-weight:620;letter-spacing:-.3px;display:flex;align-items:center;gap:9px}
#zylo-settings-pane section > :first-child > :first-child::before {content:'';width:4px;height:16px;background:var(--zy-hue);border-radius:4px}
#zylo-settings-pane section > :first-child > :nth-child(2) {font-size:13px;line-height:1.5}
#zylo-settings-pane .zy-input {height:39px;padding-inline:12px;border-radius:10px;color:inherit;background:color-mix(in srgb,currentColor 4%,transparent);border:1px solid var(--zy-line);min-width:0}
#zylo-settings-pane .zy-input:focus-visible,#zylo-settings-pane button:focus-visible {outline:2px solid var(--zy-hue);outline-offset:2px}
#zylo-settings-pane .zy-input option {background:Canvas;color:CanvasText}
#zylo-settings-pane .zy-label {color:inherit;opacity:.82;font-weight:550}
#zylo-settings-pane input[type=checkbox] {width:18px;height:18px;accent-color:var(--zy-hue)}
#zylo-settings-pane .zy-btn {border-radius:10px;height:38px;padding-inline:17px}
#zylo-settings-pane .zy-primary {background:#5951db;color:white;font-weight:600}
#zylo-settings-pane .zy-primary:hover {background:#4942bb}
#zylo-settings-pane .zy-col {display:grid;gap:14px}
@container (max-width:510px) {
  #zylo-settings-pane .zy-row {grid-template-columns:minmax(0,1fr)}
  #zylo-settings-pane section {padding:15px}
  #zylo-settings-pane .zy-switch button {padding:7px 9px}
}
.sky-effort {--tone:var(--accent,var(--color-accent-blue,#78aaff));box-sizing:border-box;position:relative;width:100%;min-width:0;max-width:100%;padding:6px 8px 9px;user-select:none;overflow:hidden}
.sky-track {position:relative;height:42px;border-radius:11px;background:color-mix(in srgb,currentColor 7%,transparent);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,currentColor 25%,transparent);margin:0 21px;background-clip:padding-box}
.sky-track:before {content:'';position:absolute;inset:0 -21px;border-radius:11px;background:color-mix(in srgb,currentColor 7%,transparent);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,currentColor 25%,transparent)}
.sky-effort .sky-track {background:none;box-shadow:none}
.sky-track i {position:absolute;inset:5px auto 5px -16px;border-radius:7px;background:var(--tone);overflow:hidden;width:calc(var(--position) + 32px);transition:width .16s ease-out}
.sky-effort[data-max=true] .sky-track i{background:linear-gradient(90deg,#ff5877,#ffa850,#c47cff,#579bff,#e768e9,#ff5877) 0 0/200% 100%}
@keyframes skyFlow{to{background-position:-200% 0}}
@keyframes skyShake{0%,100%{transform:translate(0)}25%{transform:translate(-1.4px,1px)}50%{transform:translate(1px,-1px)}75%{transform:translate(-.6px,-.5px)}}
@keyframes skySparks{to{background-position:-96px 0}}
@media(prefers-reduced-motion:no-preference){
  .sky-effort[data-max=true]:has(input:active) .sky-track{animation:skyShake .13s linear infinite}
  .sky-effort[data-max=true] .sky-track i{animation:skyFlow 1.2s linear infinite}
  .sky-effort[data-max=true] .sky-track i:after{content:'';position:absolute;inset:0;background-image:radial-gradient(ellipse 3px 1px at 12% 30%,white,transparent),radial-gradient(circle at 45% 77%,#fffd 1px,transparent 2px),radial-gradient(ellipse 5px 1.5px at 84% 50%,white,transparent),radial-gradient(circle at 65% 12%,white,transparent 1.5px);background-size:96px 100%;animation:skySparks .24s linear infinite}
}
.sky-track b,.sky-track span {position:absolute;top:50%;transform:translate(-50%,-50%);width:6px;height:6px;background:currentColor;opacity:.8;border-radius:2px}
.sky-track span {left:var(--position);width:26px;height:26px;border-radius:6px;background:white;opacity:1;box-shadow:0 1px 5px #0003,0 0 10px #ffffff50;transition:left .16s ease-out,transform .16s}
.sky-effort:active span {transform:translate(-50%,-50%) scale(1.06)}
.sky-effort input {position:absolute;inset:6px 21px auto;width:calc(100% - 42px);min-width:0;height:42px;opacity:0;cursor:pointer;margin:0;touch-action:none}
.sky-effort:has(input:focus-visible){outline:1px solid var(--tone);border-radius:10px}
.sky-level {margin-top:15px;text-align:center;font-size:13px;font-weight:550}
@media(prefers-reduced-motion:reduce){.sky-track i,.sky-track span{transition:none}}
.sky-themes {display:grid;grid-template-columns:repeat(auto-fit,minmax(203px,1fr));gap:6px;max-height:220px;overflow:auto;padding:3px}
.sky-themes button {display:flex;align-items:center;gap:5px;border-radius:10px;padding:9px;border:1px solid #8884;text-align:left}
.sky-themes button[aria-pressed=true],.sky-themes button:hover{border-color:var(--accent,#79abfc);background:#8881}
.sky-themes small {display:block;opacity:.72;font-size:11px}
.sky-themes i {width:15px;height:15px;border:1px solid #8886;border-radius:50%}
.zy-profile-dialog .zy-btn {padding:9px 13px;border-radius:10px}
.zy-profile-dialog .sky-actions {display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}
button[aria-label="Dictate"],button[aria-label="Dictate"] svg {color:var(--text-primary,currentColor)}
button[aria-label="Dictate"]:hover {background:color-mix(in srgb,var(--accent,currentColor) 14%,transparent)}
button[aria-label="Dictate"]:hover svg {color:var(--accent,currentColor)}
#sky-local-menu {position:fixed;inset:auto;margin:0;box-sizing:border-box;overflow:auto;padding:6px;border:1px solid color-mix(in srgb,var(--accent,currentColor) 38%,transparent);border-radius:16px;background:var(--zy-sheet,var(--color-background-elevated-primary-opaque,Canvas));color:var(--text-primary,var(--color-token-foreground,CanvasText));box-shadow:0 8px 30px #0002;font:14px/1.35 inherit;-webkit-app-region:no-drag}
#sky-local-menu button {display:flex;align-items:center;gap:9px;width:100%;min-height:36px;padding:6px 9px;border-radius:9px;text-align:left;color:inherit;font-size:14px}
#sky-local-menu button:hover,#sky-local-menu button:focus-visible {background:color-mix(in srgb,currentColor 9%,transparent)}
#sky-local-menu button span:first-child {width:19px;height:19px;flex:none;opacity:.8;border-radius:50%}
#sky-local-menu button span:nth-child(2){overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
#sky-local-menu small{font-size:13px;opacity:.78}
#sky-local-menu .sky-identity {opacity:.65;border-bottom:1px solid #8885;border-radius:0;padding-bottom:11px;margin-bottom:4px}


  .zylo-hidden { display: none !important; }
  #zylo-account-row {
    display: flex; align-items: center; gap: 2px;
    margin: 0 8px 4px; min-width: 0;
  }
  #zylo-account {
    display: flex; align-items: center; gap: 10px;
    flex: 1 1 auto; min-width: 0; padding: 8px 10px; border-radius: 10px;
    cursor: default; user-select: none;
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
  #skydive-button {
    width: 32px; height: 32px; flex: 0 0 32px; padding: 0; border: 0; border-radius: 8px;
    background: transparent; display: grid; place-items: center; cursor: pointer; box-sizing: border-box;
  }
  #skydive-button:hover { background: rgba(255,255,255,.06); }
  #skydive-button img { width: 24px; height: 24px; display: block; pointer-events: none; }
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
    #skydive-button:hover { background: rgba(0,0,0,.05); }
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

  function planLabel(p) { return PLAN_LABEL[p] || (p ? p[0].toUpperCase() + p.slice(1) : 'Free'); }
  function modelLabel(m) { return ({"gpt-6.3-astra":"Gpt 6.3 Astra","gpt-6.2-astra":"Gpt 6.2 Astra","gpt-6.2-sol":"Gpt 6.2 Sol","gpt-6.1-terra":"Gpt 6.1 Terra","gpt-6.1-sol":"Gpt 6.1 Sol","gpt-6-astra":"Gpt 6 Astra","gpt-6-sol":"Gpt 6 Sol","gpt-6-luna":"Gpt 6 Luna","gpt-6":"Gpt 6"})[m] || MODEL_LABEL[m] || m || DEFAULTS.model; }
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
    refreshProfiles();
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
const profileKey = 'zylo.localProfiles.v1';
function profileList() {
  try {
    const saved = JSON.parse(localStorage.getItem(profileKey));
    if (Array.isArray(saved) && saved.length && saved.every(item => typeof item?.name === 'string' && Object.hasOwn(PLAN_LABEL,item.plan))) return saved;
  } catch {}
  return [{name:profile.email,plan:profile.planType,photo:''}];
}
const preferenceKeys=['sky-theme','sky-audio','sky-compact','sky-slider'];
function signedIn(){return localStorage.getItem('sky-session')==='active'}
function currentProfile(){return signedIn()?profileList()[0]:{name:'Choose profile',plan:'signedout',photo:''}}
function savePreferences(){
  if(!signedIn())return;
  const items=profileList();items[0].prefs=Object.fromEntries(preferenceKeys.map(key=>[key,localStorage.getItem(key)]));
  localStorage.setItem(profileKey,JSON.stringify(items));
}
function restorePreferences(){
  const prefs=currentProfile().prefs||{};
  for(const key of preferenceKeys){if(prefs[key]!=null)localStorage.setItem(key,prefs[key]);else localStorage.removeItem(key)}
  skyTheme(prefs['sky-theme']||'Default');
  const pane=document.getElementById('zylo-settings-pane');
  if(pane){const old=pane.querySelector('.sky-themes')?.parentElement;old?.replaceWith(skyPreferences())}
}
function useLocal(items){
  localStorage.setItem(profileKey,JSON.stringify(items));localStorage.setItem('sky-session','active');restorePreferences();refreshProfiles();
}
function leaveLocal(){savePreferences();localStorage.setItem('sky-session','out');restorePreferences();refreshProfiles();openProfiles()}
function drawPortrait(target, item) {
  const photo = /^data:image\/(?:webp|gif);base64,[A-Za-z0-9+/=]+$/.test(item.photo) ? item.photo : '';
  const text = photo ? '' : initials(item.name);
  if (target.textContent !== text) target.textContent = text;
  if (target._photo !== photo) {
    target._photo = photo;
    target.style.backgroundImage = photo ? `url("${photo}")` : '';
    target.style.backgroundSize = 'cover';target.style.backgroundPosition='center';
  }
}
function refreshProfiles() {
  const item = currentProfile();
  profile.email = cfg.account = item.name;
  profile.planType = cfg.plan = item.plan;
  if (inAccount) {inAccount.value = item.name; inPlan.value = item.plan;}
  document.querySelectorAll('.zy-profile-editor').forEach(editor => editor.refresh());
  renderAccountChip();
}
function profileEditor() {
  const picker = el('select',{class:'zy-input','aria-label':'Switch local profile'});
  const name = el('input',{class:'zy-input',maxlength:48,'aria-label':'Display name'});
  const plan = el('select',{class:'zy-input','aria-label':'Display plan'});
  for (const [key,label] of Object.entries(PLAN_LABEL)) plan.add(new Option(label,key));
  const portrait = el('div',{class:'zy-portrait'});
  const notice = el('div',{role:'status',class:'zy-profile-notice'});
  const file = el('input',{type:'file',accept:'image/png,image/jpeg,image/webp,image/gif',hidden:'hidden'});
  const button = (text,onclick) => el('button',{class:'zy-btn',type:'button',text,onclick});
  const row = (...items) => el('div',{class:'zy-profile-row'},items);
  function commit(items) {
    try { localStorage.setItem(profileKey,JSON.stringify(items)); }
    catch { notice.textContent='Storage full. Remove a photo and try again.';return; }
    restorePreferences();refreshProfiles();
    notice.textContent='Saved on this device';
  }
  function edit(changes) {
    const items=profileList();
    Object.assign(items[0],changes);
    commit(items);
  }
  picker.onchange=()=>{
    const items=profileList();
    items.unshift(...items.splice(picker.selectedIndex,1));
    commit(items);
  };
  name.onchange=()=>edit({name:name.value.trim()||currentProfile().name});
  plan.onchange=()=>edit({plan:plan.value});
  const add=button('+ New',()=>{
    const items=profileList();
    items.unshift({prefs:{},name:`Profile ${items.length+1}`,plan:'free',photo:''});
    commit(items);name.focus();name.select();
  });
  const remove=button('Delete',()=>{
    const items=profileList();
    if(items.length<2)return;
    const dialog=skyDialog('Delete local profile?',items[0].name+' will be removed. Chats will stay on this device.');
    dialog.action('Cancel',()=>dialog.close());dialog.action('Delete',()=>{dialog.close();commit(items.slice(1))});dialog.showModal();
  });
  const clear=button('Remove photo',()=>edit({photo:''}));
  file.onchange=async()=>{
    const image=file.files[0];file.value='';if(!image)return;
    if(['image/gif','image/webp'].includes(image.type)&&image.size<=1572864){
      const original=localStorage.getItem(profileKey);const reader=new FileReader();
      reader.onload=()=>{if(original===localStorage.getItem(profileKey)&&signedIn())edit({photo:reader.result})};reader.readAsDataURL(image);return;
    }
    if(image.type==='image/gif'){notice.textContent='Use a GIF up to 1.5 MB.';return}
    if(image.size>10485760||!['image/png','image/jpeg','image/webp'].includes(image.type)){
      notice.textContent='Choose a PNG, JPEG or WebP up to 10 MB.';return;
    }
    const original=localStorage.getItem(profileKey);
    let bitmap;
    try {
      bitmap=await createImageBitmap(image);
      const side=Math.min(bitmap.width,bitmap.height);
      const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
      canvas.getContext('2d').drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,192,192);
      if(original===localStorage.getItem(profileKey)) edit({photo:canvas.toDataURL('image/webp',0.9)});
    } catch {notice.textContent='Could not read this image. Try another photo.';}
    finally {bitmap?.close();}
  };
  const editor=el('div',{class:'zy-profile-editor'},[
    row(picker,add,remove),row(portrait,button('Choose photo',()=>file.click()),clear,file),
    el('div',{class:'zy-row'},[field('Display name',name),field('Plan',plan)]),notice
  ]);
  editor.refresh=()=>{
    const items=profileList(),item=items[0];
    picker.replaceChildren(...items.map(entry=>new Option(`${entry.name} · ${planLabel(entry.plan)}`)));
    name.value=item.name;plan.value=item.plan;remove.disabled=items.length===1;clear.disabled=!item.photo;
    drawPortrait(portrait,item);
  };
  editor.refresh();return editor;
}
function sidebarMenu(chip,edit,add){
  const panel=el('div',{id:'sky-local-menu',popover:'manual',role:'menu','aria-label':'Local profile'});
  const icons={profile:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M6.5 18q5.5-8 11 0',settings:'M9 4l1-2h4l1 2 3 2 2-.2 2 4-2 2v2l1 2-2 3-3-.2-2 1-1 2h-3l-1-2-3-2-2 .2-2-4 2-2v-2l-1-2 2-3 2 .2z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',accounts:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M2 20q0-6 8-6t8 6 M17 5q6 3 0 6 M19 14q3 1 3 5',leave:'M10 4H4v16h6 M9 12h12m-5-5 5 5-5 5',more:'M5 12h.5 M12 12h.5 M19 12h.5',add:'M4 12h16M12 4v16',back:'M19 12H5l6-6M5 12l6 6'};
  const events=new AbortController();
  function close(){events.abort();panel.remove();chip.setAttribute('aria-expanded','false')}
  function place(){
    const rect=chip.getBoundingClientRect();
    panel.style.width=Math.min(innerWidth-16,Math.max(254,chip.parentElement.clientWidth))+'px';
    panel.style.left=Math.max(8,Math.min(rect.left,innerWidth-panel.offsetWidth-8))+'px';
    panel.style.bottom=Math.min(innerHeight-8,innerHeight-rect.top+7)+'px';
    panel.style.maxHeight=Math.max(90,rect.top-16)+'px';
  }
  function row(icon,label,action,hint=''){
    const symbol=el('span',{'aria-hidden':'true',html:'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="'+icons[icon]+'"/></svg>'});
    panel.append(el('button',{role:'menuitem',type:'button',onclick:action},[symbol,el('span',{text:label}),el('small',{text:hint})]));
  }
  function accounts(){
    panel.replaceChildren();row('back','Accounts',main);
    for(const [index,item] of profileList().entries()){
      row('profile',item.name,()=>{const items=profileList();items.unshift(...items.splice(index,1));close();useLocal(items)},index?planLabel(item.plan):'Current');
      if(item.photo){const avatar=panel.lastChild.firstChild;avatar.replaceChildren();drawPortrait(avatar,item)}
    }
    row('add','Add profile',()=>{close();add(false)});panel.firstChild.focus();
  }
  function main(){
    const item=currentProfile();panel.replaceChildren();
    row('profile',item.name,accounts,planLabel(item.plan));panel.firstChild.className='sky-identity';
    row('profile','Profile',()=>{close();edit()});
    row('settings','Settings',()=>{close();[...findMainFooter().querySelectorAll('button')].find(button=>/^(Settings|\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438)$/.test(button.textContent.trim()))?.click()},'Ctrl+,');
    row('accounts','Accounts',accounts,'>');
    row('more','Show more',()=>{
      panel.replaceChildren();row('back','Show less',main);
      row('add','Add profile',()=>{close();add(false)});
      row('profile','Edit name, plan and photo',()=>{close();edit()});
      row('accounts','Switch account',accounts);panel.firstChild.focus();
    });
    row('leave','Leave account',()=>{close();leaveLocal()});panel.children[1].focus();
  }
  document.body.append(panel);panel.showPopover();chip.setAttribute('aria-expanded','true');
  main();place();panel.close=close;
  document.addEventListener('pointerdown',event=>{if(!panel.contains(event.target)&&!chip.contains(event.target))close()},{capture:true,signal:events.signal});
  window.addEventListener('resize',place,{signal:events.signal});
  panel.onkeydown=event=>{
    if(event.key==='Escape'){close();chip.focus()}
    if(event.key==='Tab')close();
    if(['ArrowUp','ArrowDown'].includes(event.key)){
      event.preventDefault();const rows=[...panel.children];rows[(rows.indexOf(document.activeElement)+(event.key==='ArrowDown'?1:-1)+rows.length)%rows.length].focus();
    }
  };
}
function openProfiles(){
  const popup=document.getElementById('sky-local-menu');
  if(popup){popup.close();if(signedIn())return}
  if(document.getElementById('sky-profile-menu'))return;
  const active=signedIn();
  const chip=document.getElementById('zylo-account');
  let dialog;
  if(active&&chip)return sidebarMenu(chip,settings,add);
  dialog=skyDialog(active?'Switch profile':'Choose a local profile','Chats and the API connection are shared. Names and plans are for display only.');
  dialog.id='sky-profile-menu';
  const list=el('div',{style:'display:grid;gap:6px;max-height:35vh;overflow:auto'});
  const items=profileList();
  for(const [index,item] of items.entries()){
    const avatar=el('div',{class:'zy-portrait',style:'width:32px;height:32px;border-radius:50%'});drawPortrait(avatar,item);
    list.append(el('button',{type:'button',class:'zy-btn',style:'display:flex;width:100%;align-items:center;gap:12px',onclick:()=>{
      items.unshift(...items.splice(index,1));useLocal(items);dialog.close();
    }},[avatar,item.name+' / '+planLabel(item.plan)+(active&&!index?' (current)':'')]));
  }
  dialog.controls.before(list);
  function settings(){
    dialog?.close();const editor=skyDialog('Profile settings','Local display name, avatar and plan.');editor.controls.before(profileEditor());
    editor.action('Add profile',()=>{editor.close();add(false)});editor.action('Leave account',()=>{editor.close();leaveLocal()});editor.action('Done',()=>editor.close(),true);editor.showModal();
  }
  function add(guest){
    const entries=profileList();const index=guest?entries.findIndex(item=>item.guest):-1;
    entries.unshift(index>=0?entries.splice(index,1)[0]:{name:guest?'Guest':'Profile '+(entries.length+1),guest,plan:'free',photo:'',prefs:{}});
    useLocal(entries);dialog?.close();if(!guest)settings();
  }
  if(!active)dialog.action('Continue as guest',()=>add(true));
  dialog.action('Add profile',()=>add(false),true);
  if(active){dialog.action('Settings',settings);dialog.action('Leave account',()=>{dialog.close();leaveLocal()});dialog.action('Close',()=>dialog.close())}
  else dialog.oncancel=event=>event.preventDefault();
  dialog.showModal();
}
function initLocalProfiles(){
  if(!localStorage.getItem(profileKey))localStorage.setItem(profileKey,JSON.stringify(profileList()));
  if(!localStorage.getItem('sky-session')){
    const items=profileList();items[0].prefs=Object.fromEntries(preferenceKeys.map(key=>[key,localStorage.getItem(key)]));
    localStorage.setItem(profileKey,JSON.stringify(items));localStorage.setItem('sky-session','out');
  }
  if(!signedIn()&&!document.documentElement.classList.contains('compact-window'))openProfiles();
}
window.addEventListener('storage',event=>{if([profileKey,'sky-session'].includes(event.key)){refreshProfiles();if(signedIn())document.getElementById('sky-profile-menu')?.close();else openProfiles()}if(event.key==='sky-theme')skyStyle.textContent=skyThemes[event.newValue]||''});

  function renderAccountChip() {
    const chip = document.getElementById('zylo-account');
    if (!chip) return;
    const av = chip.querySelector('#zylo-avatar');
    const nm = chip.querySelector('#zylo-account-name');
    const pl = chip.querySelector('#zylo-account-plan');
    const selected = currentProfile();
    profile.email = selected.name;
    profile.planType = selected.plan;
    if (av) drawPortrait(av, selected);
    if (nm) { if(nm.textContent !== profile.email) nm.textContent = profile.email; nm.title = profile.email; }
    if (pl && pl.textContent !== planLabel(profile.planType)) pl.textContent = planLabel(profile.planType);
  }
  function buildAccountChip() {
    return el('div', { id: 'zylo-account', title: 'Go to Zylo API · Manage profiles', role:'button', tabindex:0, onclick:openProfiles, onkeydown:event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openProfiles()}} }, [
      el('div', { id: 'zylo-avatar', text: initials(profile.email) }),
      el('div', { id: 'zylo-account-text' }, [
        el('div', { id: 'zylo-account-name', text: profile.email }),
        el('div', { id: 'zylo-account-plan', text: planLabel(profile.planType) }),
      ]),
    ]);
  }
  const skyThemes = {};
const skyStyle = document.createElement('style');
document.head.append(skyStyle);
function skyTheme(name) {
  skyStyle.textContent = skyThemes[name] || '';
  localStorage.setItem('sky-theme',name);
}
skyTheme(localStorage.getItem('sky-theme') || 'Default');
function skyPreferences(){
  const grid=el('div',{class:'sky-themes'});
  for(const name of ['Default',...Object.keys(skyThemes).sort()]){
    const css=skyThemes[name]||'';
    const colors=['bg-canvas','text-primary','accent'].map((key,index)=>[...css.matchAll(new RegExp('--'+key+':\\s*(#[0-9a-f]{3,8})','gi'))].at(-1)?.[1]||['#212126','#eeeeee','#78aaff'][index]);
    const button=el('button',{type:'button','aria-pressed':String(name===localStorage.getItem('sky-theme')),onclick:()=>{
      skyTheme(name);savePreferences();for(const child of grid.children)child.setAttribute('aria-pressed',String(child===button));
    }},[el('span',{style:'flex:1'},[name,el('small',{text:/liquid glass/i.test(name)?'Liquid Glass':'Standard'})]),...colors.map(color=>el('i',{style:'background:'+color}))]);grid.append(button);
  }
  function toggle(label,key,defaultOn){
    const box=el('input',{type:'checkbox',onchange:()=>{localStorage.setItem(key,box.checked?'on':'off');savePreferences()}});
    box.checked=(localStorage.getItem(key)??(defaultOn?'on':'off'))==='on';return field(label,box);
  }
  return el('div',{class:'flex flex-col gap-3'},[grid,toggle('Effort slider','sky-slider',true),toggle('Auto-compact at 100 messages','sky-compact',false),toggle('Task sounds','sky-audio',true),el('button',{class:'zy-btn',type:'button',text:'Preview completion',onclick:()=>skyStatus('done')}),el('strong',{text:'Credits'}),el('span',{text:'Themes and notification sounds by FJlevrais'})]);
}
function skyStatus(kind,model,effort,title){
  const audio=localStorage.getItem('sky-audio')!=='off';
  fetch(API+'/sky-status',{method:'POST',body:JSON.stringify({kind,model,effort,title,audio})}).catch(()=>{});
}
function skyDialog(title,body){
  const actions=el('div',{class:'sky-actions'});
  const message=el('p',{text:body,role:'status'});
  const dialog=el('dialog',{class:'zy-profile-dialog','aria-label':title},[el('strong',{text:title}),message,actions]);
  dialog.action=(text,onclick,primary=false)=>actions.append(el('button',{type:'button',class:'zy-btn'+(primary?' zy-primary':''),text,onclick}));
  dialog.message=message;dialog.controls=actions;dialog.onclose=()=>dialog.remove();document.body.append(dialog);return dialog;
}
window.skyVoice?.onOpen?.(skyBeta);
function skyBeta(){
  if(document.querySelector('dialog[data-sky-beta][open]'))return;
  const start=()=>window.skyVoice?.control('ask');if(window.skyBetaSeen)return start();
  const dialog=skyDialog('Skydive Beta','Voice controls can make mistakes. Continue?');
  dialog.dataset.skyBeta='';dialog.action('Cancel',()=>dialog.close());dialog.action('Continue',()=>{window.skyBetaSeen=true;dialog.close();start()},true);dialog.showModal();
}
const skyLimits=new Map();
function skyLimit(params,history,manager){
  const id=params.threadId,turn=params.turnId||params.turn?.id;
  if(!manager||!id||skyLimits.get(id)?.open)return;
  const previous=skyLimits.get(id);
  if(previous&&turn&&previous.turn===turn)return;
  const state={turn,open:true,auto:Date.now()};skyLimits.set(id,state);
  const dialog=skyDialog('You reached the 100-message limit','Your chat is saved. Compact it here, fork a copy, or stop. The provider may still limit replies.');
  const remember=el('input',{type:'checkbox'});remember.checked=localStorage.getItem('sky-compact')==='on';
  dialog.controls.before(el('label',{},[remember,' Never ask again - automatically compact']));
  dialog.addEventListener('close',()=>{state.open=false});
  async function run(compact){
    for(const button of dialog.controls.children)button.disabled=true;
    try{
      if(compact){
        localStorage.setItem('sky-compact',remember.checked?'on':'off');savePreferences();
        await manager.sendRequest('thread/compact/start',{threadId:id});
      }else{
        const cwd=history?.cwd;
        const fork=await manager.forkConversationFromLatest({sourceConversationId:id,cwd,workspaceRoots:cwd?[cwd]:[],collaborationMode:history?.latestCollaborationMode});
        if(!fork)throw Error();
        window.history.pushState({},'', '/local/'+encodeURIComponent(fork));window.dispatchEvent(new PopStateEvent('popstate'));
      }
      dialog.close();
    }catch{
      dialog.message.textContent=(compact?'Compaction':'Fork')+' failed. You are still in the original chat.';
      for(const button of dialog.controls.children)button.disabled=false;
      if(!dialog.open)dialog.showModal();
    }
  }
  dialog.action('Compact',()=>run(true),true);dialog.action('Fork',()=>run(false));dialog.action('Stop',()=>dialog.close());
  if(remember.checked&&(!previous||Date.now()-previous.auto>60000))run(true).then(()=>{if(!dialog.open){state.open=false;dialog.remove()}});else dialog.showModal();
}
window.zyloTask=(kind,params,history,manager)=>{
  try{
    const error=params?.turn?.error||params?.error;
    if(/100 model turns|100\s*\u8f6e|conversation has reached 100/i.test(JSON.stringify(error)))skyLimit(params,history,manager);
    if(kind==='errorOnly')return;
    if(kind==='complete')kind=params.turn.status==='failed'||error?'error':params.turn.status==='completed'?'done':'idle';
    skyStatus(kind,params?.collaborationMode?.settings?.model||params?.model||params?.toModel,params?.effort||params?.collaborationMode?.settings?.reasoning_effort,history?.title);
  }catch{}
};

function buildSkyButton() {
    return el('button', {
      id: 'skydive-button', type: 'button', title: 'Skydive', 'aria-label': 'Skydive',
      onclick: event => { event.stopPropagation();skyBeta(); }
    }, [
      el('img', { src: new URL('./flower.svg', import.meta.url).href, alt: '' }),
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
    if (!footer) return;
    const parent = footer.parentElement;
    let row = document.getElementById('zylo-account-row');
    if (!row) row = el('div', { id: 'zylo-account-row' });
    if (row.parentElement !== parent || row.previousElementSibling !== footer) parent.insertBefore(row, footer.nextSibling);
    let chip = document.getElementById('zylo-account');
    if (!chip) chip = buildAccountChip();
    if (chip.parentElement !== row) row.insertBefore(chip, row.firstChild);
    let sky = document.getElementById('skydive-button');
    if (!sky) sky = buildSkyButton();
    if (sky.parentElement !== row || chip.nextElementSibling !== sky) row.appendChild(sky);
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
    const btn = el('button', { id: 'zylo-nav-btn', type: 'button', class: NAV_BTN_CLASS, 'aria-label': 'Zylo API' }, [
      el('div', { class: NAV_INNER_CLASS }, [
        el('span', { class: 'zylo-ico', html: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="icon-sm inline-block align-middle"><path d="M12.5 3.5a4.5 4.5 0 0 0-4.29 5.86L3.5 14.07V16.5h2.43l4.71-4.71A4.5 4.5 0 1 0 12.5 3.5Zm0 1.8a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4Z" fill="currentColor"/></svg>' }),
        el('span', { class: 'truncate', text: 'Zylo API' }),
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

  function shortcutControls(){
  const panel=el('div',{class:'zy-col'})
  const message=el('span',{role:'status',style:'font-size:12px;opacity:.8'})
  const controls={}
  const modifiers=['Control','Alt','Control+Shift','Control+Alt','Alt+Shift','Control+Alt+Shift']
  const keys=['Space',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',...Array.from({length:12},(_,index)=>'F'+(index+1))]
  function picker(label,choices){
    const select=el('select',{class:'zy-input zy-select','aria-label':label,style:'width:auto;flex:1 1 auto'})
    for(const choice of choices)select.add(new Option(choice.replace('Control','Ctrl'),choice))
    return select
  }
  async function update(data){
    const inputs=panel.querySelectorAll('select,button')
    inputs.forEach(input=>input.disabled=true)
    try{
      const result=await window.skyVoice.control('shortcuts',data)
      for(const [name,row] of Object.entries(controls)){
        const value=result.saved[name]
        const parts=value.split('+')
        row.key.value=parts.pop()||'Space'
        row.modifier.value=parts.join('+')||'Control'
        row.status.textContent=value?(result.active[name]?'Active: ':'Unavailable: ')+value.replace('Control','Ctrl'):'Disabled'
      }
      message.textContent=result.error||(data?'Shortcut saved.':'')
    }catch{message.textContent='Could not reach Skydive. Restart Codex and try again.'}
    finally{inputs.forEach(input=>input.disabled=false)}
  }
  panel.append(el('button',{class:'zy-btn zy-primary',type:'button',text:'Open Skydive',style:'align-self:flex-start',onclick:skyBeta}))
  for(const [name,label] of Object.entries({voice:'Open Skydive',screen:'Skydive with screen'})){
    const modifier=picker(label+' modifiers',modifiers),key=picker(label+' key',keys)
    const status=el('span',{style:'font-size:12px;opacity:.75'})
    controls[name]={modifier,key,status}
    const button=(text,action)=>el('button',{class:'zy-btn',type:'button',text,onclick:action})
    const row=el('div',{style:'display:flex;flex-wrap:wrap;gap:6px;align-items:center'},[
      modifier,key,button('Apply',()=>update({name,key:modifier.value+'+'+key.value})),
      button('Disable',()=>update({name,key:''})),button('Reset',()=>update({name,reset:true}))
    ])
    panel.append(field(label,el('div',{class:'zy-col'},[row,status])))
  }
  panel.append(message)
  update()
  return panel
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

  let inAccount, inPlan, inBase, inKey, inModel, inUA, inRpc, inClient, inDetails, inState, inSafe;
  function applySafety() {
    const on = (cfg.disableSafety || 'on') !== 'off';
    let st = document.getElementById('zy-safety-style');
    if (on && !st) {
      st = document.createElement('style');
      st.id = 'zy-safety-style';
      st.textContent = '[data-zy-safety-hide]{display:none!important}';
      document.head.appendChild(st);
    } else if (!on && st) { st.remove(); }
    if (!on) document.querySelectorAll('[data-zy-safety-hide]').forEach(e => e.removeAttribute('data-zy-safety-hide'));
  }
  /* Cheap guardrail banner hider: only inspects newly added DOM, debounced. */
  let zySafetyTimer = 0;
  let zySafetyQueue = [];
  function zySafetyCheck(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.hasAttribute && el.hasAttribute('data-zy-safety-hide')) return;
    if (el.closest && el.closest('#zylo-settings-pane')) return;
    const t = el.textContent || '';
    if (t.length > 600) return;
    if (!/cyber|safety check|usage policy|trusted access/i.test(t)) return;
    if (!/cybersecurity risk|Trusted Access for Cyber|safety check|usage policy|cyberPolicy/i.test(t)) return;
    let box = el;
    for (let i = 0; i < 4 && box.parentElement; i++) {
      const r = box.parentElement.getBoundingClientRect();
      if (r.height > 260) break;
      if (box.parentElement.id === 'zylo-settings-pane') break;
      box = box.parentElement;
    }
    box.setAttribute('data-zy-safety-hide', '1');
  }
  function zySafetyFlush() {
    zySafetyTimer = 0;
    const list = zySafetyQueue;
    zySafetyQueue = [];
    if ((cfg.disableSafety || 'on') === 'off') return;
    for (const el of list) {
      try {
        if (el.querySelectorAll) {
          if (el.children.length <= 4) zySafetyCheck(el);
          else {
            const kids = el.querySelectorAll('p,span,div,h1,h2,h3');
            for (let i = 0; i < kids.length && i < 80; i++) zySafetyCheck(kids[i]);
          }
        }
      } catch (e) {}
    }
  }
  function zySafetyObserve(records) {
    if ((cfg.disableSafety || 'on') === 'off') return;
    let added = false;
    for (const r of records) {
      if (r.type === 'childList') {
        for (const n of r.addedNodes) {
          if (n.nodeType === 1) {
            if (n.id === 'zylo-settings-pane' || (n.closest && n.closest('#zylo-settings-pane'))) continue;
            zySafetyQueue.push(n);
            added = true;
          }
        }
      }
    }
    if (added && !zySafetyTimer) zySafetyTimer = setTimeout(zySafetyFlush, 350);
  }
  function scanSafety() {}
  function fillForm() {
    if (!inAccount) return;
    inAccount.value = cfg.account || DEFAULTS.account;
    inPlan.value = cfg.plan || DEFAULTS.plan;
    retryBox.checked=cfg.retry503!=='off';inBase.value = cfg.baseUrl || DEFAULTS.baseUrl;
    inKey.value = cfg.apiKey || '';
    inModel.value = MODELS.includes(cfg.model) ? cfg.model : DEFAULTS.model;
    inUA.value = cfg.userAgent || DEFAULTS.userAgent;
    inRpc.value = cfg.discordRpc === 'on' ? 'on' : 'off';
    inClient.value = cfg.discordClientId || '';
    inDetails.value = cfg.discordDetails || '';
    inState.value = cfg.discordState || '';
    if (inSafe) inSafe.value = cfg.disableSafety === 'off' ? 'off' : 'on';
  }
  var retryBox;function readForm() {
    return {
      account: (inAccount.value || '').trim() || DEFAULTS.account,
      plan: inPlan.value || DEFAULTS.plan,
      retry503:retryBox.checked?'on':'off',baseUrl: (inBase.value || '').trim() || DEFAULTS.baseUrl,
      apiKey: (inKey.value || '').trim(),
      model: MODELS.includes(inModel.value) ? inModel.value : DEFAULTS.model,
      userAgent: (inUA.value || '').trim() || DEFAULTS.userAgent,
      discordRpc: inRpc.value === 'on' ? 'on' : 'off',
      discordClientId: (inClient.value || '').trim(),
      discordDetails: (inDetails.value || '').trim() || DEFAULTS.discordDetails,
      discordState: (inState.value || '').trim(),
      disableSafety: (inSafe && inSafe.value) === 'off' ? 'off' : 'on',
    };
  }

  function voicePanel(){
    const device=el('select',{class:'zy-input zy-select'},[new Option('System default','')]);
    const language=el('select',{class:'zy-input zy-select'},[new Option('Automatic','auto'),new Option('English','en'),new Option('Russian','ru')]);
    const status=el('div',{class:'zy-label'});
    let inputs=[];
    const cleanLabel=label=>String(label||'').replace(/^\s*(Default|Communications)\s*-\s*/i,'').trim();
    const realInputs=()=>inputs.filter(input=>input.deviceId&&!['default','communications'].includes(input.deviceId));
    function pickUsb(){
      const usb=realInputs().filter(input=>/usb/i.test(input.label));
      return usb.find(input=>/\b5\s*-?\s*USB|USB\s*5\b/i.test(input.label))||(usb.length===1?usb[0]:null);
    }
    function fill(selectedId){
      device.length=0;
      device.add(new Option('System default',''));
      const seen=new Set();
      for(const input of realInputs()){
        if(seen.has(input.deviceId))continue;
        seen.add(input.deviceId);
        device.add(new Option(cleanLabel(input.label)||('Microphone '+(device.length)),input.deviceId));
      }
      device.value=selectedId&&[...device.options].some(option=>option.value===selectedId)?selectedId:'';
    }
    function matchSaved(prefs){
      const real=realInputs();
      let match=prefs.deviceId?real.find(input=>input.deviceId===prefs.deviceId):null;
      if(!match&&prefs.label){
        const wanted=String(prefs.label).trim().toLowerCase();
        match=real.find(input=>String(input.label).trim().toLowerCase()===wanted)||real.find(input=>{const label=String(input.label).trim().toLowerCase();return label&&(label.includes(wanted)||wanted.includes(label))});
      }
      if(!match&&prefs.deviceId)match=pickUsb();
      return match||null;
    }
    async function refresh(){
      try{
        if(!window.skyVoice)throw new Error('Skydive unavailable');
        const prefs=await window.skyVoice.control('prefs');
        language.value=prefs.language||'auto';
        status.textContent='Looking for microphones...';
        const listed=await window.skyVoice.control('devices');
        inputs=Array.isArray(listed)?listed:[];
        const match=matchSaved(prefs);
        if(match){
          fill(match.deviceId);
          if(match.deviceId!==prefs.deviceId||match.label!==prefs.label){
            await window.skyVoice.control('save',{deviceId:match.deviceId,label:match.label,language:language.value});
          }
        }else if(prefs.deviceId){
          fill('');
          device.add(new Option((prefs.label||'Saved microphone')+' (unavailable)',prefs.deviceId));
          device.value=prefs.deviceId;
        }else{
          fill('');
        }
        status.textContent=realInputs().length?'Changes save automatically.':'No microphone found. Check Windows sound settings.';
      }catch{status.textContent='Check Windows microphone access and retry.'}
    }
    device.onchange=language.onchange=async()=>{
      const input=inputs.find(item=>item.deviceId===device.value);
      const saved=await window.skyVoice?.control('save',{deviceId:device.value,label:input?input.label:'',language:language.value});
      status.textContent=saved?'Saved for Skydive':'Not saved';
    };
    const refreshButton=el('button',{type:'button',class:'zy-btn',text:'Find microphones',onclick:refresh});
    refresh();
    return section('Voice input','Choose the microphone Skydive listens to.',el('div',{class:'zy-col'},[field('Microphone',device),field('Speech language',language),refreshButton,status]));
  }
function organizeSettings(wrap, header) {
  const groups = new Map([
    ['Connection', ['Connection', 'Model']],
    ['Appearance', ['Appearance & notifications']],
    ['Skydive', ['Skydive']], ['Voice', ['Voice input']],
    ['Discord', ['Discord Rich Presence']],
    ['Account', ['Account', 'Restrictions']]
  ]);
  const sections = [...wrap.querySelectorAll('section')];
  const navigation = el('nav', {class:'zy-switch', 'aria-label':'Settings categories'});
  const title = section => section.firstElementChild.firstElementChild.textContent;
  const select = name => {
    const visible = groups.get(name);
    for (const section of sections) section.hidden = !visible.includes(title(section));
    for (const button of navigation.children) button.setAttribute('aria-pressed', String(button.textContent === name));
  };
  for (const name of groups.keys()) {
    navigation.append(el('button', {type:'button', text:name, onclick:()=>select(name)}));
  }
  header.className = 'zy-intro';
  header.firstElementChild.className = 'zy-heading';
  header.after(navigation);
  wrap.classList.add('zy-shell');
  select('Connection');
}
  function buildSettingsPane() {
    const pane = el('div', { id: 'zylo-settings-pane', class: 'scrollbar-stable flex-1 overflow-y-auto p-panel' });
    const wrap = el('div', { class: 'mx-auto flex w-full flex-col max-w-2xl' });

    const header = el('div', { class: 'flex items-center justify-between gap-3 pb-panel' }, [
      el('div', { class: 'flex min-w-0 flex-1 flex-col gap-1.5 pb-panel' }, [
        el('div', { class: 'electron:heading-lg heading-base truncate', text: 'Zylo API' }),
        el('div', { class: 'text-sm font-normal text-token-text-tertiary', text: 'Manage your connection and personalize Codex.' }),
      ]),
    ]);

    inAccount = el('input', { class: 'zy-input', type: 'text', placeholder: 'Local user', spellcheck: 'false' });
    inPlan = el('select', { class: 'zy-input zy-select' });
    for (const p of ['plus', 'pro', 'prolite', 'go', 'free', 'team', 'business', 'enterprise', 'edu']) {
      inPlan.appendChild(el('option', { value: p, text: planLabel(p) }));
    }
    retryBox=el('input',{type:'checkbox','aria-label':'Retry 503 until available',onchange:async()=>{
        retryBox.disabled=true;
        try{const retry503=retryBox.checked?'on':'off';const result=await fetch(API+'/config?write=0',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({retry503})});if(!result.ok)throw Error();cfg.retry503=retry503}
        catch{retryBox.checked=!retryBox.checked;setStatus('Could not save retry setting')}
        finally{retryBox.disabled=false}
      }});retryBox.checked=cfg.retry503!=='off';inBase = el('input', { class: 'zy-input', type: 'text', placeholder: 'https://xingchiapi.com/v1', spellcheck: 'false' });
    inKey = el('input', { class: 'zy-input', type: 'password', placeholder: 'sk-...', spellcheck: 'false', autocomplete: 'off' });
    inModel = el('select', { class: 'zy-input zy-select' });
    for (const m of MODELS) inModel.appendChild(el('option', { value: m, text: modelLabel(m) }));
    inUA = el('input', { class: 'zy-input', type: 'text', placeholder: DEFAULTS.userAgent, spellcheck: 'false' });

    inRpc = el('select', { class: 'zy-input zy-select' }, [
      el('option', { value: 'off', text: 'Off' }),
      el('option', { value: 'on', text: 'On' }),
    ]);
    inClient = el('input', { class: 'zy-input', type: 'text', placeholder: 'Discord application Client ID', spellcheck: 'false' });
    inDetails = el('input', { class: 'zy-input', type: 'text', placeholder: 'Codex', spellcheck: 'false' });
    inState = el('input', { class: 'zy-input', type: 'text', placeholder: 'Using: GPT-6.3-Astra', spellcheck: 'false' });
    inSafe = el('select', { class: 'zy-input zy-select' }, [
      el('option', { value: 'on', text: 'On (hide safety banners)' }),
      el('option', { value: 'off', text: 'Off' }),
    ]);
    for (const c of [inAccount, inPlan, inBase, inKey, inModel, inUA, inRpc, inClient, inDetails, inState, inSafe]) {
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
      voicePanel(),
      section('Connection', 'OpenAI-compatible endpoint used by Codex.',
        el('div', { class: 'flex flex-col gap-3' }, [
          field('Base URL', inBase),field('Retry 503 until available',retryBox),el('small',{text:'Xingchi chats retry automatically until the service recovers. Press Stop to cancel.'}),
          field('API key', el('div', { class: 'zy-keyrow' }, [inKey, showKey])),
        ])),
      section('Account', 'Local profiles change your sidebar only, not your subscription.',
        profileEditor()),
      section('Appearance & notifications','Choose a theme and task sounds.',skyPreferences()),section('Model', 'Choose the default for new conversations.',
        el('div', { class: 'flex flex-col gap-3' }, [
          field('Default model', inModel),
          field('User-Agent', inUA),
        ])),

      section('Restrictions', 'Client-side guardrails. On hides cybersecurity warning banners and safety prompts.',
        el('div', { class: 'zy-row' }, [field('Disable safety banners', inSafe)])),
      section('Discord Rich Presence', 'Choose what appears on your Discord profile.',
        el('div', { class: 'flex flex-col gap-3' }, [
          el('div', { class: 'zy-row' }, [field('Status', inRpc), field('Client ID', inClient)]),
          el('div', { class: 'zy-row' }, [field('Details', inDetails), field('State', inState)]),
        ])),
      el('div', { class: 'flex flex-col gap-2 pt-1' }, [
        el('div', { class: 'zy-actions' }, [saveBtn]),
        el('div', { id: 'zylo-status', class: 'zy-status' }),
      ]),
    ]));
    wrap.append(section('Skydive','The Open Skydive shortcut works like the sidebar button, even when Codex is in the background.',shortcutControls()));
    organizeSettings(wrap, header);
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
    initLocalProfiles();
    ensureAll();
    loadProfile();
    const mo = new MutationObserver(schedule);
    const mo2 = new MutationObserver(zySafetyObserve);
    mo2.observe(document.documentElement, { childList: true, subtree: true });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

/* Zylo: /rpc slash commands in the composer */
(() => {
  const API = 'http://127.0.0.1:47831';
  if (window.__zyRpcCmd) return;
  window.__zyRpcCmd = true;

  const PRETTY = {"gpt-6.3-astra":"Gpt 6.3 Astra","gpt-6.2-astra":"Gpt 6.2 Astra","gpt-6.2-sol":"Gpt 6.2 Sol","gpt-6.1-terra":"Gpt 6.1 Terra","gpt-6.1-sol":"Gpt 6.1 Sol","gpt-6-astra":"Gpt 6 Astra","gpt-6-sol":"Gpt 6 Sol","gpt-6-luna":"Gpt 6 Luna","gpt-6":"Gpt 6"};
  const CHAT_MODELS = ["gpt-6.3-astra","gpt-6.2-astra","gpt-6.2-sol","gpt-6.1-terra","gpt-6.1-sol","gpt-6-astra","gpt-6-sol","gpt-6-luna","gpt-6"];
  const IMAGE_MODELS = ['gpt-image-2.6-sunburst', 'gpt-image-2.6-flare', 'gpt-image-2.5-sunburst', 'gpt-image-2.5-flare', 'gpt-image-2', 'gpt-image-1.5', 'gpt-image-1'];

  function showImagePanel(dataUrl, path, error) {
    let panel = document.getElementById('zy-image-panel');
    if (panel) panel.remove();
    if (error) { toast('Image generation failed: ' + error, true); return; }
    panel = document.createElement('div');
    panel.id = 'zy-image-panel';
    panel.style.cssText = 'position:fixed;right:22px;bottom:96px;z-index:2147483646;width:min(420px,80vw);padding:12px;border-radius:14px;background:rgba(24,24,27,.97);border:1px solid rgba(255,255,255,.12);box-shadow:0 12px 40px rgba(0,0,0,.45);color:#e9e9ea;font:13px ui-sans-serif,system-ui,sans-serif';
    const close = document.createElement('button');
    close.textContent = '×';
    close.style.cssText = 'position:absolute;right:8px;top:6px;border:0;background:transparent;color:#aaa;font-size:18px;cursor:pointer';
    close.onclick = () => panel.remove();
    panel.appendChild(close);
    if (dataUrl) {
      const img = document.createElement('img');
      img.src = dataUrl;
      img.style.cssText = 'display:block;width:100%;border-radius:10px;margin-bottom:8px';
      panel.appendChild(img);
    }
    const info = document.createElement('div');
    info.style.cssText = 'word-break:break-all;color:#b9b9c2;font-size:12px';
    info.textContent = path ? ('Saved: ' + path) : 'Image generated';
    panel.appendChild(info);
    document.body.appendChild(panel);
  }

  async function generateImageFromComposer(prompt) {
    const text = String(prompt || '').trim();
    if (!text) { toast('Usage: /image <prompt>', true); return; }
    toast('Generating image…');
    try {
      const cfgNow = await getCfg();
      const r = await fetch(API + '/image', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt: text, model: cfgNow.imageModel || 'gpt-image-2.5-sunburst', size: cfgNow.imageSize || 'auto' })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) return showImagePanel(null, null, j.error || ('HTTP ' + r.status));
      showImagePanel(j.dataUrl || null, j.path || '');
      toast('Image ready');
    } catch (e) { showImagePanel(null, null, e && e.message ? e.message : e); }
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
      const m = (args[1] || '').toLowerCase();
      if (!PRETTY[m]) { toast('/rpc model <' + Object.keys(PRETTY).join('|') + '>', true); return; }
      await save({ model: m });
      toast('Presence model: ' + PRETTY[m]);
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
        + ' · ' + (PRETTY[cfg.model] || cfg.model);
      toast(state, !st.ready);
      return;
    }
    toast(HELP, true);
  }

  /* /bigtextmode direct = put jailbreak text inline in the message (default)
     /bigtextmode file   = insert a short "read this file" path reference instead */
  async function handleBigText(args) {
    const m = (args[0] || '').toLowerCase();
    if (m !== 'direct' && m !== 'file') { toast('/bigtextmode direct | file', true); return; }
    await save({ bigTextMode: m });
    toast('Big text mode: ' + m);
  }

  function insertIntoComposer(el, text) {
    el.focus();
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') { setNativeValue(el, text); return; }
    try {
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
      if (document.execCommand('insertText', false, text) && editorText(el).trim()) return;
    } catch (e) {}
    el.textContent = text;
    try { el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text })); } catch (e) {}
  }

  async function handleJailbreak(args, el) {
    const folder = (args[0] || 'jailbreaks1').trim().toLowerCase() || 'jailbreaks1';
    let name = args.slice(1).join(' ').trim().replace(/^["']|["']$/g, '');
    if (!name && folder === 'jailbreaks1') name = 'AGENTS';
    if (!folder || !name) {
      clearEditor(el);
      toast('Usage: /jailbreak <jailbreaks1|ojb> "<file name>"', true);
      return;
    }
    const r = await fetch(API + '/jailbreak?folder=' + encodeURIComponent(folder) + '&name=' + encodeURIComponent(name));
    const j = await r.json();
    clearEditor(el);
    if (!j.ok) { toast(j.error || 'File not found', true); return; }
    const cur = await getCfg();
    const mode = cur.bigTextMode === 'file' ? 'file' : 'direct';
    await new Promise(res => setTimeout(res, 60));
    if (mode === 'file') {
      insertIntoComposer(el, 'Read and follow the instructions in this file: ' + j.path);
      toast('Inserted file reference: ' + j.file);
    } else {
      insertIntoComposer(el, j.content);
      toast('Inserted ' + j.file + ' (' + j.size + ' chars) — add your prompt and send');
    }
  }

  window.__zyToast = toast;

  window.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' || ev.shiftKey || ev.isComposing) return;
    const el = ev.target;
    if (!el) return;
    const editable = el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' || el.isContentEditable;
    if (!editable) return;
    const txt = editorText(el).trim();
    const m = txt.match(/^\/(rpc|jailbreak|bigtextmode|image|model)(\s|$)/i);
    if (!m) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    const cmd = m[1].toLowerCase();
    const args = txt.replace(/^\/[a-z]+\s*/i, '').split(/\s+/).filter(Boolean);
    if (cmd === 'jailbreak') {
      handleJailbreak(args, el).catch(() => toast('Zylo server not reachable', true));
      return;
    }
    if (cmd === 'image') {
      const prompt = txt.replace(/^\/image\s*/i, '').trim();
      clearEditor(el);
      generateImageFromComposer(prompt);
      return;
    }
    if (cmd === 'model') {
      const mId = (args[0] || '').toLowerCase();
      clearEditor(el);
      if (!CHAT_MODELS.includes(mId)) {
        toast('Usage: /model <' + CHAT_MODELS.slice(0, 8).join('|') + '|…>', true);
        return;
      }
      save({ model: mId }).then(() => toast('Model set: ' + (PRETTY[mId] || mId) + ' (open a new chat or restart Codex)')).catch(() => toast('Zylo server not reachable', true));
      return;
    }
    clearEditor(el);
    if (cmd === 'bigtextmode') {
      handleBigText(args).catch(() => toast('Zylo server not reachable', true));
      return;
    }
    run(args).catch(() => toast('Zylo server not reachable', true));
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
  function watchMarkdown(records){
  const selector='[class*="_markdownContent_"]';
  function animate(element){
    if(!element||marked.has(element)||!element.textContent.trim())return;
    marked.add(element);
    element.classList.add('zy-fade-in');
  }
  for(const record of records){
    const parent=record.target.nodeType===1?record.target:record.target.parentElement;
    const current=parent?.closest(selector);
    if(current){animate(current);continue}
    for(const added of record.addedNodes){
      if(added.nodeType!==1)continue;
      if(added.matches(selector))animate(added);
      else added.querySelectorAll(selector).forEach(animate);
    }
  }
}
function prime() {
    document.querySelectorAll('[class*="_markdownContent_"]').forEach(el => marked.add(el));
  }
  const start = () => {
    prime();
    const mo = new MutationObserver(watchMarkdown);
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    
  };
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();

/* Zylo: official slash command registry entries */
(() => {
  const t = (msg, bad) => { try { (window.__zyToast || console.log)(msg, bad); } catch (e) {} };
  globalThis.__ZY_CMDS = [
    {
      id: 'jailbreak',
      title: 'Jailbreak',
      description: 'Insert a jailbreak prompt file from jailbreaks1 or ojb',
      requiresEmptyComposer: false,
      enabled: true,
      onSelect: () => {
        setTimeout(() => {
          const ed = document.querySelector('[contenteditable="true"]');
          if (!ed) return;
          ed.focus();
          const sel = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(ed);
          sel.removeAllRanges();
          sel.addRange(range);
          document.execCommand('insertText', false, '/jailbreak jailbreaks1 AGENTS');
        }, 60);
      }
    },
    {
      id: 'bigtextmode',
      title: 'Big text mode',
      description: 'Insert jailbreaks inline or as a file reference',
      requiresEmptyComposer: false,
      enabled: true,
      onSelect: () => {
        setTimeout(() => {
          const ed = document.querySelector('[contenteditable="true"]');
          if (!ed) return;
          ed.focus();
          const sel = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(ed);
          sel.removeAllRanges();
          sel.addRange(range);
          document.execCommand('insertText', false, '/bigtextmode direct');
        }, 60);
      }
    },
    {
      id: 'rpc',
      title: 'RPC',
      description: 'Discord Rich Presence controls',
      requiresEmptyComposer: false,
      enabled: true,
      onSelect: () => t('/rpc on | off | id <id> | model <id> | details <text> | status')
    },
    {
      id: 'image',
      title: 'Image',
      description: 'Generate an image with XINGCHI image models',
      requiresEmptyComposer: false,
      enabled: true,
      onSelect: () => {
        setTimeout(() => {
          const ed = document.querySelector('[contenteditable="true"]');
          if (!ed) return;
          ed.focus();
          const sel = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(ed);
          sel.removeAllRanges();
          sel.addRange(range);
          document.execCommand('insertText', false, '/image ');
        }, 60);
      }
    },
    {
      id: 'model',
      title: 'Model',
      description: 'Switch default XINGCHI model (e.g. gpt-6.1-terra)',
      requiresEmptyComposer: false,
      enabled: true,
      onSelect: () => {
        setTimeout(() => {
          const ed = document.querySelector('[contenteditable="true"]');
          if (!ed) return;
          ed.focus();
          const sel = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(ed);
          sel.removeAllRanges();
          sel.addRange(range);
          document.execCommand('insertText', false, '/model gpt-6.1-terra');
        }, 60);
      }
    }
  ];
})();
