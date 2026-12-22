# Curriculum: Korean for Turkish speakers, Hangul → A1 (`tr -> ko`)

The course map behind `content/tr-ko/` (it replaces SPEC §4.2 for this pair).
Decided by the owner on 2026-12-22: the Hangul module and all of A1 in one
plan, a broad A1 grammar scope, Hangul units first, A1 units after PROGRESS.md
Phase 4. All text is original; no external dataset is used
(`docs/CONTENT_SOURCES.md`). The rules of the National Institute of Korean
Language (표준 발음법, 로마자 표기법, 한글 맞춤법) are used as references only.

**Not reviewed yet.** The Korean in this document, like the units, has not been
checked by a native speaker (§7).

## 1. Principles

- **Hangul first, always as syllables.** A letter is taught inside a syllable
  (가, 나), never as a bare jamo, so that TTS can read it. First words use only
  letters taught so far.
- **해요체 is the course's speech level.** 합니다체 appears only in set phrases
  (감사합니다, 처음 뵙겠습니다); no 반말 in A1.
- **Grammar in small steps, always in sentences.** Every A1 unit has one main
  grammar point: met in a fixed phrase, explained in the guidebook, then
  practised in contrasts (`fillBlank`).
- **Verbs are taught in the 해요 form** (가요, 먹어요) with the dictionary form
  in `lex.dict`. Irregular verbs come first as whole phrases (더워요, 들어요);
  their rules belong to A2.
- **Recognition before production** inside each lesson (SPEC §6.7).
- **Only taught words.** A sentence uses items introduced in the same or an
  earlier lesson, plus names. An item is introduced in exactly one lesson of the
  course (validator rule 5).
- **Turkish explanations compare with Turkish**: where Turkish works the same
  way the guidebook says so; where it differs it shows both.
- **Lesson sizes** (SPEC §4.1): 10–15 exercises, 6–10 new items in learn lessons,
  none in reviews. A1 units have 4 learn lessons and a unit review. Hangul units
  are shorter: 2–3 learn lessons and a unit review, as in the released u01.

## 2. Turkish speakers: what is hard, what helps

| Area | Typical error | Why | Where drilled |
|---|---|---|---|
| ㅓ / ㅗ | both read as *o* | Turkish has no open, unrounded ㅓ | u01, every Hangul review |
| ㅡ / ㅜ | 으 read as *u* because of the spelling *eu* | the romanization misleads; ㅡ is close to Turkish *ı* | u01, u03 |
| Plain / aspirated / tense (ㄱ ㅋ ㄲ) | two or all three merged | Turkish has two series; its word-initial *p t k ç* are closer to ㅍ ㅌ ㅋ ㅊ | u06, u07 |
| ㄹ | always *r* or always *l* | one letter, *r* between vowels and *l* at the end | u03, u09 |
| Batchim | a vowel added after it, or a released final sound | Korean final stops are not released; 7 sounds for many spellings | u09, u10 |
| 은/는 vs 이/가 | one used for both | Turkish marks neither topic nor subject with a suffix | u11, u13 |
| 에 vs 에서 | 에 for every *-de* | *-de* covers both being somewhere and doing something there | u13, u16 |
| -아요 / -어요 | the wrong ending | the rule is vowel harmony, but with its own groups (ㅏ ㅗ → 아요) | u15, u22 |
| Two number systems | 일 살, 하나 분 | Turkish has one | u14, u17, u18 |
| Counters | 책 셋 for "üç kitap" | *tane* is optional in Turkish | u17 |
| 안 vs 못 | 안 for "yapamıyorum" | Turkish uses suffixes (*-me*, *-eme*) | u20 |

What the course builds on, because Turkish already works that way: the verb
comes last, suffixes follow the noun, no articles and no gender, *var / yok*
≈ 있어요 / 없어요, three demonstratives (*bu, şu, o* ≈ 이, 그, 저; 그 is for
what is near the listener or already mentioned, so it is not always *şu*),
the object suffix *-i* ≈ 을/를, vowel harmony, and *ı* ≈ ㅡ.

