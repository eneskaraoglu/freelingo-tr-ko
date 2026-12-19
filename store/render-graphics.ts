// npm run store:graphics
// Writes the icon and feature graphic sources in store/graphics/ from
// store/brand.json (store/graphics/build.ts), renders them with headless
// Chrome, then sizes and converts them with ffmpeg:
//   assets/icon.png, android-icon-{foreground,background,monochrome}.png,
//   splash-icon.png, favicon.png (the app), store/icon-512.png and
//   store/feature-graphic.png (Google Play: 1024×500, no alpha).
// Needs Chrome (CHROME env var or the default Windows path) and ffmpeg.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { graphicsSources, parseBrand } from './graphics/build';

const root = join(__dirname, '..');
const sources = join(__dirname, 'graphics');
const tmp = join(__dirname, 'graphics', '.render');
const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const brand = parseBrand(JSON.parse(readFileSync(join(__dirname, 'brand.json'), 'utf8')));
for (const [file, text] of Object.entries(graphicsSources(brand))) {
  writeFileSync(join(sources, file), text);
}

mkdirSync(tmp, { recursive: true });

function render(source: string, out: string, width: number, height: number) {
  execFileSync(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    `--screenshot=${out}`,
    `--window-size=${width},${height}`,
    '--default-background-color=00000000',
    pathToFileURL(join(sources, source)).href,
  ], { stdio: 'ignore' });
}

// ffmpeg: resize and/or set the pixel format (rgba keeps alpha, rgb24 drops it).
function convert(input: string, out: string, size: string | null, pixFmt: 'rgba' | 'rgb24') {
  const scale = size ? ['-vf', `scale=${size}:flags=lanczos`] : [];
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', input, ...scale, '-pix_fmt', pixFmt, out]);
}

const icon = join(tmp, 'icon.png');
const foreground = join(tmp, 'foreground.png');
const background = join(tmp, 'background.png');
const monochrome = join(tmp, 'monochrome.png');
const feature = join(tmp, 'feature.png');
render('icon.svg', icon, 1024, 1024);
render('icon-foreground.svg', foreground, 1024, 1024);
render('icon-background.svg', background, 1024, 1024);
render('icon-monochrome.svg', monochrome, 1024, 1024);
render('feature-graphic.html', feature, 1024, 500);

const assets = join(root, 'assets');
convert(icon, join(assets, 'icon.png'), null, 'rgba');
convert(foreground, join(assets, 'android-icon-foreground.png'), null, 'rgba');
convert(background, join(assets, 'android-icon-background.png'), null, 'rgba');
convert(monochrome, join(assets, 'android-icon-monochrome.png'), null, 'rgba');
convert(foreground, join(assets, 'splash-icon.png'), null, 'rgba');
convert(icon, join(assets, 'favicon.png'), '48:48', 'rgba');
convert(icon, join(__dirname, 'icon-512.png'), '512:512', 'rgba');
convert(feature, join(__dirname, 'feature-graphic.png'), null, 'rgb24');

rmSync(tmp, { recursive: true, force: true });
console.log(`Wrote store/graphics/ from store/brand.json (${brand.source.flag} -> ${brand.target.flag}); rendered app icons to assets/ and store graphics to store/.`);
