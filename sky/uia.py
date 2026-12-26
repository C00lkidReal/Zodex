"""UI Automation helpers for Skydive's own virtual cursor.

Skydive never moves or clicks the user's physical mouse cursor. It finds
on-screen UI elements with Windows UI Automation, glides its own overlay
cursor to them, and activates them through UIA patterns (Invoke/Toggle/etc.).
"""
import ctypes
import ctypes.wintypes as wt
import os
import re
import time

user32 = ctypes.windll.user32
kernel32 = ctypes.windll.kernel32
try:
    user32.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))
except Exception:
    pass

user32.FindWindowW.argtypes = [wt.LPCWSTR, wt.LPCWSTR]
user32.FindWindowW.restype = wt.HWND
user32.IsWindowVisible.argtypes = [wt.HWND]
user32.IsWindowVisible.restype = wt.BOOL
user32.GetForegroundWindow.argtypes = []
user32.GetForegroundWindow.restype = wt.HWND
user32.IsZoomed.argtypes = [wt.HWND]
user32.IsZoomed.restype = wt.BOOL
user32.IsIconic.argtypes = [wt.HWND]
user32.IsIconic.restype = wt.BOOL
user32.WindowFromPoint.argtypes = [wt.POINT]
user32.WindowFromPoint.restype = wt.HWND
user32.GetAncestor.argtypes = [wt.HWND, wt.UINT]
user32.GetAncestor.restype = wt.HWND
user32.ScreenToClient.argtypes = [wt.HWND, ctypes.POINTER(wt.POINT)]
user32.ScreenToClient.restype = wt.BOOL
user32.PostMessageW.argtypes = [wt.HWND, wt.UINT, wt.WPARAM, wt.LPARAM]
user32.PostMessageW.restype = wt.BOOL
user32.GetClassNameW.argtypes = [wt.HWND, wt.LPWSTR, ctypes.c_int]
user32.GetClassNameW.restype = ctypes.c_int
kernel32.OpenProcess.argtypes = [wt.DWORD, wt.BOOL, wt.DWORD]
kernel32.OpenProcess.restype = wt.HANDLE
kernel32.CloseHandle.argtypes = [wt.HANDLE]
kernel32.CloseHandle.restype = wt.BOOL
kernel32.QueryFullProcessImageNameW.argtypes = [wt.HANDLE, wt.DWORD, wt.LPWSTR, ctypes.POINTER(wt.DWORD)]
kernel32.QueryFullProcessImageNameW.restype = wt.BOOL

user32.GetWindowRect.argtypes = [wt.HWND, ctypes.POINTER(wt.RECT)]
user32.GetWindowRect.restype = wt.BOOL
user32.EnumWindows.argtypes = [ctypes.WINFUNCTYPE(wt.BOOL, wt.HWND, wt.LPARAM), wt.LPARAM]
user32.EnumWindows.restype = wt.BOOL
user32.ShowWindow.argtypes = [wt.HWND, ctypes.c_int]
user32.ShowWindow.restype = wt.BOOL
user32.ChildWindowFromPointEx.argtypes = [wt.HWND, wt.POINT, wt.UINT]
user32.ChildWindowFromPointEx.restype = wt.HWND

_auto = None
_UIA = None


def _init():
    global _auto, _UIA
    if _auto is not None:
        return _auto, _UIA
    import comtypes.client
    comtypes.client.GetModule('UIAutomationCore.dll')
    from comtypes.gen import UIAutomationClient as UIA
    _UIA = UIA
    _auto = comtypes.client.CreateObject(UIA.CUIAutomation, interface=UIA.IUIAutomation)
    return _auto, _UIA


def _norm(value):
    return re.sub(r'[^a-z0-9]+', '', str(value or '').lower())


def _val(el, prop):
    try:
        return el.GetCurrentPropertyValue(prop)
    except Exception:
        return None


def _rect(el):
    try:
        r = el.GetCurrentPropertyValue(_UIA.UIA_BoundingRectanglePropertyId)
        if not r:
            return None
        x, y, w, h = float(r[0]), float(r[1]), float(r[2]), float(r[3])
    except Exception:
        return None
    if w <= 0 or h <= 0:
        return None
    return (x, y, w, h)


def _center(rect):
    return (int(round(rect[0] + rect[2] / 2.0)), int(round(rect[1] + rect[3] / 2.0)))


def _process_name(pid):
    if not pid:
        return ''
    handle = kernel32.OpenProcess(0x1000, False, int(pid))
    if not handle:
        return ''
    try:
        buf = ctypes.create_unicode_buffer(1024)
        size = wt.DWORD(1024)
        if kernel32.QueryFullProcessImageNameW(handle, 0, buf, ctypes.byref(size)):
            return os.path.basename(buf.value)
    except Exception:
        pass
    finally:
        kernel32.CloseHandle(handle)
    return ''


APP_KEYS = {
    'fileexplorer': 'explorer', 'windows explorer': 'explorer', 'explorer': 'explorer',
    'googlechrome': 'chrome', 'chrome': 'chrome', 'google chrome': 'chrome',
    'microsoftedge': 'msedge', 'edge': 'msedge', 'msedge': 'msedge',
    'visualstudiocode': 'code', 'vscode': 'code', 'code': 'code',
    'calculator': 'calc', 'calc': 'calc', 'windows calculator': 'calc',
    'paint': 'mspaint', 'mspaint': 'mspaint', 'commandprompt': 'cmd', 'cmd': 'cmd',
    'powershell': 'powershell', 'terminal': 'wt', 'windowsterminal': 'wt', 'wt': 'wt',
    'taskmanager': 'taskmgr', 'taskmgr': 'taskmgr', 'settings': 'settings',
    'windows settings': 'settings', 'discord': 'discord', 'notepad': 'notepad',
    'steam': 'steam', 'spotify': 'spotify', 'opera': 'opera', 'firefox': 'firefox',
    'roblox': 'roblox', 'robloxplayer': 'roblox', 'snippingtool': 'snippingtool',
    'controlpanel': 'control', 'filemanager': 'explorer',
}

APP_WORDS = {
    'explorer': ['explorer', 'fileexplorer', 'проводник'],
    'chrome': ['chrome', 'googlechrome', 'хром'],
    'msedge': ['msedge', 'edge', 'microsoftedge'],
    'code': ['vscode', 'visualstudiocode'],
    'calc': ['calc', 'calculator', 'калькулятор'],
    'mspaint': ['paint', 'mspaint'],
    'cmd': ['cmd', 'commandprompt', 'команднаястрока'],
    'powershell': ['powershell'],
    'wt': ['windowsterminal', 'terminal', 'wt', 'терминал'],
    'taskmgr': ['taskmanager', 'taskmgr', 'диспетчерзадач'],
    'settings': ['settings', 'параметры', 'настройки'],
    'discord': ['discord', 'дискорд'],
    'notepad': ['notepad', 'блокнот'],
    'steam': ['steam', 'стим'],
    'spotify': ['spotify', 'спотифай'],
    'opera': ['opera', 'опера'],
    'firefox': ['firefox', 'фаерфокс'],
    'roblox': ['roblox', 'роблокс'],
    'snippingtool': ['snippingtool', 'screenshot', 'ножницы'],
    'control': ['controlpanel', 'панельуправления'],
}