## 3. Sections and units

Unit files keep their number; the path order comes from `course.json` and
`order`. u02 was released before the Hangul module was complete, so the path is
u01, u03–u10, u02, u11–u25. A learner who already finished u02 is not blocked by
the new Hangul units (SPEC §4.3).

### Section 1 – Hangul (Pre-A1), `tr-ko.s1`

| | Unit | Title | Can-do (Turkish, in the unit file) | Letters | First words |
|---|---|---|---|---|---|
| H1 | u01 (released) | Hangul: Ünlüler | Korece ünlüleri tanıyıp okuyabilir, onlarla yazılmış ilk kelimeleri anlayabilirim. | ㅏ ㅓ ㅗ ㅜ ㅡ ㅣ ㅑ ㅕ ㅛ ㅠ | 아이, 오이, 우유, 여우 |
| H2 | u03 | Hangul: Ünsüzler 1 | İlk ünsüzlerle kurulan heceleri okuyabilirim. | ㄱ ㄴ ㄷ ㄹ ㅁ | 나무, 나라, 고기, 다리, 머리, 누나, 어머니, 구두, 아기 |
| H3 | u04 | Hangul: Ünsüzler 2 | Bütün yalın ünsüzleri okuyabilirim. | ㅂ ㅅ ㅈ ㅎ (ㅇ again) | 바다, 버스, 사자, 모자, 바지, 지도, 하나, 아버지, 주스, 도시 |
| H4 | u05 | Hangul: ㅐ ve ㅔ | ㅐ ve ㅔ ile yazılan kelimeleri okuyabilirim. | ㅐ ㅔ ㅒ ㅖ | 개, 새, 배, 노래, 메뉴, 가게, 시계, 얘기 |
| H5 | u06 | Hangul: Soluklu ünsüzler | Soluklu ünsüzleri yalın olanlardan ayırabilirim. | ㅋ ㅌ ㅍ ㅊ | 코, 커피, 토마토, 포도, 치마, 차, 기차, 카드, 피자 |
| H6 | u07 | Hangul: Sert ünsüzler | Sert ünsüzleri tanıyıp okuyabilirim. | ㄲ ㄸ ㅃ ㅆ ㅉ | 아빠, 오빠, 토끼, 꼬리, 아저씨, 찌개, 또, 싸요, 짜요 |
| H7 | u08 | Hangul: Bileşik ünlüler | İki ünlüden oluşan ünlüleri okuyabilirim. | ㅘ ㅝ ㅟ ㅢ ㅚ ㅙ ㅞ | 사과, 과자, 뭐, 귀, 의사, 의자, 회사, 돼지, 왜, 가위, 웨이터 |
| H8 | u09 | Hangul: Son ünsüz 1 | Ünsüzle biten heceleri okuyabilirim. | final ㄴ ㅁ ㅇ ㄹ | 산, 눈, 문, 밤, 봄, 엄마, 강, 방, 빵, 물, 말, 서울, 한글 |
| H9 | u10 | Hangul: Son ünsüz 2 ve ulama | Korece bir kelimeyi yazıldığı biçimden doğru sesle okuyabilirim. | final ㄱ ㄷ ㅂ, the 7 final sounds, liaison (연음) | 책, 밖, 부엌, 옷, 낮, 꽃, 밥, 집, 앞, 한국어, 음악, 있어요 |

New in u03–u10: 36 letter items and 81 words, about 15 per unit. Section 1 ends
with a **section review** (last lesson of u10). It cannot be added earlier:
validator rule 11 wants it in the section's last unit.

### Section 2 – Temel 1 (A1), `tr-ko.s2`

"Main words" are the new words of the unit, not all of them (target: about 32
items per unit). Words from earlier units are used but not listed again.

