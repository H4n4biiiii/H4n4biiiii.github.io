# zano v7 — SEC-OS

Full website update based on v6, not a patch. Extract to a fresh directory. Run `python -m http.server 8000` in the directory containing index.html and open http://localhost:8000.

## Preserve writeups
Copy your existing `content/`, `posts.js` and `selected-posts.json` from the working site into this directory after extraction. The archive contains the 15 selected post metadata records, not the Markdown downloaded on your own machine. Use `python scripts/sync_hackmd.py` if needed. Never publish your token or private notes. If you modify the older config.js, transfer only your own fields rather than replacing the whole new file.

## Font
The default font stack is installed Zpix, then the Google Fonts DotGothic16 web font, then Pixelify Sans and a monospace fallback. Zpix is optional and not bundled. Download it yourself from https://github.com/SolidZORO/zpix-pixel-font/releases and review the author's terms. For local-only use, install Zpix in your OS and restart the browser. To self-host on a website, if allowed by your license, place zpix.woff2 under assets/fonts/ and uncomment the @font-face rule at the end of zano.css. The CSS does not require a locally hosted font by default. The article renderer in article.css still uses Segoe UI for Vietnamese and Cascadia Code/Consolas for code. DotGothic16: https://github.com/fontworks-fonts/DotGothic16 (SIL OFL).

## Customization
- config.js: name, nickname, bio, interests, apps, music, automatic JINE messages, intervals, social artwork, stickers (turn off stickerImages for plain text), alternate avatar.
- zano.css: new font and widget styles, including sticker dimensions.
- interactions.js: virtual mascot, local social reactions, settings, timed messages.
- index.html: Credits.exe and Settings / Activities windows. Credits contain source links and the asset-rights notice.
- Settings: change intervals, disable timed messages/rotation, switch sidebar, choose whether to prefer installed Zpix. Preferences are saved locally when storage is available.
- Social Media: previous/next, optional timed rotation, read post, local like/repost toggles. Counts represent only the current visitor's toggles, not real audience or fabricated engagement.
- Webcam: click the image or heart for a reaction, use gear for activities. A still image changes on Rest; stream mode is simulated, not a camera or livestream.
- JINE: image stickers and rotating preset messages, local demo only. No backend or real messaging.

## Rights
Rainmeter README was used as a behavioral reference, not copied as code. Existing and newly cropped screenshots, including webcam, stickers and social art, are unverified third-party assets intended for prototype use. Replace these with properly authorized assets before public deployment. Credits do not grant permission. No music or font files bundled.