BROWSER_PROCS = ('msedge.exe', 'chrome.exe', 'opera.exe', 'firefox.exe')
SHELL_CLASSES = {
    'Progman', 'WorkerW', 'SysListView32', 'Shell_TrayWnd', 'Shell_SecondaryTrayWnd',
    'Windows.UI.Core.CoreWindow', 'EdgeUiInputTopWndClass',
}
INTERACTIVE_TYPES = {
    50000,  # Button
    50002,  # CheckBox
    50003,  # ComboBox
    50004,  # Edit
    50005,  # Hyperlink
    50007,  # ListItem
    50011,  # MenuItem
    50013,  # RadioButton
    50015,  # Slider
    50019,  # TabItem
    50024,  # TreeItem
}


TEXT_STOPWORDS = set('''a an the to on in of and or for my me your you it that this these those can could would please move mouse cursor pointer text screen onscreen like onto over under watch what whats should we is are be do does did says say saying question mark exclamation period comma button label heading title words word called named labeled labelled showing shown displays displayed shows written reading icon link option tab field area thing something where there here right exact exactly quote unquote just only actually really around near which will have has had get got go going want need let lets'''.split())
TEXT_STOPWORDS.update('''на в и к по это текст экран экране мышь мышку курсор указатель перемести передвинь подвинь наведи пожалуйста который которая которое говорит написано надпись кнопка кнопку что где там тут вопросительный знак точка запятая кавычки называется под над рядом около прямо сейчас'''.split())


def _content_words(raw):
    return [w for w in re.split(r'[^a-z0-9а-яё]+', str(raw or '').lower()) if len(w) > 1 and w not in TEXT_STOPWORDS]


def _words(app):
    raw = str(app or '').strip().lower()
    key = APP_KEYS.get(_norm(raw), APP_KEYS.get(raw, _norm(raw)))
    words = []
    for word in [raw, _norm(raw), key] + APP_WORDS.get(key, []):
        norm = _norm(word)
        if norm and norm not in words:
            words.append(norm)
    return key, words


def _matches(words, *values):
    haystack = ' '.join(_norm(v) for v in values if v)
    if not haystack:
        return False
    return any(word and word in haystack for word in words)


def _taskbar_entries():
    tray = user32.FindWindowW('Shell_TrayWnd', None)
    if not tray:
        return []
    auto, UIA = _init()
    try:
        el = auto.ElementFromHandle(tray)
        col = el.FindAll(UIA.TreeScope_Descendants, auto.CreateTrueCondition())
    except Exception:
        return []
    out = []
    for i in range(col.Length):
        e = col.GetElement(i)
        aid = str(_val(e, UIA.UIA_AutomationIdPropertyId) or '')
        if aid == 'StartButton' or aid.startswith('Appid:'):
            r = _rect(e)
            if r:
                out.append({'el': e, 'aid': aid, 'name': str(e.CurrentName or ''), 'rect': r})
    return out


def _top_windows(include_shell=False):
    auto, UIA = _init()
    root = auto.GetRootElement()
    col = root.FindAll(UIA.TreeScope_Children, auto.CreateTrueCondition())
    fg = int(user32.GetForegroundWindow() or 0)
    out = []
    for i in range(col.Length):
        w = col.GetElement(i)
        try:
            cls = str(w.CurrentClassName or '')
            if cls.endswith('InputTrap'):
                continue
            if not include_shell and cls in SHELL_CLASSES:
                continue
            name = str(w.CurrentName or '')
            if name == 'Discord Overlay Input Trap':
                continue
            r = _rect(w)
            if not r or r[2] < 80 or r[3] < 80 or r[0] < -1000 or r[1] < -1000:
                continue
            hwnd = int(_val(w, 30020) or 0)
            if hwnd and not user32.IsWindowVisible(hwnd):
                continue
            pid = int(_val(w, getattr(UIA, 'UIA_ProcessIdPropertyId', 30002)) or 0)
            proc = _process_name(pid)
            out.append({'el': w, 'hwnd': hwnd, 'cls': cls, 'name': name, 'rect': r, 'proc': proc,
                        'foreground': bool(hwnd and hwnd == fg)})
        except Exception:
            continue
    return out


def hide_input_traps():
    """Hide Discord's overlay input-trap helper windows so they cannot eat input."""
    hidden = []

    def callback(hwnd, _lparam):
        try:
            if not user32.IsWindowVisible(hwnd):
                return True
            buf = ctypes.create_unicode_buffer(128)
            user32.GetClassNameW(hwnd, buf, 128)
            if buf.value.endswith('InputTrap'):
                user32.ShowWindow(hwnd, 0)
                hidden.append(hwnd)
        except Exception:
            pass
        return True

    try:
        user32.EnumWindows(ctypes.WINFUNCTYPE(wt.BOOL, wt.HWND, wt.LPARAM)(callback), 0)
    except Exception:
        pass
    return hidden


def _discord_window():
    for win in _top_windows():
        if win['proc'].lower() == 'discord.exe':
            return win
    for win in _top_windows():
        if 'discord' in (win['name'] + ' ' + win['cls']).lower():
            return win
    return None


def _all_named_windows():
    """Top-level windows with titles, including ones an app created hidden/minimized."""
    out = []
    proc_cache = {}
    found = []

    def callback(hwnd, _lparam):
        try:
            length = user32.GetWindowTextLengthW(hwnd)
            if length <= 0:
                return True
            buf = ctypes.create_unicode_buffer(length + 1)
            user32.GetWindowTextW(hwnd, buf, length + 1)
            name = buf.value.strip()
            if not name:
                return True
            r = wt.RECT()
            if not user32.GetWindowRect(hwnd, ctypes.byref(r)):
                return True
            w = r.right - r.left
            h = r.bottom - r.top
            cls_buf = ctypes.create_unicode_buffer(128)
            user32.GetClassNameW(hwnd, cls_buf, 128)
            cls = cls_buf.value
            if cls.endswith('InputTrap') or cls in ('IME', 'MSCTFIME UI', 'tooltips_class32', 'SysListView32', 'Progman', 'WorkerW'):
                return True
            iconic = bool(user32.IsIconic(hwnd))
            if not iconic and (w < 200 or h < 150):
                return True
            pid = wt.DWORD()
            user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
            proc = proc_cache.get(pid.value)
            if proc is None:
                proc = proc_cache[pid.value] = _process_name(pid.value)
            found.append({
                'hwnd': hwnd, 'cls': cls, 'name': name, 'proc': proc,
                'rect': (float(r.left), float(r.top), float(w), float(h)),
                'visible': bool(user32.IsWindowVisible(hwnd)),
                'minimized': iconic,
                'foreground': bool(hwnd == user32.GetForegroundWindow()),
            })
        except Exception:
            pass
        return True

    try:
        user32.EnumWindows(ctypes.WINFUNCTYPE(wt.BOOL, wt.HWND, wt.LPARAM)(callback), 0)
    except Exception:
        return []
    for w in found:
        out.append(w)
    return out


