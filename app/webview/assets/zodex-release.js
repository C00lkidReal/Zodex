(() => {
  const version = '2.2.0';
  const key = 'zodex.release.dismissed';
  function showNotes(manual=false) {
    if (window.top !== window || document.documentElement.matches('.compact-window') || document.querySelector('#zodex-release')) return;
    if (!manual) {
      if (document.hidden) {
        document.addEventListener('visibilitychange', () => showNotes(), {once:true});
        return;
      }
      try {
        if (localStorage.getItem(key) === version) return;
        localStorage.setItem(key, version);
      } catch { return; }
      const notice = document.createElement('div');
      notice.id = 'zodex-release-notice';
      notice.setAttribute('role', 'status');
      notice.style.cssText = 'position:fixed;top:48px;right:16px;z-index:10000;display:flex;align-items:center;gap:14px;padding:10px 14px;border-radius:14px;background:var(--color-token-bg-primary,Canvas);color:var(--color-token-foreground,CanvasText);box-shadow:0 3px 18px #0003;-webkit-app-region:no-drag';
      notice.innerHTML = `<button type="button">What's new in Zodex ${version}</button><button type="button" aria-label="Dismiss">&times;</button>`;
      notice.firstElementChild.onclick = () => showNotes(true);
      notice.lastElementChild.onclick = () => notice.remove();
      document.body.append(notice);
      setTimeout(() => notice.remove(), 6000);
      return;
    }
    document.getElementById('zodex-release-notice')?.remove();
    const dialog = document.createElement('dialog');
    dialog.id = 'zodex-release';
    dialog.setAttribute('aria-labelledby', 'release-title');
    dialog.innerHTML = `
      <style>
        #zodex-release { margin:auto; width:min(440px,92vw); max-height:90vh; overflow:auto; padding:26px; color:var(--color-token-foreground,CanvasText); background:var(--color-token-bg-primary,Canvas); border:1px solid color-mix(in srgb,currentColor 14%,transparent); border-radius:20px; box-shadow:0 24px 72px #0003; font:inherit; -webkit-app-region:no-drag }
        #zodex-release::backdrop {background:#0005}
        #zodex-release section[hidden] {display:none!important}
        #zodex-release footer {display:flex;justify-content:flex-end;border-top:1px solid color-mix(in srgb,currentColor 10%,transparent);padding-top:16px}
        #zodex-release footer button {display:inline-flex;align-items:center;justify-content:center;text-align:center;line-height:20px;min-height:36px}
        #zodex-release footer button:hover {opacity:.88}
        #zodex-release small {font-weight:600;letter-spacing:.09em;opacity:.65}
        #zodex-release h2 {font-size:24px;font-weight:600;margin:5px 0 16px}
        #zodex-release p {font-size:14px;line-height:1.5;margin:12px 0}
        #zodex-release aside {background:color-mix(in srgb,currentColor 6%,transparent);padding:12px;border-radius:12px;margin:18px 0;font-size:14px}
        #zodex-release button {display:block;margin-left:auto;padding:8px 20px;border-radius:24px;background:var(--color-token-foreground,CanvasText);color:var(--color-token-bg-primary,Canvas);font-weight:600;cursor:pointer}
      </style>
      <small>Zodex &middot; <select aria-label="Release version" style="padding:6px;border-radius:8px;background:var(--color-token-bg-primary,Canvas);color:inherit"><option>${version}</option><option>2.1.3</option><option>2.1.2</option><option>2.1.1</option><option>2.1.0</option><option>2.0.0</option></select></small>
      <h2 id="release-title">What's new</h2>
      <section><p><b>Appearance.</b> Explore the built-in themes, try the 2018 galaxy or create your own palette.</p>
      <p><b>Zylo Settings → Others.</b> FJlevrais’s agent dashboard, usage, cost estimates, live context and checkpoints.</p>
      <p><b>Updates.</b> Use Update next to your profile to check for verified app packages.</p></section>
      <section hidden><p><b>Changelog.</b> A small notice appears once per version and disappears after six seconds. Reopen this history from Zylo Settings &gt; Appearance.</p>
      <p><b>Display.</b> Reduced Settings redraws and removed repeated chat fades to help prevent flickering.</p></section>
      <section hidden><p><b>Startup.</b> Skydive loads when you open it. Chat rendering and request processing do less work.</p>
      <p><b>Connection.</b> Check recent provider responses with the optional status indicator. Temporary 503 errors get additional retries.</p>
      <p><b>Controls.</b> Choose Max effort or use the version menu above to revisit earlier updates.</p></section>
      <section hidden><p><b>Automatic retries.</b> Temporary connection errors retry before output starts. Rate limits wait at least a minute. Change this in Zylo Settings &gt; Connection.</p>
      <p><b>Models and themes.</b> Use /models or /connect to choose a model or provider. Themes are back in Appearance.</p>
      <p><b>Startup.</b> New local profiles open as Guest automatically. Long model names have more room in the composer.</p>
      </section>
      <section hidden><p><b>Automatic retries.</b> Retry temporary 503 errors until recovery or cancellation.</p><p><b>Effort controls.</b> Preview effort as you drag.</p><p><b>Skydive beta.</b> Customize shortcuts and remember the overlay position.</p></section>
      <section hidden><p><b>Zylo Settings.</b> Connect your own compatible provider and choose a model.</p><p><b>Desktop tools.</b> Slash commands and Discord Rich Presence.</p></section>
      <footer><button type="button" autofocus>Got it</button></footer>`;
    const selector=dialog.querySelector('select');
    selector.onchange=()=>dialog.querySelectorAll('section').forEach((section,index)=>section.hidden=index!==selector.selectedIndex);
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove(), {once:true});
    document.body.append(dialog);
    dialog.showModal();
  }
  window.zodexChangelog=()=>showNotes(true);
  if (document.readyState === 'complete') showNotes();
  else window.addEventListener('load', ()=>showNotes(), {once:true});
})();
