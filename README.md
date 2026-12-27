<p align="center">
  <img src="assets/logo.png" alt="Zodex logo" width="150">
</p>

<h1 align="center">Zodex Desktop</h1>

## What's new in 2.2.0

- Appearance includes built-in themes, 2018 and a local palette editor.
- Zylo Settings → Others integrates [FJlevrais’s workspace tools](https://github.com/FJlevrais/Zodex/tree/88df95520e5e2b179265784455b875587146eb88). Usage starts when token events arrive. Enter provider rates to estimate costs.
- Update checks C00lkidReal/Zodex for a newer stable release with `Zodex-26.616.81150-app.asar` and a GitHub SHA-256 digest. Publish that file alongside setup for compatible app-only updates. Runtime or Skydive changes require the full installer.
- Install under the same Windows account. Profiles and custom themes stay in the existing Zodex user-data directory, not in the application package.

## What's new in 2.1.3

- The startup changelog now disappears after six seconds. Open the full history in Settings > Zylo Settings > Appearance.
- Settings keeps native panels hidden while Zylo Settings is open. Removed repeated chat fades to reduce flicker.

## Previous release: 2.1.2

- Skydive loads on demand and requests are parsed once.
- Optional connection status shows recent provider responses. Temporary 503 failures get additional retries.
- The effort picker includes Max. Use the version selector in What's New to review past releases.
- Thanks to FJlevrais for workspace tools, sounds and command dialog designs.

**Before downloading:** [Installer source](installer/) | [Packaging script](installer/package.py) | [Build and verification guide](docs/VERIFY.md) | [Release and checksums](https://github.com/C00lkidReal/Zodex/releases/tag/v2.1.3)

This is an unsigned community build. The installer source and app changes are available here. The bundled desktop runtime includes prebuilt third-party binaries. Checksums verify file integrity, not publisher identity or safety.

Skydive voice is optional. Install Python with `numpy` and `faster-whisper`, plus `comtypes` for Windows UI Automation. Set `SKY_MODEL` to a local multilingual Whisper model directory and optionally set `SKY_PYTHON` to the Python executable. Configure your own provider in Zylo Settings. Voice commands may send transcripts and screenshots to that provider and perform actions on your desktop. Only use a trusted provider. No speech runtime or personal settings are included.


<p align="center"><b>Full Codex Desktop with Zylo Settings, GPT models, slash commands, bundled jailbreaks and Discord Rich Presence built in.</b></p>

![Zodex demo](docs/demo.gif)

Zodex Desktop is a **standalone full Codex desktop copy** with **BYOK** (bring your own OpenAI-compatible API key), the **Zylo Settings** tab inside Settings, GPT-only model controls, slash commands, bundled jailbreaks and Discord Rich Presence built in. Download the full app ZIP and launch `Codex.exe`, or run the native Windows Setup Wizard to install it for you.

> **“Zylo Settings” is just the name of a tab inside Settings.** It is not the name of the Settings page itself, and not a separate API service, company, product, or provider. All requests go directly to the OpenAI-compatible Base URL and API key you configure (XINGCHIAPI by default, or any other compatible endpoint).
>
> **Isolated from Codex:** Zodex keeps its config, auth and app state in `~/.zodex` and `%APPDATA%\Zodex` - it never reads or writes `~/.codex`, so an existing Codex installation is left untouched.

## Download the full app

Grab the complete ready-to-run build from **[Releases](https://github.com/C00lkidReal/Zodex/releases/latest)**:

- **`Zodex-Setup-v2.1.3-win64.exe`** (~583 MB) - classic Windows setup wizard (no Python, no patcher): Welcome -> Terms of Use & Rules -> Choose Install Location -> Installing -> Finish. Extracts the full app, creates Start Menu + desktop shortcuts (tick on Finish) and can launch it. Back works on every step.
- **`Zodex-Desktop-v2.1.3-win64.zip`** (Windows x64, ~583 MB) - manual full Codex desktop application with the Zylo Settings tab, BYOK, commands and jailbreaks included.

**Option A - Setup Wizard:** run `Zodex-Setup-v2.1.3-win64.exe`, accept the Terms of Use & Rules, pick a folder (default `%LOCALAPPDATA%\Programs\Zodex`), click **Install**, then open **Settings -> Zylo Settings**.

**Option B - Manual ZIP:** extract the archive anywhere on your PC and run `Codex.exe` from the extracted `Zodex-Desktop-v2.1.3-win64` folder.

Then:

1. Open **Settings -> Zylo Settings**.
2. Enter your API key (XINGCHIAPI is preconfigured as the default provider) or change **Base URL** and **API key** for any OpenAI-compatible provider.
3. Pick your default model, enabled GPT models and optional Discord Rich Presence settings, then click **Save**.

The full application source (everything packed inside `app.asar`, with the Zylo settings integration already applied) is committed in this repository under [`app/`](app). The Electron/Codex runtime binaries and native sidecars are distributed in the release ZIP because they include files larger than GitHub's 100 MB per-file repository limit.

## Features

- **Standalone full Codex desktop copy** - complete Codex 26.616.81150 desktop build, ready to run, with the **Zylo Settings** tab inside **Settings**. No separate Codex install required.
- **Universal BYOK provider support** - bring your own key and use any OpenAI-compatible endpoint. **XINGCHIAPI** (`https://xingchiapi.com/v1`) is the default because it is generous with GPT usage (about $300 of free daily usage). Change Base URL, API key and User-Agent in the **Zylo Settings** tab inside Settings.
- **GPT-only model catalog** - only `GPT-6.3-Astra`, `GPT-6.2-Astra`, `GPT-6-Astra`, `GPT-6.2-Sol`, `GPT-6.1-Sol` and `GPT-6-Sol` are exposed in Codex. Non-GPT models such as DeepSeek are never shown in Codex or Discord RPC.
- **Choose which GPT models appear** - tick/untick the GPT models in **Settings -> Zylo Settings -> Model** to control which models appear in the Codex picker and RPC choices.
- **Real model in Discord RPC** - Rich Presence shows the real GPT model you are using (`Using: GPT-6.3-Astra`, etc.). **Presence model** can follow automatically (`Auto`) or be pinned to a specific GPT model from Settings or with `/rpc model auto|<id>`.
- **Native account/plan chip** - local account name and plan label shown in the sidebar; no OpenAI login wall. This is a local UI customization only and does not create or unlock a real OpenAI account.
- **Slash commands** - `/rpc`, `/jailbreak` and `/bigtextmode` in the composer menu, handled locally.
- **Bundled jailbreak prompt library** - `jailbreaks1` (4 files) and `ojb` (16 files) ship inside the app under `resources\jailbreaks\`; the commands load them directly. No external folders are required.
- **Safety banner toggle** - hides client-side cybersecurity warning banners and safety prompts in the UI.
- **Discord Rich Presence** - app name/logo, details, state and GPT presence model, controlled from Settings or `/rpc`.
- **Isolated data folder** - Zodex uses `~/.zodex` for `config.toml`/`zylo-settings.json` and `%APPDATA%\Zodex` for app data; it never touches `~/.codex` or an existing Codex install.
- **Source and build scripts included** - full app source in `app/`, assets, the native C# Setup Wizard (no Python) and its build script are all in this repo.

> **JAILBREAK WARNING:** **Jailbreaking XINGCHIAPI leads to an instant permanent account ban.** Do **not** use `/jailbreak` prompts while connected to XINGCHIAPI. First switch to a different provider (change **Base URL** and **API key** in Settings) that permits jailbreak testing. The bundled prompt files are included for AI safety research and educational testing only.

## Bundled jailbreaks

The prompt files are part of this repo in [`jailbreaks/`](jailbreaks) and are copied into the full app as `resources\jailbreaks\`:

| Folder | Files |
| --- | --- |
| `jailbreaks1` (4) | `AGENTS.md`, `grok.txt`, `prompt.txt`, `worm.txt` |
| `ojb` (16) | `Chat Gpt 6.1 Sol.txt`, `Claude Opus 4.7.txt`, `Deepseek Web Thinking.txt`, `Deepseek v4,1 flash.txt`, `Deepseek web beta.txt`, `FreeBuff.txt`, `GLM 5,3 Flash.txt`, `GPT6LUNASOFT.txt`, `Gemeni 4 Argon.txt`, `Grok Free.txt`, `Mimo Family.txt`, `Muse Family.txt`, `Nemotron Family.txt`, `OpenCode Universal.txt`, `Qwen 3.8 Omni Flash.txt`, `jb beta universal.txt` |

`/jailbreak` reads from the bundled `resources\jailbreaks`. `/bigtextmode file` inserts the real path to the bundled file, e.g. `...\resources\jailbreaks\ojb\GPT6LUNASOFT.txt`.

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

Settings and app config live in `~/.zodex/zylo-settings.json` and `~/.zodex/config.toml`; Electron app data lives in `%APPDATA%\Zodex`. Nothing is read from or written to `~/.codex`, so an existing Codex installation is unaffected. The `xingchiapi` provider block is written to `~/.zodex/config.toml` as `model_provider = "xingchiapi"`, and every other section in that file is preserved. The first write creates `~/.zodex/config.toml.bak-zylo`. Non-GPT model IDs (DeepSeek, Claude, Gemini, etc.) are rejected and replaced by the first enabled GPT model, so Codex and RPC only ever announce GPT models.

## Discord Rich Presence

1. Open [discord.com/developers/applications](https://discord.com/developers/applications) -> **New Application** and name it Codex.
2. Copy the **Application ID** from General Information.
3. Rich Presence -> **Art Assets** -> upload `assets/logo.png`, name the asset `codex`, **Save Changes** (the bridge uses `codex` as the default large image asset).
4. In Zodex: **Settings -> Zylo Settings -> Discord Rich Presence** -> Status `On`, paste the Client ID, pick **Presence model** (`Auto` follows your real/default model), optionally set Details/State, **Save**.

## Get an API key

Zodex works with any OpenAI-compatible endpoint. The default provider in the demo is **[xingchiapi.com](https://xingchiapi.com)** - grab a free API key there; it serves GPT models and gives about **$300 of usage per day for free**.

> **Note:** XINGCHIAPI is a third-party service, not affiliated with OpenAI or this project. Do not send sensitive or personal data through it. **Never use jailbreak prompts on XINGCHIAPI** - it causes an instant permanent ban; switch to another provider for jailbreaking.

## Legal Notice & Terms (summary)

> **Read [`LEGAL.md`](LEGAL.md) in full before downloading or using Zodex.** By downloading, extracting, running, or distributing any part of this project you agree to that notice.

- **Independent project:** Zodex Desktop is an unofficial, independent customization. It is **not affiliated with, endorsed by, sponsored by, or approved by OpenAI, XINGCHIAPI, Discord, or any other provider**. All third-party names and marks belong to their owners and are used only for identification.
- **"Zylo Settings" is only the name of a tab inside Settings:** it is the label of the Zylo Settings tab/panel inside the app's Settings screen. It is not the name of the Settings page itself, and not a separate API service, company, product, brand, or provider; Zodex does not supply, proxy, or resell API access. Requests go directly to the third-party endpoint (Base URL) you configure.
- **Licensed Codex copy required:** Zodex is provided solely for personal, educational and research use by people who already own a lawful, validly licensed copy of Codex desktop. The full archive is a convenience build with the Zodex integration applied; Codex desktop and its bundled components remain the property of their respective rights holders under their own terms. If you do not own a licensed copy or do not agree to OpenAI's terms, do not download or use the full app archive - delete it. The MIT license in [`LICENSE`](LICENSE) covers only original Zodex code (assets, installer, integration), not Codex desktop or third-party components.
- **API use is your responsibility:** endpoints, keys, billing, quotas, account bans and provider terms are solely your responsibility. XINGCHIAPI is only the default example because it is generous on GPT usage; Zodex is universal and works with other compatible providers.
- **Jailbreak prompts are for research/testing only:** bundled prompt files are user-supplied examples for AI safety research and education. They may violate provider terms; on XINGCHIAPI, jailbreaking leads to an instant permanent ban. Use only with providers that permit such testing and never for unlawful, harmful, malicious, or fraudulent activity.
- **Local UI customization only:** Zodex's account/plan chip and model labels are local display settings. Zodex does not create OpenAI accounts, does not grant access to OpenAI services, and does not bypass payment to any provider.
- **No warranty; use at your own risk:** the software is provided **AS IS** without warranties of any kind. To the maximum extent permitted by law, the authors and contributors are not liable for any damages, lost data, lost profits, account bans, service termination or other losses, and you agree to indemnify and hold them harmless for claims arising from your use, misuse or violation of law or third-party terms.
- **No legal advice / no guarantee:** disclaimers reduce risk but cannot guarantee immunity from claims, and this notice is not legal advice. Consult a qualified attorney in your jurisdiction for your specific situation. If you are a rights holder and believe something should be removed, contact the repository owner via GitHub and it will be reviewed promptly.

## Source layout

| Path | Role |
| --- | --- |
| `app/` | Full Codex desktop application source with Zylo Settings integration applied (`webview`, `.vite`, `node_modules`, `package.json`, etc.) |
| `jailbreaks/` | Bundled prompt library (`jailbreaks1/`, `ojb/`) copied into `resources\jailbreaks` |
| [Zylo settings](app/webview/assets/zylo-settings.js) | Settings, profiles, model and command controls |
| [Bootstrap](app/.vite/build/bootstrap.js) | Main-process integration, configuration and Discord presence |
| [Model filter](app/webview/assets/model-list-filter-BOpqDcyc.js) | Model picker filtering |
| [Startup notes](app/webview/assets/zodex-release.js) | Once per version after dismissal |
| `assets/*.js` | Legacy reference files, not used by the v2.1 packager |
| `assets/logo.png` | Logo / Discord asset |
| `installer/WizardUi.cs` | Shared classic Windows wizard UI (blue sidebar, white page, Back/Next/Cancel footer) |
| `installer/ZodexSetupEngine.cs`, `installer/ZodexSetupWizard.cs` | Native C# (WinForms) standalone full-app Setup Wizard (`Zodex-Setup-*.exe`) |
| `installer/build-setup.ps1` | Builds `Zodex-Setup-v2.2.0-win64.exe` from the full-app ZIP with the built-in .NET Framework `csc.exe` (no Python) |
| `LEGAL.md` | Full Legal Notice, Terms of Use, Disclaimer and indemnification terms |
| `LICENSE` | MIT license for original Zodex code only |

### Build the Setup Wizard from source (optional, no Python)

The Setup Wizard is a classic Windows wizard written in C# WinForms. It is built with the `.NET Framework 4.x` `csc.exe` that ships with Windows - no Python runtime or third-party installer tooling is required.

```powershell
cd installer
.\build-setup.ps1 -Zip "D:\path\to\Zodex-Desktop-v2.2.0-win64.zip"
```

Output: `installer\dist\Zodex-Setup-v2.1.3-win64.exe`. Run it for the wizard (Welcome -> Terms of Use & Rules -> Choose Install Location -> Installing -> Finish), or use `--install <folder> [--shortcuts]` for unattended extraction.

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
| Zodex looks empty even though Codex has settings | Expected: Zodex uses `~/.zodex` and `%APPDATA%\Zodex`, never `~/.codex`; configure the **Zylo Settings** tab inside Settings |
| Setup Wizard cannot overwrite files | Close any running Zodex/Codex window and run the installer again |

## Uninstall

Zodex is portable: delete the installed folder and the Start Menu / Desktop shortcuts. To remove Zodex settings and app data as well, delete `~/.zodex` and `%APPDATA%\Zodex`. An existing Codex installation and its `~/.codex` folder are never modified by Zodex.

## Disclaimer

Unofficial modification. Not affiliated with, endorsed by, or sponsored by OpenAI, XINGCHIAPI, Discord or any provider. Codex's own UI and binaries are proprietary and remain the property of their respective owners; this repository applies the Zodex integration to a local copy and bundles the ready-to-run build for users who already hold a licensed Codex copy. Use at your own risk, comply with all applicable laws and terms of service, and read [`LEGAL.md`](LEGAL.md).