| Unit | Title | Can-do | Grammar | Main words |
|---|---|---|---|---|
| u02 (released) | Merhaba! | Selamlaşıp vedalaşabilir, teşekkür edip özür dileyebilir, kendimi kısaca tanıtabilirim. | 저는 N이에요/예요 | 안녕하세요, 네, 아니요, 감사합니다, 저, 이름, 학생, 선생님, 한국, 사람 |
| u11 | Tanışalım | Adını, ülkesini ve mesleğini sorup kendiminkini söyleyebilirim. | 은/는, 이름이 뭐예요?, N이/가 아니에요, 씨 | 친구, 회사원, 대학생, 요리사, 가수, 배우, 직업, 어느, 미국, 일본, 중국, 독일, 영국, 영어, 외국인, 처음 뵙겠습니다 |
| u12 | Bu ne? | Eşyaları gösterip adını ve kimin olduğunu söyleyebilirim. | 이/그/저 + N, 이거 뭐예요?, 누구, 제 N | 이거, 그거, 저거, 누구, 제, 가방, 휴대폰, 공책, 연필, 볼펜, 안경, 우산, 열쇠, 지갑, 컴퓨터, 책상, 사진 |
| u13 | Var mı, nerede? | Bir şeyin olup olmadığını ve nerede olduğunu söyleyebilirim. | 있어요/없어요, 이/가, place 에, position nouns | 없어요, 어디, 여기, 거기, 저기, 위, 아래, 뒤, 옆, 안, 화장실, 침대, 냉장고, 텔레비전, 고양이, 창문, 교실, 근처 |
| u14 | Sayılar 1 | Fiyat, telefon numarası ve tarih söyleyebilirim. | Sino-Korean numbers, 원, 번, 월/일, 얼마예요? | 일 … 십, 백, 천, 만, 공, 원, 번, 월, 년, 층, 얼마, 며칠, 전화번호, 생일, 오늘 |
| u15 | Ne yapıyorsun? | Günlük işlerimi şimdiki zamanda anlatabilirim. | choosing -아요/-어요/해요, 을/를 | 먹어요, 마셔요, 봐요, 읽어요, 들어요, 자요, 사요, 만나요, 배워요, 공부해요, 일해요, 요리해요, 운동해요, 전화해요, 숙제, 영화, 신문, 지금 |
| u16 | Nereye, nerede? | Nereye gittiğimi ve bir işi nerede yaptığımı söyleyebilirim. | 에 가요/와요, 에서, 에 vs 에서 | 가요, 와요, 살아요, 다녀요, 기다려요, 학교, 도서관, 식당, 카페, 은행, 병원, 시장, 공원, 약국, 우체국, 역, 지하철, 택시 |
| u17 | Sayılar 2 ve sayaçlar | Eşyaları ve kişileri sayabilir, yaşımı söyleyebilir, kaç tane istediğimi belirtebilirim. | native numbers, 한/두/세/네/스무 + counter, 몇, 주세요 | 둘 … 열, 스물, 서른, 개 (counter), 명, 병, 잔, 권, 마리, 살, 몇, 나이, 모두, 주세요 |

Section 2 ends with a section review (last lesson of u17).

### Section 3 – Temel 2 (A1), `tr-ko.s3` (new)

