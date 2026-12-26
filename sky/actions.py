"""Skydive desktop actions for Windows (mouse, keyboard, apps, Discord DMs).

Reads one JSON action object (or {"actions": [...]}) from stdin and prints one
JSON result to stdout. Uses only the Python standard library + Pillow (for
Screenshot). All typing is sent letter-by-letter with SendInput Unicode events.
"""
import ctypes
import ctypes.wintypes as wt
import json
import os
import re
import sys
import time
from urllib.parse import quote

# Isolated mode (-I) does not add the script folder to sys.path; make sure
# the sibling helper module (uia.py) is importable.
_HERE = os.path.dirname(os.path.abspath(__file__))
if _HERE not in sys.path:
    sys.path.insert(0, _HERE)

try:
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stdin.reconfigure(encoding='utf-8')
except Exception:
    pass

user32 = ctypes.WinDLL('user32', use_last_error=True)
kernel32 = ctypes.WinDLL('kernel32', use_last_error=True)

# Match Electron's DIP coordinates / physical cursor positions (Per-Monitor V2).
try:
    user32.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))
except Exception:
    try:
        ctypes.windll.shcore.SetProcessDpiAwareness(2)
    except Exception:
        pass

ULONG_PTR = ctypes.c_size_t


class KEYBDINPUT(ctypes.Structure):
    _fields_ = [
        ('wVk', wt.WORD),
        ('wScan', wt.WORD),
        ('dwFlags', wt.DWORD),
        ('time', wt.DWORD),
        ('dwExtraInfo', ULONG_PTR),
    ]


class MOUSEINPUT(ctypes.Structure):
    _fields_ = [
        ('dx', wt.LONG),
        ('dy', wt.LONG),
        ('mouseData', wt.DWORD),
        ('dwFlags', wt.DWORD),
        ('time', wt.DWORD),
        ('dwExtraInfo', ULONG_PTR),
    ]


class HARDWAREINPUT(ctypes.Structure):
    _fields_ = [('uMsg', wt.DWORD), ('wParamL', wt.WORD), ('wParamH', wt.WORD)]


class _INPUTUNION(ctypes.Union):
    _fields_ = [('ki', KEYBDINPUT), ('mi', MOUSEINPUT), ('hi', HARDWAREINPUT)]


class INPUT(ctypes.Structure):
    _fields_ = [('type', wt.DWORD), ('u', _INPUTUNION)]


INPUT_KEYBOARD = 1
INPUT_MOUSE = 0
KEYEVENTF_KEYUP = 0x0002
KEYEVENTF_EXTENDEDKEY = 0x0001
KEYEVENTF_UNICODE = 0x0004

MOUSEEVENTF_LEFTDOWN = 0x0002
MOUSEEVENTF_LEFTUP = 0x0004
MOUSEEVENTF_RIGHTDOWN = 0x0008
MOUSEEVENTF_RIGHTUP = 0x0010
MOUSEEVENTF_MIDDLEDOWN = 0x0020
MOUSEEVENTF_MIDDLEUP = 0x0040
MOUSEEVENTF_WHEEL = 0x0800

user32.SendInput.argtypes = [wt.UINT, ctypes.POINTER(INPUT), ctypes.c_int]
user32.SendInput.restype = wt.UINT
user32.MapVirtualKeyW.argtypes = [wt.UINT, wt.UINT]
user32.MapVirtualKeyW.restype = wt.UINT
user32.GetSystemMetrics.argtypes = [ctypes.c_int]
user32.GetSystemMetrics.restype = ctypes.c_int
user32.keybd_event.argtypes = [wt.BYTE, wt.BYTE, wt.DWORD, ULONG_PTR]

# Window APIs (explicit signatures so 64-bit handles are not truncated).
EnumWindowsProc = ctypes.WINFUNCTYPE(wt.BOOL, wt.HWND, wt.LPARAM)
user32.EnumWindows.argtypes = [EnumWindowsProc, wt.LPARAM]
user32.EnumWindows.restype = wt.BOOL
user32.IsWindowVisible.argtypes = [wt.HWND]
user32.IsWindowVisible.restype = wt.BOOL
user32.IsIconic.argtypes = [wt.HWND]
user32.IsIconic.restype = wt.BOOL
user32.GetWindowTextLengthW.argtypes = [wt.HWND]
user32.GetWindowTextLengthW.restype = ctypes.c_int
user32.GetWindowTextW.argtypes = [wt.HWND, wt.LPWSTR, ctypes.c_int]
user32.GetWindowTextW.restype = ctypes.c_int
user32.GetWindowThreadProcessId.argtypes = [wt.HWND, ctypes.POINTER(wt.DWORD)]
user32.GetWindowThreadProcessId.restype = wt.DWORD
user32.GetForegroundWindow.restype = wt.HWND
user32.SetForegroundWindow.argtypes = [wt.HWND]
user32.SetForegroundWindow.restype = wt.BOOL
user32.BringWindowToTop.argtypes = [wt.HWND]
user32.ShowWindow.argtypes = [wt.HWND, ctypes.c_int]
user32.PostMessageW.argtypes = [wt.HWND, wt.UINT, wt.WPARAM, wt.LPARAM]
user32.AttachThreadInput.argtypes = [wt.DWORD, wt.DWORD, wt.BOOL]
user32.AttachThreadInput.restype = wt.BOOL
user32.SetWindowPos.argtypes = [wt.HWND, wt.HWND, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, wt.UINT]
user32.SetWindowPos.restype = wt.BOOL
user32.SwitchToThisWindow.argtypes = [wt.HWND, wt.BOOL]
user32.SwitchToThisWindow.restype = None
kernel32.OpenProcess.argtypes = [wt.DWORD, wt.BOOL, wt.DWORD]
kernel32.OpenProcess.restype = wt.HANDLE
kernel32.CloseHandle.argtypes = [wt.HANDLE]
kernel32.CloseHandle.restype = wt.BOOL
kernel32.QueryFullProcessImageNameW.argtypes = [wt.HANDLE, wt.DWORD, wt.LPWSTR, ctypes.POINTER(wt.DWORD)]
kernel32.QueryFullProcessImageNameW.restype = wt.BOOL
kernel32.GetSystemPowerStatus.argtypes = [ctypes.c_void_p]
kernel32.GetSystemPowerStatus.restype = wt.BOOL
kernel32.GetCurrentThreadId.restype = wt.DWORD

class RECT(ctypes.Structure):
    _fields_ = [('left', wt.LONG), ('top', wt.LONG), ('right', wt.LONG), ('bottom', wt.LONG)]


user32.GetWindowRect.argtypes = [wt.HWND, ctypes.POINTER(RECT)]
user32.GetWindowRect.restype = wt.BOOL

user32.OpenClipboard.argtypes = [wt.HWND]
user32.OpenClipboard.restype = wt.BOOL
user32.EmptyClipboard.restype = wt.BOOL
user32.CloseClipboard.restype = wt.BOOL
user32.SetClipboardData.argtypes = [wt.UINT, wt.HANDLE]
user32.SetClipboardData.restype = wt.HANDLE
user32.GetClipboardData.argtypes = [wt.UINT]
user32.GetClipboardData.restype = wt.HANDLE
kernel32.GlobalAlloc.argtypes = [wt.UINT, ctypes.c_size_t]
kernel32.GlobalAlloc.restype = wt.HGLOBAL
kernel32.GlobalLock.argtypes = [wt.HGLOBAL]
kernel32.GlobalLock.restype = ctypes.c_void_p
kernel32.GlobalUnlock.argtypes = [wt.HGLOBAL]
kernel32.GlobalUnlock.restype = wt.BOOL
kernel32.GlobalFree.argtypes = [wt.HGLOBAL]
kernel32.GlobalFree.restype = wt.HGLOBAL

# Keyboard virtual-key codes.
VK = {
    'ctrl': 0x11, 'control': 0x11, 'shift': 0x10, 'alt': 0x12, 'win': 0x5B,
    'windows': 0x5B, 'cmd': 0x5B, 'super': 0x5B, 'enter': 0x0D, 'return': 0x0D,
    'esc': 0x1B, 'escape': 0x1B, 'tab': 0x09, 'space': 0x20, 'spacebar': 0x20,
    'backspace': 0x08, 'bksp': 0x08, 'delete': 0x2E, 'del': 0x2E, 'insert': 0x2D,
    'ins': 0x2D, 'home': 0x24, 'end': 0x23, 'pageup': 0x21, 'pgup': 0x21,
    'pagedown': 0x22, 'pgdn': 0x22, 'up': 0x26, 'down': 0x28, 'left': 0x25,
    'right': 0x27, 'arrowup': 0x26, 'arrowdown': 0x28, 'arrowleft': 0x25,
    'arrowright': 0x27, 'capslock': 0x14, 'caps': 0x14, 'printscreen': 0x2C,
    'prtsc': 0x2C, 'pause': 0x13, 'numlock': 0x90, 'scrolllock': 0x91,
    'volumeup': 0xAF, 'volumedown': 0xAE, 'volumemute': 0xAD, 'mute': 0xAD,
    'mediaplaypause': 0xB3, 'playpause': 0xB3, 'medianext': 0xB0, 'nexttrack': 0xB0,
    'mediaprev': 0xB1, 'prevtrack': 0xB1, 'mediastop': 0xB2,
    'semicolon': 0xBA, 'equals': 0xBB, 'comma': 0xBC, 'minus': 0xBD, 'period': 0xBE,
    'slash': 0xBF, 'backtick': 0xC0, 'grave': 0xC0, 'lbracket': 0xDB, 'backslash': 0xDC,
    'rbracket': 0xDD, 'quote': 0xDE,
    ';': 0xBA, '=': 0xBB, ',': 0xBC, '-': 0xBD, '.': 0xBE, '/': 0xBF, '`': 0xC0,
    '[': 0xDB, '\\': 0xDC, ']': 0xDD, "'": 0xDE,
}
for _c in 'abcdefghijklmnopqrstuvwxyz':
    VK[_c] = ord(_c.upper())
