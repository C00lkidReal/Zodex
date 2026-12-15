/* === Zodex: local settings/config server + isolated home === */
;(function () {
  try {
    var http = require('http');
    var fs = require('fs');
    var os = require('os');
    var path = require('path');
    // Keep Zodex completely separate from a normal Codex install:
    // all config, auth and app state live under ~/.zodex and %APPDATA%\Zodex.
    var dir = path.join(os.homedir(), '.zodex');
    try { fs.mkdirSync(dir, { recursive: true }); } catch (e) {}
    try { process.env.CODEX_HOME = dir; } catch (e) {}
    var zodexUserData = '';
    try { zodexUserData = path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Zodex'); } catch (e) {}
    try { process.env.CODEX_ELECTRON_USER_DATA_PATH = zodexUserData; } catch (e) {}
    try {
      var electronApp = require('electron').app;
      if (electronApp && zodexUserData) {
        try { electronApp.setPath('userData', zodexUserData); } catch (e) {}
      }
    } catch (e) {}
    var cfgPath = path.join(dir, 'config.toml');
    var profPath = path.join(dir, 'zylo-settings.json');
    var MODEL_IDS = ['gpt-6.3-astra', 'gpt-6.2-astra', 'gpt-6-astra', 'gpt-6.2-sol', 'gpt-6.1-sol', 'gpt-6-sol'];
    var MODEL_LABELS = {
      'gpt-6.3-astra': 'GPT-6.3-Astra',
      'gpt-6.2-astra': 'GPT-6.2-Astra',
      'gpt-6-astra': 'GPT-6-Astra',
      'gpt-6.2-sol': 'GPT-6.2-Sol',
      'gpt-6.1-sol': 'GPT-6.1-Sol',
      'gpt-6-sol': 'GPT-6-Sol'
    };
    var DEFAULTS = {
      baseUrl: 'https://xingchiapi.com/v1',
      apiKey: '',
      model: 'gpt-6.3-astra',
      enabledModels: 'gpt-6.3-astra,gpt-6.2-astra,gpt-6-astra,gpt-6.2-sol,gpt-6.1-sol,gpt-6-sol',
      userAgent: 'dsh/0.1.5',
      account: '.zylodev',
      plan: 'plus',
      discordRpc: 'off',
      discordClientId: '',
      discordDetails: '',
      discordState: '',
      discordLargeImage: 'codex',
      rpcModel: 'auto',
      bigTextMode: 'direct',
      disableSafety: 'on'
    };
    function parseEnabledModels(v) {
      var raw = String(v || '').split(',');
      var out = [];
      for (var i = 0; i < raw.length; i++) {
        var id = raw[i].trim().toLowerCase();
        if (MODEL_IDS.indexOf(id) >= 0 && out.indexOf(id) < 0) out.push(id);
      }
      return out.length ? out : MODEL_IDS.slice();
    }
    // Enforce the GPT-only catalog: non-GPT ids (DeepSeek etc.) can never be
    // saved as the Codex model or RPC model.
    function sanitizeSettings(o) {
      o = o || {};
      var en = parseEnabledModels(o.enabledModels);
      o.enabledModels = en.join(',');
      if (MODEL_IDS.indexOf(o.model) < 0 || en.indexOf(o.model) < 0) o.model = en[0];
      if (o.rpcModel !== 'auto' && en.indexOf(o.rpcModel) < 0) o.rpcModel = 'auto';
      if (!o.rpcModel) o.rpcModel = 'auto';
      return o;
    }
    function readSettings() {
      var o = {};
      for (var k in DEFAULTS) o[k] = DEFAULTS[k];
      try {
        var j = JSON.parse(fs.readFileSync(profPath, 'utf8'));
        for (var k2 in DEFAULTS) if (typeof j[k2] === 'string') o[k2] = j[k2];
      } catch (e) {}
      return sanitizeSettings(o);
    }
    function tomlStr(v) {
      return JSON.stringify(String(v == null ? '' : v));
    }
    function writeConfig(s) {
      s = sanitizeSettings(s);
      fs.mkdirSync(dir, { recursive: true });
      var old = '';
      try { old = fs.readFileSync(cfgPath, 'utf8'); } catch (e) {}
      try {
        if (old && !fs.existsSync(cfgPath + '.bak-zylo')) fs.writeFileSync(cfgPath + '.bak-zylo', old);
      } catch (e) {}
      // Keep everything the app wrote; only replace our keys and provider block.
      var keep = [];
      var seenSection = false;
      var skipping = false;
      var lines = (old || '').replace(/\r\n/g, '\n').split('\n');
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        if (line.trim() === '# Managed by the Zylo settings panel (Codex desktop).') continue;
        var sec = line.match(/^\s*\[([^\]]+)\]\s*$/);
        if (sec) {
          seenSection = true;
          var name = sec[1].trim();
          skipping = name === 'model_providers.xingchiapi' || name.indexOf('model_providers.xingchiapi.') === 0;
        }
        if (skipping) continue;
        if (!seenSection && /^\s*(model|model_provider)\s*=/.test(line)) continue;
        keep.push(line);
      }
      var body = keep.join('\n').replace(/\n{3,}/g, '\n\n').trim();
      var out = 'model = ' + tomlStr(s.model) + '\n'
        + 'model_provider = "xingchiapi"\n'
        + (body ? body + '\n' : '')
        + '\n[model_providers.xingchiapi]\n'
        + 'name = "XINGCHIAPI"\n'
        + 'base_url = ' + tomlStr(s.baseUrl) + '\n'
        + 'wire_api = "responses"\n'
        + 'experimental_bearer_token = ' + tomlStr(s.apiKey) + '\n'
        + 'requires_openai_auth = false\n'
        + '\n[model_providers.xingchiapi.http_headers]\n'
        + 'User-Agent = ' + tomlStr(s.userAgent) + '\n';
      fs.writeFileSync(cfgPath, out, 'utf8');
    }
    var discord = (function () {
      var net = require('net');
      var path = require('path');
      var sock = null, ready = false, active = false, currentKey = '', buf = Buffer.alloc(0);
      var reconnectTimer = null, clientCfg = null;

      function pipePaths() {
        var out = [];
        if (process.platform === 'win32') {
          for (var i = 0; i < 10; i++) out.push('\\\\?\\pipe\\discord-ipc-' + i);
        } else {
          var base = process.env.XDG_RUNTIME_DIR || process.env.TMPDIR || process.env.TMP || process.env.TEMP || '/tmp';
          for (var j = 0; j < 10; j++) out.push(path.join(base, 'discord-ipc-' + j));
        }
        return out;
      }
      function frame(op, obj) {
        var body = Buffer.from(JSON.stringify(obj), 'utf8');
        var head = Buffer.alloc(8);
        head.writeInt32LE(op, 0);
        head.writeInt32LE(body.length, 4);
        return Buffer.concat([head, body]);
      }
      function prettyModel(m) {
        return Object.prototype.hasOwnProperty.call(MODEL_LABELS, m) ? MODEL_LABELS[m] : MODEL_LABELS['gpt-6.3-astra'];
      }
      function rpcModelId(cfg) {
        cfg = cfg || {};
        var en = parseEnabledModels(cfg.enabledModels);
        var pick = cfg.rpcModel && cfg.rpcModel !== 'auto' ? cfg.rpcModel : cfg.model;
        if (en.indexOf(pick) < 0) pick = en[0];
        return pick;
      }
      function activity(cfg) {
        var modelName = prettyModel(rpcModelId(cfg));
        var act = {
          state: (cfg.discordState && String(cfg.discordState).trim()) || ('Using: ' + modelName),
          timestamps: { start: Date.now() },
          instance: false
        };
        var d = (cfg.discordDetails || '').trim();
        if (d && d.toLowerCase() !== 'codex') act.details = d;
        var asset = cfg.discordLargeImage || 'codex';
        if (asset) act.assets = { large_image: asset, large_text: 'Codex' };
        return act;
      }
      function pushActivity() {
        if (!sock || !ready || !clientCfg) return;
        try {
          sock.write(frame(1, {
            cmd: 'SET_ACTIVITY',
            args: { pid: process.pid, activity: activity(clientCfg) },
            nonce: String(Date.now()) + '-' + Math.random().toString(16).slice(2)
          }));
        } catch (e) {}
      }
      function clearReconnect() {
        if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
      }
      function scheduleReconnect() {
        clearReconnect();
        if (!active) return;
        reconnectTimer = setTimeout(function () {
          reconnectTimer = null;
          if (active) connect();
        }, 15000);
        if (reconnectTimer.unref) reconnectTimer.unref();
      }
      function connect() {
        if (!active || !clientCfg) return;
        var paths = pipePaths();
        var idx = 0;
        function attempt() {
          if (!active) return;
          if (idx >= paths.length) { scheduleReconnect(); return; }
          var p = paths[idx++];
          var s;
          try { s = net.connect(p); } catch (e) { attempt(); return; }
          var opened = false;
          buf = Buffer.alloc(0);
          s.on('connect', function () {
            opened = true;
            sock = s;
            ready = false;
            try { s.write(frame(0, { v: 1, client_id: clientCfg.discordClientId })); } catch (e) {}
          });
          s.on('data', function (d) {
            buf = Buffer.concat([buf, d]);
            while (buf.length >= 8) {
              var len = buf.readInt32LE(4);
              if (len < 0 || len > 1048576) { buf = Buffer.alloc(0); break; }
              if (buf.length < 8 + len) break;
              var raw = buf.slice(8, 8 + len).toString('utf8');
              buf = buf.slice(8 + len);
              try {
                var msg = JSON.parse(raw);
                if (msg && (msg.evt === 'READY' || msg.cmd === 'DISPATCH')) {
                  ready = true;
                  pushActivity();
                }
              } catch (e) {}
            }
          });
          s.on('error', function () {
            if (!opened) { try { s.destroy(); } catch (e) {} attempt(); }
          });
          s.on('close', function () {
            if (sock === s) { sock = null; ready = false; scheduleReconnect(); }
          });
        }
        attempt();
      }
      function stop() {
        active = false;
        clearReconnect();
        if (sock) { try { sock.destroy(); } catch (e) {} }
        sock = null; ready = false; buf = Buffer.alloc(0);
      }
      function apply(cfg) {
        var key = cfg && cfg.discordRpc === 'on' && cfg.discordClientId
          ? [cfg.discordClientId, cfg.discordDetails || '', cfg.discordState || '', cfg.rpcModel || 'auto', rpcModelId(cfg), cfg.discordLargeImage || 'codex'].join('|')
          : '';
        if (key === currentKey) {
          if (key && ready) pushActivity();
          return;
        }
        currentKey = key;
        stop();
        if (!key) return;
        clientCfg = cfg;
        active = true;
        connect();
      }
      return {
        apply: apply,
        status: function () {
          return {
            clientId: (clientCfg && clientCfg.discordClientId) || '',
            asset: (clientCfg && clientCfg.discordLargeImage) || 'codex',
            model: prettyModel(rpcModelId(clientCfg || readSettings())),
            connecting: active,
            ready: ready
          };
        }
      };
    })();

    try {
      var curCfg = '';
      try { curCfg = fs.readFileSync(cfgPath, 'utf8'); } catch (e) {}
      if (!curCfg || curCfg.indexOf('model_provider = "xingchiapi"') < 0 || curCfg.indexOf('experimental_bearer_token') < 0) {
        writeConfig(readSettings());
      }
    } catch (e) {}
    try { discord.apply(readSettings()); } catch (e) {}
    var srv = http.createServer(function (req, res) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', 'content-type');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
      var body = '';
      req.on('data', function (c) { if (body.length < 1000000) body += c; });
      req.on('end', function () {
        try {
          var u = new URL(req.url, 'http://127.0.0.1');
          if (u.pathname === '/profile' && req.method === 'GET') {
            var ps = readSettings();
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(JSON.stringify({ email: ps.account, planType: ps.plan }));
            return;
          }
          if (u.pathname === '/config' && req.method === 'GET') {
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(JSON.stringify(readSettings()));
            return;
          }
          if (u.pathname === '/discord' && req.method === 'GET') {
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(JSON.stringify(discord.status()));
            return;
          }
          if (u.pathname === '/jailbreak' && req.method === 'GET') {
            function jb(data) {
              res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify(data));
            }
            try {
              var folder = (u.searchParams.get('folder') || '').trim().toLowerCase();
              var name = (u.searchParams.get('name') || '').trim();
              if (folder !== 'jailbreaks1' && folder !== 'ojb') {
                jb({ ok: false, error: 'Unknown folder "' + folder + '". Use: jailbreaks1 or ojb' });
                return;
              }
              if (!name) { jb({ ok: false, error: 'Missing file name' }); return; }
              // Bundled jailbreaks ship with the app in resources/jailbreaks.
              // Legacy OneDrive folder is only used as a fallback.
              var bases = [];
              try { if (process.resourcesPath) bases.push({ dir: path.join(process.resourcesPath, 'jailbreaks'), source: 'bundled' }); } catch (e) {}
              try {
                var electronApp = require('electron').app;
                if (electronApp && electronApp.getAppPath) {
                  bases.push({ dir: path.join(path.dirname(electronApp.getAppPath()), 'jailbreaks'), source: 'bundled' });
                }
              } catch (e) {}
              try { bases.push({ dir: path.join(path.dirname(process.execPath), 'resources', 'jailbreaks'), source: 'bundled' }); } catch (e) {}
              bases.push({ dir: path.join(os.homedir(), 'OneDrive', '\u0420\u0430\u0431\u043e\u0447\u0438\u0439 \u0441\u0442\u043e\u043b'), source: 'local' });
              var jdir = null, files = [], source = '';
              for (var bi = 0; bi < bases.length && !jdir; bi++) {
                try {
                  var cand = path.join(bases[bi].dir, folder);
                  if (!fs.existsSync(cand) || !fs.statSync(cand).isDirectory()) continue;
                  var names = fs.readdirSync(cand).filter(function (f) {
                    try { return fs.statSync(path.join(cand, f)).isFile(); } catch (e2) { return false; }
                  });
                  if (names.length) { jdir = cand; files = names; source = bases[bi].source; }
                } catch (e3) {}
              }
              if (!jdir) {
                jb({ ok: false, error: 'Jailbreak folder "' + folder + '" not found. Reinstall Zodex or use another provider folder.' });
                return;
              }
              function norm(s) { return String(s).toLowerCase().replace(/\.(txt|md)$/i, '').trim(); }
              var want = name.toLowerCase();
              var target = files.find(function (f) { return f.toLowerCase() === want; });
              if (!target) target = files.find(function (f) { return norm(f) === norm(name); });
              if (!target) target = files.find(function (f) { return norm(f).indexOf(norm(name)) === 0; });
              if (!target) target = files.find(function (f) { return norm(f).indexOf(norm(name)) >= 0; });
              if (!target) {
                jb({ ok: false, error: 'Not found: ' + name + ' in ' + folder + '. Files: ' + files.map(norm).join(', ') });
                return;
              }
              var full = path.join(jdir, target);
              var content = fs.readFileSync(full, 'utf8');
              jb({ ok: true, folder: folder, file: target, path: full, source: source, size: content.length, content: content });
            } catch (e) {
              jb({ ok: false, error: String(e && e.message || e) });
            }
            return;
          }
          if (u.pathname === '/config' && req.method === 'POST') {
            var inc = JSON.parse(body || '{}');
            var cur = readSettings();
            for (var k in DEFAULTS) if (typeof inc[k] === 'string') cur[k] = inc[k];
            cur = sanitizeSettings(cur);
            fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(profPath, JSON.stringify(cur, null, 2), 'utf8');
            if (u.searchParams.get('write') !== '0') writeConfig(cur);
            try { discord.apply(cur); } catch (e) {}
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(JSON.stringify({ ok: true }));
            return;
          }
          if (u.pathname === '/restart' && req.method === 'POST') {
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(JSON.stringify({ ok: true }));
            setTimeout(function () {
              try {
                var electron = require('electron');
                var app = electron.app;
                if (process.platform === 'win32') {
                  var cp = require('child_process');
                  var pathMod = require('path');
                  var args = process.argv.slice(1);
                  function q(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }
                  var ps = 'Start-Sleep -Seconds 3; Start-Process -FilePath ' + q(process.execPath)
                    + ' -WorkingDirectory ' + q(pathMod.dirname(process.execPath))
                    + (args.length ? ' -ArgumentList ' + q(args.join(' ')) : '') + ';';
                  var child = cp.spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', ps], { detached: true, stdio: 'ignore', windowsHide: true });
                  child.unref();
                  setTimeout(function () { app.exit(0); }, 200);
                  return;
                }
                app.relaunch();
                app.exit(0);
              } catch (e) {
                try { require('electron').app.relaunch(); require('electron').app.exit(0); } catch (e2) { process.exit(0); }
              }
            }, 400);
            return;
          }
          res.writeHead(404);
          res.end();
        } catch (e) {
          res.writeHead(500);
          res.end(String(e && e.message ? e.message : e));
        }
      });
    });
    srv.on('error', function () {});
    srv.listen(47801, '127.0.0.1');
    if (srv.unref) srv.unref();
  } catch (e) {}
  // Force the whole app UI to English regardless of the OS locale.
  try {
    var electron = require('electron');
    if (electron && electron.app && electron.app.commandLine) {
      electron.app.commandLine.appendSwitch('lang', 'en-US');
    }
  } catch (e) {}
})();

