# Hanabiiiii v10 — Ame native layer fix

This update keeps the existing 15 HackMD entries and other widgets. It does not include the upstream original PNG collection. The original Rainmeter repository is required to import it. Review permissions before public use (Ame.ini metadata also specifies CC BY-NC-SA 3.0; third-party game art can have separate rights).

## Install in an existing v9 site

Back up the folder. Copy `index.html`, `ame-engine.js`, `ame-frames.js`, `ame-fix.css`, and `scripts/import_ame.py` into the corresponding locations in the **existing** v9 folder. The patch does not include config.js, content/, posts.js, or selected-posts.json. If you edited index.html yourself, merge the new stylesheet link and status element rather than replacing your changes. Old assets/ame-import may remain; the new importer uses assets/ame-native instead.

## Import the original assets

In the website folder, run the following in PowerShell. Replace the example path with the actual extracted repository folder that contains @Resources and Ame.

```powershell
python scripts/import_ame.py "K:\Needy-Streamer-Overload-master" --apply
python -m http.server 8000
```

Without --apply the script is a dry run only. Check for `IMPORT OK`. Open http://localhost:8000 and press Ctrl+F5. Activities should show `Original sprites` and native dimensions. `Preview mode` means the new import manifest or required image files have not loaded. The import copies numeric PNG sequences and original layers without scaling or executing Lua/INI. Background and screensaver must be in the folder structure used by the original Rainmeter skin. Current scene time mapping is approximate; the original background timing logic is not replicated exactly.

The engine renders bg → bg_screensaver → sprite in one canvas using native background dimensions; ordinary animations are 4 FPS, transition frames target 75 ms. Game/movie use the source paths. Study/rest/chat use an idle sequence rather than inventing original activity frames. Transform and stream groups are used when present. The old 159px S.A.D. screenshot crops are no longer used in the webcam. Without import the larger reference avatar is only a static preview. Other original screenshot-derived icons and sidebars are unchanged and may still have limited sharpness. This patch fixes the webcam pipeline, not every illustration.

## Sources
- https://github.com/lezzthanthree/Needy-Streamer-Overload
- https://raw.githubusercontent.com/lezzthanthree/Needy-Streamer-Overload/master/Ame/Scene/Ame.inc
- https://raw.githubusercontent.com/lezzthanthree/Needy-Streamer-Overload/master/Ame/Scene/Stream.inc
- https://raw.githubusercontent.com/lezzthanthree/Needy-Streamer-Overload/master/Ame/Scene/Transition.inc

Tests: PNG byte preservation, synthetic 350x230 layer composition and game transition in Chromium with inlined assets. Actual upstream PNGs could not be downloaded in the build environment; no claim of verification with the original resource pack. HTTP and file URL navigation blocked in test environment.