for _c in '0123456789':
    VK[_c] = ord(_c)
for _i in range(1, 25):
    VK['f%d' % _i] = 0x6F + _i

EXTENDED_KEYS = {0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x28, 0x2D, 0x2E, 0x2C, 0x5B, 0x5C, 0x5D, 0x90}

DEFAULT_DELAY_MS = int(os.environ.get('SKY_TYPE_DELAY_MS', '4') or '4')
FRIEND_DELAY_MS = int(os.environ.get('SKY_FRIEND_DELAY_MS', '6') or '6')


def _send(inputs):
    n = len(inputs)
    arr = (INPUT * n)(*inputs)
    user32.SendInput(n, arr, ctypes.sizeof(INPUT))


def _key_input(vk=0, scan=0, flags=0):
    item = INPUT()
    item.type = INPUT_KEYBOARD
    item.u.ki = KEYBDINPUT(vk, scan, flags, 0, 0)
    return item


def _vk_flag(vk):
    return KEYEVENTF_EXTENDEDKEY if vk in EXTENDED_KEYS else 0


def key_down(vk):
    _send([_key_input(vk, user32.MapVirtualKeyW(vk, 0), _vk_flag(vk))])


def key_up(vk):
    _send([_key_input(vk, user32.MapVirtualKeyW(vk, 0), _vk_flag(vk) | KEYEVENTF_KEYUP)])


def press_key(name):
    key = name.strip().lower()
    vk = VK.get(key)
    if vk is None and len(key) == 1:
        vk = ord(key.upper())
    if vk is None:
        raise ValueError('Unknown key: %s' % name)
    _send([_key_input(vk, user32.MapVirtualKeyW(vk, 0), _vk_flag(vk)),
           _key_input(vk, user32.MapVirtualKeyW(vk, 0), _vk_flag(vk) | KEYEVENTF_KEYUP)])


def parse_combo(combo):
    combo = combo.strip()
    if '+' in combo:
        parts = [p.strip() for p in combo.split('+') if p.strip()]
    else:
        parts = [p for p in re.split(r'\s+', combo) if p]
    if not parts:
        raise ValueError('Empty hotkey')
    keys = []
    for part in parts:
        q = part.lower()
        vk = VK.get(q)
        if vk is None and len(q) == 1:
            vk = ord(q.upper())
        if vk is None:
            raise ValueError('Unknown key in hotkey: %s' % part)
        keys.append(vk)
    return keys


def hotkey(combo):
    keys = parse_combo(combo)
    for vk in keys:
        key_down(vk)
        time.sleep(0.012)
    for vk in reversed(keys):
        key_up(vk)
        time.sleep(0.010)


def type_text(text, delay_ms=None):
    if text is None:
        return
    delay = DEFAULT_DELAY_MS if delay_ms is None else max(0, int(delay_ms))
    slow = delay > 6
    sleep_s = delay / 1000.0 if slow else 0.0
    buf = []

    def flush():
        if buf:
            _send(buf)
            buf.clear()

    for ch in str(text):
        if ch == '\r':
            continue
        if ch == '\n':
            flush()
            press_key('enter')
            if sleep_s:
                time.sleep(sleep_s)
            continue
        data = ch.encode('utf-16-le')
        for i in range(0, len(data), 2):
            unit = data[i] | (data[i + 1] << 8)
            buf.append(_key_input(0, unit, KEYEVENTF_UNICODE))
            buf.append(_key_input(0, unit, KEYEVENTF_UNICODE | KEYEVENTF_KEYUP))
            if slow:
                flush()
                time.sleep(sleep_s)
            elif len(buf) >= 32:
                flush()
    flush()


SKY_CURSOR_FILE = os.path.join(os.path.expanduser('~'), '.zodex-sky', 'sky-cursor.json')


def _emit_sky(x, y, click=False):
    """Tell Skydive's own overlay cursor where to glide (never touches the real mouse)."""
    try:
        sys.stdout.write(json.dumps({'sky': {
            'x': int(round(float(x))), 'y': int(round(float(y))), 'click': bool(click),
        }}) + '\n')
        sys.stdout.flush()
    except Exception:
        pass


def sky_position():
    try:
        with open(SKY_CURSOR_FILE, 'r', encoding='utf-8') as fh:
            data = json.load(fh)
        x = float(data.get('x'))
        y = float(data.get('y'))
        if -10000 < x < 10000 and -10000 < y < 10000:
            return x, y
    except Exception:
        pass
    return 960, 600


def move_cursor(x, y, duration_ms=110):
    """Glide Skydive's own cursor overlay to a physical screen point."""
    _emit_sky(x, y, False)
    time.sleep(max(0.03, min(0.5, float(duration_ms) / 1000.0)))


def click_at(x, y, count=1, button='left'):
    """Glide Skydive's cursor onto a point, click it with real mouse messages/UIA."""
    import uia
    x = int(round(float(x)))
    y = int(round(float(y)))
    _emit_sky(x, y, True)
    time.sleep(0.11)
    res = uia.activate_point(x, y, button, count)
    time.sleep(0.02)
    return res


def ui_click_entry(res, mode=None, count=1, button='left'):
    if not res.get('ok'):
        return res
    import uia
    _emit_sky(res['x'], res['y'], True)
    time.sleep(0.10)
    out = uia.perform_click(res, mode, count, button)
    time.sleep(0.03)
    return out


def ui_click(kind, app='', query='', mode=None):
    """Glide Skydive's own cursor onto a UIA element and click it."""
    import uia
    res = uia._resolve(kind, app, query)
    return ui_click_entry(res, mode)


def _wait_lookup(kind, app='', query='', timeout=2.0, interval=0.06):
    import uia
    deadline = time.time() + timeout
    result = {'ok': False, 'message': 'Timed out'}
    while True:
        result = uia.lookup(kind, app, query)
        if result.get('ok') or time.time() >= deadline:
            return result
        time.sleep(interval)


def _wait_resolve(kind, app='', query='', timeout=2.0, interval=0.05):
    import uia
    deadline = time.time() + timeout
    result = {'ok': False, 'message': 'Timed out'}
    while True:
        result = uia._resolve(kind, app, query)
        if result.get('ok') or time.time() >= deadline:
            return result
        time.sleep(interval)


def scroll(direction='down', amount=3):
    import uia
    x, y = sky_position()
    return uia.scroll_at(x, y, direction, amount)


def drag(x1, y1, x2, y2):
    import uia
    x1, y1, x2, y2 = int(round(float(x1))), int(round(float(y1))), int(round(float(x2))), int(round(float(y2)))
    _emit_sky(x1, y1, False)
    time.sleep(0.10)
    steps = 16
    for i in range(1, steps + 1):
        _emit_sky(x1 + (x2 - x1) * i / float(steps), y1 + (y2 - y1) * i / float(steps), False)
        time.sleep(0.008)
    time.sleep(0.02)
    return uia.drag_points(x1, y1, x2, y2)


def _normalize(s):
    return re.sub(r'[^a-z0-9]+', '', str(s or '').lower())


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


def list_windows():
    windows = []

    def callback(hwnd, _lparam):
        try:
            if not user32.IsWindowVisible(hwnd):
                return True
            length = user32.GetWindowTextLengthW(hwnd)
            if length <= 0:
                return True
            buf = ctypes.create_unicode_buffer(length + 1)
            user32.GetWindowTextW(hwnd, buf, length + 1)
            title = buf.value.strip()
            if not title:
                return True
            pid = wt.DWORD()
            user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
            windows.append({'hwnd': hwnd, 'title': title, 'pid': pid.value, 'proc': _process_name(pid.value)})
        except Exception:
            pass
        return True

    user32.EnumWindows(EnumWindowsProc(callback), 0)
    return windows


