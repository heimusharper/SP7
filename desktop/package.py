# SPDX-License-Identifier: AGPL-3.0-only
"""Run python3 desktop/package.py CACHE OUTPUT after building the HTML."""
import hashlib
import shutil
import sys
import tempfile
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
SUMS = {
    'linux': 'fac4e412c83c71d4fe78c098aba46486db84e76e7511bce28dfe914ee2c737a3',
    'win32': '995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3',
}
cache, dest = map(Path, sys.argv[1:])
dest.mkdir(parents=True, exist_ok=True)
for platform, digest in SUMS.items():
    runtime = cache / f'electron-v45.8.2-{platform}-x64.zip'
    if hashlib.sha256(runtime.read_bytes()).hexdigest() != digest:
        raise ValueError(f'Checksum mismatch for {runtime}')
    windows = platform == 'win32'
    suffix = '.exe' if windows else ''
    target = 'windows' if windows else 'linux'
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp) / 'Polus-7'
        with ZipFile(runtime) as archive:
            for item in archive.infolist():
                if item.filename == 'resources/default_app.asar':
                    continue
                entry = Path(archive.extract(item, folder))
                if not windows and item.external_attr >> 16 & 0o111:
                    entry.chmod(0o755)
        exe = (folder / ('electron'+suffix)).rename(folder / ('Polus-7'+suffix))
        exe.chmod(0o755)
        app = folder / 'resources/app'
        app.mkdir(parents=True, exist_ok=True)
        for name in ['main.cjs','preload.cjs','store.cjs','link.cjs','package.json','simulate.cjs']:
            shutil.copyfile(ROOT/'desktop'/name, app/name)
        shutil.copyfile(ROOT/'src/deck.js', app/'deck.js')
        shutil.copyfile(ROOT/'polus-7.html', app/'polus-7.html')
        for name in ['README.md','PAIR.md','CAMPAIGN.md','SCENARIOS.md','GALLERY.md','example.json','COPYING']:
            shutil.copyfile(ROOT/name, folder/name)
        out = dest/f'polus-7-0.9.5-{target}-x64.zip'
        with ZipFile(out, 'w', ZIP_DEFLATED, compresslevel=2) as z:
            for p in sorted(folder.rglob('*')):
                if p.is_file():
                    z.write(p,p.relative_to(tmp))
        print(out,flush=True)
