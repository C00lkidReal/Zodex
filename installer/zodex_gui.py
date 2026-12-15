"""Zodex installer GUI (standalone) - patches a Codex desktop install.

Usage:
  Zodex.exe                  -> GUI
  Zodex.exe --patch <dir>    -> patch a Codex install folder (no GUI)
  Zodex.exe --restore <dir>  -> restore app.asar from backup
"""
import json
import os
import shutil
import struct
import sys
import tempfile
import threading

APP_NAME = "Zodex"
MARK = "127.0.0.1:47801"


def res_dir():
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return os.path.join(sys._MEIPASS, "assets")
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")


def jailbreaks_src_dir():
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return os.path.join(sys._MEIPASS, "jailbreaks")
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "jailbreaks")


# ----------------------------- asar -----------------------------
def _p(path):
    if os.name == "nt":
        path = os.path.abspath(path)
        if not path.startswith("\\\\?\\"):
            path = "\\\\?\\" + path
    return path


def read_asar(asar_path, out_dir):
    with open(asar_path, "rb") as f:
        head = f.read(8)
        if len(head) < 8:
            raise ValueError("not an asar archive")
        _, header_size = struct.unpack("<II", head)
        hb = f.read(header_size)
        str_len = struct.unpack("<I", hb[4:8])[0]
        header = json.loads(hb[8:8 + str_len].decode("utf-8"))
        base = 8 + header_size

        def walk(node, rel):
            for name, child in (node.get("files") or {}).items():
                p = os.path.join(rel, name)
                if "files" in child:
                    os.makedirs(_p(p), exist_ok=True)
                    walk(child, p)
                elif "link" in child:
                    continue
                elif child.get("unpacked"):
                    src = asar_path + ".unpacked"
                    cand = os.path.join(src, os.path.relpath(p, out_dir))
                    if os.path.exists(_p(cand)):
                        os.makedirs(_p(os.path.dirname(p)), exist_ok=True)
                        shutil.copyfile(_p(cand), _p(p))
                else:
                    os.makedirs(_p(os.path.dirname(p)), exist_ok=True)
                    off = int(child["offset"])
                    size = int(child["size"])
                    f.seek(base + off)
                    data = f.read(size)
                    with open(_p(p), "wb") as out:
                        out.write(data)

        walk(header, out_dir)


def write_asar(src_dir, out_path):
    blobs = []
    state = {"offset": 0}

    def walk(dir_path):
        files = {}
        for name in sorted(os.listdir(_p(dir_path))):
            p = os.path.join(dir_path, name)
            if os.path.isdir(_p(p)):
                files[name] = {"files": walk(p)}
            else:
                size = os.path.getsize(_p(p))
                files[name] = {"size": size, "offset": str(state["offset"])}
                blobs.append(p)
                state["offset"] += size
        return files

    root = {"files": walk(src_dir)}
    header_json = json.dumps(root, separators=(",", ":")).encode("utf-8")
    pad = (4 - (len(header_json) % 4)) % 4
    h = struct.pack("<I", len(header_json)) + header_json + b"\x00" * pad
    header_pickle = struct.pack("<I", len(h)) + h
    prefix = struct.pack("<II", 4, len(header_pickle))
    with open(out_path, "wb") as f:
        f.write(prefix)
        f.write(header_pickle)
        for b in blobs:
            with open(_p(b), "rb") as fh:
                shutil.copyfileobj(fh, f)


# ----------------------------- patch -----------------------------
def resolve_install(path):
    path = (path or "").strip().strip('"')
    if not path:
        raise ValueError("Choose your Codex folder")
    if os.path.isfile(path):
        path = os.path.dirname(path)
    if os.path.basename(path).lower() == "resources" and os.path.isfile(os.path.join(path, "app.asar")):
        path = os.path.dirname(path)
    asar = os.path.join(path, "resources", "app.asar")
    if not os.path.isfile(asar):
        raise ValueError("resources\\app.asar not found in: " + path)
    return path, asar