def _iter_desc(win):
    auto, UIA = _init()
    try:
        col = win['el'].FindAll(UIA.TreeScope_Descendants, auto.CreateTrueCondition())
    except Exception:
        return
    for i in range(col.Length):
        e = col.GetElement(i)
        try:
            ct = int(e.CurrentControlType)
            name = str(e.CurrentName or '')
            aid = str(_val(e, UIA.UIA_AutomationIdPropertyId) or '')
        except Exception:
            continue
        r = _rect(e)
        if not r:
            continue
        yield e, ct, name, aid, r


def _iter_typed(win, ctype=None):
    """Iterate descendants, optionally filtered by control type (much faster on big trees)."""
    auto, UIA = _init()
    try:
        cond = auto.CreatePropertyCondition(UIA.UIA_ControlTypePropertyId, ctype) if ctype is not None else auto.CreateTrueCondition()
        col = win['el'].FindAll(UIA.TreeScope_Descendants, cond)
    except Exception:
        yield from _iter_desc(win)
        return
    for i in range(col.Length):
        e = col.GetElement(i)
        try:
            ct = int(e.CurrentControlType)
            name = str(e.CurrentName or '')
            aid = str(_val(e, UIA.UIA_AutomationIdPropertyId) or '')
        except Exception:
            continue
        r = _rect(e)
        if not r:
            continue
        yield e, ct, name, aid, r


def _find_exact(win, ctype, name):
    auto, UIA = _init()
    try:
        c1 = auto.CreatePropertyCondition(UIA.UIA_ControlTypePropertyId, ctype)
        c2 = auto.CreatePropertyCondition(UIA.UIA_NamePropertyId, name)
        col = win['el'].FindAll(UIA.TreeScope_Descendants, auto.CreateAndCondition(c1, c2))
        if col.Length > 0:
            e = col.GetElement(0)
            r = _rect(e)
            if r:
                return e, int(e.CurrentControlType), str(e.CurrentName or ''), str(_val(e, UIA.UIA_AutomationIdPropertyId) or ''), r
    except Exception:
        return None
    return None


def _start_tree():
    auto, UIA = _init()
    for win in _top_windows(include_shell=True):
        cls = win['cls']
        if 'CoreWindow' not in cls and 'Xaml' not in cls and 'ApplicationFrameWindow' not in cls:
            continue
        try:
            col = win['el'].FindAll(UIA.TreeScope_Descendants, auto.CreateTrueCondition())
        except Exception:
            continue
        for j in range(col.Length):
            e = col.GetElement(j)
            aid = str(_val(e, UIA.UIA_AutomationIdPropertyId) or '')
            if aid in ('SearchTextBox', 'StartMenuSearchBox') and _rect(e):
                return win, col
    return None, None


def _has(el, prop_name):
    prop = getattr(_UIA, prop_name, None)
    if prop is None:
        return False
    try:
        return bool(el.GetCurrentPropertyValue(prop))
    except Exception:
        return False


def _pattern(el, pid, iface_name):
    iface = getattr(_UIA, iface_name, None)
    if iface is None:
        return None
    try:
        raw = el.GetCurrentPattern(pid)
        if raw is None:
            return None
        return raw.QueryInterface(iface)
    except Exception:
        return None


def _preferred_mode(el):
    if _has(el, 'UIA_IsInvokePatternAvailablePropertyId'):
        return 'invoke'
    if _has(el, 'UIA_IsTogglePatternAvailablePropertyId'):
        return 'toggle'
    if _has(el, 'UIA_IsSelectionItemPatternAvailablePropertyId'):
        return 'select'
    if _has(el, 'UIA_IsLegacyIAccessiblePatternAvailablePropertyId'):
        return 'legacy'
    return 'focus'


def _entry(el, x, y, name='', aid='', mode='auto', **extra):
    out = {'ok': True, 'el': el, 'x': int(x), 'y': int(y), 'name': name, 'aid': aid, 'mode': mode}
    out.update(extra)
    return out


