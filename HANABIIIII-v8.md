# Hanabiiiii — Personal Website / v8

- Site owner, title, terminal and Credits: Hanabiiiii. Messenger only: zano.
- content-data.js: editable sample chat / replies / social feed. Feed button toggles blog and social posts. Counts are simulated.
- config.js: profile and widget options. zano.css: pixel UI. article.css: article typography.
- Webcam uses crops from supplied screenshots and recording for idle, headpat and a short three-frame Transform transition. This is a prototype, not the original game animation. Replace these and existing screenshot assets before publishing unless you have permission.
- Existing 15 HackMD links retained. Copy content/, posts.js, selected-posts.json from your working version to preserve local markdown; do not replace config.js blindly.

## Import upstream scripts on your computer

The upstream script directories were not accessible in the build environment. No upstream dialogue was copied or claimed as original. Download Code > Download ZIP at https://github.com/lezzthanthree/Needy-Streamer-Overload and extract it outside this website. In PowerShell inside this website:

```powershell
python scripts/import_nso.py "K:\Needy-Streamer-Overload-master"
```

The importer stages both original script directories and the license in a sibling `nso-import-review` folder, outside your hosted site. It also extracts candidate strings (heuristic; inspect original Lua for exact meaning). Open `reviewed.json` there, fill the messages/replies/social arrays with approved content. For social pictures, copy only authorized images from the upstream resources into `assets/` and reference relative paths in the social objects. Example format:

```json
{"messages":["Hello~"],"replies":["Thanks!"],"social":[{"author":"Ame","text":"Example post","image":"assets/your-authorized-image.png"}]}
```

Then run `python scripts/import_nso.py ../nso-import-review/reviewed.json --apply`. This replaces content-data.js; no Lua is executed. Review for unsuitable dialogue, credits and rights first. Preserve any applicable license notices when redistributing authorized content.

## Run

`python -m http.server 8000` then open http://localhost:8000. No backend; all messages and social reactions are local simulations.
