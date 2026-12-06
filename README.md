# zano — Selected HackMD articles

Pixel v2 desktop with the sample posts replaced by exactly 15 selected HackMD notes. The initial version contains public titles, links, summaries and dates, not the full article bodies. Categories are editorial groupings. Open `index.html` to browse and follow the original HackMD links.

## Import full Markdown locally (PowerShell)

From this directory:

```powershell
python -m pip install -r requirements.txt
python scripts/sync_hackmd.py
```

Paste a NEW HackMD API token into the hidden prompt (not the previously exposed token). If HACKMD_TOKEN is already set it is used instead; clear a stale value with `Remove-Item Env:HACKMD_TOKEN -ErrorAction SilentlyContinue`.

The script requests only the 15 IDs in `selected-posts.json`. It rechecks published/guest status on each response, removes previous local copies before retrieving, skips failures, then updates `posts.js`. It does not modify HackMD. Open or reload index.html to see full articles in Notepad. Markdown and rendered HTML are in `content/`. Review both before deploying. Raw HTML is disabled, images retain their original references; HackMD-specific syntax, diagrams, line numbers and relative images may not render identically. If a note is unpublished later, rerun the script and remove any previously published copies, including repository history if necessary. No API token is written to disk. The initial metadata is a snapshot; dates and titles remain those selected in the snapshot.

The original desktop reference-image crops are retained for private prototyping; replace with properly licensed art before public deployment. Contact and profile details are still placeholders. No original notes JSON or unrelated/private note data is included.

## v4: fonts and Markdown

Install the updated requirements and rerun the sync. The reader now has View Markdown and Download .md links for imported notes. The raw file is unchanged by the renderer; HTML is sanitized and code blocks use syntax highlighting, with HackMD-style numbered fences. Mermaid, KaTeX and other HackMD-specific plugins are not included. Relative image paths other than /_uploads/ may still need manual fixes.

Change `--article-font`, `--code-font` or `--article-size` in `article.css` and rebuild existing articles without an API token:

```powershell
python scripts/sync_hackmd.py --render-local
```

You can also manually export an approved note as Markdown from HackMD, save it in `content/<shortId>.md` using the exact shortId in selected-posts.json, then run the same command. Local rendering does not verify remote permissions. Sync and review before publishing. HTTP 401/429/network failures now abort without deleting the previous export; do not deploy until permissions are checked. Serve through Live Server or `python -m http.server 8000` instead of opening file:// for reliable raw downloads. Use `Get-ChildItem content -Filter *.md` to check that actual Markdown exists.

## v5: JINE and configuration
See [CHINH-SUA.md](CHINH-SUA.md) for the update instructions and editable files. The JINE chat is simulated and session-only; no delivery or backend. `config.js` controls profile, links, projects, achievements, and existing apps. The manifest can now contain any number of unique selected notes, while the API still checks guest/published status. Existing 15 entries remain unchanged. Earlier references to a fixed 15-note count describe the initial selection, not a limit in v5.

## v6 — Widgets edition
Full package, includes all desktop assets and existing 15-post metadata. See CHINH-SUA.md for upgrading without losing your downloaded Markdown. Calendar uses local browser time; CPU/RAM/disk graphs are explicitly simulated, Portfolio mode uses site counts. Media Player uses user-provided audio; Quick Notes stores text locally. No API token or downloaded private notes included.


**Current version:** See [HANABIIIII-v8.md](HANABIIIII-v8.md). Earlier instructions may refer to the old brand.