def _resolve(kind, app='', query=''):
    kind = str(kind or '').strip().lower()
    app = '' if app is None else str(app)
    query = '' if query is None else str(query)
    auto, UIA = _init()
    if kind == 'start':
        for b in _taskbar_entries():
            if b['aid'] == 'StartButton':
                x, y = _center(b['rect'])
                return _entry(b['el'], x, y, b['name'], b['aid'], 'auto')
        return {'ok': False, 'message': 'Start button not found'}
    if kind == 'taskbar':
        key, words = _words(app)
        for b in _taskbar_entries():
            if b['aid'] == 'StartButton':
                continue
            if _matches(words, b['name'], b['aid']):
                x, y = _center(b['rect'])
                return _entry(b['el'], x, y, b['name'], b['aid'], 'auto')
        return {'ok': False, 'message': 'No taskbar button for %s' % app}
    if kind == 'search_box':
        win, col = _start_tree()
        if not col:
            return {'ok': False, 'message': 'Start menu is not open'}
        for j in range(col.Length):
            e = col.GetElement(j)
            aid = str(_val(e, UIA.UIA_AutomationIdPropertyId) or '')
            if aid in ('SearchTextBox', 'StartMenuSearchBox'):
                r = _rect(e)
                if r:
                    x, y = _center(r)
                    return _entry(e, x, y, str(e.CurrentName or ''), aid, 'focus')
        return {'ok': False, 'message': 'Start search box not found'}
    if kind == 'search_result':
        win, col = _start_tree()
        if not col:
            return {'ok': False, 'message': 'Start menu is not open'}
        key, words = _words(app or query)
        q = _norm(query or app)
        boxes = []
        candidates = []
        screen_h = user32.GetSystemMetrics(1)
        for j in range(col.Length):
            e = col.GetElement(j)
            aid = str(_val(e, UIA.UIA_AutomationIdPropertyId) or '')
            r = _rect(e)
            if not r:
                continue
            if aid in ('SearchTextBox', 'StartMenuSearchBox'):
                boxes.append(r)
                continue
            try:
                ctype = int(e.CurrentControlType)
            except Exception:
                ctype = 0
            if ctype != 50007 or r[2] <= 150 or r[3] < 24:
                continue
            name = str(e.CurrentName or '')
            low = name.lower()
            is_app = bool(re.search(r',\s*(приложение|app|application|программа)\s*,', low)) or aid.startswith('PP')
            if not is_app:
                continue
            score = 50
            norm_name = _norm(name)
            norm_aid = _norm(aid)
            primary = _norm(name.split(',')[0])
            if q and q in norm_name:
                score += 4
            if _matches(words, name):
                score += 2
            if q and (q in norm_aid or _matches(words, aid)):
                score += 2
            if q and primary == q:
                score += 5
            elif q and primary.startswith(q):
                score += 2
            if score <= 0:
                continue
            candidates.append({'el': e, 'name': name, 'aid': aid, 'rect': r, 'score': score})
        min_top = min((b[1] + b[3] for b in boxes), default=0) + 4
        candidates = [c for c in candidates if c['rect'][1] >= min_top and c['rect'][1] < screen_h - 80]
        if not candidates:
            return {'ok': False, 'message': 'No search results yet'}
        candidates.sort(key=lambda c: (-c['score'], c['rect'][1], c['rect'][0]))
        pick = candidates[0]
        x, y = _center(pick['rect'])
        return _entry(pick['el'], x, y, pick['name'], pick['aid'], 'auto')
    if kind in ('window', 'window_close', 'window_title', 'window_any') or kind == 'foreground':
        if kind == 'window_any':
            key, words = _words(app)
            matches = []
            for w in _all_named_windows():
                proc = _norm(os.path.splitext(w['proc'])[0])
                if not proc or proc != key:
                    proc_exact = proc == key or (key and (proc.startswith(key) or key in proc))
                else:
                    proc_exact = True
                title_match = key and key in _norm(w['name'])
                if not proc_exact and not title_match:
                    continue
                if w['proc'].lower() in ('explorer.exe', 'python.exe', 'pythonw.exe') and key != 'explorer':
                    continue
                if 'Codex' in w['name'] and key != 'codex':
                    continue
                score = 100 if proc == key else (80 if proc_exact else 45)
                if title_match:
                    score += 10
                if w['visible']:
                    score += 15
                score -= min(10, int((w['rect'][2] * w['rect'][3]) / 500000.0))
                matches.append((score, w))
            if not matches:
                return {'ok': False, 'message': 'No window found for %s' % app}
            matches.sort(key=lambda item: -item[0])
            w = matches[0][1]
            x, y, width, height = [int(round(v)) for v in w['rect']]
            return {
                'ok': True, 'hwnd': w['hwnd'], 'title': w['name'], 'proc': w['proc'],
                'x': x, 'y': y, 'width': width, 'height': height,
                'visible': w['visible'], 'foreground': w['foreground'],
            }
        if kind == 'foreground':
            fg = int(user32.GetForegroundWindow() or 0)
            for w in _top_windows():
                if w['hwnd'] == fg:
                    return {'ok': True, 'proc': w['proc'], 'title': w['name'], 'hwnd': w['hwnd'], 'name': w['name']}
            return {'ok': False, 'message': 'No foreground window'}
        key, words = _words(app)
        matches = []
        for w in _top_windows():
            proc = _norm(os.path.splitext(w['proc'])[0])
            if proc in ('python', 'pythonw', 'node', 'powershell', 'pwsh', 'conhost', 'cmd') and key not in ('cmd', 'powershell', 'wt'):
                continue
            if 'Codex' in w['name'] and key != 'codex':
                continue
            proc_exact = proc == key or (key and (proc.startswith(key) or key in proc))
            title_match = key and key in _norm(w['name'])
            if not proc_exact:
                if not title_match or not words:
                    continue
                # Do not mistake a browser page or folder title for an app window.
                if w['proc'].lower() in BROWSER_PROCS or w['proc'].lower() == 'explorer.exe':
                    continue
                if not _matches(words, w['name']):
                    continue
            score = 100 if proc == key else (85 if proc_exact else 50)
            matches.append((score, w))
        if not matches:
            # Minimized/hidden windows may not be exposed as visible UIA root children.
            key, words = _words(app)
            fallback = []
            for w in _all_named_windows():
                proc = _norm(os.path.splitext(w['proc'])[0])
                if not proc or w['proc'].lower() in ('explorer.exe', 'python.exe', 'pythonw.exe', 'node.exe'):
                    continue
                if 'Codex' in w['name'] and key != 'codex':
                    continue
                proc_exact = proc == key or (key and (proc.startswith(key) or key in proc))
                title_match = key and key in _norm(w['name'])
                if not proc_exact and not title_match:
                    continue
                if proc_exact and w['minimized']:
                    fallback.append((120 if proc == key else 100, w))
                elif title_match and not proc_exact:
                    fallback.append((50, w))
            if fallback:
                fallback.sort(key=lambda item: -item[0])
                w = fallback[0][1]
                try:
                    el = auto.ElementFromHandle(w['hwnd'])
                except Exception:
                    return {'ok': False, 'message': 'No open window for %s' % app}
                r = w['rect']
                info = {
                    'el': el, 'x': 0, 'y': 0, 'width': int(round(r[2])), 'height': int(round(r[3])),
                    'title': w['name'], 'name': w['name'], 'proc': w['proc'], 'hwnd': w['hwnd'],
                    'foreground': False, 'maximized': False, 'minimized': bool(w.get('minimized')),
                }
                if kind == 'window':
                    return _entry(el, 0, 0, w['name'], '', 'focus', **{k: v for k, v in info.items() if k not in ('el', 'x', 'y', 'name')})
                return _entry(el, 0, 0, w['name'], '', 'window_close', title=w['name'])
            return {'ok': False, 'message': 'No open window for %s' % app}
        matches.sort(key=lambda item: (0 if item[1].get('foreground') else 1, -item[0], len(item[1]['name'])))
        w = matches[0][1]
        x, y, width, height = [int(round(v)) for v in w['rect']]
        info = {
            'el': w['el'], 'x': x, 'y': y, 'width': width, 'height': height,
            'title': w['name'], 'name': w['name'], 'proc': w['proc'], 'hwnd': w['hwnd'],
            'foreground': bool(w.get('foreground')),
            'maximized': bool(w['hwnd'] and user32.IsZoomed(w['hwnd'])),
            'minimized': bool(w['hwnd'] and user32.IsIconic(w['hwnd'])),
        }
        if kind == 'window':
            return _entry(w['el'], x + width // 2, max(6, y + 18), w['name'], '', 'focus', **{k: v for k, v in info.items() if k not in ('el', 'x', 'y', 'name')})
        if kind == 'window_title':
            return _entry(w['el'], x + width // 2, max(6, y + 18), w['name'], '', 'focus')
        # Close: prefer the real Close button in the window's UIA tree.
        try:
            for e, ct, name, aid, r in _iter_typed({'el': w['el']}, 50000):
                try:
                    if _norm(name) in ('close', 'закрыть') or _norm(aid) == 'close':
                        cx, cy = _center(r)
                        return _entry(e, cx, cy, name, aid, 'auto', title=w['name'])
                except Exception:
                    continue
        except Exception:
            pass
        return _entry(w['el'], x + width - 32, max(8, y + 20), w['name'], '', 'window_close', title=w['name'])
    if kind in ('text_element', 'find_text'):
        rawq = str(query or app or '').strip()
        q = _norm(rawq)
        if not q:
            return {'ok': False, 'message': 'No text to find'}
        qwords = _content_words(rawq)
        wins = [w for w in _top_windows() if w.get('foreground')]
        if not wins:
            wins = _top_windows()[:3]
        best = None
        for win in wins:
            for e, ct, name, aid, r in _iter_desc(win):
                if not name:
                    continue
                norm_name = _norm(name)
                if not norm_name:
                    continue
                score = 0
                if norm_name == q:
                    score = 150
                elif q in norm_name:
                    score = 120 - min(40, len(norm_name) - len(q))
                else:
                    nwords = _content_words(name)
                    if qwords and nwords:
                        matched = 0
                        for qw in qwords:
                            if any(qw == nw or (len(qw) >= 3 and (qw in nw or nw in qw)) for nw in nwords):
                                matched += 1
                        ratio = matched / float(len(qwords))
                        if len(qwords) == 1:
                            if matched == 1 and qwords[0] in nwords:
                                score = 30
                        elif matched >= 2 and ratio >= 0.45:
                            score = int(20 + ratio * 60 + matched * 5)
                if score <= 0:
                    continue
                rw, rh = r[2], r[3]
                if rw <= 0 or rh <= 0 or rw > 1700 or rh > 600 or rw * rh > 500000:
                    continue
                area_penalty = min(25, int((rw * rh) / 40000.0))
                total = score - area_penalty
                if best is None or total > best[0]:
                    x, y = _center(r)
                    best = (total, _entry(e, x, y, name, aid, 'focus'))
        if best:
            return best[1]
        return {'ok': False, 'message': 'Could not find "%s" on screen' % rawq}
    if kind == 'element':
        q = _norm(query or app)
        if not q:
            return {'ok': False, 'message': 'No element name'}
        fg_windows = [w for w in _top_windows() if w.get('foreground')]
        if not fg_windows:
            return {'ok': False, 'message': 'No foreground window'}
        best = None
        for win in fg_windows:
            for e, ct, name, aid, r in _iter_desc(win):
                nname = _norm(name)
                naid = _norm(aid)
                if not nname and not naid:
                    continue
                if q not in nname and q not in naid:
                    continue
                actionable = ct in INTERACTIVE_TYPES or any(_has(e, p) for p in (
                    'UIA_IsInvokePatternAvailablePropertyId',
                    'UIA_IsTogglePatternAvailablePropertyId',
                    'UIA_IsSelectionItemPatternAvailablePropertyId',
                ))
                if not actionable:
                    continue
                area = r[2] * r[3]
                if area > 500000:
                    continue
                score = 0
                if nname == q or naid == q:
                    score += 100
                elif nname.startswith(q):
                    score += 60
                elif q in nname:
                    score += 45
                if q in naid:
                    score += 20
                if ct == 50000:
                    score += 10
                score -= min(10, int(area / 20000.0))
                if best is None or score > best[0]:
                    x, y = _center(r)
                    best = (score, _entry(e, x, y, name, aid, 'focus' if ct in (50004, 50003) else 'auto'))
        if best is None:
            return {'ok': False, 'message': 'Could not find %s on screen' % (query or app)}
        return best[1]
    if kind in ('discord_call', 'discord_hangup'):
        win = _discord_window()
        if not win:
            return {'ok': False, 'message': 'Discord is not open'}
        wx, wy, ww, wh = win['rect']
        best = None
        for e, ct, name, aid, r in _iter_typed(win, 50000):
            low = _norm(name)
            lowaid = _norm(aid)
            both = low + ' ' + lowaid
            if not both.strip():
                continue
            if kind == 'discord_call':
                wants = ('voicecall', 'startcall', 'startvoice', 'voicecall', 'call', 'звон', 'голосов', 'позвонить', 'вызов')
                bad = ('video', 'видео', 'incoming', 'входящ', 'endcall', 'hangup', 'заверш', 'отключ')
                if any(k in both for k in bad):
                    continue
                if not any(k in both for k in wants):
                    continue
                if not (r[1] < wy + 140 and r[0] > wx + ww * 0.4):
                    continue
                score = 10 if ('голос' in both or 'voice' in both) else 5
            else:
                wants = ('hangup', 'hang up', 'disconnect', 'leavecall', 'endcall', 'leavevoice', 'отключ', 'заверш', 'положить', 'покинуть')
                bad = ('mute', 'mikro', 'microphone', 'микрофон', 'headphone', 'наушник', 'deafen', 'camera', 'камер', 'video', 'видео', 'settings', 'настройк')
                if any(k in both for k in bad):
                    continue
                if not any(k in both for k in wants):
                    continue
                score = 100 if any(k in both for k in ('hangup', 'disconnect', 'endcall', 'leavecall', 'отключ', 'заверш', 'положить')) else 50
                score += 20 if r[1] > wy + wh * 0.55 else 0
            area = r[2] * r[3]
            score -= min(10, int(area / 20000.0))
            if best is None or score > best[0]:
                x, y = _center(r)
                best = (score, _entry(e, x, y, name, aid, 'auto'))
        if best is None:
            if kind == 'discord_call':
                return {'ok': False, 'message': 'Could not find the Discord call button'}
            return {'ok': False, 'message': 'No active Discord call found'}
        return best[1]
    if kind == 'window_control':
        win = _resolve('window', app, '')
        if not win.get('ok'):
            return win
        wanted_map = {
            'close': ('close', 'закрыть'),
            'minimize': ('minimize', 'свернуть'),
            'maximize': ('maximize', 'развернуть'),
            'restore': ('restore', 'восстановить'),
        }
        mode = str(query or 'close').strip().lower()
        wanted = wanted_map.get(mode, (mode,))
        for e, ct, name, aid, r in _iter_typed({'el': win['el']}, 50000):
            nname = _norm(name)
            naid = _norm(aid)
            if nname in wanted or naid in wanted:
                x, y = _center(r)
                return _entry(e, x, y, name, aid, 'auto', hwnd=win.get('hwnd'), title=win.get('title'))
        return {'ok': False, 'message': 'No %s button for %s' % (mode, app)}
    if kind in ('browser_address', 'explorer_address', 'explorer_search'):
        target = None
        if kind == 'browser_address':
            for w in _top_windows():
                if w.get('foreground') and w['proc'].lower() in BROWSER_PROCS:
                    target = w
                    break
            if not target:
                return {'ok': False, 'message': 'No foreground browser'}
        else:
            for w in _top_windows():
                if w.get('foreground') and w['proc'].lower() == 'explorer.exe':
                    target = w
                    break
            if not target:
                for w in _top_windows():
                    if w['proc'].lower() == 'explorer.exe' and w.get('name'):
                        target = w
                        break
            if not target:
                return {'ok': False, 'message': 'Explorer is not open'}
        tx, ty, tw, th = target['rect']
        best = None
        for e, ct, name, aid, r in _iter_typed(target, 50004):
            if r[1] > ty + 155 or r[1] < ty - 5 or r[3] < 16 or r[2] < 100:
                continue
            low = _norm(name)
            score = 0
            if kind == 'explorer_search':
                if any(k in low for k in ('поиск', 'search')):
                    score += 100
                elif r[0] > tx + tw * 0.55:
                    score += 40
            else:
                if any(k in low for k in ('адрес', 'address')):
                    score += 70
                if any(k in low for k in ('поиск', 'search')):
                    score += 35 if kind == 'browser_address' else -10
                if r[2] > tw * 0.3:
                    score += 50
                if r[0] < tx + tw * 0.55:
                    score += 30
            if score <= 0:
                continue
            if best is None or score > best[0]:
                x, y = _center(r)
                best = (score, e, x, y, name, aid)
        if best is None:
            return {'ok': False, 'message': 'Field not found'}
        return _entry(best[1], best[2], best[3], best[4], best[5], 'focus')
    if kind == 'menu_item':
        raw_names = [part.strip() for part in str(query or app or '').split('|') if part.strip()]
        qs = [_norm(part) for part in raw_names]
        if not qs:
            return {'ok': False, 'message': 'No menu item'}
        best = None
        for w in _top_windows(include_shell=True):
            try:
                for e, ct, name, aid, r in _iter_typed(w, 50011):
                    nname = _norm(name)
                    for idx, q in enumerate(qs):
                        if nname == q or q in nname:
                            score = 100 - idx * 10 + (20 if nname == q else 0)
                            if best is None or score > best[0]:
                                x, y = _center(r)
                                best = (score, _entry(e, x, y, name, aid, 'auto'))
            except Exception:
                continue
        if best:
            return best[1]
        return {'ok': False, 'message': 'Menu item not found'}
    if kind in ('discord_find', 'discord_search', 'discord_result', 'discord_message_box'):
        win = _discord_window()
        if not win:
            return {'ok': False, 'message': 'Discord is not open'}
        if kind == 'discord_find':
            exact = _find_exact(win, 50000, 'Find or start a conversation')
            rows = [exact] if exact else []
            if not rows:
                rows = ((e, ct, name, aid, r) for e, ct, name, aid, r in _iter_typed(win, 50000))
            for e, ct, name, aid, r in rows:
                if ct == 50000 and name.strip().lower() == 'find or start a conversation' and r[2] >= 60:
                    x, y = _center(r)
                    return _entry(e, x, y, name, aid, 'auto')
            return {'ok': False, 'message': 'Discord search button not found'}
        if kind == 'discord_search':
            fallback = None
            exact = _find_exact(win, 50003, 'Quick Switcher')
            if exact:
                e, ct, name, aid, r = exact
                x, y = _center(r)
                return _entry(e, x, y, name, aid, 'focus')
            for e, ct, name, aid, r in _iter_typed(win, 50003):
                if name.strip().lower() != 'quick switcher' or r[2] <= 150 or r[3] < 24:
                    continue
                x, y = _center(r)
                return _entry(e, x, y, name, aid, 'focus')
            for e, ct, name, aid, r in _iter_desc(win):
                if name.strip().lower() != 'quick switcher' or r[2] <= 150 or r[3] < 24:
                    continue
                if ct == 50003:
                    x, y = _center(r)
                    return _entry(e, x, y, name, aid, 'focus')
                if r[2] < 1800 and fallback is None:
                    fallback = (e, r, name, aid)
            if fallback:
                e, r, name, aid = fallback
                x, y = _center(r)
                return _entry(e, x, y, name, aid, 'focus')
            return {'ok': False, 'message': 'Discord search box not found'}
        if kind == 'discord_result':
            q = _norm(app or query)
            if not q:
                return {'ok': False, 'message': 'No Discord name'}
            scored = []
            for e, ct, name, aid, r in _iter_typed(win, 50007):
                if r[2] < 150 or r[3] < 28:
                    continue
                if not aid.startswith('quick-switcher-'):
                    continue
                low = name.lower()
                if ', user,' not in low and ', пользователь,' not in low:
                    continue
                parts = [part.strip() for part in name.split(',') if part.strip()]
                display = parts[0] if parts else name.strip()
                username = parts[-1] if len(parts) >= 2 else ''
                dn = _norm(display)
                un = _norm(username)
                score = 0
                matched = False
                if un == q:
                    score += 160
                    matched = True
                elif dn == q:
                    score += 150
                    matched = True
                elif len(q) >= 2 and un.startswith(q):
                    score += 105
                    matched = True
                elif len(q) >= 2 and dn.startswith(q):
                    score += 95
                    matched = True
                elif len(q) >= 3 and q in un:
                    score += 60
                    matched = True
                elif len(q) >= 3 and q in dn:
                    score += 55
                    matched = True
                elif len(q) >= 4 and q in _norm(name):
                    score += 25
                    matched = True
                if not matched:
                    continue
                score += 30
                if un == q:
                    score += 20
                scored.append((score, r, e, name, aid, display))
            if not scored:
                return {'ok': False, 'message': 'No Discord user result for %s' % app}
            scored.sort(key=lambda item: (-item[0], item[1][1], item[1][0]))
            best = scored[0]
            x, y = _center(best[1])
            return _entry(best[2], x, y, best[3], best[4], 'auto', display=best[5])
        best = None
        for e, ct, name, aid, r in _iter_typed(win, 50004):
            low = name.strip().lower()
            if not (low.startswith('message @') or low.startswith('message #') or low.startswith('message ')):
                continue
            if r[2] < 220 or r[1] < 200:
                continue
            if best is None or r[1] + r[3] > best['rect'][1] + best['rect'][3]:
                best = {'el': e, 'rect': r, 'name': name, 'aid': aid}
        if not best:
            return {'ok': False, 'message': 'Discord message box not found'}
        x, y = _center(best['rect'])
        return _entry(best['el'], x, y, best['name'], best['aid'], 'focus')
    return {'ok': False, 'message': 'Unknown ui lookup: %s' % kind}


def lookup(kind, app='', query=''):
    try:
        res = _resolve(kind, app, query)
        return {k: v for k, v in res.items() if k != 'el'}
    except Exception as e:
        return {'ok': False, 'message': '%s: %s' % (type(e).__name__, e)}


def _perform(entry, mode=None):
    el = entry.get('el')
    if el is None:
        return {'ok': False, 'message': entry.get('message') or 'UI element not found'}
    mode = mode or entry.get('mode') or 'auto'
    try:
        if mode == 'auto':
            mode = _preferred_mode(el)
        if mode == 'invoke':
            pat = _pattern(el, _UIA.UIA_InvokePatternId, 'IUIAutomationInvokePattern')
            if pat is not None:
                pat.Invoke()
                return {'ok': True, 'message': 'Clicked %s' % (entry.get('name') or 'element')}
            mode = _preferred_mode(el)
        if mode == 'toggle':
            pat = _pattern(el, _UIA.UIA_TogglePatternId, 'IUIAutomationTogglePattern')
            if pat is not None:
                pat.Toggle()
                return {'ok': True, 'message': 'Toggled %s' % (entry.get('name') or 'element')}
            mode = 'focus'
        if mode == 'select':
            pat = _pattern(el, _UIA.UIA_SelectionItemPatternId, 'IUIAutomationSelectionItemPattern')
            if pat is not None:
                pat.Select()
                return {'ok': True, 'message': 'Selected %s' % (entry.get('name') or 'element')}
            mode = 'focus'
        if mode == 'legacy':
            pat = _pattern(el, _UIA.UIA_LegacyIAccessiblePatternId, 'IUIAutomationLegacyIAccessiblePattern')
            if pat is not None:
                pat.DoDefaultAction()
                return {'ok': True, 'message': 'Clicked %s' % (entry.get('name') or 'element')}
            mode = 'focus'
        if mode == 'focus':
            el.SetFocus()
            return {'ok': True, 'message': 'Focused %s' % (entry.get('name') or 'element')}
        if mode == 'window_close':
            wp = _pattern(el, _UIA.UIA_WindowPatternId, 'IUIAutomationWindowPattern')
            if wp is None:
                return {'ok': False, 'message': 'Window close is not available'}
            wp.Close()
            return {'ok': True, 'message': 'Closed %s' % (entry.get('title') or entry.get('name') or 'window')}
        return {'ok': False, 'message': 'Unknown UI action: %s' % mode}
    except Exception as e:
        return {'ok': False, 'message': '%s: %s' % (type(e).__name__, e)}


UIA_ONLY_CLASSES = {
    'Chrome_WidgetWin_1', 'Shell_TrayWnd', 'Shell_SecondaryTrayWnd',
    'Windows.UI.Core.CoreWindow', 'ApplicationFrameWindow', 'Progman', 'WorkerW',
    'MultitaskingViewFrame', 'XamlExplorerHostIslandWindow',
}


def _class_name(hwnd):
    try:
        buf = ctypes.create_unicode_buffer(128)
        if user32.GetClassNameW(hwnd, buf, 128):
            return buf.value
    except Exception:
        pass
    return ''


def _root_hwnd(hwnd):
    try:
        return user32.GetAncestor(hwnd, 2) or hwnd
    except Exception:
        return hwnd


def post_click_hwnd(hwnd, x, y, button='left', count=1):
    """Send real mouse messages (move/down/up) to a native control at screen coords."""
    try:
        pt = wt.POINT(int(x), int(y))
        if not user32.ScreenToClient(hwnd, ctypes.byref(pt)):
            return False
        lparam = ((pt.y & 0xFFFF) << 16) | (pt.x & 0xFFFF)
        if button == 'right':
            down, up, wdown = 0x0204, 0x0205, 0x0002
        elif button == 'middle':
            down, up, wdown = 0x0207, 0x0208, 0x0010
        else:
            down, up, wdown = 0x0201, 0x0202, 0x0001
        user32.PostMessageW(hwnd, 0x0200, 0, lparam)
        time.sleep(0.01)
        clicks = max(1, int(count or 1))
        for i in range(clicks):
            if i > 0 and button == 'left':
                user32.PostMessageW(hwnd, 0x0203, wdown, lparam)
            else:
                user32.PostMessageW(hwnd, down, wdown, lparam)
            time.sleep(0.012)
            user32.PostMessageW(hwnd, up, 0, lparam)
            if i + 1 < clicks:
                time.sleep(0.035)
        return True
    except Exception:
        return False


def _deepest_hwnd(x, y):
    root = _point_hwnd(x, y)
    if not root:
        return 0, ''
    hwnd = root
    for _ in range(10):
        pt = wt.POINT(int(x), int(y))
        if not user32.ScreenToClient(hwnd, ctypes.byref(pt)):
            break
        child = user32.ChildWindowFromPointEx(hwnd, pt, 0x0005)
        if not child or child == hwnd:
            break
        hwnd = child
    return hwnd, _class_name(root)


def real_click_at(x, y, button='left', count=1):
    """Press the real window under Skydive's own cursor with mouse down/up messages."""
    try:
        hwnd, _root_cls = _deepest_hwnd(x, y)
        if not hwnd:
            return {'ok': False, 'message': 'Nothing to click there'}
        if not post_click_hwnd(hwnd, x, y, button, count):
            return {'ok': False, 'message': 'Click failed'}
        return {'ok': True, 'message': 'Clicked'}
    except Exception as e:
        return {'ok': False, 'message': '%s: %s' % (type(e).__name__, e)}


def perform_click(entry, mode=None, count=1, button='left'):
    """Click the element under Skydive's cursor: real window mouse messages for
    native controls, UI Automation activation for Chromium/Electron/shell surfaces."""
    el = entry.get('el')
    if el is None:
        return {'ok': False, 'message': entry.get('message') or 'UI element not found'}
    button = (button or 'left').lower()
    count = max(1, int(count or 1))
    hwnd = 0
    try:
        hwnd = int(_val(el, 30020) or 0)
    except Exception:
        hwnd = 0
    root = _root_hwnd(hwnd) if hwnd else 0
    if button != 'right' and hwnd and root:
        cls = _class_name(root)
        if cls not in UIA_ONLY_CLASSES and hwnd != root:
            if post_click_hwnd(hwnd, entry.get('x', 0), entry.get('y', 0), button, count):
                return {'ok': True, 'message': 'Clicked %s' % (entry.get('name') or 'element')}
    if mode is None and button == 'left' and count == 1:
        return _perform(entry, None)
    if button == 'right':
        return activate_point(entry.get('x', 0), entry.get('y', 0), 'right', 1)
    res = {'ok': False, 'message': 'Click failed'}
    for _ in range(count):
        res = _perform(entry, mode)
        if not res.get('ok'):
            break
        time.sleep(0.04)
    return res


def act(kind, app='', query='', mode=None):
    try:
        if kind == 'window' and mode in ('minimize', 'maximize', 'close', 'normal'):
            res = _resolve('window', app, query)
            if not res.get('ok'):
                return res
            wp = _pattern(res['el'], _UIA.UIA_WindowPatternId, 'IUIAutomationWindowPattern')
            if wp is None:
                return {'ok': False, 'message': 'Window controls are not available for %s' % app}
            if mode == 'close':
                wp.Close()
                return {'ok': True, 'message': 'Closed %s' % app}
            state = {
                'minimize': _UIA.WindowVisualState_Minimized,
                'maximize': _UIA.WindowVisualState_Maximized,
                'normal': _UIA.WindowVisualState_Normal,
            }[mode]
            wp.SetWindowVisualState(state)
            return {'ok': True, 'message': '%s %s' % (mode.capitalize() + 'd', app)}
        res = _resolve(kind, app, query)
        if not res.get('ok'):
            return res
        return _perform(res, mode)
    except Exception as e:
        return {'ok': False, 'message': '%s: %s' % (type(e).__name__, e)}


def _window_at(x, y):
    hwnd = _point_hwnd(x, y)
    if not hwnd:
        return None
    root = hwnd
    for w in _top_windows(include_shell=True):
        if w['hwnd'] and (w['hwnd'] == root or w['hwnd'] == hwnd):
            return w
    try:
        el = _auto.ElementFromHandle(root)
        return {'el': el, 'hwnd': root, 'cls': '', 'name': '', 'rect': (0, 0, 0, 0), 'proc': '', 'foreground': False}
    except Exception:
        return None


def _element_at(x, y):
    win = _window_at(x, y)
    if not win:
        return None
    best = None
    best_area = None
    for e, ct, name, aid, r in _iter_desc(win):
        if not (r[0] <= x <= r[0] + r[2] and r[1] <= y <= r[1] + r[3]):
            continue
        actionable = ct in INTERACTIVE_TYPES or any(_has(e, p) for p in (
            'UIA_IsInvokePatternAvailablePropertyId',
            'UIA_IsTogglePatternAvailablePropertyId',
            'UIA_IsSelectionItemPatternAvailablePropertyId',
        ))
        if not actionable or (ct == 50003 and r[2] > 1500):
            continue
        area = r[2] * r[3]
        if best is None or area < best_area:
            best = _entry(e, x, y, name, aid, 'focus' if ct in (50004, 50003) else 'auto')
            best_area = area
    return best


def _point_hwnd(x, y):
    """Topmost visible window at a screen point, skipping Skydive's 32px cursor overlay."""
    x, y = int(x), int(y)
    found = []
    fallback = []
    names = {}

    def callback(hwnd, _lparam):
        try:
            if not user32.IsWindowVisible(hwnd):
                return True
            r = wt.RECT()
            if not user32.GetWindowRect(hwnd, ctypes.byref(r)):
                return True
            w = r.right - r.left
            h = r.bottom - r.top
            if w <= 64 and h <= 64:
                return True
            if not (r.left <= x <= r.right and r.top <= y <= r.bottom):
                return True
            buf = ctypes.create_unicode_buffer(128)
            user32.GetClassNameW(hwnd, buf, 128)
            cls = buf.value
            if cls in ('Progman', 'WorkerW', 'SysListView32'):
                fallback.append(hwnd)
                return True
            if cls == 'Windows.UI.Core.CoreWindow':
                pid = wt.DWORD()
                user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
                proc = names.get(pid.value)
                if proc is None:
                    proc = names[pid.value] = _process_name(pid.value)
                if proc.lower() == 'textinputhost.exe':
                    return True
            found.append(hwnd)
            return False
        except Exception:
            pass
        return True

    try:
        user32.EnumWindows(ctypes.WINFUNCTYPE(wt.BOOL, wt.HWND, wt.LPARAM)(callback), 0)
    except Exception:
        pass
    if found:
        return found[0]
    return fallback[0] if fallback else 0


def _client_lparam(hwnd, x, y):
    pt = wt.POINT(int(x), int(y))
    user32.ScreenToClient(hwnd, ctypes.byref(pt))
    return ((pt.y & 0xFFFF) << 16) | (pt.x & 0xFFFF)


def _post_mouse(x, y, button='left', count=1, hold=False, release=False):
    hwnd = _point_hwnd(x, y)
    if not hwnd:
        return False
    lparam = _client_lparam(hwnd, x, y)
    if button == 'right':
        down, up = 0x0204, 0x0205
        wdown, wup = 0x0002, 0x0000
    elif button == 'middle':
        down, up = 0x0207, 0x0208
        wdown, wup = 0x0010, 0x0000
    else:
        down, up = 0x0201, 0x0202
        wdown, wup = 0x0001, 0x0000
    if hold and not release:
        user32.PostMessageW(hwnd, down, wdown, lparam)
        return True
    if release:
        user32.PostMessageW(hwnd, up, wup, lparam)
        return True
    for _ in range(max(1, int(count or 1))):
        user32.PostMessageW(hwnd, down, wdown, lparam)
        time.sleep(0.02)
        user32.PostMessageW(hwnd, up, wup, lparam)
        time.sleep(0.05)
    return True


def activate_point(x, y, button='left', count=1):
    """Click at screen coordinates using UIA patterns for the element under the point."""
    try:
        x, y = int(x), int(y)
        button = (button or 'left').lower()
        if button == 'left':
            entry = _element_at(x, y)
            if entry is not None:
                return perform_click(entry, count=count, button='left')
        if button == 'right':
            ok = _post_mouse(x, y, 'right')
            if ok:
                hwnd = _point_hwnd(x, y)
                if hwnd:
                    user32.PostMessageW(hwnd, 0x007B, hwnd, _client_lparam(hwnd, x, y))
            return {'ok': bool(ok), 'message': 'Right-clicked' if ok else 'Nothing to click there'}
        ok = _post_mouse(x, y, button, count)
        return {'ok': bool(ok), 'message': ('Clicked' if ok else 'Nothing to click there')}
    except Exception as e:
        return {'ok': False, 'message': '%s: %s' % (type(e).__name__, e)}


def scroll_at(x, y, direction='down', amount=3):
    try:
        x, y = int(x), int(y)
        sign = 1 if str(direction or 'down').lower() in ('up', 'u', 'top') else -1
        notches = max(1, int(float(amount or 1)))
        hwnd = _point_hwnd(x, y)
        if not hwnd:
            return {'ok': False, 'message': 'Nothing to scroll there'}
        delta = sign * 120
        wparam = (delta & 0xFFFF) << 16
        lparam = ((y & 0xFFFF) << 16) | (x & 0xFFFF)
        for _ in range(notches):
            user32.PostMessageW(hwnd, 0x020A, wparam, lparam)
            time.sleep(0.03)
        return {'ok': True, 'message': 'Scrolled %s' % direction}
    except Exception as e:
        return {'ok': False, 'message': '%s: %s' % (type(e).__name__, e)}


def drag_points(x1, y1, x2, y2):
    try:
        x1, y1, x2, y2 = int(x1), int(y1), int(x2), int(y2)
        hwnd = _point_hwnd(x1, y1)
        if not hwnd:
            return {'ok': False, 'message': 'Nothing to drag there'}
        user32.PostMessageW(hwnd, 0x0201, 0x0001, _client_lparam(hwnd, x1, y1))
        time.sleep(0.06)
        steps = 16
        for i in range(1, steps + 1):
            mx = int(round(x1 + (x2 - x1) * i / float(steps)))
            my = int(round(y1 + (y2 - y1) * i / float(steps)))
            user32.PostMessageW(hwnd, 0x0200, 0x0001, _client_lparam(hwnd, mx, my))
            time.sleep(0.015)
        user32.PostMessageW(hwnd, 0x0202, 0x0000, _client_lparam(hwnd, x2, y2))
        return {'ok': True, 'message': 'Dragged'}
    except Exception as e:
        return {'ok': False, 'message': '%s: %s' % (type(e).__name__, e)}