APP_ALIASES = {
    'fileexplorer': 'explorer', 'windows explorer': 'explorer', 'explorer': 'explorer',
    'googlechrome': 'chrome', 'chrome': 'chrome', 'google chrome': 'chrome',
    'microsoftedge': 'msedge', 'edge': 'msedge', 'msedge': 'msedge',
    'visualstudiocode': 'code', 'vscode': 'code', 'code': 'code',
    'calculator': 'calc', 'calc': 'calc', 'windows calculator': 'calc',
    'paint': 'mspaint', 'mspaint': 'mspaint', 'commandprompt': 'cmd', 'cmd': 'cmd',
    'powershell': 'powershell', 'terminal': 'wt', 'windowsterminal': 'wt',
    'taskmanager': 'taskmgr', 'settings': 'settings', 'windows settings': 'settings',
    'discord': 'discord', 'notepad': 'notepad', 'steam': 'steam', 'spotify': 'spotify',
    'opera': 'opera', 'firefox': 'firefox', 'roblox': 'roblox', 'robloxplayer': 'roblox',
    'snippingtool': 'snippingtool', 'controlpanel': 'control', 'filemanager': 'explorer',
}


def _match_window(app):
    raw = _normalize(app)
    q = _normalize(APP_ALIASES.get(raw, APP_ALIASES.get(str(app).lower(), app)))
    if not q:
        return []
    scored = []
    for w in list_windows():
        proc = _normalize(os.path.splitext(w['proc'])[0])
        title = _normalize(w['title'])
        score = -1
        if proc == q:
            score = 100
        elif proc.startswith(q) or q in proc:
            score = 85
        elif title == q:
            score = 82
        elif q in title:
            score = 75
        elif proc and proc in q:
            score = 60
        if score < 0:
            continue
        # Skip our own helper/console windows and system shells unless asked for them.
        if proc in ('python', 'pythonw', 'node', 'powershell', 'pwsh', 'conhost', 'cmd') and raw not in ('cmd', 'powershell', 'terminal', 'wt'):
            continue
        scored.append((score, len(w['title']), w))
    scored.sort(key=lambda item: (-item[0], item[1]))
    return [item[2] for item in scored]


def _window_thread(hwnd):
    pid = wt.DWORD()
    tid = user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
    return tid


def focus_window(hwnd):
    if not hwnd:
        return False
    try:
        if user32.IsIconic(hwnd):
            user32.ShowWindow(hwnd, 9)  # SW_RESTORE
        else:
            user32.ShowWindow(hwnd, 5)  # SW_SHOW
        fg = user32.GetForegroundWindow()
        if fg == hwnd:
            user32.BringWindowToTop(hwnd)
            return True
        cur_tid = kernel32.GetCurrentThreadId()
        fg_tid = _window_thread(fg) if fg else 0
        tgt_tid = _window_thread(hwnd)
        if fg_tid:
            user32.AttachThreadInput(cur_tid, fg_tid, True)
        if tgt_tid:
            user32.AttachThreadInput(cur_tid, tgt_tid, True)
        user32.BringWindowToTop(hwnd)
        user32.SetForegroundWindow(hwnd)
        # Topmost flip reliably raises windows even when Windows blocks SetForegroundWindow.
        SWP_NOMOVE, SWP_NOSIZE, SWP_SHOWWINDOW = 0x0002, 0x0001, 0x0040
        user32.SetWindowPos(hwnd, wt.HWND(-1), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW)
        user32.SetWindowPos(hwnd, wt.HWND(-2), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW)
        if fg_tid:
            user32.AttachThreadInput(cur_tid, fg_tid, False)
        if tgt_tid:
            user32.AttachThreadInput(cur_tid, tgt_tid, False)
        if user32.GetForegroundWindow() != hwnd:
            # Alt-tap unlocks SetForegroundWindow for background processes.
            user32.keybd_event(0x12, 0, 0, 0)
            user32.keybd_event(0x12, 0, KEYEVENTF_KEYUP, 0)
            time.sleep(0.02)
            user32.SetForegroundWindow(hwnd)
            user32.SwitchToThisWindow(hwnd, True)
            user32.BringWindowToTop(hwnd)
        time.sleep(0.06)
        return user32.GetForegroundWindow() == hwnd
    except Exception:
        return False


def _await_window(raw, timeout=6.0):
    """Wait for an app window; if the app created it hidden, reveal it with Win32."""
    import uia
    deadline = time.time() + timeout
    revealed = False
    while time.time() < deadline:
        if uia.lookup('window', raw).get('ok'):
            time.sleep(0.06)
            return True
        if not revealed:
            any_win = uia.lookup('window_any', raw)
            if any_win.get('ok') and any_win.get('hwnd') and (not any_win.get('visible') or any_win.get('minimized')):
                if focus_window(any_win['hwnd']):
                    revealed = True
            elif any_win.get('ok') and any_win.get('hwnd') and any_win.get('visible'):
                # Visible but not matched by name/class yet; give it focus too.
                if focus_window(any_win['hwnd']):
                    revealed = True
        time.sleep(0.06)
    return bool(uia.lookup('window', raw).get('ok'))


def _start_menu_open(timeout=1.6):
    import uia
    deadline = time.time() + timeout
    while time.time() < deadline:
        if uia._start_tree()[1] is not None:
            return True
        time.sleep(0.04)
    return False


def click_entry_mouse(entry, verify=None, timeout=0.45, fallback=True, button='left', count=1):
    """Put Skydive's cursor on an element, press it with real window mouse messages,
    and only if that had no visible effect use UI Automation as fallback."""
    import uia
    if not entry.get('ok'):
        return entry
    _emit_sky(entry['x'], entry['y'], True)
    time.sleep(0.09)
    uia.real_click_at(entry['x'], entry['y'], button, count)
    if verify is None:
        time.sleep(0.03)
        return {'ok': True, 'message': 'Clicked %s' % (entry.get('name') or 'element')}
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            if verify():
                return {'ok': True, 'message': 'Clicked %s' % (entry.get('name') or 'element')}
        except Exception:
            pass
        time.sleep(0.04)
    if fallback:
        return uia.perform_click(entry, button=button, count=count)
    return {'ok': False, 'message': 'Click had no effect'}


def _clear_text_field(entry, prefer_uia=True):
    import uia
    el = entry.get('el')
    if el is not None:
        try:
            vp = uia._pattern(el, uia._UIA.UIA_ValuePatternId, 'IUIAutomationValuePattern')
            if vp is not None:
                current = vp.CurrentValue
                if not current:
                    return
                if prefer_uia:
                    vp.SetValue('')
                    return
        except Exception:
            pass
    hotkey('ctrl+a')
    time.sleep(0.02)
    press_key('backspace')
    time.sleep(0.03)


def context_menu_action(names, combo):
    """Right-click with Skydive's cursor and click the matching context-menu item."""
    import uia
    sx, sy = sky_position()
    _emit_sky(sx, sy, True)
    time.sleep(0.09)
    uia.real_click_at(sx, sy, 'right', 1)
    deadline = time.time() + 0.28
    entry = {'ok': False}
    while time.time() < deadline:
        entry = uia._resolve('menu_item', names, names)
        if entry.get('ok'):
            break
        time.sleep(0.04)
    if entry.get('ok'):
        res = click_entry_mouse(entry, verify=lambda: not uia._resolve('menu_item', names, names).get('ok'), timeout=0.25, fallback=True)
        if res.get('ok'):
            return {'ok': True, 'message': 'Clicked %s' % names.split('|')[0]}
    press_key('esc')
    hotkey(combo)
    return {'ok': True, 'message': 'Pressed %s' % combo}


def quick_ui_command(name):
    """Press the matching on-screen toolbar button with Skydive's cursor; hotkey only if absent."""
    import uia
    names, combo = UI_BUTTON_COMMANDS[name]
    for candidate in names.split('|'):
        key = candidate.strip()
        if not key:
            continue
        entry = uia._resolve('element', key, key)
        if entry.get('ok'):
            res = ui_click_entry(entry)
            if res.get('ok'):
                return {'ok': True, 'message': 'Clicked %s' % key}
    hotkey(combo)
    return {'ok': True, 'message': 'Pressed %s' % combo}


def _open_via_start(raw):
    """Open an app with Skydive's own cursor: press Start, press search box, type, press result."""
    import uia
    start = _wait_resolve('start', timeout=1.0)
    if not start.get('ok'):
        return {'ok': False, 'message': 'Could not find the Start button'}
    _emit_sky(start['x'], start['y'], True)
    time.sleep(0.09)
    uia.real_click_at(start['x'], start['y'])
    if not _start_menu_open(0.45):
        uia.perform_click(start)
        if not _start_menu_open(1.4):
            return {'ok': False, 'message': 'Could not open the Start menu'}
    time.sleep(0.14)
    box = _wait_resolve('search_box', timeout=2.0)
    for attempt in range(2):
        if not box.get('ok'):
            break
        _emit_sky(box['x'], box['y'], True)
        time.sleep(0.08)
        uia._perform(box, 'focus')
        time.sleep(0.05)
        _clear_text_field(box, prefer_uia=False)
        type_text(raw, 4)
        result = _wait_resolve('search_result', raw, raw, timeout=3.2 if attempt == 0 else 2.6)
        if result.get('ok'):
            _emit_sky(result['x'], result['y'], True)
            time.sleep(0.09)
            uia.perform_click(result)
            if _await_window(raw, timeout=5.0):
                return {'ok': True, 'message': 'Opened %s with Skydive\'s cursor' % raw}
            return {'ok': True, 'message': 'Clicked %s in Start search' % raw}
        box = _wait_resolve('search_box', timeout=1.2)
    if uia._start_tree()[1] is not None:
        press_key('esc')
    return {'ok': False, 'message': 'Could not find %s in Start search' % raw}


