import hashlib
import json
from pathlib import Path
import struct
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
BASE = 'Zodex-Desktop-v2.0.0-win64/'
OUTPUT = 'Zodex-Desktop-v2.2.0-win64'
EXPECTED = '79fba0c20121773b9b876f38bdd621ef1210d701849087bd36fed5950fd35f8f'
SKY = '''actions.py audio.js bindings.cjs brain.cjs center.svg chat.cjs cursor.svg flower.svg
index.html main.cjs OpenSky-LICENSE plan.cjs pointer.html preload.cjs speech.cjs speech.py
uia.py vision.cjs voice.js'''.split()
MODULES = ['webview/index.html'] + ['.vite/build/' + name for name in
    'bootstrap.js main-CMg-5md_.js src-DBVh5FZA.js preload.js workspace.cjs'.split()] + ['webview/assets/' + name for name in
    '''commands.js composer-CQBq_Awk.js dropdown-Cq1gji_m.js flower.svg local-remote-selection-DRnEOc8g.js
    model-and-reasoning-dropdown-Dck20oeZ.js model-list-filter-BOpqDcyc.js picker.css picker.js
    app-main-CGDE2lG3.js thread-app-shell-chrome-Cuq8EJLE.js thread-context-inputs-B6tQCr7t.js
    zylo-settings.js zodex-release.js appearance-settings-BqBN0lta.js workspace.mjs metrics.mjs workspace.css
    galaxy2018.png galaxy2018-preview.png'''.split()]


def digest(data):
    return hashlib.sha256(data).hexdigest()


def rebuild(raw):
    _, size, _, length = struct.unpack_from('<4I', raw)
    header = json.loads(raw[16:16+length])
    start = 8 + size
    assets = header['files']['webview']['files']['assets']['files']
    assets.pop('zodex-settings.js', None)
    header['files']['.vite']['files']['build']['files'].setdefault('workspace.cjs', {})
    changes = {}
    for name in MODULES:
        changes[name] = (ROOT / 'app' / name).read_bytes()
        if name.startswith('webview/assets/'):
            assets.setdefault(name.split('/')[-1], {})
    payload = bytearray()
    block = 4194304

    def visit(entries, prefix):
        for leaf, entry in entries.items():
            name = prefix + leaf
            if 'files' in entry:
                visit(entry['files'], name + '/')
            elif not entry.get('unpacked') and 'link' not in entry:
                if name in changes:
                    data = changes.pop(name)
                    entry['integrity'] = dict(algorithm='SHA256', hash=digest(data), blockSize=block,
                        blocks=[digest(data[pos:pos+block]) for pos in range(0,len(data),block)])
                else:
                    offset = start + int(entry['offset'])
                    data = raw[offset:offset+entry['size']]
                entry.update(size=len(data), offset=str(len(payload)))
                payload.extend(data)

    visit(header['files'], '')
    if changes:
        raise ValueError('Missing module')
    encoded = json.dumps(header, separators=(',', ':'), ensure_ascii=False).encode()
    padded = encoded + bytes(-len(encoded) % 4)
    return struct.pack('<4I', 4, len(padded)+8, len(padded)+4, len(encoded)) + padded + payload


def build(path):
    with path.open('rb') as stream:
        checksum = hashlib.sha256()
        for chunk in iter(lambda: stream.read(1048576), b''):
            checksum.update(chunk)
        if checksum.hexdigest() != EXPECTED:
            raise ValueError('Incorrect base ZIP')
        stream.seek(0)
        with zipfile.ZipFile(stream) as source, zipfile.ZipFile(OUTPUT+'.zip','w',zipfile.ZIP_DEFLATED,compresslevel=6) as out:
            for item in source.infolist():
                name = item.filename.removeprefix(BASE)
                data = source.read(item)
                if name == 'resources/app.asar':
                    data = rebuild(data)
                    Path('Zodex-26.616.81150-app.asar').write_bytes(data)
                elif name == 'README.txt':
                    data = data.replace(b'2.0.0',b'2.2.0')
                out.writestr(OUTPUT+'/'+name, data)
            for name in SKY:
                out.writestr(OUTPUT+'/resources/sky/'+name, (ROOT/'sky'/name).read_bytes())


if __name__ == '__main__':
    build(Path(sys.argv[1]))
