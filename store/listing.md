# Freelingo – Google Play store listing

Draft. The full descriptions and screenshot captions are written in Phase 9
(PROGRESS.md "Store listing texts"); the `tr -> en` app's texts are not
reused. Copy each block into **Play Console → Grow users → Store presence →
Main store listing**. Turkish (tr-TR) is the default language; add English
(en-US) under "Manage translations". Limits: app name 30, short description
80, full description 4,000 characters (checked with
`npx tsx store/check-listing.ts`).

Rules kept: no other apps' names, no "best/#1" claims, no promises about
content that is not in the app yet, and no price or promotion words
(free/ücretsiz, sale, discount) in the app name, icon or graphics (Play
metadata policy; the app name is checked by `store/check-listing.ts`). The
descriptions may say that the app is free.

---

## Türkçe (tr-TR) – default

### Uygulama adı
```
Freelingo: Korece Öğren
```

### Kısa açıklama
```
Kısa derslerle Korece öğren. Ücretsiz, reklamsız, hesap gerektirmez.
```

### Tam açıklama
```
TODO (Phase 9)
```

### Ekran görüntüsü açıklamaları (sıra ile)
TODO (Phase 9, with the new phone screenshots)

---

## English (en-US)

### App name
```
Freelingo: Learn Korean
```

### Short description
```
Learn Korean in short lessons. Free, no ads, no account needed.
```

### Full description
```
TODO (Phase 9)
```

### Screenshot captions (in order)
TODO (Phase 9, with the new phone screenshots)

---

## Other fields

| Field | Value |
|---|---|
| App category | Education |
| Tags | Education, Language learning |
| Contact email | open (PROGRESS.md, decision 11) |
| Website | https://eneskaraoglu.github.io |
| Privacy policy | https://eneskaraoglu.github.io/freelingo-tr-ko/privacy/ |

## Graphics checklist

| Asset | Size | Status |
|---|---|---|
| Phone screenshots | 1080×2160 PNG, 8 files | To do (Phase 9) |
| App icon | 512×512 PNG, 32-bit with alpha, max 1 MB | Ready: `store/icon-512.png` |
| Feature graphic | 1024×500 JPEG or 24-bit PNG, no alpha | Ready: `store/feature-graphic.png` (24-bit) |

Icon and feature graphic are original and shared by every Freelingo app
(blue `#1A6FD8`, white speech bubble with an "F", amber spark); this app's
part is the Turkish flag behind the South Korean flag and the feature
graphic's text, set in `store/brand.json`. After a change run
`npm run store:graphics` (needs Chrome and ffmpeg), which writes the sources
in `store/graphics/` and the app's icons, adaptive icon layers, splash image
and favicon in `assets/`.

Take the screenshots with `store/flows/screenshots.yaml` (see the comment at
its top) once the course and screens are final.