def open_app(app):
    raw = str(app or '').strip().strip('"\'')
    if not raw:
        return {'ok': False, 'message': 'No app name'}
    import uia
    win = uia.lookup('window', raw)
    if win.get('ok') and win.get('foreground'):
        return {'ok': True, 'message': '%s is already in front' % raw}
    hit = _wait_resolve('taskbar', raw, timeout=0.4)
    if hit.get('ok'):
        existed = bool(win.get('ok'))
        _emit_sky(hit['x'], hit['y'], True)
        time.sleep(0.09)
        uia.real_click_at(hit['x'], hit['y'])
        deadline = time.time() + (0.45 if existed else 0.8)
        clicked = False
        while time.time() < deadline:
            cur = uia.lookup('window', raw)
            if existed:
                if cur.get('ok') and cur.get('foreground'):
                    clicked = True
                    break
            elif cur.get('ok'):
                clicked = True
                break
            time.sleep(0.05)
        if not clicked and not (not existed and uia.lookup('window_any', raw).get('ok')):
            uia.perform_click(hit)
        if existed:
            deadline = time.time() + 0.6
            while time.time() < deadline:
                cur = uia.lookup('window', raw)
                if cur.get('ok') and cur.get('foreground'):
                    break
                time.sleep(0.05)
            cur = uia.lookup('window', raw)
            if cur.get('ok') and not cur.get('foreground') and cur.get('hwnd'):
                focus_window(cur['hwnd'])
                time.sleep(0.08)
            return {'ok': True, 'message': 'Focused %s with Skydive\'s cursor' % raw}
        if _await_window(raw, timeout=5.5):
            return {'ok': True, 'message': 'Opened %s with Skydive\'s cursor' % raw}
        return {'ok': True, 'message': 'Clicked %s on the taskbar' % raw}
    if win.get('ok') and focus_window(win.get('hwnd')):
        time.sleep(0.08)
        return {'ok': True, 'message': 'Focused %s' % raw}
    return _open_via_start(raw)


def focus_app(app):
    import uia
    win = uia.lookup('window', app)
    if win.get('ok') and win.get('foreground'):
        return {'ok': True, 'message': '%s is already in front' % app}
    hit = _wait_resolve('taskbar', app, timeout=0.4)
    if hit.get('ok'):
        click_entry_mouse(hit, verify=lambda: bool(uia.lookup('window', app).get('foreground')), timeout=0.4, fallback=True)
        time.sleep(0.08)
        return {'ok': True, 'message': 'Focused %s with Skydive\'s cursor' % app}
    if win.get('ok') and focus_window(win.get('hwnd')):
        time.sleep(0.08)
        return {'ok': True, 'message': 'Focused %s' % app}
    return {'ok': False, 'message': 'No open window for %s' % app}


def close_app(app):
    import uia
    point = uia._resolve('window_close', app)
    if not point.get('ok'):
        return {'ok': False, 'message': point.get('message') or ('No open window for %s' % app)}
    res = click_entry_mouse(point, verify=lambda: not uia.lookup('window', app).get('ok'), timeout=0.25, fallback=True)
    time.sleep(0.08)
    if res.get('ok'):
        return {'ok': True, 'message': 'Closed %s' % app}
    return res


def window_state(app, mode):
    import uia
    win = uia._resolve('window', app)
    if not win.get('ok'):
        return {'ok': False, 'message': 'No open window for %s' % app}
    if mode == 'maximize' and win.get('maximized'):
        return {'ok': True, 'message': '%s is already maximized' % app}
    if mode == 'minimize' and win.get('minimized'):
        return {'ok': True, 'message': '%s is already minimized' % app}
    ctl_mode = 'restore' if mode == 'normal' else mode
    ctl = uia._resolve('window_control', app, ctl_mode)
    hwnd = win.get('hwnd')
    if ctl.get('ok') and hwnd:
        if mode == 'minimize':
            verify = lambda: bool(uia.user32.IsIconic(hwnd))
        elif mode == 'maximize':
            verify = lambda: bool(uia.user32.IsZoomed(hwnd))
        elif mode == 'normal':
            verify = lambda: (not uia.user32.IsIconic(hwnd)) and (not uia.user32.IsZoomed(hwnd))
        else:
            verify = None
        res = click_entry_mouse(ctl, verify=verify, timeout=0.3, fallback=True)
        if res.get('ok'):
            time.sleep(0.06)
            return {'ok': True, 'message': '%s %s' % (mode.capitalize() + 'd', app)}
    _emit_sky(win['x'], win['y'], True)
    time.sleep(0.09)
    return uia.act('window', app, mode=mode)


def open_url(url):
    import uia
    url = str(url or '').strip().strip('"\'')
    if not url:
        return {'ok': False, 'message': 'No URL'}
    if not re.match(r'^[a-zA-Z][a-zA-Z0-9+.-]*://', url) and not url.startswith('mailto:'):
        url = 'https://' + url
    browsers = ('opera', 'chrome', 'msedge', 'firefox')
    active = None
    for browser in browsers:
        win = uia.lookup('window', browser)
        if win.get('ok') and win.get('foreground'):
            active = browser
            break
    if not active:
        hit = None
        for browser in browsers:
            found = _wait_resolve('taskbar', browser, timeout=0.25)
            if found.get('ok'):
                hit = found
                active = browser
                break
        if hit:
            click_entry_mouse(hit, verify=lambda: bool(uia.lookup('window', active).get('foreground')), timeout=0.35, fallback=True)
            time.sleep(0.1)
        else:
            opened = open_app('msedge')
            if not opened.get('ok'):
                return {'ok': False, 'message': 'Could not open a browser'}
            time.sleep(0.2)
    field = _wait_resolve('browser_address', timeout=0.5)
    if field.get('ok'):
        _emit_sky(field['x'], field['y'], True)
        time.sleep(0.09)
        uia.real_click_at(field['x'], field['y'])
        uia._perform(field, 'focus')
        time.sleep(0.04)
        hotkey('ctrl+a')
        time.sleep(0.02)
    else:
        hotkey('ctrl+l')
        time.sleep(0.08)
    type_text(url, 4)
    time.sleep(0.06)
    press_key('enter')
    time.sleep(0.12)
    return {'ok': True, 'message': 'Opened %s in the browser' % url}


def open_explorer(path):
    import uia
    path = _expand_path(path or '.')
    opened = open_app('explorer')
    if not opened.get('ok'):
        return {'ok': False, 'message': opened.get('message', 'Could not open Explorer')}
    time.sleep(0.2)
    field = _wait_resolve('explorer_address', timeout=0.4)
    if field.get('ok'):
        _emit_sky(field['x'], field['y'], True)
        time.sleep(0.09)
        uia.real_click_at(field['x'], field['y'])
        uia._perform(field, 'focus')
        time.sleep(0.04)
    else:
        hotkey('ctrl+l')
        time.sleep(0.08)
    hotkey('ctrl+a')
    time.sleep(0.02)
    type_text(path, 4)
    time.sleep(0.06)
    press_key('enter')
    time.sleep(0.12)
    return {'ok': True, 'message': 'Opened %s' % path}


def create_folder(path):
    path = os.path.expandvars(os.path.expanduser(str(path or '').strip().strip('"')))
    if not path:
        return {'ok': False, 'message': 'No folder path'}
    try:
        os.makedirs(path, exist_ok=True)
        return {'ok': True, 'message': 'Created %s' % path}
    except Exception as e:
        return {'ok': False, 'message': 'Could not create folder: %s' % e}


def clipboard_set(text):
    data = (str(text) + '\0').encode('utf-16-le')
    for _ in range(12):
        if user32.OpenClipboard(None):
            break
        time.sleep(0.05)
    else:
        return {'ok': False, 'message': 'Clipboard is busy'}
    try:
        user32.EmptyClipboard()
        handle = kernel32.GlobalAlloc(0x0002, len(data))
        if not handle:
            return {'ok': False, 'message': 'Clipboard allocation failed'}
        ptr = kernel32.GlobalLock(handle)
        if not ptr:
            kernel32.GlobalFree(handle)
            return {'ok': False, 'message': 'Clipboard lock failed'}
        ctypes.memmove(ptr, data, len(data))
        kernel32.GlobalUnlock(handle)
        if not user32.SetClipboardData(13, handle):
            kernel32.GlobalFree(handle)
            return {'ok': False, 'message': 'Clipboard write failed'}
        return {'ok': True, 'message': 'Copied to clipboard'}
    finally:
        user32.CloseClipboard()