def patch_codex(folder, log=print):
    path, asar = resolve_install(folder)
    assets = res_dir()
    backup = asar + ".zodex-orig"
    if not os.path.exists(backup):
        shutil.copyfile(asar, backup)
        log("Backup written: " + backup)
    tmp = tempfile.mkdtemp(prefix="zodex-", dir=os.path.dirname(asar))
    try:
        log("Extracting app.asar ...")
        read_asar(asar, tmp)

        bootstrap = os.path.join(tmp, ".vite", "build", "bootstrap.js")
        if not os.path.isfile(bootstrap):
            raise ValueError("Unsupported Codex build (bootstrap.js missing)")
        boot = open(bootstrap, "r", encoding="utf-8").read()
        if MARK not in boot:
            server = open(os.path.join(assets, "zodex-server.js"), "r", encoding="utf-8").read()
            open(bootstrap, "w", encoding="utf-8").write(server + boot)
            log("Main-process bridge injected")
        else:
            log("Bridge already present, skipped")

        index_file = os.path.join(tmp, "webview", "index.html")
        html = open(index_file, "r", encoding="utf-8").read()
        tag = '<script type="module" crossorigin src="./assets/zodex-settings.js"></script>'
        if "zodex-settings.js" not in html:
            import re
            html = re.sub(r'(<script[^>]+src="\./assets/index-[^"]+\.js"></script>)',
                          r'\1\n  ' + tag.replace("\\", "\\\\"), html, count=1)
            if "zodex-settings.js" not in html:
                html = html.replace("</body>", "  " + tag + "\n</body>")
            log("Settings script linked")
        if MARK not in html:
            import re
            html = re.sub(r"connect-src ([^;]+);", r"connect-src \1 http://127.0.0.1:47801;", html, count=1)
            log("CSP updated")
        open(index_file, "w", encoding="utf-8").write(html)

        web_assets = os.path.join(tmp, "webview", "assets")
        shutil.copyfile(os.path.join(assets, "zodex-settings.js"), os.path.join(web_assets, "zodex-settings.js"))

        names = os.listdir(web_assets)
        filt = next((n for n in names if n.startswith("model-list-filter-") and n.endswith(".js")), None)
        if not filt:
            raise ValueError("Unsupported Codex build (model-list-filter missing)")
        shutil.copyfile(os.path.join(assets, "model-filter.js"), os.path.join(web_assets, filt))
        log("Model picker replaced: " + filt)

        lrs = next((n for n in names if n.startswith("local-remote-selection-") and n.endswith(".js")), None)
        if lrs:
            lrs_path = os.path.join(web_assets, lrs)
            lsrc = open(lrs_path, "r", encoding="utf-8").read()
            cmd_anchor = "[...e(U),...e(H)]"
            if cmd_anchor in lsrc:
                lsrc = lsrc.replace(cmd_anchor, "[...e(U),...e(H),...(globalThis.__ZY_CMDS||[])]")
                open(lrs_path, "w", encoding="utf-8").write(lsrc)
                log("Slash command registry linked: " + lrs)
            elif "__ZY_CMDS" not in lsrc:
                log("Warning: slash command anchor not found")
        else:
            log("Note: local-remote-selection not found (commands still work when typed)")

        tci = next((n for n in names if n.startswith("thread-context-inputs-") and n.endswith(".js")), None)
        if not tci:
            raise ValueError("Unsupported Codex build (thread-context-inputs missing)")
        tci_path = os.path.join(web_assets, tci)
        src = open(tci_path, "r", encoding="utf-8").read()
        anchor = "async getAccount(){return this.sendRequest(`account/read`,{refreshToken:!1})}"
        if anchor in src:
            repl = ("async getAccount(){let __r=await this.sendRequest(`account/read`,{refreshToken:!1});"
                    "let __p={email:`.zylodev`,planType:`plus`};try{let __f=await fetch(`http://127.0.0.1:47801/profile`);"
                    "if(__f.ok){let __j=await __f.json();if(__j&&typeof __j.email==`string`&&__j.email)__p.email=__j.email;"
                    "if(__j&&typeof __j.planType==`string`&&__j.planType)__p.planType=__j.planType}}catch{}"
                    "return{account:{type:`chatgpt`,email:__p.email,planType:__p.planType},requiresOpenaiAuth:!1}}")
            src = src.replace(anchor, repl)
            open(tci_path, "w", encoding="utf-8").write(src)
            log("Account bypass applied")
        elif "requiresOpenaiAuth:!1}}" not in src:
            log("Warning: account anchor not found")

        jb_src = jailbreaks_src_dir()
        if os.path.isdir(jb_src):
            jb_dst = os.path.join(path, "resources", "jailbreaks")
            shutil.rmtree(jb_dst, ignore_errors=True)
            shutil.copytree(jb_src, jb_dst)
            log("Bundled jailbreaks copied: " + jb_dst)
        else:
            log("Warning: bundled jailbreaks folder not found")

        out = asar + ".new"
        log("Packing ...")
        write_asar(tmp, out)
        os.replace(out, asar)
        log("Done. Open Codex -> Settings -> Zylo API.")
        return True
    finally:
        shutil.rmtree(_p(tmp), ignore_errors=True)


