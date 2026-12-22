# Freelingo – Google Play store listing

Texts for the next upload (content of 2026-12-22, not in Play Console yet),
describing only what is in the app today; update "Şu an uygulamada" / "In the app today" with every content
release. Screenshot captions come with the phone screenshots (Phase 9).

Copy each block into **Play Console → Grow users → Store presence → Main
store listing**. Turkish (tr-TR) is the default language; add English
(en-US) under "Manage translations". Limits: app name 30, short description
80, full description 4,000 characters (checked with
`npx tsx store/check-listing.ts`).

Rules kept: no other apps' names, no "best/#1" claims, no promises about
content that is not in the app yet, and no price or promotion words
(free/ücretsiz, sale, discount) in the app name, icon or graphics (Play
metadata policy; the app name is checked by `store/check-listing.ts`). The
descriptions may say that the app is free.

---

## Release notes 1.1.0 (Play Console, limit 500 characters)

```
<tr-TR>
• 8 yeni ünite: Hangul alfabesinin tamamı artık uygulamada (26 yeni ders).
• 80'den fazla yeni kelime ve Hangul bölüm tekrarı.
• Tekrarlarda Korece yazman istenmiyor; doğru kelimeyi seçiyorsun.
• İlerlemen korunur.
</tr-TR>
```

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
Freelingo, Türkçe konuşanlar için hazırlanmış ücretsiz bir Korece öğrenme uygulamasıdır. Önce Hangul alfabesini tanı, sonra kısa derslerle ilk kelime ve cümlelerini öğren: dinle, eşleştir, cümle kur ve yaz.

TAMAMEN ÜCRETSİZ
• Reklam yok, abonelik yok, satın alma yok.
• Hesap açmana gerek yok.
• Can veya enerji sınırı yok: istediğin kadar ders yap.

VERİLERİN SENDE KALIR
• İlerlemen yalnızca telefonunda saklanır.
• Kişisel veri toplanmaz, takip yapılmaz.
• İnternetsiz de çalışır.

NASIL ÖĞRENİRSİN?
• Anlamını seç: Korece kelimelerin Türkçesini bul.
• Eşleştir: kelime çiftlerini birleştir.
• Cümle kur: kelime kartlarıyla cümleyi oluştur.
• Dinle: duyduğunu kartlarla kur; istersen yavaş dinle.
• Yazarak cevap ver.

AKILLI TEKRAR
• Unutmaya başladığın kelimeler tam zamanında karşına çıkar.
• Yanlış yaptığın alıştırmalar dersin sonunda tekrar gelir.

TÜRKÇE KONUŞANLAR İÇİN
• Tüm açıklamalar Türkçe.
• Her ünitede Türkçeyle karşılaştıran kısa bir rehber var.

MOTİVASYON
• Günlük hedef, seri günleri ve XP.
• İstersen günlük hatırlatma (yerel bildirim).

ŞU AN UYGULAMADA
• 10 ünite, 32 ders: Hangul alfabesinin tamamı, 100 ilk kelime ve selamlaşma.
• Yeni üniteler güncellemelerle eklenir; bitirdiğin dersler güncellemelerde korunur.

Korece sesler telefonunun metin okuma (TTS) motoruyla çalınır; telefonunda Korece ses yüklü olmalıdır.

Freelingo 13 yaş ve üzeri kullanıcılar için hazırlanmıştır.

Gizlilik politikası: https://eneskaraoglu.github.io/freelingo-tr-ko/privacy/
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
Freelingo is a free app for Turkish speakers who want to learn Korean. Start with the Hangul alphabet, then learn your first words and sentences in short lessons: listen, match, build sentences and type.

COMPLETELY FREE
• No ads, no subscription, no purchases.
• No account needed.
• No hearts or energy limits: do as many lessons as you like.

YOUR DATA STAYS WITH YOU
• Your progress is stored only on your phone.
• No personal data is collected, no tracking.
• Works offline.

HOW YOU LEARN
• Choose the meaning: find the Turkish for each Korean word.
• Match: join the word pairs.
• Build sentences from word tiles.
• Listen: build what you hear from tiles; slow playback if you like.
• Type your answer.

SMART REVIEW
• Words you start to forget come back at the right time.
• Exercises you got wrong come back at the end of the lesson.

MADE FOR TURKISH SPEAKERS
• All explanations are in Turkish.
• Every unit has a short guide that compares Korean with Turkish.

MOTIVATION
• Daily goal, streak and XP.
• Optional daily reminder (local notification).

IN THE APP TODAY
• 10 units, 32 lessons: the whole Hangul alphabet, 100 first words and greetings.
• New units arrive with updates; the lessons you finished are kept.

Korean is spoken by your phone's text-to-speech engine; a Korean voice must be installed on your phone.

Freelingo is intended for users aged 13 and over.

Privacy policy: https://eneskaraoglu.github.io/freelingo-tr-ko/privacy/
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