def clipboard_get():
    for _ in range(12):
        if user32.OpenClipboard(None):
            break
        time.sleep(0.05)
    else:
        return {'ok': False, 'message': 'Clipboard is busy'}
    try:
        handle = user32.GetClipboardData(13)
        if not handle:
            return {'ok': True, 'message': '', 'text': ''}
        ptr = kernel32.GlobalLock(handle)
        if not ptr:
            return {'ok': False, 'message': 'Clipboard read failed'}
        try:
            text = ctypes.wstring_at(ptr)
        finally:
            kernel32.GlobalUnlock(handle)
        return {'ok': True, 'message': text, 'text': text}
    finally:
        user32.CloseClipboard()


def screenshot():
    try:
        from PIL import ImageGrab
        folder = os.path.join(os.path.expanduser('~'), '.zodex-sky', 'screenshots')
        os.makedirs(folder, exist_ok=True)
        path = os.path.join(folder, 'sky-' + time.strftime('%Y%m%d-%H%M%S') + '.png')
        img = ImageGrab.grab(all_screens=True)
        img.save(path)
        return {'ok': True, 'message': 'Saved screenshot: %s' % path, 'path': path}
    except Exception as e:
        return {'ok': False, 'message': 'Screenshot failed: %s' % e}


def lock_pc():
    try:
        user32.LockWorkStation()
        return {'ok': True, 'message': 'Locked PC'}
    except Exception as e:
        return {'ok': False, 'message': 'Could not lock PC: %s' % e}


def volume(direction, amount=10):
    direction = (direction or 'up').lower()
    if direction in ('mute', 'muted'):
        press_key('volumemute')
        return {'ok': True, 'message': 'Volume muted'}
    key = 'volumeup' if direction.startswith('u') else 'volumedown'
    steps = max(1, int(round(float(amount or 10) / 2.0)))
    for _ in range(min(steps, 50)):
        press_key(key)
        time.sleep(0.02)
    return {'ok': True, 'message': 'Volume %s' % direction}


def media(action):
    act = (action or 'play').lower()
    mapping = {
        'play': 'mediaplaypause', 'pause': 'mediaplaypause', 'playpause': 'mediaplaypause',
        'play/pause': 'mediaplaypause', 'next': 'medianext', 'nexttrack': 'medianext',
        'previous': 'mediaprev', 'prev': 'mediaprev', 'back': 'mediaprev',
        'stop': 'mediastop',
    }
    key = mapping.get(act)
    if not key:
        return {'ok': False, 'message': 'Unknown media action: %s' % action}
    press_key(key)
    return {'ok': True, 'message': 'Media %s' % act}


def run_command(command):
    cmd = str(command or '').strip().strip('"\'')
    if not cmd:
        return {'ok': False, 'message': 'No command'}
    if re.search(r'[\s&|<>]', cmd):
        return {'ok': False, 'message': 'Skydive opens apps with its own mouse instead of shell commands'}
    if cmd.lower().endswith('.exe'):
        cmd = cmd[:-4]
    return open_app(cmd)


def _expand_path(path):
    return os.path.expandvars(os.path.expanduser(str(path or '').strip().strip('"')))


def rename_path(path, new_name):
    src = _expand_path(path)
    name = str(new_name or '').strip()
    if not src or not name:
        return {'ok': False, 'message': 'Missing path or new name'}
    if not os.path.exists(src):
        return {'ok': False, 'message': 'Not found: %s' % src}
    dst = os.path.join(os.path.dirname(src), name)
    if os.path.exists(dst):
        return {'ok': False, 'message': 'Already exists: %s' % dst}
    os.rename(src, dst)
    return {'ok': True, 'message': 'Renamed to %s' % name}


def move_file(src, dst):
    import shutil
    src = _expand_path(src)
    dst = _expand_path(dst)
    if not src or not dst:
        return {'ok': False, 'message': 'Missing source or destination'}
    if not os.path.exists(src):
        return {'ok': False, 'message': 'Not found: %s' % src}
    if os.path.isdir(dst):
        dst = os.path.join(dst, os.path.basename(src))
    parent = os.path.dirname(dst)
    if parent:
        os.makedirs(parent, exist_ok=True)
    shutil.move(src, dst)
    return {'ok': True, 'message': 'Moved to %s' % dst}


def copy_file(src, dst):
    import shutil
    src = _expand_path(src)
    dst = _expand_path(dst)
    if not src or not dst:
        return {'ok': False, 'message': 'Missing source or destination'}
    if not os.path.exists(src):
        return {'ok': False, 'message': 'Not found: %s' % src}
    if os.path.isdir(dst):
        dst = os.path.join(dst, os.path.basename(src))
    parent = os.path.dirname(dst)
    if parent:
        os.makedirs(parent, exist_ok=True)
    if os.path.isdir(src):
        shutil.copytree(src, dst, dirs_exist_ok=True)
    else:
        shutil.copy2(src, dst)
    return {'ok': True, 'message': 'Copied to %s' % dst}


def delete_file(path):
    import shutil
    target = _expand_path(path)
    if not target:
        return {'ok': False, 'message': 'No path'}
    if not os.path.exists(target):
        return {'ok': False, 'message': 'Not found: %s' % target}
    if os.path.isdir(target):
        shutil.rmtree(target)
    else:
        os.remove(target)
    return {'ok': True, 'message': 'Deleted %s' % target}


def _discord_foreground_ok(uia, win):
    if not win.get('ok') or win.get('minimized'):
        return False
    fg = uia.lookup('foreground')
    if not fg.get('ok'):
        return False
    if fg.get('hwnd') == win.get('hwnd'):
        return True
    return str(fg.get('proc') or '').lower() == 'discord.exe'


def _discord_bring_front(uia):
    """Make sure Discord's main window is open and in front (without touching the real mouse)."""
    uia.hide_input_traps()
    win = uia.lookup('window', 'discord')
    if not win.get('ok'):
        opened = open_app('discord')
        if not opened.get('ok'):
            return {'ok': False, 'message': 'Discord is not installed or could not be opened'}
        deadline = time.time() + 30.0
        while time.time() < deadline:
            win = uia.lookup('window', 'discord')
            if win.get('ok'):
                break
            any_win = uia.lookup('window_any', 'discord')
            if any_win.get('ok') and any_win.get('hwnd') and (not any_win.get('visible') or any_win.get('minimized')):
                focus_window(any_win['hwnd'])
            time.sleep(0.12)
        if not win.get('ok'):
            return {'ok': False, 'message': 'Discord did not open a window'}
        time.sleep(0.4)
        win = uia.lookup('window', 'discord')
    for _ in range(3):
        uia.hide_input_traps()
        win = uia.lookup('window', 'discord')
        if not win.get('ok'):
            break
        if not win.get('minimized') and _discord_foreground_ok(uia, win):
            if win.get('foreground'):
                return win
            if win.get('hwnd'):
                focus_window(win['hwnd'])
                time.sleep(0.12)
                cur = uia.lookup('window', 'discord')
                if _discord_foreground_ok(uia, cur):
                    out = dict(cur)
                    out['foreground'] = True
                    return out
                if cur.get('ok') and cur.get('foreground'):
                    return cur
                win = cur
        if win.get('ok') and (win.get('minimized') or not win.get('visible', True)):
            if win.get('hwnd'):
                focus_window(win['hwnd'])
                time.sleep(0.12)
        hit = _wait_resolve('taskbar', 'discord', timeout=0.3)
        if hit.get('ok'):
            click_entry_mouse(hit, verify=lambda: _discord_foreground_ok(uia, uia._resolve('window', 'discord')), timeout=0.35, fallback=True)
            deadline = time.time() + 0.7
            while time.time() < deadline:
                time.sleep(0.04)
                cur = uia.lookup('window', 'discord')
                if _discord_foreground_ok(uia, cur):
                    out = dict(cur)
                    out['foreground'] = True
                    return out
        uia.hide_input_traps()
        cur = uia.lookup('window', 'discord')
        if cur.get('ok') and cur.get('hwnd'):
            focus_window(cur['hwnd'])
            time.sleep(0.15)
            cur = uia.lookup('window', 'discord')
            if _discord_foreground_ok(uia, cur):
                out = dict(cur)
                out['foreground'] = True
                return out
    win = uia.lookup('window', 'discord')
    if _discord_foreground_ok(uia, win):
        if not win.get('foreground'):
            out = dict(win)
            out['foreground'] = True
            return out
        return win
    return win