| Unit | Title | Can-do | Grammar | Main words |
|---|---|---|---|---|
| u18 | Saat ve günler | Saati ve günü söyleyip programımı anlatabilirim. | native number + 시, Sino-Korean + 분, time 에, 부터/까지, 언제 | 시, 분, 반, 오전, 오후, 아침, 점심, 저녁, 월요일 … 일요일, 주말, 내일, 매일, 언제, 시작해요, 끝나요, 일어나요 |
| u19 | Yemek ve sipariş | Yemek sipariş edebilir, ne istediğimi ve neyi sevdiğimi söyleyebilirim. | N 주세요, 하고, -고 싶어요, 좋아해요 | 김밥, 비빔밥, 라면, 불고기, 김치, 생선, 과일, 채소, 녹차, 하고, 좋아해요, 싫어해요, 맛있어요, 맛없어요, 매워요, 배고파요, 여기요 |
| u20 | Yapmıyorum, yapamıyorum | Ne yapmadığımı, neyi yapamadığımı ve bir şeyin nasıl olduğunu söyleyebilirim. | 안, 못, 공부 안 해요 / 공부 못 해요, adjectives in -아요/-어요 | 못, 잘, 아주, 조금, 수영해요, 운전해요, 커요, 작아요, 많아요, 좋아요, 나빠요, 재미있어요, 재미없어요, 쉬워요, 어려워요, 바빠요, 피곤해요, 예뻐요 |
| u21 | Ailem | Ailemi tanıtabilir, kaç kişi olduğumuzu söyleyebilirim. | 도, 우리 N, 몇 명, 계세요 as a set form | 가족, 부모님, 할머니, 할아버지, 형, 언니, 동생, 남동생, 여동생, 아들, 딸, 남편, 아내, 우리, 혼자, 계세요 |
| u22 | Dün ne yaptın? | Dün ve geçen hafta ne yaptığımı anlatabilirim. | -았어요/-었어요/했어요 | 어제, 그저께, 지난주, 지난달, 작년, 여행, 선물, 파티, 받아요, 놀아요, 쉬어요, 산책해요, 청소해요, 정말 |
| u23 | Alışveriş | Fiyat sorup alışveriş yapabilir, kibarca bir şey rica edebilirim. | -(으)세요, 좀, prices with 만 and 천 | 신발, 셔츠, 색, 빨간색, 파란색, 노란색, 검은색, 하얀색, 비싸요, 입어요, 신어요, 보여 주세요, 다른, 더, 사이즈, 현금, 봉투, 영수증 |
| u24 | Hava ve mevsimler | Havayı ve mevsimleri anlatabilir, basit bir neden söyleyebilirim. | 더워요/추워요 as set forms, 비가 와요, 그래서, 하지만 | 날씨, 비, 바람, 하늘, 계절, 여름, 가을, 겨울, 더워요, 추워요, 따뜻해요, 시원해요, 맑아요, 흐려요, 그래서, 하지만, 감기 |
| u25 | Planlarım | Gelecek planlarımı anlatabilirim. | -(으)ㄹ 거예요, -고, 그리고 | 다음 주, 다음 달, 내년, 방학, 휴가, 계획, 약속, 같이, 그리고, 아마, 나중에, 비행기, 공항, 호텔, 표, 여권, 출발해요, 도착해요 |

Section 3 ends with a section review (last lesson of u25).

About 480 new items in u11–u25; with the Hangul module and the released units
the course reaches about 625 items.

### Homographs

Korean has many short words with several meanings. Each meaning the course
teaches is its own item with its own ID, and one exercise never uses two items
with the same Korean text.

| Text | Meanings in the course |
|---|---|
| 차 | letter ㅊ and *çay / araba* (u06) |
| 왜 | letter ㅙ and *neden* (u08) |
| 위 | letter ㅟ (u08), *üst* (u13) |
| 사 | letter ㅅ (u04), 4 (u14) |
| 이 | letter ㅣ (u01), *bu* (u12), 2 (u14) |
| 오 | letter ㅗ (u01), 5 (u14) |
| 저 | *ben* (u02), *o, şuradaki* (u12) |
| 일 | 1, day of the month (u14); 일해요 *çalışıyor* (u15) |
| 개 | *köpek* (u05), counter *tane* (u17) |
| 안 | final ㄴ (u09), *iç* (u13), *-me* negation (u20) |
| 분 | *dakika* (u18); as the honorific counter for people only in guidebooks |
| 배, 차, 눈, 밤, 말, 다리 | one item each; the second meaning (배 *gemi / armut / karın*, 차 *çay / araba*, 눈 *kar / göz*, 밤 *gece / kestane*, 말 *söz / at*, 다리 *bacak / köprü*) goes into `translations` or the note |

