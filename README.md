<p align="center">
  <img src="assets/logo.png" alt="Zodex logo" width="150">
</p>

<h1 align="center">Zodex</h1>

<p align="center">Patcher for the <b>Codex desktop app</b> that replaces the login wall and OpenAI-only catalog with your own OpenAI-compatible endpoint.</p>

![Zodex demo](docs/demo.gif)

## Features

- **No login** — the account block renders whatever name and plan you type.
- **Any endpoint** — base URL + API key + user agent, live in Settings.
- **Any model list** — type the model IDs, they become the composer picker.
- **Native UI** — a *Zodex* page pinned at the bottom of Settings; no extra window, no branding outside it.
- **Discord Rich Presence** — app name, icon and `Using: <model>` line, toggled from inside the app.
- **Slash commands** — `/rpc on`, `/rpc off`, `/rpc id …` typed straight into the composer.
- **Zero secrets in git** — the repo ships no keys and no vendor binaries; it patches your own install.

## Install

Requirements: Codex desktop installed, Node.js 18+.

```powershell
git clone https://github.com/<you>/Zodex.git
cd Zodex
npm install --no-save @electron/asar
node patch.mjs "C:\Path\To\Codex"
```

The patcher backs up `resources\app.asar` to `app.asar.zodex-orig`, injects the bridge and UI, then repacks. Restart Codex, open **Settings → Zodex**.

## Get an API key

Zodex works with any OpenAI-compatible endpoint. The provider behind the demo is **[xingchiapi.com](https://xingchiapi.com)** — grab a free API key there, it serves GPT models and gives **about $300 of usage per day for free**.

> ⚠️ xingchiapi is a third-party service, not affiliated with OpenAI. Do not send sensitive or personal data through it.

## Configure

| Field | What it does |
| --- | --- |
| Base URL | API root, e.g. `https://your-endpoint.example/v1` |
| API key | sent as a bearer token, stored locally only |
| Account | name under Settings in the sidebar |
| Plan | any label: `free`, `plus`, `pro`, `business`, `enterprise`, … |
| Default model | model ID used for new chats |
| Models in picker | comma-separated IDs shown in the composer |
| User-Agent | header your endpoint expects |
| Discord | status, application ID, details, state |

Settings live in `~/.codex/zylo-settings.json`; the provider block is written to `~/.codex/config.toml` and every other section in that file is preserved.

## Discord Rich Presence

1. [discord.com/developers/applications](https://discord.com/developers/applications) → **New Application** → name it `Zodex`.
2. Copy the **Application ID** from General Information.
3. Rich Presence → **Art Assets** → upload `assets/logo.png`, name the asset `zodex`, **Save Changes**.
4. In Codex: **Settings → Zodex → Discord** → Status `On`, paste the ID, **Save**.

Composer commands:

```text
/rpc on
/rpc off
/rpc id <application id>
/rpc model <model id>
/rpc details <text>
/rpc status
```

`/rpc` lines are handled locally — nothing is sent to the API, and the input clears with a toast showing the result.

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| `401 USER_INACTIVE` | the key's account is disabled at the provider — not a client issue |
| `404` on a model ID | that model is not in the provider's catalog |
| Empty thinking block | the endpoint does not stream `reasoning_summary` events; Codex can only render what the API returns |
| `upstream_error` | provider-side failure; try once more with a different model |
| Discord icon missing | asset name must match the configured `discordLargeImage` (default `zodex`) |

## Uninstall

Close Codex, copy `resources\app.asar.zodex-orig` back over `resources\app.asar`.

## Build from source

Everything Zodex consists of lives in this repo:

| Path | Role |
| --- | --- |
| `patch.mjs` | Node patcher (asar extract → inject → repack) |
| `assets/zodex-settings.js` | Settings panel, account chip, `/rpc` commands, fade-in |
| `assets/zodex-server.js` | Main-process bridge: config, profile, Discord RPC |
| `assets/model-filter.js` | Composer model picker override |
| `assets/logo.png` | Logo / Discord asset |
| `installer/zodex_gui.py` | Installer GUI (source of `Zodex.exe`) |
| `installer/build.ps1` | Builds `dist\Zodex.exe` with PyInstaller |
| `installer/requirements.txt` | Build dependencies |

```powershell
cd installer
.\build.ps1
```

Codex's own UI is proprietary and is **not** included — the patcher applies this source to the copy of Codex already on your machine.

## Disclaimer

Unofficial patch. Not affiliated with OpenAI, Codex, or any API provider. It edits a local installation on your own machine, redistributes no vendor code, and stores no credentials in the repository. Use at your own risk and comply with the terms of the services you connect.
