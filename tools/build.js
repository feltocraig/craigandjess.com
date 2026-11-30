// Builds index.html + styles.css from a Claude Design export (Main.dc.html).
//
//   node tools/build.js .design/Main.dc.html
//
// Converts the design-tool markup to plain static HTML, maps the design's
// uploaded assets (/_blob/<id>) to files under assets/, and stamps every local
// CSS/font/image link with a content hash (?v=...) so browsers fetch the new
// file after each deploy instead of serving a cached copy.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const src = fs.readFileSync(process.argv[2] || path.join(ROOT, ".design/Main.dc.html"), "utf8");
const pick = (re) => { const m = src.match(re); if (!m) throw new Error("missing " + re); return m[1]; };

// Design asset id -> repo file. Add new uploads here.
const BLOBS = {
  "090c2ac88c7dbb27cc1f57611654a24c": "assets/fonts/cj-script.woff2", // script font (subset)
  "058f370ca0836d689bec6c58551fcdeb": "assets/photos/walking-in-the-pines.jpg",
  "bf128a103e61814a67e85a59f8ebebf9": "assets/photos/among-the-evergreens.jpg",
  "e38ea7172bbd3f3c319c6988581cca27": "assets/images/garland-left.webp",
  "d3bd0af9c482e21e990c15e0a3e525bd": "assets/images/garland-right.webp",
};

// Defaults for the design's tweakable values ({{holes}}).
const PAPER_BG = "radial-gradient(ellipse 70% 60% at 50% 42%, rgba(255,253,248,0.75), rgba(255,253,248,0) 72%), radial-gradient(ellipse 110% 95% at 50% 50%, rgba(216,196,165,0) 62%, rgba(216,196,165,0.3) 100%)";
const HOLES = { heroBg: PAPER_BG, grain: "0.14" };

const hash = (file) => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, file))).digest("hex").slice(0, 8);
const versioned = (file) => `${file}?v=${hash(file)}`;
const mapBlobs = (s) => s.replace(/\/_blob\/([0-9a-f]{32})/g, (m, id) => {
  if (!BLOBS[id]) throw new Error(`unknown design asset ${id}: add it to BLOBS in tools/build.js`);
  return versioned(BLOBS[id]);
});

// CSS from the design's <helmet><style>
let css = pick(/<helmet>[\s\S]*?<style>([\s\S]*?)<\/style>/);
// The script font's real (licensed) name is read from the design, never written in this repo.
// It's renamed to "CJ Script" everywhere, matching the subset font file.
const FONT_BLOB = "090c2ac88c7dbb27cc1f57611654a24c";
const fontFace = css.split("@font-face").find((rule) => rule.includes(`/_blob/${FONT_BLOB}`));
const scriptFamily = fontFace && (fontFace.match(/font-family:\s*'([^']+)'/) || [])[1];
if (!scriptFamily) throw new Error("couldn't find the script font's @font-face in the design");
css = mapBlobs(css).replace("format('woff')", "format('woff2')").replaceAll(scriptFamily, "CJ Script");
css = css.trim().split("\n").map((s) => s.trim()).join("\n") + "\n";
const fontsLink = pick(/(<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>)/);

let body = pick(/<\/helmet>\s*([\s\S]*?)<\/x-dc>/);
body = body.replaceAll(scriptFamily, "CJ Script");
// <sc-if> blocks (e.g. showCalendar) are on by default: keep their contents.
body = body.replace(/<sc-if[^>]*>\s*/g, "").replace(/\s*<\/sc-if>/g, "");
body = body.replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => { if (!(k in HOLES)) throw new Error("unknown design value " + m); return HOLES[k]; });
body = mapBlobs(body);
// Photos sit below the fold: lazy-load them. Garlands are at the top: load right away.
body = body.replaceAll('<img src="assets/photos/', '<img loading="lazy" decoding="async" src="assets/photos/');
if (/<sc-|<dc-/.test(body + css) || (body + css).includes(scriptFamily)) throw new Error("unconverted design markup left");

fs.writeFileSync(path.join(ROOT, "styles.css"), css);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Jessica &amp; Craig — Save the Date</title>
<meta name="description" content="Save the date for the wedding of Jessica Newby and Craig Felton — Saturday, September 11, 2027, Ravenwood Golf Club, Victor, New York.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" href="${versioned("assets/fonts/cj-script.woff2")}" as="font" type="font/woff2" crossorigin>
${fontsLink}
<link rel="stylesheet" href="${versioned("styles.css")}">
</head>
<body>
${body.trim()}
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, "index.html"), html);
console.log("Built index.html and styles.css");