## 4. CEFR and TOPIK

An **approximate mapping made for this course**, not an official equivalence;
the app never claims a certified level (SPEC §4.4).

| Section | CEFR tag | TOPIK (approximate) |
|---|---|---|
| 1 Hangul | Pre-A1 | below TOPIK I |
| 2 Temel 1 | A1 | TOPIK I, level 1 (first half) |
| 3 Temel 2 | A1 | TOPIK I, level 1 (second half) |

TOPIK level 1 is usually described with a vocabulary of about 800 words
(UNVERIFIED: check the official level description before quoting it in the app or
the store). With about 625 items the course covers most of the level's topics and
grammar, not all of its words. The `topik` field on sections arrives with
PROGRESS.md Phase 4.

## 5. Reference sheets (Kaynaklar, PROGRESS.md Phase 8)

| Sheet | Contents | Drill | Related units |
|---|---|---|---|
| Hangul tablosu | letters, sound, Turkish comparison, final sounds | meaning | u01, u03–u10 |
| Parçacıklar | 은/는, 이/가, 을/를, 에, 에서, 도, 하고, 부터/까지 with their Turkish mapping and batchim forms | blank | u11, u13, u15, u16, u18, u19, u21 |
| Sayılar ve sayaçlar | both number systems, which counter takes which | meaning, blank | u14, u17, u18 |
| -아요 / -어요 tablosu | present and past of the course's verbs | blank | u15, u20, u22 |
| Soru kelimeleri | 뭐, 누구, 어디, 언제, 왜, 몇, 얼마, 어느 | meaning | u08, u11–u14, u17, u18 |
| Yer adları | 위, 아래, 앞, 뒤, 옆, 안 | meaning | u13 |

## 6. Writing Hangul units before Phase 4

u03–u10 are written with what the app has today (example:
`content/tr-ko/units/u01.json`):

- **Exercise types:** `selectMeaning`, `matchPairs`, `listenTap`, `wordBank`, and
  `typeAnswer` only with `direction: "toSource"`. Nothing that needs a Korean
  keyboard.
- **Letter items** follow u01: `pos: "letter"`, the Revised Romanization as the
  translation, a Turkish note about the sound. IDs: `item.c_*` for consonants
  (`item.c_g` = 가 "ga"), `item.v_*` for vowels (`item.v_ae` = 애 "ae"),
  `item.b_*` for final consonants (`item.b_n` = 안 "an").
- **Word items** are named after their romanization (`item.namu`).
- **No items from u02** in `itemIds`, choices or tiles: 네, 저, 사람, 학생, 한국 and
  the others come later on the path (validator rule 5). Guidebooks may mention
  them as examples.
- **Listening:** never ask ㅐ/ㅔ or ㅙ/ㅚ/ㅞ by ear. Do not ask plain / aspirated /
  tense minimal pairs (사요 / 싸요) by ear before the TTS audit (Phase 5).
  `listenTap` uses whole words, not single letters.
- **Romanization is not pronunciation:** where they differ the note gives the
  Hangul pronunciation (시계 [시게], 한국어 [한구거], 음악 [으막], 있어요 [이써요]).
- `rom`, `pron` and `tts` are added to these units when Phase 4 creates the
  fields.
- **Before the commit:** `npm run content:index`, `npm run check` with 0
  validation errors and 0 warnings, `npm run review:export -- uNN`, and a line in
  `content/tr-ko/DRAFT.md`.

A release (`npm run content:release`) freezes lesson IDs, item IDs and the Korean
text of every item, also for closed testing. Read a unit's Korean spelling once
more before it goes into any release: a mistake can then only be fixed with a new
item.

## 7. Review

No native Korean reviewer has been found yet (PROGRESS.md decision 5). Until a
unit is reviewed with `docs/content-review-checklist.md`:

- it is a draft and is listed in `content/tr-ko/DRAFT.md`;
- it may be part of internal and closed testing releases;
- it must **not** be part of a production release.