def discord_message(friend, message):
    import uia
    friend = str(friend or '').strip().strip('"\'')
    message = str(message or '')
    if not friend:
        return {'ok': False, 'message': 'No Discord friend name'}
    win = _discord_bring_front(uia)
    if not win.get('ok') or not _discord_foreground_ok(uia, win):
        return {'ok': False, 'message': 'Discord could not be brought to the front'}
    time.sleep(0.06)
    # Mouse-driven path: Skydive's cursor presses Discord's search button, clicks the
    # search box, types the friend name, clicks the matching person, then clicks the message box.
    find = _wait_resolve('discord_find', timeout=1.8)
    search = {'ok': False}
    if find.get('ok'):
        _emit_sky(find['x'], find['y'], True)
        time.sleep(0.09)
        uia.real_click_at(find['x'], find['y'])
        deadline = time.time() + 0.45
        while time.time() < deadline:
            search = uia._resolve('discord_search')
            if search.get('ok'):
                break
            time.sleep(0.04)
        if not search.get('ok'):
            uia.perform_click(find)
            search = _wait_resolve('discord_search', timeout=1.2)
    if not search.get('ok'):
        return {'ok': False, 'message': 'Could not open Discord search'}
    _emit_sky(search['x'], search['y'], True)
    time.sleep(0.09)
    uia.real_click_at(search['x'], search['y'])
    focus_res = uia._perform(search, 'focus')
    if not focus_res.get('ok'):
        click_at(search['x'], search['y'])
    _clear_text_field(search)
    time.sleep(0.03)
    type_text(friend, FRIEND_DELAY_MS)
    result = _wait_resolve('discord_result', friend, friend, timeout=2.5)
    opened_chat = False
    result_display = str(result.get('display') or '').strip() if result.get('ok') else ''
    if result.get('ok'):
        _emit_sky(result['x'], result['y'], True)
        time.sleep(0.09)
        uia.real_click_at(result['x'], result['y'])
        deadline = time.time() + 0.5
        while time.time() < deadline:
            if not uia._resolve('discord_search').get('ok'):
                opened_chat = True
                break
            time.sleep(0.04)
        if not opened_chat:
            res = uia.perform_click(result)
            if res.get('ok'):
                deadline = time.time() + 0.45
                while time.time() < deadline:
                    if not uia._resolve('discord_search').get('ok'):
                        opened_chat = True
                        break
                    time.sleep(0.04)
        if not opened_chat:
            sel = uia._perform(result, 'select')
            if sel.get('ok'):
                time.sleep(0.04)
                press_key('enter')
                opened_chat = True
        time.sleep(0.4)
    if not opened_chat:
        press_key('esc')
        time.sleep(0.05)
        press_key('esc')
        time.sleep(0.1)
        return {'ok': False, 'message': 'Could not find %s in Discord' % friend}
    box = _wait_resolve('discord_message_box', timeout=2.2)
    if box.get('ok'):
        box_name = str(box.get('name') or '')
        if result_display:
            import re as _re
            dn = _re.sub(r'[^a-z0-9]+', '', result_display.lower())
            bn = _re.sub(r'[^a-z0-9]+', '', box_name.lower())
            fn = _re.sub(r'[^a-z0-9]+', '', friend.lower())
            if dn and dn not in bn and fn not in bn:
                press_key('esc')
                time.sleep(0.05)
                press_key('esc')
                return {'ok': False, 'message': 'Opened the wrong chat; message not sent'}
        _emit_sky(box['x'], box['y'], True)
        time.sleep(0.09)
        uia.real_click_at(box['x'], box['y'])
        uia._perform(box, 'focus')
        time.sleep(0.06)
    else:
        win_info = uia._resolve('window', 'discord')
        if win_info.get('ok'):
            rect = uia._rect(win_info['el'])
            if rect:
                click_at(int(rect[0] + rect[2] * 0.5), int(rect[1] + rect[3] - 46))
                time.sleep(0.08)
    if message:
        type_text(message, DEFAULT_DELAY_MS)
        time.sleep(0.06)
        press_key('enter')
        time.sleep(0.1)
        return {'ok': True, 'message': 'Message sent to %s' % friend}
    return {'ok': True, 'message': 'Opened chat with %s' % friend}


def search_files(query):
    import uia
    q = str(query or '').strip().strip('"\'')
    if not q:
        return {'ok': False, 'message': 'No file search query'}
    win = uia.lookup('window', 'explorer')
    if not (win.get('ok') and win.get('foreground')):
        hit = _wait_resolve('taskbar', 'explorer', timeout=0.4)
        if hit.get('ok'):
            click_entry_mouse(hit, verify=lambda: bool(uia.lookup('window', 'explorer').get('foreground')), timeout=0.35, fallback=True)
            time.sleep(0.12)
            cur = uia.lookup('window', 'explorer')
            if cur.get('ok') and not cur.get('foreground') and cur.get('hwnd'):
                focus_window(cur['hwnd'])
                time.sleep(0.12)
        else:
            opened = open_app('explorer')
            if not opened.get('ok'):
                return {'ok': False, 'message': opened.get('message', 'Could not open Explorer')}
            time.sleep(0.2)
    field = _wait_resolve('explorer_search', timeout=0.4)
    if field.get('ok'):
        _emit_sky(field['x'], field['y'], True)
        time.sleep(0.09)
        uia.real_click_at(field['x'], field['y'])
        uia._perform(field, 'focus')
        time.sleep(0.04)
    else:
        hotkey('ctrl+e')
        time.sleep(0.12)
    hotkey('ctrl+a')
    time.sleep(0.02)
    type_text(q, 4)
    time.sleep(0.08)
    press_key('enter')
    time.sleep(0.15)
    return {'ok': True, 'message': 'Searching files for %s' % q}


def read_discord(friend):
    import uia
    friend = str(friend or '').strip().strip('"\'')
    if not friend:
        return {'ok': False, 'message': 'No Discord friend name'}
    opened = discord_message(friend, '')
    if not opened.get('ok'):
        return opened
    time.sleep(0.25)
    res = uia._resolve('window', 'discord')
    if not res.get('ok'):
        return {'ok': False, 'message': 'Discord window not found'}
    rect = uia._rect(res['el']) or (0, 0, 1920, 1080)
    wx, wy, ww, wh = rect
    seen = []
    for e, ct, name, aid, r in uia._iter_desc(res):
        if ct not in (50007, 50020, 50025, 50030):
            continue
        text = ' '.join(str(name or '').split())
        if len(text) < 2 or len(text) > 500:
            continue
        if r[0] < wx + ww * 0.22 or r[1] < wy + 55 or r[1] > wy + wh - 95:
            continue
        if r[2] < 60:
            continue
        low = text.lower()
        if low.startswith('message @') or low.startswith('message #') or low.startswith('message '):
            continue
        if text == friend:
            continue
        if re.match(r'^(today|yesterday|сегодня|вчера)?\s*(at|в)?\s*\d{1,2}:\d{2}', low):
            continue
        if text in seen:
            continue
        seen.append(text)
    tail = seen[-6:]
    if tail:
        reply = 'Recent messages from %s: %s' % (friend, ' | '.join(tail))
    else:
        reply = 'I opened the chat with %s but I could not read any messages.' % friend
    return {'ok': True, 'message': reply, 'reply': reply[:600]}


def call_discord(friend):
    import uia
    friend = str(friend or '').strip().strip('"\'')
    if not friend:
        return {'ok': False, 'message': 'No Discord friend name'}
    opened = discord_message(friend, '')
    if not opened.get('ok'):
        return opened
    time.sleep(0.15)
    res = uia._resolve('discord_call')
    if not res.get('ok'):
        return {'ok': False, 'message': res.get('message') or 'Could not find the Discord call button'}
    out = click_entry_mouse(res, verify=lambda: bool(uia._resolve('discord_hangup').get('ok')), timeout=0.35, fallback=True)
    if not out.get('ok'):
        return {'ok': False, 'message': out.get('message') or 'Could not start the call'}
    return {'ok': True, 'message': 'Calling %s on Discord' % friend}


def hangup_discord():
    import uia
    win = _discord_bring_front(uia)
    if not win.get('ok') or not _discord_foreground_ok(uia, win):
        return {'ok': False, 'message': 'Discord is not open'}
    time.sleep(0.08)
    res = uia._resolve('discord_hangup')
    if not res.get('ok'):
        return {'ok': False, 'message': res.get('message') or 'No active Discord call found'}
    out = click_entry_mouse(res, verify=lambda: not uia._resolve('discord_hangup').get('ok'), timeout=0.35, fallback=True)
    if not out.get('ok'):
        return {'ok': False, 'message': out.get('message') or 'Could not hang up'}
    return {'ok': True, 'message': 'Ended Discord call'}


class SYSTEM_POWER_STATUS(ctypes.Structure):
    _fields_ = [
        ('ACLineStatus', wt.BYTE), ('BatteryFlag', wt.BYTE), ('BatteryLifePercent', wt.BYTE),
        ('SystemStatusFlag', wt.BYTE), ('BatteryLifeTime', wt.DWORD), ('BatteryFullLifeTime', wt.DWORD),
    ]


