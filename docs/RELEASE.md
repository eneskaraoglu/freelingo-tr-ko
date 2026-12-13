# Releasing Freelingo on Google Play

Owner account: personal Google Play developer account. Rules and sources:
`phase8-curriculum-research.md` §6. Tasks: PROGRESS.md Phase 9.

## 0. Facts

| | |
|---|---|
| App name | Freelingo (store title: "Freelingo: İngilizce Öğren" / "Freelingo: Learn English", see §6) |
| Package (application ID) | `com.freelingo.app` – permanent after the first upload |
| Version | 1.0.7 (versionCode 8) is the latest upload, 2026-11-14; versionCode is raised for every upload |
| Default language | Turkish (tr-TR); English (en-US) listing too |
| Category | Education |
| Price | Free; no ads; no in-app purchases |
| Target audience | 13 and older |
| Data | Stays on the phone (SQLite). No account, no analytics, no network |

## 1. Before the Play Console (developer side)

Done in PROGRESS.md Phase 9: package rename, icon, progress-safety tests,
privacy policy page, signed AAB (`docs/BUILD.md`), release build tested on a
phone, store texts and graphics in `store/`.

## 2. Play Console steps (owner)

1. **Create app:** App name "Freelingo", default language Turkish, App,
   Free. Accept the declarations.
2. **Set up your app → App content** – answers below (§3).
3. **Store presence → Main store listing:** paste the texts from
   `store/listing.md` (Turkish default, English translation); upload the
   8 phone screenshots from `store/screenshots/phone/`, the icon and the
   feature graphic.
4. **Testing → Internal testing:** create a release, upload
   the newest `release/freelingo-<version>-<versionCode>.aab`, add yourself as tester, install from the opt-in
   link and check it works.
5. **Testing → Closed testing:** create a track, add **at least 12 testers**
   (an email list or a Google Group), upload the same AAB, send for review.
   Testers must stay opted in for **14 days in a row**; aim for 15–20
   testers as a buffer (UNVERIFIED community advice).
6. **Dashboard → Apply for production** after 14 days; answer the questions
   about the test; Google reviews in about 7 days.
7. **Production → Create release** with the AAB; roll out.

Note: device verification for new personal accounts needs an Android 10+
phone (the LG V30 runs Android 9).

## 3. App content answers

| Declaration | Answer |
|---|---|
| Privacy policy | URL of the GitHub Pages page (Phase 9 task) |
| Ads | No, the app does not contain ads |
| App access | All functionality is available without special access |
| Content rating (IARC) | Category: Education / reference. No violence, sexuality, language, controlled substances, gambling, user interaction, sharing of location or personal info, no purchases. Expected result: rated for all ages (PEGI 3 / Everyone) |
| Target audience | 13–15, 16–17, 18+ (not under 13). App is not designed for children; listing art is not childlike |
| News app | No |
| Health / COVID-19 | No |
| Data safety | **No data collected, no data shared.** Data is processed only on the device. Notifications are local. Encryption in transit: not applicable (no data sent). Users can delete data: yes, Settings → "İlerlemeyi sıfırla" or uninstalling |
| Government app | No |
| Financial features | None |

## 4. Tester guide (Turkish, for the closed test)

> **Freelingo kapalı testine hoş geldin!**
> 1. Sana gönderilen bağlantıyı Android telefonunda aç ve "Test kullanıcısı
>    ol" düğmesine bas.
> 2. Google Play'den Freelingo'yu yükle.
> 3. **14 gün boyunca testten ayrılma** (uygulamayı silsen bile test
>    listesinde kal). Mümkünse her gün kısa bir ders yap.
> 4. Bir hata görürsen ekran görüntüsüyle bize yaz.
>
> Uygulama ücretsizdir, reklam yoktur ve verilerin yalnızca telefonunda
> kalır.

## 5. Every later update

- Raise `versionCode` (and `version` for visible changes).
- After building the AAB you upload, record its content:
  `npm run content:release -- <version> <versionCode>` (writes
  `content/en-tr/released.json` incl. the database schema version; commit
  it with the release). If the schema version is new, add
  `src/data/__tests__/releases/<version>.sql` with sample learner data in
  that schema (copy the previous one); `releaseUpgrade.test.ts` upgrades
  every release's data to the current schema and fails if anything is lost.
- Saved progress for lessons or words the app no longer has (e.g. from an
  old backup) is ignored (`knownMemories`, `knownLessonProgress`).
- Never remove or rename a released lesson or item ID, and never change a
  released word's English text (add a new item instead). `npm run check`
  fails if you do (`src/core/content/released.ts`). Exercise IDs may change.
- New database changes only as new migrations.
- Test the update installed over the previous build on a phone with
  progress before uploading.

## 6. Review history

| Date | What | Result |
|---|---|---|
| 2026-11-14 | Store listing review | **Rejected – Metadata policy.** The tr-TR title "Freelingo: Ücretsiz İngilizce" indicates price |
| 2026-11-14 | Fix | Titles changed to "Freelingo: İngilizce Öğren" (tr-TR) and "Freelingo: Learn English" (en-US); feature graphic tagline no longer says "Ücretsiz"; 1.0.7 (versionCode 8) uploaded by the owner to Closed testing – Alpha |
| 2026-11-14 | Resubmitted | New tr-TR app name and feature graphic saved in the default store listing ("Don't label assets" chosen in the AI asset declaration) and sent for review. This restarted the review that was already running for 1.0.6 on Production and Open testing and 1.0.7 on Closed testing – Alpha. Result: pending |
| 2026-12-13 | Published | The owner reports the app is live on Google Play (Production) |

The Play Console listing has only Turkish (tr-TR) so far; the en-US texts in
`store/listing.md` are not added there yet.

Rules learned (kept in `store/listing.md`, the app name is checked by
`npx tsx store/check-listing.ts`):

- No price or promotion words (free / ücretsiz / bedava, sale, discount) in
  the **title, icon, developer name or graphics**. The short and full
  descriptions may say that the app is free.
- The brand name "Freelingo" was not named in the rejection. If a later
  review objects to it, the name becomes an owner decision.

Resubmitting after a rejection:

1. Fix the texts in `store/listing.md` and the graphics in `store/graphics/`
   (`npx tsx store/render-graphics.ts`), then paste / upload them in
   **Store presence → Main store listing** – the default language and every
   translation under "Manage translations".
2. If the notice asks for a new release, build one with a higher
   `versionCode` (§5, `docs/BUILD.md`) and upload it to the same track.
3. **Publishing overview → Send changes for review.** Listing changes are
   not live until that review passes.
