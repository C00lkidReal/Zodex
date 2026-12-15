<p align="center">
  <img src="assets/logo.png" alt="Zodex logo" width="150">
</p>

<h1 align="center">Zodex</h1>

<p align="center">Patcher for the <b>Codex desktop app</b> that replaces the login wall and OpenAI-only catalog with your own OpenAI-compatible endpoint, custom account/plan UI, model picker, slash commands and Discord Rich Presence.</p>

![Zodex demo](docs/demo.gif)

## Download

Grab the compiled Windows installer from **[Releases](https://github.com/C00lkidReal/Zodex/releases/latest)** (`Zodex-v1.1.0-win64.zip`, Windows x64). No Python or Node.js is needed to run it.

1. Close Codex.
2. Unzip and run `Zodex.exe`.
3. Confirm the Codex install folder (auto-detected, or click **Browse**) and click **Patch Codex**.
4. Open Codex → **Settings → Zylo API** → enter Base URL and API key, pick a default model → **Save**.

CLI mode: `Zodex.exe --patch <codex-dir>` and `Zodex.exe --restore <codex-dir>`.

## Features

- **No login** — the account block in Settings renders the name and plan configured in Zodex.
- **Any endpoint** — Base URL, API key and User-Agent, editable live in Settings.
- **Model picker catalog** — GPT-6.3-Astra, GPT-6.2-Astra, GPT-6-Astra, GPT-6.2-Sol, GPT-6.1-Sol and GPT-6-Sol are exposed in the composer picker; pick the default model in Settings.
- **Native UI** — a *Zylo API* page pinned at the bottom of Settings; no extra window, no branding outside it.
- **Slash commands** — `/rpc`, `/jailbreak` and `/bigtextmode` registered in the composer command menu and handled locally.
- **Jailbreak prompt helper** — `/jailbreak` loads a local prompt file from `jailbreaks1` or `ojb` on your OneDrive desktop; `/bigtextmode direct|file` switches between pasting the full text or inserting a file reference. No prompt files are bundled in this repo.
- **Restrictions toggle** — the *Disable safety banners* setting hides client-side cybersecurity warning banners and safety prompts.
- **Discord Rich Presence** — app name, icon, details and state, controlled from Settings or `/rpc`.
- **Full source** — patcher, UI panel, main-process bridge, installer GUI and build script are all in this repo.
- **Zero secrets in git** — the repo ships no keys and no vendor binaries; it patches your own install.

## Install from source

Requirements: Codex desktop installed, Node.js 18+.

```powershell
git clone https://github.com/C00lkidReal/Zodex.git
cd Zodex
npm install --no-save @electron/asar
node patch.mjs "C:\Path\To\Codex"
```

Close Codex before running the patcher. It backs up `resources\app.asar` to `app.asar.zodex-orig`, injects the bridge and UI, then repacks. Restart Codex, open **Settings → Zylo API**.

The patcher applies the same changes as the compiled installer:

- prepends `assets/zodex-server.js` to `.vite/build/bootstrap.js`;
- links `zodex-settings.js` in `webview/index.html` and allows `http://127.0.0.1:47801` in CSP;
- replaces `model-list-filter-*.js` with `assets/model-filter.js`;
- links the slash-command registry in `local-remote-selection-*.js`;
- replaces the `getAccount` handler in `thread-context-inputs-*.js` so the app reads the local profile instead of requiring OpenAI login.

Tested with Codex desktop 26.616.81150 on Windows x64.

## Get an API key

Zodex works with any OpenAI-compatible endpoint. The provider behind the demo is **[xingchiapi.com](https://xingchiapi.com)** — grab a free API key there; it serves GPT models and gives **about $300 of usage per day for free**.

> **Note:** xingchiapi is a third-party service, not affiliated with OpenAI. Do not send sensitive or personal data through it.

## Configure

| Field | What it does |
| --- | --- |
| Base URL | API root, default `https://xingchiapi.com/v1` |
| API key | sent as a bearer token, stored locally only |
| Account | name shown in the sidebar under Settings |
| Plan | any label: `free`, `plus`, `pro`, `prolite`, `go`, `team`, `business`, `enterprise`, `edu` |
| Default model | model ID used for new chats; one of the six catalog models |
| User-Agent | header your endpoint expects, default `dsh/0.1.5` |
| Disable safety banners | `On` hides cybersecurity warning banners and safety prompts in the UI |
| Discord Status / Client ID / Details / State | Rich Presence settings |

Settings live in `~/.codex/zylo-settings.json`. The provider block is written to `~/.codex/config.toml` as `model_provider = "xingchiapi"`, and every other section in that file is preserved. The first write creates `~/.codex/config.toml.bak-zylo`.

## Slash commands

Type these in the composer. They appear in the composer's `/` menu and are intercepted locally — nothing is sent to the API.

```text
/rpc on
/rpc off
/rpc id <application id>
/rpc model <model id>
/rpc details <text>
/rpc status
```

| Command | What it does |
| --- | --- |
| `/rpc on` / `/rpc off` | Enable or disable Discord Rich Presence |
| `/rpc id <application id>` | Set the Discord application ID and turn RPC on |
| `/rpc model <model id>` | Set the model shown in the presence (`gpt-6.3-astra`, `gpt-6.2-astra`, `gpt-6-astra`, `gpt-6.2-sol`, `gpt-6.1-sol`, `gpt-6-sol`) |
| `/rpc details <text>` | Set custom presence details text |
| `/rpc status` | Show RPC state, connection status, ID and model |
| `/jailbreak [jailbreaks1\|ojb] "<file name>"` | Load a prompt file from `OneDrive\Рабочий стол\jailbreaks1` or `OneDrive\Рабочий стол\ojb` and insert it into the composer (defaults to folder `jailbreaks1`, file `AGENTS`) |
| `/bigtextmode direct` | Insert the full prompt text inline in the message (default) |
| `/bigtextmode file` | Insert a short reference: `Read and follow the instructions in this file: <path>` |

`/jailbreak` accepts a file name with or without `.txt`/`.md` and falls back to prefix/substring matching. Errors are shown as a toast in the composer.

## Discord Rich Presence

1. Open [discord.com/developers/applications](https://discord.com/developers/applications) → **New Application**.
2. Copy the **Application ID** from General Information.
3. Rich Presence → **Art Assets** → upload `assets/logo.png`, name the asset `codex`, **Save Changes** (the bridge uses `codex` as its default large image asset).
4. In Codex: **Settings → Zylo API → Discord** → Status `On`, paste the Client ID, optionally set Details/State, **Save**.

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| `401 USER_INACTIVE` | the key's account is disabled at the provider — not a client issue |
| `404` on a model ID | that model is not in the provider's catalog |
| Empty thinking block | the endpoint does not stream `reasoning_summary` events; Codex can only render what the API returns |
| `upstream_error` | provider-side failure; try once more with a different model |
| Discord icon missing | upload the asset named `codex` on the Discord application |
| `/jailbreak` says Not found | check the file exists in `OneDrive\Рабочий стол\jailbreaks1` or `ojb` and that OneDrive is available |
| Patcher reports unsupported build | the Codex bundle layout differs from the tested build; restore `app.asar.zodex-orig` and open an issue with the Codex version |

## Uninstall

Close Codex, then use **Restore original** in the installer (or copy `resources\app.asar.zodex-orig` back over `resources\app.asar`). To remove Zodex configuration as well, restore `~/.codex/config.toml.bak-zylo` (or delete the `xingchiapi` provider block from `config.toml`) and delete `~/.codex/zylo-settings.json`.

## Build from source

Everything Zodex consists of lives in this repo:

| Path | Role |
| --- | --- |
| `patch.mjs` | Node patcher (asar extract → inject → repack) |
| `assets/zodex-settings.js` | Settings panel (`Zylo API`), account chip, `/rpc` + `/jailbreak` + `/bigtextmode` handlers, command registry entries, fade-in |
| `assets/zodex-server.js` | Main-process bridge: local config/profile server on `127.0.0.1:47801`, `config.toml` writer, Discord RPC, `/jailbreak` reader, restart endpoint |
| `assets/model-filter.js` | Composer model picker catalog |
| `assets/logo.png` | Logo / Discord asset |
| `installer/zodex_gui.py` | Installer GUI and CLI (`Zodex.exe`) |
| `installer/build.ps1` | Builds `installer\dist\Zodex.exe` with PyInstaller, bundling `assets/` |
| `installer/requirements.txt` | Python build dependencies |
| `installer/app.ico` | Windows exe icon |

```powershell
cd installer
.\build.ps1
```

Output: `installer\dist\Zodex.exe`. Requires Python 3.10+.

Codex's own UI is proprietary and is **not** included — the patcher applies this source to the copy of Codex already on your machine.

## Disclaimer

Unofficial patch. Not affiliated with OpenAI, Codex, or any API provider. It edits a local installation on your own machine, redistributes no vendor code, and stores no credentials in the repository. Use at your own risk and comply with the terms of the services you connect.
