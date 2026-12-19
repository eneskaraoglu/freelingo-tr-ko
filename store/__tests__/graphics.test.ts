import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  BRAND_COLOR,
  FOREGROUND_SCALE,
  LANGUAGE_FLAGS,
  MARK_CENTRE,
  SAFE_RADIUS,
  graphicsSources,
  markExtremes,
  parseBrand,
} from '../graphics/build';
import { FLAG_CODES, FLAGS } from '../graphics/flags';

// The same file is in every Freelingo app (store/graphics/build.ts): the
// icon, splash and store graphics come from store/brand.json, so the apps
// differ only in their two flags and the feature graphic's text.

const root = join(__dirname, '..', '..');
const readText = (path: string) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
const brand = parseBrand(JSON.parse(readText(join(root, 'store', 'brand.json'))));

interface PairConfig {
  sourceLang: string;
  targetLang: string;
  appName: string;
  brandColor: string;
}

// langpair.json (or lang-pair.config.json); the first app keeps app.json and
// the languages in its course.json.
function pairConfig(): PairConfig {
  for (const file of ['langpair.json', 'lang-pair.config.json']) {
    if (existsSync(join(root, file))) {
      const json = JSON.parse(readText(join(root, file)));
      return { sourceLang: json.sourceLang, targetLang: json.targetLang, appName: json.appName, brandColor: json.brandColor };
    }
  }
  const app = JSON.parse(readText(join(root, 'app.json'))).expo;
  const courseDir = readdirSync(join(root, 'content')).find((dir) => existsSync(join(root, 'content', dir, 'course.json')));
  if (!courseDir) throw new Error('no content/<pair>/course.json');
  const course = JSON.parse(readText(join(root, 'content', courseDir, 'course.json')));
  return {
    sourceLang: course.sourceLang ?? course.fromLang,
    targetLang: course.targetLang ?? course.toLang,
    appName: app.name,
    brandColor: app.android.adaptiveIcon.backgroundColor,
  };
}

describe('store/brand.json', () => {
  it('names the languages of this app', () => {
    const pair = pairConfig();
    expect([brand.source.lang, brand.target.lang]).toEqual([pair.sourceLang, pair.targetLang]);
  });

  it('keeps the shared launcher name and brand colour', () => {
    const pair = pairConfig();
    expect(pair.appName).toBe('Freelingo');
    expect(pair.brandColor.toUpperCase()).toBe(BRAND_COLOR);
  });

  it('rejects a flag that does not stand for the language', () => {
    expect(() => parseBrand({ ...brand, target: { lang: 'de', flag: 'es' } })).toThrow(/target\.flag/);
    expect(() => parseBrand({ ...brand, source: { lang: 'xx', flag: 'tr' } })).toThrow(/source\.lang/);
  });

  it('rejects a missing tagline or a wrong number of facts', () => {
    expect(() => parseBrand({ ...brand, tagline: '' })).toThrow(/tagline/);
    expect(() => parseBrand({ ...brand, facts: ['one'] })).toThrow(/facts/);
  });
});

describe('flags', () => {
  it('has a colour and a monochrome drawing for every flag a language uses', () => {
    const used = new Set(Object.values(LANGUAGE_FLAGS).flat());
    expect([...used].sort()).toEqual([...FLAG_CODES].sort());
    for (const code of FLAG_CODES) {
      expect(FLAGS[code].colour('x')).toMatch(/<(rect|path|circle)/);
      expect(FLAGS[code].mono('x')).toMatch(/<(rect|path|circle)/);
    }
  });
});

describe('generated graphics', () => {
  const sources = graphicsSources(brand);

  it('draws the source flag behind the target flag', () => {
    for (const file of ['icon.svg', 'icon-foreground.svg', 'icon-monochrome.svg', 'feature-graphic.html'] as const) {
      const text = sources[file];
      expect(text).toContain(`data-flag="${brand.source.flag}"`);
      expect(text).toContain(`data-flag="${brand.target.flag}"`);
      expect(text.indexOf('id="source-flag"')).toBeLessThan(text.indexOf('id="target-flag"'));
    }
  });

  it('keeps the whole mark inside the adaptive icon safe zone', () => {
    for (const { x, y, r } of markExtremes()) {
      const reach = (Math.hypot(x - MARK_CENTRE, y - MARK_CENTRE) + r) * FOREGROUND_SCALE;
      expect(reach).toBeLessThanOrEqual(SAFE_RADIUS);
    }
  });

  it('puts the feature graphic text in its language', () => {
    const html = sources['feature-graphic.html'];
    expect(html).toContain(`<html lang="${brand.htmlLang}">`);
    expect(html).toContain(`>${brand.tagline}<`);
    for (const fact of brand.facts) expect(html).toContain(`<span>${fact}</span>`);
  });

  it.each(Object.keys(sources))('store/graphics/%s is up to date (npm run store:graphics)', (file) => {
    const committed = readText(join(root, 'store', 'graphics', file));
    expect(committed).toBe(sources[file as keyof typeof sources]);
  });
});

describe('store/listing.md', () => {
  it('names the app "Freelingo: …" within 30 characters', () => {
    const text = readText(join(root, 'store', 'listing.md'));
    const names = [...text.matchAll(/### (?:Uygulama adı|App name|Nombre de la app)\n```\n([^\n]*)\n```/g)].map((m) => m[1] ?? '');
    for (const name of names) {
      expect(name).toMatch(/^Freelingo: \S/);
      expect([...name].length).toBeLessThanOrEqual(30);
    }
  });
});