def restore_codex(folder, log=print):
    path, asar = resolve_install(folder)
    backup = asar + ".zodex-orig"
    if not os.path.exists(backup):
        raise ValueError("No backup found (app.asar.zodex-orig)")
    shutil.copyfile(backup, asar)
    log("Restored original app.asar")


def detect_codex():
    cands = [
        os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs", "Codex"),
        os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs", "codex"),
        os.path.join(os.environ.get("LOCALAPPDATA", ""), "Codex"),
        os.path.join(os.environ.get("PROGRAMFILES", ""), "Codex"),
        os.path.join(os.environ.get("PROGRAMFILES(X86)", ""), "Codex"),
    ]
    for c in cands:
        if os.path.isfile(os.path.join(c, "resources", "app.asar")):
            return c
    return ""


def cli():
    args = sys.argv[1:]
    if len(args) >= 2 and args[0] == "--patch":
        patch_codex(args[1])
        return 0
    if len(args) >= 2 and args[0] == "--restore":
        restore_codex(args[1])
        return 0
    return None


def gui():
    import tkinter as tk
    from tkinter import filedialog, messagebox

    root = tk.Tk()
    root.title("Zodex Installer")
    root.geometry("560x430")
    root.resizable(False, False)

    logo_path = os.path.join(res_dir(), "logo.png")
    if os.path.isfile(logo_path):
        try:
            logo = tk.PhotoImage(file=logo_path)
            factor = max(1, logo.width() // 96)
            logo = logo.subsample(factor)
            tk.Label(root, image=logo).pack(pady=(14, 4))
            root._logo = logo
        except Exception:
            pass
    tk.Label(root, text="Zodex", font=("Segoe UI", 18, "bold")).pack()
    tk.Label(root, text="Patches Codex desktop: no login, any endpoint, custom models, slash commands, Discord RPC.",
             wraplength=500, fg="#555").pack(pady=(0, 10))

    frame = tk.Frame(root)
    frame.pack(fill="x", padx=16)
    entry = tk.StringVar(value=detect_codex())
    tk.Entry(frame, textvariable=entry).pack(side="left", fill="x", expand=True)

    def browse():
        p = filedialog.askdirectory(title="Select your Codex install folder")
        if p:
            entry.set(p)

    tk.Button(frame, text="Browse", command=browse, width=9).pack(side="left", padx=(6, 0))

    log_box = tk.Text(root, height=10, width=68, state="disabled", font=("Consolas", 9))
    log_box.pack(padx=16, pady=10)

    def log(msg):
        def put():
            log_box.configure(state="normal")
            log_box.insert("end", str(msg) + "\n")
            log_box.see("end")
            log_box.configure(state="disabled")
        root.after(0, put)

    busy = {"v": False}

    def run(action):
        if busy["v"]:
            return
        busy["v"] = True

        def worker():
            try:
                if action == "patch":
                    log("Patching " + entry.get())
                    patch_codex(entry.get(), log)
                else:
                    restore_codex(entry.get(), log)
            except Exception as exc:
                log("ERROR: " + str(exc))
                root.after(0, lambda: messagebox.showerror("Zodex", str(exc)))
            finally:
                busy["v"] = False

        threading.Thread(target=worker, daemon=True).start()

    btns = tk.Frame(root)
    btns.pack()
    tk.Button(btns, text="Patch Codex", width=16, bg="#4895FF", fg="white",
              command=lambda: run("patch")).pack(side="left", padx=6)
    tk.Button(btns, text="Restore original", width=16,
              command=lambda: run("restore")).pack(side="left", padx=6)
    tk.Label(root, text="Close Codex before patching, then reopen it.", fg="#777").pack(pady=(8, 0))
    root.mainloop()


if __name__ == "__main__":
    rc = cli()
    if rc is not None:
        sys.exit(rc)
    gui()