QUICK_HOTKEYS = {
    'copy': 'ctrl+c', 'paste': 'ctrl+v', 'cut': 'ctrl+x', 'undo': 'ctrl+z', 'redo': 'ctrl+y',
    'select_all': 'ctrl+a', 'new_tab': 'ctrl+t', 'close_tab': 'ctrl+w', 'reopen_tab': 'ctrl+shift+t',
    'new_window': 'ctrl+n', 'refresh': 'f5', 'reload': 'f5', 'go_back': 'alt+left', 'back': 'alt+left',
    'go_forward': 'alt+right', 'forward': 'alt+right', 'zoom_in': 'ctrl+=', 'zoom_out': 'ctrl+-',
    'zoom_reset': 'ctrl+0', 'fullscreen': 'f11', 'toggle_fullscreen': 'f11', 'save': 'ctrl+s',
    'save_as': 'ctrl+shift+s', 'print': 'ctrl+p', 'find': 'ctrl+f', 'replace': 'ctrl+h',
    'open_file': 'ctrl+o', 'paste_plain': 'ctrl+shift+v', 'show_desktop': 'win+d',
    'minimize_all': 'win+d', 'open_task_manager': 'ctrl+shift+esc', 'task_manager': 'ctrl+shift+esc',
    'switch_window': 'alt+tab', 'next_window': 'alt+tab', 'cancel_operation': 'esc',
    'scroll_top': 'ctrl+home', 'scroll_bottom': 'ctrl+end', 'go_top': 'ctrl+home', 'go_bottom': 'ctrl+end',
    'delete_word': 'ctrl+backspace', 'new_line': 'shift+enter',
}

CONTEXT_ACTIONS = {
    'copy': ('Copy|Копировать|Копіювати', 'ctrl+c'),
    'paste': ('Paste|Вставить|Вставити', 'ctrl+v'),
    'cut': ('Cut|Вырезать|Вирізати', 'ctrl+x'),
    'undo': ('Undo|Отменить|Скасувати', 'ctrl+z'),
    'redo': ('Redo|Повторить|Повторити', 'ctrl+y'),
    'select_all': ('Select all|Select All|Выделить все|Выделить всё', 'ctrl+a'),
}

UI_BUTTON_COMMANDS = {
    'new_tab': ('New tab|Новая вкладка', 'ctrl+t'),
    'close_tab': ('Close tab|Закрыть вкладку', 'ctrl+w'),
    'reopen_tab': ('Reopen closed tab|Открыть закрытую вкладку', 'ctrl+shift+t'),
    'new_window': ('New window|Новое окно', 'ctrl+n'),
    'refresh': ('Reload|Обновить|Обновить страницу', 'f5'),
    'reload': ('Reload|Обновить|Обновить страницу', 'f5'),
    'go_back': ('Back|Назад', 'alt+left'),
    'back': ('Back|Назад', 'alt+left'),
    'go_forward': ('Forward|Вперёд|Вперед', 'alt+right'),
    'forward': ('Forward|Вперёд|Вперед', 'alt+right'),
    'find': ('Find|Найти|Поиск на странице', 'ctrl+f'),
    'save': ('Save|Сохранить', 'ctrl+s'),
    'print': ('Print|Печать', 'ctrl+p'),
    'open_file': ('Open file|Открыть файл', 'ctrl+o'),
    'show_desktop': ('Show desktop|Показать рабочий стол|Свернуть все окна', 'win+d'),
    'minimize_all': ('Show desktop|Показать рабочий стол|Свернуть все окна', 'win+d'),
}

FOLDER_ALIASES = {
    'open_downloads': 'Downloads', 'open_documents': 'Documents', 'open_desktop': 'Desktop',
    'open_pictures': 'Pictures', 'open_music': 'Music', 'open_videos': 'Videos', 'open_home': '',
}


def list_windows_reply():
    import uia
    rows = []
    for w in uia._top_windows():
        if w.get('foreground') or w.get('proc', '').lower() in ('python.exe', 'pythonw.exe'):
            continue
        name = str(w.get('name') or '').strip()
        if name and name not in rows:
            rows.append(name)
    if not rows:
        return {'ok': True, 'message': 'No open windows', 'reply': 'No other windows are open.'}
    reply = 'Open windows: ' + '; '.join(rows[:8])
    return {'ok': True, 'message': reply, 'reply': reply[:500]}


def battery_status():
    try:
        st = SYSTEM_POWER_STATUS()
        if not kernel32.GetSystemPowerStatus(ctypes.byref(st)):
            return {'ok': False, 'message': 'Battery status unavailable'}
        pct = int(st.BatteryLifePercent)
        if pct == 255:
            reply = 'No battery detected.'
        elif st.ACLineStatus == 1:
            reply = 'Battery is %d%% and charging.' % pct
        else:
            reply = 'Battery is %d%%.' % pct
        return {'ok': True, 'message': reply, 'reply': reply}
    except Exception as e:
        return {'ok': False, 'message': str(e)}


def current_date_reply():
    reply = time.strftime('Today is %A, %d %B %Y.')
    return {'ok': True, 'message': reply, 'reply': reply}


def create_file(path, text=''):
    target = _expand_path(path)
    if not target:
        return {'ok': False, 'message': 'No file path'}
    if os.path.exists(target):
        return {'ok': False, 'message': 'Already exists: %s' % target}
    try:
        parent = os.path.dirname(target)
        if parent:
            os.makedirs(parent, exist_ok=True)
        with open(target, 'w', encoding='utf-8') as fh:
            fh.write(str(text or ''))
        return {'ok': True, 'message': 'Created file %s' % target}
    except Exception as e:
        return {'ok': False, 'message': 'Could not create file: %s' % e}


def read_file(path):
    target = _expand_path(path)
    if not target:
        return {'ok': False, 'message': 'No file path'}
    if not os.path.isfile(target):
        return {'ok': False, 'message': 'File not found: %s' % target}
    try:
        with open(target, 'r', encoding='utf-8', errors='replace') as fh:
            content = fh.read(1200)
        reply = 'File %s: %s' % (os.path.basename(target), ' '.join(content.split())[:500] or '(empty)')
        return {'ok': True, 'message': reply, 'reply': reply}
    except Exception as e:
        return {'ok': False, 'message': 'Could not read file: %s' % e}


def list_folder(path):
    target = _expand_path(path or '.')
    if not os.path.isdir(target):
        return {'ok': False, 'message': 'Folder not found: %s' % target}
    try:
        names = sorted(os.listdir(target))[:20]
        reply = 'Folder %s contains: %s' % (target, ', '.join(names) if names else '(empty)')
        return {'ok': True, 'message': reply, 'reply': reply[:600]}
    except Exception as e:
        return {'ok': False, 'message': 'Could not list folder: %s' % e}


def _find_text_target(target):
    import uia
    return uia.lookup('text_element', target, target)


def click_named(target, count=1, button='left'):
    import uia
    text = str(target or '').strip()
    if not text:
        return {'ok': False, 'message': 'No click target'}
    if re.match(r'^-?\d{1,5}[\s,]+-?\d{1,5}$', text):
        parts = re.split(r'[\s,]+', text)
        return click_at(int(parts[0]), int(parts[1]), count, button)
    res = uia._resolve('element', text, text)
    if not res.get('ok'):
        text_res = _find_text_target(text)
        if not text_res.get('ok'):
            return {'ok': False, 'message': text_res.get('message') or ('Could not find %s' % text)}
        return click_at(text_res['x'], text_res['y'], count, button)
    if (button or 'left').lower() == 'right':
        return click_at(res['x'], res['y'], 1, 'right')
    out = ui_click_entry(res, count=count)
    return {'ok': bool(out.get('ok', True)), 'message': out.get('message', 'Clicked %s' % text)}


