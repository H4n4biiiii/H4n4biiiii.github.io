"""Stage upstream scripts for review; never execute Lua or auto-publish its contents."""
import argparse, json, re, shutil
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', nargs='?', type=Path, help='Extracted Needy-Streamer-Overload repository root')
parser.add_argument('--apply', type=Path, help='Reviewed JSON with messages, replies, stickerReplies arrays')
args = parser.parse_args()
if args.apply:
    data = json.loads(args.apply.read_text(encoding='utf-8-sig'))
    def strings(key):
        v = data.get(key, [])
        if not isinstance(v, list) or not all(isinstance(x,str) and x.strip() and len(x)<=2000 for x in v):
            raise SystemExit('Invalid '+key)
        return v
    payload={'messages':strings('messages'),'replies':strings('replies'),'stickerReplies':strings('stickerReplies')}
    (ROOT/'content-data.js').write_text('// Reviewed imported data. No upstream Lua is executed.\nconst NSO_CONTENT = '+json.dumps(payload,ensure_ascii=True,indent=2).rstrip()[:-1]+',\n  \"social\": NSO_SOCIAL\n};\n', encoding='utf-8')
    print('Updated content-data.js'); raise SystemExit(0)
if args.source is None: parser.error('provide source folder or --apply reviewed.json')
source=args.source.resolve()
review=ROOT.parent/'nso-import-review';review.mkdir(exist_ok=True)
candidates={}
for app in ('JINE','Social Media'):
    folder=source/app/'scripts'
    if not folder.is_dir(): raise SystemExit('Missing folder: '+str(folder))
    dest=review/app/'scripts'; shutil.copytree(folder,dest,dirs_exist_ok=True)
    result=[]
    for file in sorted(folder.rglob('*')):
        if not file.is_file() or file.suffix.lower() not in {'.lua','.txt','.json','.ini','.inc','.csv'}: continue
        raw=file.read_text(encoding='utf-8-sig',errors='replace')
        # Only candidate quoted strings; not a complete Lua parser. Review manually.
        for m in re.finditer(r'''"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\[\[(.*?)\]\]''',raw,re.S):
            v=m.group(1) if m.group(1) is not None else m.group(0)[1:-1]
            if len(v.strip())>=8 and any(c.isspace() for c in v):
                result.append({'file':str(file.relative_to(folder)), 'line':raw.count('\n',0,m.start())+1,'text':v})
    candidates[app]=result
(review/'candidates.json').write_text(json.dumps(candidates,ensure_ascii=False,indent=2),encoding='utf-8')
example=review/'reviewed.json'
if not example.exists(): example.write_text(json.dumps({'messages':[],'replies':[],'stickerReplies':[]},indent=2),encoding='utf-8')
license=source/'LICENSE'
if license.is_file(): shutil.copy2(license,review/'LICENSE')
print('Review folder:',review)
print('Original scripts copied. Select approved chat messages and replies from candidates.json or the original files into reviewed.json, then run --apply.')
