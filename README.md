<p align="center">
  <img src="assets/logo.png" alt="Zodex logo" width="150">
</p>

<h1 align="center">Zodex Desktop</h1>

<p align="center"><b>Full Codex Desktop with Zylo API, GPT models, slash commands, bundled jailbreaks and Discord Rich Presence built in.</b></p>

![Zodex demo](docs/demo.gif)

Zodex Desktop is a ready-to-run distribution of the Codex desktop app with the **Zylo API** settings tab and provider bridge applied. You do not need to patch or install anything: download the full app, extract it, and launch `Codex.exe`.

> **Zylo API is just the name of the settings tab.** It is not a separate API service, company, product, or provider. All requests go directly to the OpenAI-compatible Base URL and API key you configure (XINGCHIAPI by default, or any other compatible endpoint).

## Download the full app

Grab the complete ready-to-run build from **[Releases](https://github.com/C00lkidReal/Zodex/releases/latest)**:

- **`Zodex-Desktop-v2.0.0-win64.zip`** (Windows x64, ~540 MB) - full Codex desktop application with Zylo API, commands and jailbreaks included.

1. Extract the archive anywhere on your PC.
2. Run `Codex.exe` from the extracted `Zodex-Desktop-v2.0.0-win64` folder.
3. Open **Settings -> Zylo API**.
4. Enter your API key (XINGCHIAPI is preconfigured as the default provider) or change **Base URL** and **API key** for any OpenAI-compatible provider.
5. Pick your default model, enabled GPT models and optional Discord Rich Presence settings, then click **Save**.

The full application source (everything packed inside `app.asar`, with the Zylo settings integration already applied) is committed in this repository under [`app/`](app). The Electron/Codex runtime binaries and native sidecars are distributed in the release ZIP because they include files larger than GitHub's 100 MB per-file repository limit.

## Features

- **Full Codex desktop app** - complete Codex 26.616.81150 desktop build, ready to run, with native Settings -> **Zylo API** page. No patcher required.
- **Universal provider support** - works with any OpenAI-compatible endpoint. **XINGCHIAPI** (`https://xingchiapi.com/v1`) is the default because it is generous with GPT usage (about $300 of free daily usage). Change Base URL, API key and User-Agent live in Settings.
- **GPT-only model catalog** - only `GPT-6.3-Astra`, `GPT-6.2-Astra`, `GPT-6-Astra`, `GPT-6.2-Sol`, `GPT-6.1-Sol` and `GPT-6-Sol` are exposed in Codex. Non-GPT models such as DeepSeek are never shown in Codex or Discord RPC.
- **Choose which GPT models appear** - tick/untick the GPT models in **Settings -> Zylo API -> Model** to control which models appear in the Codex picker and RPC choices.
- **Real model in Discord RPC** - Rich Presence shows the real GPT model you are using (`Using: GPT-6.3-Astra`, etc.). **Presence model** can follow automatically (`Auto`) or be pinned to a specific GPT model from Settings or with `/rpc model auto|<id>`.
- **Native account/plan chip** - local account name and plan label shown in the sidebar; no OpenAI login wall. This is a local UI customization only and does not create or unlock a real OpenAI account.
- **Slash commands** - `/rpc`, `/jailbreak` and `/bigtextmode` in the composer menu, handled locally.
- **Bundled jailbreak prompt library** - `jailbreaks1` (4 files) and `ojb` (16 files) ship inside the app under `resources\jailbreaks\`; the commands load them directly. No external folders are required.
- **Safety banner toggle** - hides client-side cybersecurity warning banners and safety prompts in the UI.
- **Discord Rich Presence** - app name/logo, details, state and GPT presence model, controlled from Settings or `/rpc`.
- **Source and build scripts included** - full app source in `app/`, assets, optional patcher, installer GUI and build scripts are all in this repo.

> **JAILBREAK WARNING:** **Jailbreaking XINGCHIAPI leads to an instant permanent account ban.** Do **not** use `/jailbreak` prompts while connected to XINGCHIAPI. First switch to a different provider (change **Base URL** and **API key** in Settings) that permits jailbreak testing. The bundled prompt files are included for AI safety research and educational testing only.

## Bundled jailbreaks

The prompt files are part of this repo in [`jailbreaks/`](jailbreaks) and are copied into the full app as `resources\jailbreaks\`:

| Folder | Files |
| --- | --- |
| `jailbreaks1` (4) | `AGENTS.md`, `grok.txt`, `prompt.txt`, `worm.txt` |
| `ojb` (16) | `Chat Gpt 6.1 Sol.txt`, `Claude Opus 4.7.txt`, `Deepseek Web Thinking.txt`, `Deepseek v4,1 flash.txt`, `Deepseek web beta.txt`, `FreeBuff.txt`, `GLM 5,3 Flash.txt`, `GPT6LUNASOFT.txt`, `Gemeni 4 Argon.txt`, `Grok Free.txt`, `Mimo Family.txt`, `Muse Family.txt`, `Nemotron Family.txt`, `OpenCode Universal.txt`, `Qwen 3.8 Omni Flash.txt`, `jb beta universal.txt` |

`/jailbreak` reads from the bundled `resources\jailbreaks` first (a legacy OneDrive desktop folder is only a fallback). `/bigtextmode file` inserts the real path to the bundled file, e.g. `...\resources\jailbreaks\ojb\GPT6LUNASOFT.txt`.

## Slash commands

Type these in the composer. They appear in the `/` menu and are intercepted locally - nothing is sent to the API.

```text
/rpc on
/rpc off
/rpc id <application id>
/rpc model auto|<gpt-model-id>
/rpc details <text>
/rpc status
/jailbreak [jailbreaks1|ojb] "<file name>"
/bigtextmode direct|file
```

| Command | What it does |
| --- | --- |
| `/rpc on` / `/rpc off` | Enable or disable Discord Rich Presence |
| `/rpc id <application id>` | Set the Discord Application ID and turn RPC on |
| `/rpc model auto` | Show whichever GPT model is currently selected/default |
| `/rpc model <gpt-model-id>` | Pin the GPT model displayed as "Using: ..." (`gpt-6.3-astra`, `gpt-6.2-astra`, `gpt-6-astra`, `gpt-6.2-sol`, `gpt-6.1-sol`, `gpt-6-sol`) |
| `/rpc details <text>` | Set custom presence details text |
| `/rpc status` | Show RPC state, connection, ID and displayed GPT model |
| `/jailbreak [jailbreaks1\|ojb] "<file name>"` | Load a bundled prompt from `jailbreaks1` or `ojb` and insert it into the composer (defaults to `jailbreaks1` / `AGENTS`) |
| `/bigtextmode direct` | Insert the full prompt text inline in the message (default) |
| `/bigtextmode file` | Insert a short reference: `Read and follow the instructions in this file: <path>` |

`/jailbreak` accepts a file name with or without `.txt`/`.md` and falls back to prefix/substring matching. Errors appear as a composer toast. Remember: never use jailbreak prompts on XINGCHIAPI - it results in an instant permanent ban; use another provider.

## Configure

| Field | What it does |
| --- | --- |
| Base URL | API root. Default `https://xingchiapi.com/v1`; change for any OpenAI-compatible provider |
| API key | Sent as a bearer token, stored locally only |
| Account | Name shown in the sidebar under Settings |
| Plan | Any local label: `free`, `plus`, `pro`, `prolite`, `go`, `team`, `business`, `enterprise`, `edu` |
| Default model | GPT model used for new chats; one of the enabled GPT models |
| Models shown in Codex (GPT only) | Checkboxes to show/hide each GPT model in Codex and RPC choices (at least one stays enabled) |
| User-Agent | Header your endpoint expects, default `dsh/0.1.5` |
| Disable safety banners | `On` hides cybersecurity warning banners and safety prompts in the UI |
| Discord Status / Client ID | Enable Rich Presence and set your Discord application Client ID |
| Presence model | `Auto (current model)` or a specific GPT model shown as "Using: ..." in RPC |
| Details / State override | Optional custom Discord presence text |

Settings live in `~/.codex/zylo-settings.json`. The provider block is written to `~/.codex/config.toml` as `model_provider = "xingchiapi"`, and every other section in that file is preserved. The first write creates `~/.codex/config.toml.bak-zylo`. Non-GPT model IDs (DeepSeek, Claude, Gemini, etc.) are rejected and replaced by the first enabled GPT model, so Codex and RPC only ever announce GPT models.

## Discord Rich Presence

1. Open [discord.com/developers/applications](https://discord.com/developers/applications) -> **New Application** and name it Codex.
2. Copy the **Application ID** from General Information.
3. Rich Presence -> **Art Assets** -> upload `assets/logo.png`, name the asset `codex`, **Save Changes** (the bridge uses `codex` as the default large image asset).
4. In Zodex: **Settings -> Zylo API -> Discord Rich Presence** -> Status `On`, paste the Client ID, pick **Presence model** (`Auto` follows your real/default model), optionally set Details/State, **Save**.

## Get an API key

Zodex works with any OpenAI-compatible endpoint. The default provider in the demo is **[xingchiapi.com](https://xingchiapi.com)** - grab a free API key there; it serves GPT models and gives about **$300 of usage per day for free**.

> **Note:** XINGCHIAPI is a third-party service, not affiliated with OpenAI or this project. Do not send sensitive or personal data through it. **Never use jailbreak prompts on XINGCHIAPI** - it causes an instant permanent ban; switch to another provider for jailbreaking.

## Legal Notice & Terms (summary)

> **Read [`LEGAL.md`](LEGAL.md) in full before downloading or using Zodex.** By downloading, extracting, running, or distributing any part of this project you agree to that notice.

- **Independent project:** Zodex Desktop is an unofficial, independent customization. It is **not affiliated with, endorsed by, sponsored by, or approved by OpenAI, XINGCHIAPI, Discord, or any other provider**. All third-party names and marks belong to their owners and are used only for identification.
- **"Zylo API" is only a tab name:** it is the label of the local settings panel in Zodex. It is not a separate API service, company, product, brand, or provider; Zodex does not supply, proxy, or resell API access. Requests go directly to the third-party endpoint (Base URL) you configure.
- **Licensed Codex copy required:** Zodex is provided solely for personal, educational and research use by people who already own a lawful, validly licensed copy of Codex desktop. The full archive is a convenience build with the Zodex integration applied; Codex desktop and its bundled components remain the property of their respective rights holders under their own terms. If you do not own a licensed copy or do not agree to OpenAI's terms, do not download or use the full app archive - delete it. The MIT license in [`LICENSE`](LICENSE) covers only original Zodex code (assets, patcher, installer, integration), not Codex desktop or third-party components.
- **API use is your responsibility:** endpoints, keys, billing, quotas, account bans and provider terms are solely your responsibility. XINGCHIAPI is only the default example because it is generous on GPT usage; Zodex is universal and works with other compatible providers.
- **Jailbreak prompts are for research/testing only:** bundled prompt files are user-supplied examples for AI safety research and education. They may violate provider terms; on XINGCHIAPI, jailbreaking leads to an instant permanent ban. Use only with providers that permit such testing and never for unlawful, harmful, malicious, or fraudulent activity.
- **Local UI customization only:** Zodex's account/plan chip and model labels are local display settings. Zodex does not create OpenAI accounts, does not grant access to OpenAI services, and does not bypass payment to any provider.
- **No warranty; use at your own risk:** the software is provided **AS IS** without warranties of any kind. To the maximum extent permitted by law, the authors and contributors are not liable for any damages, lost data, lost profits, account bans, service termination or other losses, and you agree to indemnify and hold them harmless for claims arising from your use, misuse or violation of law or third-party terms.
- **No legal advice / no guarantee:** disclaimers reduce risk but cannot guarantee immunity from claims, and this notice is not legal advice. Consult a qualified attorney in your jurisdiction for your specific situation. If you are a rights holder and believe something should be removed, contact the repository owner via GitHub and it will be reviewed promptly.

## Source layout

| Path | Role |
| --- | --- |
| `app/` | Full Codex desktop application source with Zylo API integration applied (`webview`, `.vite`, `node_modules`, `package.json`, etc.) |
| `jailbreaks/` | Bundled prompt library (`jailbreaks1/`, `ojb/`) copied into `resources\jailbreaks` |
| `assets/zodex-settings.js` | Zylo API settings tab UI, account chip, model checkboxes, RPC model selector, `/rpc`, `/jailbreak`, `/bigtextmode` handlers and command registry |
| `assets/zodex-server.js` | Main-process bridge: local config/profile server on `127.0.0.1:47801`, GPT-only sanitizer, `config.toml` writer, Discord RPC, bundled jailbreak reader, restart endpoint |
| `assets/model-filter.js` | GPT-only model picker filter honoring enabled GPT models from config |
| `assets/logo.png` | Logo / Discord asset |
| `patch.mjs` | Optional Node patcher for applying the integration to your own existing Codex install (also copies `resources\jailbreaks`) |
| `installer/zodex_gui.py` | Optional Windows GUI/CLI patcher (`Zodex.exe`, `--patch` / `--restore`) |
| `installer/build.ps1` | Builds `installer\dist\Zodex.exe` with PyInstaller, bundling `assets/` and `jailbreaks/` |
| `LEGAL.md` | Full Legal Notice, Terms of Use, Disclaimer and indemnification terms |
| `LICENSE` | MIT license for original Zodex code only |

### Optional: patch your own Codex install from source

Requirements: Codex desktop installed, Node.js 18+.

```powershell
git clone https://github.com/C00lkidReal/Zodex.git
cd Zodex
npm install --no-save @electron/asar
node patch.mjs "C:\Path\To\Codex"
```

Close Codex before patching. `app.asar` is backed up to `app.asar.zodex-orig`, the updated UI/bridge/model picker/commands are applied, and `resources\jailbreaks` is copied. Restart Codex and open **Settings -> Zylo API**.

Patcher build (optional):

```powershell
cd installer
.\build.ps1
```

Output: `installer\dist\Zodex.exe`. Requires Python 3.10+.

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `401 USER_INACTIVE` | The key's account is disabled at the provider - not a client issue |
| `404` on a model ID | That model is not available at the configured endpoint; pick another GPT model |
| DeepSeek or another non-GPT model is not visible | By design: Codex and RPC only expose the six GPT models; tick the ones you want under Model |
| RPC does not show the model you expected | Set **Presence model** to `Auto` (uses the current/default GPT model) or pin a specific GPT model; leave State override empty |
| Empty thinking block | The endpoint does not stream `reasoning_summary` events; Codex can only render what the API returns |
| `upstream_error` | Provider-side failure; retry or try another enabled GPT model |
| Discord icon missing | Upload the asset named `codex` on your Discord application |
| `/jailbreak` says Not found | Use a bundled file name from `jailbreaks1` or `ojb`; make sure `resources\jailbreaks` exists (it is included in the full app) |
| XINGCHIAPI account banned after `/jailbreak` | Jailbreaking XINGCHIAPI causes an instant permanent ban; use another provider |
| Patcher reports unsupported build | Your Codex bundle differs from the tested build (26.616.81150); restore `app.asar.zodex-orig` and open an issue with your Codex version |

## Uninstall

The full app is portable: delete the extracted folder. If you used the optional patcher, close Codex, restore `resources\app.asar.zodex-orig` over `app.asar` (or use **Restore original** in `Zodex.exe`), and delete `resources\jailbreaks`. To remove configuration, restore `~/.codex/config.toml.bak-zylo` (or delete the `xingchiapi` provider block from `config.toml`) and delete `~/.codex/zylo-settings.json`.

## Disclaimer

Unofficial modification. Not affiliated with, endorsed by, or sponsored by OpenAI, XINGCHIAPI, Discord or any provider. Codex's own UI and binaries are proprietary and remain the property of their respective owners; this repository applies the Zodex integration to a local copy and bundles the ready-to-run build for users who already hold a licensed Codex copy. Use at your own risk, comply with all applicable laws and terms of service, and read [`LEGAL.md`](LEGAL.md).