def dispatch(action):
    if not isinstance(action, dict):
        return {'ok': False, 'message': 'Invalid action'}
    name = str(action.get('name') or '').strip().lower().replace('-', '_').replace(' ', '_')
    try:
        if name == 'ui_lookup':
            import uia
            return uia.lookup(action.get('kind'), action.get('app'), action.get('query'))
        if name == 'open':
            return open_app(action.get('app'))
        if name == 'focus':
            return focus_app(action.get('app'))
        if name == 'close':
            return close_app(action.get('app'))
        if name == 'minimize':
            return window_state(action.get('app'), 'minimize')
        if name == 'maximize':
            return window_state(action.get('app'), 'maximize')
        if name in ('restore', 'normal', 'unminimize', 'unmaximize', 'restore_window'):
            return window_state(action.get('app') or action.get('query') or action.get('target'), 'normal')
        if name in ('list_windows', 'list_open_windows', 'windows'):
            return list_windows_reply()
        if name in ('time', 'get_time', 'current_time'):
            now = time.strftime('%H:%M')
            return {'ok': True, 'message': now, 'reply': 'It is %s.' % now}
        if name in ('date', 'get_date', 'current_date', 'today'):
            return current_date_reply()
        if name in ('battery', 'battery_status'):
            return battery_status()
        if name in CONTEXT_ACTIONS:
            names, combo = CONTEXT_ACTIONS[name]
            return context_menu_action(names, combo)
        if name in ('open_task_manager', 'task_manager'):
            return open_app('Task Manager')
        if name in UI_BUTTON_COMMANDS:
            return quick_ui_command(name)
        if name in QUICK_HOTKEYS:
            hotkey(QUICK_HOTKEYS[name])
            return {'ok': True, 'message': 'Pressed %s' % QUICK_HOTKEYS[name]}
        if name in FOLDER_ALIASES:
            sub = FOLDER_ALIASES[name]
            return open_explorer(os.path.join(os.path.expanduser('~'), sub) if sub else os.path.expanduser('~'))
        if name in ('open_recycle_bin', 'recycle_bin'):
            return open_explorer('shell:RecycleBinFolder')
        if name in ('create_file', 'write_file', 'new_file'):
            return create_file(action.get('path'), action.get('text', ''))
        if name in ('read_file', 'open_text_file'):
            return read_file(action.get('path'))
        if name in ('list_folder', 'list_files', 'list_dir'):
            return list_folder(action.get('path') or action.get('query'))
        if name in ('open_url', 'url'):
            return open_url(action.get('url'))
        if name in ('search_web', 'web_search'):
            q = str(action.get('query') or '').strip()
            return open_url('https://www.google.com/search?q=' + quote(q))
        if name in ('search_youtube', 'youtube'):
            q = str(action.get('query') or '').strip()
            return open_url('https://www.youtube.com/results?search_query=' + quote(q))
        if name in ('message', 'discord_message', 'dm'):
            return discord_message(action.get('friend'), action.get('text'))
        if name in ('discord_dm', 'open_dm'):
            return discord_message(action.get('friend'), '')
        if name in ('read_discord', 'read_dm', 'discord_read'):
            return read_discord(action.get('friend'))
        if name in ('call_discord', 'discord_call', 'call'):
            return call_discord(action.get('friend'))
        if name in ('hangup_discord', 'discord_hangup', 'hangup'):
            return hangup_discord()
        if name in ('search_files', 'searchfiles', 'find_files'):
            return search_files(action.get('query') or action.get('text'))
        if name == 'type':
            type_text(action.get('text'), action.get('delay_ms'))
            return {'ok': True, 'message': 'Typed text'}
        if name == 'press':
            press_key(str(action.get('key') or ''))
            return {'ok': True, 'message': 'Pressed %s' % action.get('key')}
        if name == 'hotkey':
            hotkey(str(action.get('combo') or action.get('keys') or ''))
            return {'ok': True, 'message': 'Pressed %s' % (action.get('combo') or action.get('keys'))}
        if name in ('click', 'click_physical'):
            button = action.get('button', 'left')
            count = action.get('count', 1)
            if action.get('x') is not None and action.get('y') is not None:
                res = click_at(action.get('x'), action.get('y'), count, button)
            elif action.get('target'):
                res = click_named(action.get('target'), count, button)
            else:
                res = click_at(sky_position()[0], sky_position()[1], count, button)
            return {'ok': bool(res.get('ok', True)), 'message': 'Clicked' if res.get('ok', True) else res.get('message', 'Click failed')}
        if name in ('click_current', 'click_here'):
            sx, sy = sky_position()
            res = click_at(sx, sy, action.get('count', 1), action.get('button', 'left'))
            return {'ok': bool(res.get('ok', True)), 'message': 'Clicked' if res.get('ok', True) else res.get('message', 'Click failed')}
        if name == 'double_click':
            count = action.get('count', 2) or 2
            if action.get('x') is not None and action.get('y') is not None:
                res = click_at(action.get('x'), action.get('y'), count, action.get('button', 'left'))
            elif action.get('target'):
                res = click_named(action.get('target'), count, action.get('button', 'left'))
            else:
                res = click_at(sky_position()[0], sky_position()[1], count, action.get('button', 'left'))
            return {'ok': bool(res.get('ok', True)), 'message': 'Double-clicked' if res.get('ok', True) else res.get('message', 'Click failed')}
        if name == 'right_click':
            if action.get('x') is not None and action.get('y') is not None:
                res = click_at(action.get('x'), action.get('y'), 1, 'right')
            elif action.get('target'):
                res = click_named(action.get('target'), 1, 'right')
            else:
                res = click_at(sky_position()[0], sky_position()[1], 1, 'right')
            return {'ok': bool(res.get('ok', True)), 'message': 'Right-clicked' if res.get('ok', True) else res.get('message', 'Click failed')}
        if name == 'scroll':
            res = scroll(action.get('direction', 'down'), action.get('amount', 3))
            return res if isinstance(res, dict) else {'ok': True, 'message': 'Scrolled %s' % action.get('direction', 'down')}
        if name == 'drag':
            res = drag(action.get('x1', 0), action.get('y1', 0), action.get('x2', 0), action.get('y2', 0))
            return res if isinstance(res, dict) else {'ok': True, 'message': 'Dragged'}
        if name == 'volume':
            return volume(action.get('direction', 'up'), action.get('amount', 10))
        if name == 'media':
            return media(action.get('action', 'play'))
        if name == 'clipboard_set':
            return clipboard_set(action.get('text', ''))
        if name == 'clipboard_get':
            return clipboard_get()
        if name == 'screenshot':
            return screenshot()
        if name == 'lock':
            return lock_pc()
        if name == 'wait':
            seconds = max(0.0, min(30.0, float(action.get('seconds', 1) or 1)))
            time.sleep(seconds)
            return {'ok': True, 'message': 'Waited %.1fs' % seconds}
        if name == 'run':
            return run_command(action.get('command'))
        if name == 'open_explorer':
            return open_explorer(action.get('path'))
        if name == 'create_folder':
            return create_folder(action.get('path'))
        if name == 'rename':
            return rename_path(action.get('path'), action.get('new_name'))
        if name in ('move_file', 'move'):
            return move_file(action.get('from') or action.get('source'), action.get('to') or action.get('destination'))
        if name in ('copy_file', 'copy_path'):
            return copy_file(action.get('from') or action.get('source'), action.get('to') or action.get('destination'))
        if name == 'delete_file':
            return delete_file(action.get('path'))
        if name == 'move_mouse':
            target = action.get('target') or action.get('text')
            if target and action.get('x') is None:
                import uia
                res = _find_text_target(target)
                if not res.get('ok'):
                    res = uia.lookup('element', target, target)
                if not res.get('ok'):
                    return {'ok': False, 'message': res.get('message') or ('Could not find %s on screen' % target)}
                _emit_sky(res['x'], res['y'], False)
                time.sleep(0.09)
                return {'ok': True, 'message': 'Moved Skydive cursor to %s' % (res.get('name') or target)}
            move_cursor(action.get('x', 0), action.get('y', 0))
            return {'ok': True, 'message': 'Moved Skydive cursor'}
        return {'ok': False, 'message': 'Unknown action: %s' % name}
    except Exception as e:
        return {'ok': False, 'message': '%s: %s' % (type(e).__name__, e)}


def _run_actions(actions):
    results = []
    for action in actions:
        result = dispatch(action)
        results.append(result)
        if not result.get('ok'):
            break
    if len(actions) == 1:
        return results[0] if results else {'ok': False, 'message': 'No action'}
    return {
        'ok': all(item.get('ok') for item in results) and len(results) == len(actions),
        'results': results,
        'message': results[-1].get('message', '') if results else '',
    }


def main():
    if '--serve' in sys.argv:
        try:
            import uia
            uia._init()
        except Exception:
            pass
        for line in sys.stdin:
            line = line.strip()
            if not line:
                continue
            req = None
            try:
                req = json.loads(line)
                if isinstance(req, dict) and isinstance(req.get('actions'), list):
                    out = _run_actions(req['actions'])
                else:
                    action = req.get('action') if isinstance(req, dict) else req
                    out = dispatch(action) if isinstance(action, dict) else {'ok': False, 'message': 'Invalid action'}
            except Exception as e:
                out = {'ok': False, 'message': '%s: %s' % (type(e).__name__, e)}
            sys.stdout.write(json.dumps({'id': req.get('id') if isinstance(req, dict) else None, 'result': out}, ensure_ascii=False) + '\n')
            sys.stdout.flush()
        return
    raw = sys.stdin.read()
    try:
        req = json.loads(raw or '{}')
    except Exception as e:
        print(json.dumps({'ok': False, 'message': 'Bad JSON: %s' % e}))
        return
    if isinstance(req, dict) and isinstance(req.get('actions'), list):
        actions = req['actions']
    elif isinstance(req, list):
        actions = req
    else:
        actions = [req]
    print(json.dumps(_run_actions(actions), ensure_ascii=False))


if __name__ == '__main__':
    main()
