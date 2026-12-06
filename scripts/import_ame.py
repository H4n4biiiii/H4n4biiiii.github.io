"""Import original Rainmeter Ame layers, preserving native PNG resolution.
Run with --apply after confirming asset rights. No upstream scripts executed.
"""
import argparse,json,re,shutil,struct,os
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('repo',type=Path)
p.add_argument('--apply',action='store_true')
a=p.parse_args(); base=a.repo.resolve()/'@Resources'/'Images'/'Ame'
if not base.is_dir(): raise SystemExit(f'Missing {base}. Pass the extracted repository root.')

def frames(folder):
    if not folder.is_dir(): return []
    out=[]
    for f in folder.iterdir():
        if f.is_symlink() or not f.is_file() or f.suffix.lower()!='.png' or not f.stem.isdecimal(): continue
        with f.open('rb') as r: h=r.read(24)
        if len(h)!=24 or h[:8]!=b'\x89PNG\r\n\x1a\n' or h[12:16]!=b'IHDR': raise ValueError(f'Invalid PNG: {f}')
        w,h=struct.unpack('>II',h[16:24]);
        if not w or not h: raise ValueError(f'Invalid dimensions: {f}')
        out.append((int(f.stem),f,w,h))
    return sorted(out,key=lambda v:v[0])

found={}; streams={}; sprite=base/'sprites'
for folder in sorted(sprite.rglob('*')):
    if not folder.is_dir() or folder.is_symlink(): continue
    key=folder.relative_to(sprite).as_posix()
    if re.fullmatch(r'-?\d+/\d+/\d+/[01]',key):
        seq=frames(folder)
        if seq: found[key]=seq
    elif re.fullmatch(r'stream/\d+/\d+',key):
        seq=frames(folder)
        if seq: streams[key.removeprefix('stream/')]=seq
bg=frames(base/'bg'); saver=frames(base/'bg_screensaver'); trans=frames(base/'transformation')
if not found or not bg: raise SystemExit('Missing numeric sprite sequences or bg/*.png. No files changed. Check repository layout.')
for key,seq in found.items(): print(f'{key}: {len(seq)} frames, {seq[0][2]}x{seq[0][3]}')
print(f'Backgrounds: {len(bg)}; screensavers: {len(saver)}; idle/activity groups: {len(found)}; stream groups: {len(streams)}; transform: {len(trans)}')
if not a.apply: print('DRY RUN: no files copied. Run again with --apply to import.'); raise SystemExit(0)
# Preserve original bytes; use names relative to the website, safe on GitHub Pages.
dest=ROOT/'assets'/'ame-native'; dest.mkdir(parents=True,exist_ok=True)
def copy(seq,sub):
    out=[]
    for i,f,w,h in seq:
        target=dest/sub/f'{i}.png'; target.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(f,target); out.append(target.relative_to(ROOT).as_posix())
    return out
manifest={'version':2,'backgrounds':copy(bg,'bg'),'screensavers':copy(saver,'bg_screensaver'),'transform':copy(trans,'transformation'),'sequences':{k:copy(v,'sprites/'+k) for k,v in found.items()},'streams':{k:copy(v,'sprites/stream/'+k) for k,v in streams.items()}}
path=ROOT/'ame-frames.js'; tmp=path.with_suffix('.tmp');tmp.write_text('const AME_ASSETS = '+json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+';\nconst AME_FRAMES = AME_ASSETS.sequences;\n',encoding='utf-8');os.replace(tmp,path)
print('IMPORT OK: original layers saved in assets/ame-native. Reload with Ctrl+F5.')
