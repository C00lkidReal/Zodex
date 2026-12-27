(() => {
  const version = '2.1.1';
  const key = 'zodex.release.dismissed';
  function showNotes() {
    if (window.top !== window || document.documentElement.matches('.compact-window') || document.querySelector('#zodex-release')) return;
    try { if (localStorage.getItem(key) === version) return; } catch {}
    const dialog = document.createElement('dialog');
    dialog.id = 'zodex-release';
    dialog.setAttribute('aria-labelledby', 'release-title');
    dialog.innerHTML = `
      <style>
        #zodex-release { margin:auto; width:min(440px,92vw); max-height:90vh; overflow:auto; padding:26px; color:var(--color-token-foreground,CanvasText); background:var(--color-token-bg-primary,Canvas); border:1px solid color-mix(in srgb,currentColor 14%,transparent); border-radius:20px; box-shadow:0 24px 72px #0003; font:inherit; -webkit-app-region:no-drag }
        #zodex-release::backdrop {background:#0005;backdrop-filter:blur(4px)}
        #zodex-release form {display:flex;justify-content:flex-end;border-top:1px solid color-mix(in srgb,currentColor 10%,transparent);padding-top:16px}
        #zodex-release form button {display:inline-flex;align-items:center;justify-content:center;text-align:center;line-height:20px;min-height:36px}
        #zodex-release form button:hover {opacity:.88}
        #zodex-release small {font-weight:600;letter-spacing:.09em;opacity:.65}
        #zodex-release h2 {font-size:24px;font-weight:600;margin:5px 0 16px}
        #zodex-release p {font-size:14px;line-height:1.5;margin:12px 0}
        #zodex-release aside {background:color-mix(in srgb,currentColor 6%,transparent);padding:12px;border-radius:12px;margin:18px 0;font-size:14px}
        #zodex-release button {display:block;margin-left:auto;padding:8px 20px;border-radius:24px;background:var(--color-token-foreground,CanvasText);color:var(--color-token-bg-primary,Canvas);font-weight:600;cursor:pointer}
      </style>
      <small>Zodex &middot; ${version}</small>
      <h2 id="release-title">What's new</h2>
      <p><b>Automatic retries.</b> Temporary connection errors retry before output starts. Rate limits wait at least a minute. Change this in Zylo API &gt; Connection.</p>
      <p><b>Models and themes.</b> Use /models or /connect to choose a model or provider. Themes are back in Appearance.</p>
      <p><b>Startup.</b> New local profiles open as Guest automatically. Long model names have more room in the composer.</p>
      <aside>Automatic updates are coming in the next update.</aside>
      <form method="dialog"><button autofocus>Got it</button></form>`;
    dialog.addEventListener('close', () => {
      try { localStorage.setItem(key, version); } catch {}
      dialog.remove();
    }, {once:true});
    document.body.append(dialog);
    dialog.showModal();
  }
  if (document.readyState === 'complete') showNotes();
  else window.addEventListener('load', showNotes, {once:true});
})();
