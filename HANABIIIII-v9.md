# Hanabiiiii v9 — S.A.D. / Sidebars / Social Media

Full replacement, not a patch. Copy your own `content/`, `posts.js`, `selected-posts.json` from v8 if you synced HackMD. Keep your old config customizations separately and merge them. Start `python -m http.server 8000` in this folder. Open http://localhost:8000.

## Social Media
`social-data.js` contains 125 records converted from the 127-entry Lua script supplied in chat. IDs 49 and 50 were excluded for drug-related and violent language. The other entries retain source IDs, author, text, counters, and original links (when provided). Counts simulate follower growth; no real social accounts are queried. Two pictures are cropped from matching supplied screenshot captions; remaining image paths are blank, not arbitrary substitute pictures. Some records contain no text or source URL; they show a placeholder until an image is added. Edit `image` to a relative local path, e.g. `assets/social/018.png`. Use images you have permission to publish. Source URLs are not direct image URLs.

## Ame and sidebars
Activities has Stress / Affection / Darkness sliders (fictional character values). All 48 default pose crops are from your S.A.D. chart, not official frame sequences; no smooth original animation. Headpat, game, movie, chat, rest, study and stream select poses or the existing transform sequence. Sliders use the chart's 60 and 80 thresholds. Sidebars switch by the visitor's local time (night before 05:00, dawn 05–08, day 08–17, sunset 17–20, night thereafter), or manually in Settings. Day/sunset use existing reference crops; dawn/night are tinted variants. Replace pairs in `assets/sidebars/` to use authorized originals.

## Import actual Ame frames locally
Download/extract https://github.com/lezzthanthree/Needy-Streamer-Overload/archive/refs/heads/master.zip. Run:

```powershell
python scripts/import_ame.py "K:\Needy-Streamer-Overload-master"
python scripts/import_ame.py "K:\Needy-Streamer-Overload-master" --apply
```
The first command lists the known numeric folder sequences. Only apply after checking image rights and that files are ready-to-display full frames (not separate sprite layers). `ame-frames.js` holds sequence paths. The browser plays matching sequences at 10 FPS. Other poses fall back to chart crops; inspect results because actual repository image organization wasn't verified locally. No original Lua is executed.

## zano
`content-data.js` has editable original sample messages and sticker-specific replies. Actual JINE scripts were not supplied. `scripts/import_nso.py` stages the repo scripts outside the site directory for review and extracts text candidates. `--apply` accepts reviewed JSON messages/replies/stickerReplies; Social Media stays in `social-data.js`.

## Credits / publication
Original project: https://github.com/lezzthanthree/Needy-Streamer-Overload . Chart credit: u/spuddddddddddddddddd (as in upstream README). Game/character art and social art rights remain with respective owners; the screenshots, imported assets and copied dialogue are not cleared merely by crediting them. Review the content and replace or secure permission before public hosting. No API tokens are needed for these widgets. The original 15 HackMD post metadata entries remain unchanged. This is a local prototype; no live chat or real social reactions.
