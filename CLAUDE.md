# craigandjess.com

Static wedding site (Jessica & Craig, Sept 11, 2027). Plain HTML/CSS, no framework.
GitHub Pages builds the root of `main` and serves it at https://craigandjess.com
(DNS proxied through Cloudflare). Pushing to `main` deploys; no review step needed.

## Where the design comes from

The page is designed in a Claude Design canvas, "Craig & Jess Wedding Website":
https://claude.ai/artifact/DSayTP8MBnSFFrGTqX8iiY (artifact slug `64c031eb-4bc7-4761-aa97-00b90ddf1e25`).
`index.html` and `styles.css` are generated from its `project/Main.dc.html`. Don't hand-edit
them for design changes; update from the artifact instead:

1. Read `project/Main.dc.html` from the artifact and save it to `.design/Main.dc.html` (gitignored).
2. List the artifact's assets. For any `/_blob/<id>` the page uses that isn't in `BLOBS` in
   `tools/build.js`, download it into `assets/` and add it to `BLOBS`. The artifact also holds
   unused older uploads; only bring over ones the page references.
3. `node tools/build.js`
4. If any text set in the script font changed, run `python tools/subset-font.py`, then
   `node tools/build.js` again (see below).
5. Commit and push to `main`.

## Script font: keep it out of git

The heading font is a licensed script font. Don't write its real name anywhere in the repo
(files or commit messages); call it "the script font" or "CJ Script". The full file must never be committed. The repo only has a subset
(`assets/fonts/cj-script.woff2`) containing just the letters the headings use, renamed
"CJ Script". The full font lives at `fonts-src/script-full.woff` (gitignored, only on
this machine). If it's missing, it's also an asset of the artifact above (`font/woff`, id
`090c2ac88c7dbb27cc1f57611654a24c`).

`tools/subset-font.py` reads the full font, finds every `'CJ Script'` element in `index.html`
and keeps only those characters. A heading with a letter outside the subset falls back to a
generic cursive, so re-run it whenever script-font headings change.
Setup: `python -m venv .venv` then `.venv/Scripts/pip install fonttools brotli`.

## Caching

Cloudflare tells browsers to cache CSS, fonts and images for 4 hours, so a file that keeps
the same URL looks stale after a deploy until a hard refresh. `tools/build.js` appends a
content hash (`?v=...`) to every local CSS, font and image URL, so a changed file gets a new
URL. Always link local assets through the build so they get stamped; never hard-code an
un-versioned `styles.css` or asset path. The HTML itself is cached for up to 10 minutes
(GitHub Pages default) and can't be changed from the repo.
