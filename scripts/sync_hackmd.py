"""Read-only import of selected public HackMD notes; never expose the API token."""
import argparse
import getpass
import html
import json
import os
import re
import time
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import quote
from urllib.error import HTTPError, URLError
from markdown_it import MarkdownIt
from pygments import highlight
from pygments.lexers import get_lexer_by_name, TextLexer
from pygments.formatters import HtmlFormatter
from pygments.util import ClassNotFound
import bleach

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / 'selected-posts.json'
BASE = 'https://api.hackmd.io/v1/notes/'
FORMATTER = HtmlFormatter(nowrap=True, style='monokai')
MD = MarkdownIt('commonmark', {'html': True, 'breaks': True}).enable('table').enable('strikethrough')
TAGS = ['p','br','hr','h1','h2','h3','h4','h5','h6','a','img','strong','b','em','i','s','del','ul','ol','li','blockquote','pre','code','span','div','table','thead','tbody','tr','th','td','details','summary','sup','sub','mark','kbd']
ATTRS = {'*':['class'], 'a':['href','title'], 'img':['src','alt','title','width','height'], 'ol':['start'], 'td':['colspan','rowspan'],'th':['colspan','rowspan']}

def fence(tokens, idx, options, env):
    token = tokens[idx]
    spec = token.info.strip().split(maxsplit=1)
    language = spec[0] if spec else ''
    # HackMD's language=, language=101 and language=+ syntax.
    match = re.fullmatch(r'([\w+.#-]*)(?:=(\d*|\+))?', language)
    lang = match.group(1) if match else ''
    numbered = bool(match and match.group(2) is not None)
    start = 1
    if numbered:
        n = match.group(2)
        start = env.get('next_line',1) if n == '+' else int(n or '1')
    try:
        lexer = get_lexer_by_name(lang) if lang else TextLexer()
    except ClassNotFound:
        lexer = TextLexer()
    rendered = highlight(token.content, lexer, FORMATTER).rstrip('\n')
    if numbered:
        lines = rendered.split('\n')
        rendered = '\n'.join(f'<span class="line-number">{start+i}</span>{line}' for i,line in enumerate(lines))
        env['next_line'] = start+len(lines)
    label = f'<div class="code-label">{html.escape(lang)}</div>' if lang else ''
    return f'{label}<pre class="highlight"><code>{rendered}</code></pre>\n'
MD.renderer.rules['fence'] = fence


def fetch(note_id, token):
    request = Request(BASE + quote(note_id, safe=''), headers={'Authorization': 'Bearer ' + token, 'Accept': 'application/json', 'User-Agent': 'UI-Pattern/4.0'})
    for attempt in range(3):
        try:
            with urlopen(request, timeout=35) as response:
                return json.load(response)
        except HTTPError as exc:
            if exc.code not in (429, 500, 502, 503, 504) or attempt == 2:
                raise
            time.sleep(min(10, max(2**attempt, int(exc.headers.get('Retry-After','0')) if exc.headers.get('Retry-After','').isdigit() else 0)))
        except URLError:
            if attempt == 2:
                raise
            time.sleep(2**attempt)


def article(title, markdown):
    safe_title = html.escape(title)
    rendered = MD.render(markdown, {})
    # Keep useful markup (including HackMD HTML images), but strip active content.
    body = bleach.clean(rendered, tags=TAGS, attributes=ATTRS, protocols=['https','http','mailto'], strip=True)
    body = re.sub(r'\b(src|href)="(/_uploads/[^"<>]*)"', r'\1="https://hackmd.io\2"', body)
    css = (ROOT / 'article.css').read_text(encoding='utf-8') + '\n' + FORMATTER.get_style_defs('.highlight')
    return f'''<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>{safe_title}</title><style>{css}</style></head><body>{body}</body></html>'''


def load_posts():
    posts = json.loads(MANIFEST.read_text(encoding='utf-8'))
    if not isinstance(posts,list) or len({p['id'] for p in posts})!=len(posts) or len({p['shortId'] for p in posts})!=len(posts):
        raise ValueError('Expected a list of unique note IDs and short IDs')
    for p in posts:
        if not re.fullmatch(r'[A-Za-z0-9_-]+', p['shortId']):
            raise ValueError('Invalid short ID')
    return posts


def save_index(posts):
    (ROOT / 'posts.js').write_text('const POSTS = ' + json.dumps(posts, ensure_ascii=False, indent=2).replace('<','\\u003c') + ';\n', encoding='utf-8')


def sync(token, fetcher=fetch):
    posts = load_posts()
    dest = ROOT / 'content'
    dest.mkdir(exist_ok=True)
    results = []
    failed = 0
    # Fetch first. A network/auth failure never destroys an existing export.
    for p in posts:
        try:
            note = fetcher(p['id'], token)
            if note.get('id') != p['id']:
                raise ValueError('API returned a different note ID')
            if note.get('readPermission') != 'guest' or not note.get('publishedAt'):
                print('[SKIP: not published/public]', p['title']); results.append((p,None,None)); failed += 1; continue
            content = note.get('content')
            if not isinstance(content, str) or not content.strip():
                print('[EMPTY: note detail contains no Markdown]', p['title']); results.append((p,None,None)); failed += 1; continue
            rendered = article(p['title'], content)
            results.append((p,content,rendered))
            print(f'[OK] {p["title"]} ({len(content)} characters)')
        except HTTPError as exc:
            if exc.code in (403,404):
                print(f'[SKIP HTTP {exc.code}] {p["title"]}'); results.append((p,None,None)); failed += 1; continue
            print(f'[HTTP {exc.code}] {p["title"]} — sync aborted; previous export unchanged. Do not deploy until verified.')
            return 1
        except Exception as exc:
            print(f'[ERROR] {p["title"]}: {type(exc).__name__} — sync aborted; previous export unchanged. Do not deploy until verified.')
            return 1
    for p,content,rendered in results:
        raw = dest / (p['shortId']+'.md')
        page = dest / (p['shortId']+'.html')
        p['local'] = content is not None
        if p['local']:
            raw.write_text(content,encoding='utf-8')
            page.write_text(rendered,encoding='utf-8')
        else:
            raw.unlink(missing_ok=True)
            page.unlink(missing_ok=True)
    save_index(posts)
    print(f'Imported {len(posts)-failed}/{len(posts)} notes. Markdown + HTML are in {dest}. Review before publishing.')
    return failed


def render_local():
    """Rebuild already downloaded Markdown without API; does not verify current permissions."""
    posts = load_posts()
    dest = ROOT / 'content'
    count = 0
    for p in posts:
        raw = dest / (p['shortId']+'.md')
        page = dest / (p['shortId']+'.html')
        content = raw.read_text(encoding='utf-8-sig') if raw.is_file() else ''
        p['local'] = bool(content.strip())
        if p['local']:
            page.write_text(article(p['title'],content), encoding='utf-8')
            count += 1
            print('[RENDERED]', p['title'])
        else:
            page.unlink(missing_ok=True)
    save_index(posts)
    print(f'Rendered {count}/{len(posts)} local Markdown files. No API permission check; sync before publishing.')
    return int(count==0)

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--render-local',action='store_true',help='Regenerate HTML from existing .md files without a token')
    args = parser.parse_args()
    if args.render_local:
        raise SystemExit(render_local())
    token = os.environ.get('HACKMD_TOKEN') or getpass.getpass('HackMD API token (hidden): ')
    if not token.strip():
        raise SystemExit('Token required')
    raise SystemExit(bool(sync(token.strip())))
