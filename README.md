# تعليم مصر — اليونسكو | Egypt education — UNESCO (UIS via HDX)

![لقطة من البرنامج / Screenshot](shots/overview-ar.png)

**أسئلة يجيبها:** هل تحسّن إتمام المرحلة الابتدائية؟ وأين تبقى الفجوة بين المحافظات؟
**Questions it answers:** Did primary completion improve, and where does the governorate gap remain?

### تطبيق تحليل ومحاكاة من بيانات معهد اليونسكو للإحصاء — ملف HTML واحد يعمل بدون إنترنت

---

## بالعربي

### إيه ده؟
تطبيق واحد، ملف HTML واحد، بيفتح بالدبل كليك من غير إنترنت ومن غير تثبيت. جواه لقطة بيانات من **مؤشرات تعليم مصر** التي ينشرها **معهد اليونسكو للإحصاء (UIS)** على منصة **HDX**: **21 مؤشراً تعليمياً** لمصر من 1971 لآخر سنة منشورة، مع **تسع دول للمقارنة** (السعودية، المغرب، الأردن، تركيا، جنوب أفريقيا، ثم الجيران: ليبيا، السودان، فلسطين، إسرائيل).

**الملف:** `Egypt-UNESCO-Education.html` (حوالي 300 كيلوبايت، البيانات مخزّنة جواه).

### الشاشات
| الشاشة | فيها إيه |
|---|---|
| نظرة عامة | آخر رقم لمصر في 8 مؤشرات رئيسية، جمل محسوبة من الأرقام، رسم العمر المدرسي المتوقع، وجدول تغطية البيانات |
| السلاسل الزمنية | مؤشر تختاره، دول تختارها، سنة بسنة، رسم + جدول + قائمة السنوات الناقصة |
| مقارنة الدول | نفس المؤشر في الدول المتاحة، كل دولة بآخر سنة عندها، أعمدة أفقية + جدول بالفروق |
| محاكاة | آخر رقم مقاس + معدل تختاره = إسقاط بمعادلة ظاهرة، مع حساب عكسي للهدف |
| التحليلات | **112 تحليلاً مرقّماً** في 9 أقسام، كل واحد بأرقامه ومعادلته وافتراضه وخلاصة مستخرجة من الأرقام |
| المصادر والمنهج | المصدر، الترخيص، ملفات HDX لكل دولة، كل مؤشر بتغطيته، الحدود، وتنزيل كل البيانات CSV |

### اللي اتطلب وموجود
- **ملف واحد يفتح بالدبل كليك ويعمل أوفلاين** — البيانات مخزّنة جوه الملف، مفيش أي طلب شبكة وقت التشغيل، والرسوم كلها SVG بخط اليد بلا أي مكتبة خارجية.
- **عربي وإنجليزي** بزر تبديل، **مع لغة افتراضية قابلة للتحديد**، واتجاه RTL كامل.
- **شرح مبسط** (مطوي، يفتح بكليك) على **كل شاشة وكل رسم وكل جدول وكل مؤشر وكل تحليل**: بيقيس إيه، مثال من الحياة، من أين تأتي الأرقام، وليه يهم. الإنجليزي مكتوب كامل.
- **مصر أولاً** في كل شاشة، بعدها الدول الخمس المسمّاة، بعدها الجيران.
- **كل رقم بيسمّي مؤشره وسنته**، وتحت كل رقم كود المؤشر والسنة.
- **السنوات الناقصة فراغ مش صفر**: الخط بيقف عند السنة الناقصة ويكمل بعدها، والجدول بيسمّي السنوات الناقصة.
- **الإسقاطات مكتوب عليها «إسقاط»** والمعادلة ظاهرة، والخط المتقطع منفصل عن المتصل، ومفيش رقم إسقاط منسوب لليونسكو.
- **ترخيص المصدر مكتوب جوه التطبيق** مع ملاحظة الاستخدام التجاري، وملفات HDX المستخدمة بتاريخ كل واحد.
- **تصدير CSV** من كل شاشة.

### التحليلات (112) — 9 أقسام
1. **الوصول والالتحاق (1–20):** مسار وأفضل/أسوأ سنة وترتيب لكل مؤشر التحاق (ابتدائي إجمالي وصافي، إعدادي، ثانوي، ما قبل ابتدائي، عالي)، + الفجوة بين الإجمالي والصافي، + نمو التعليم العالي بالمضاعف.
2. **الإتمام والاستمرار (21–34):** مسار وأفضل/أسوأ سنة وترتيب لمعدلات الإتمام الثلاثة والعمر المدرسي، + قمع الإتمام (ابتدائي←إعدادي←ثانوي)، + العمر المدرسي مقابل 12 سنة.
3. **خارج المدرسة (35–42):** مسار وأفضل/أسوأ سنة وترتيب للنسبة والعدد، + النسبة نزلت والعدد؟، + زمن تنصيف نسبة خارج المدرسة.
4. **محو الأمية والنوع (43–56):** مسار وأفضل/أسوأ سنة وترتيب لمحو أمية البالغين والشباب والإناث ومؤشر التكافؤ، + فرق الأجيال، + سنة الوصول لتكافؤ النوع.
5. **المعلمون والجودة (57–67):** مسار وأفضل/أسوأ سنة وترتيب لنسبة المعلمات والمعلمين المؤهلين وحمل المعلم المؤهل، + تفكيك صعود المعلمات، + الحمل مقابل التأهيل.
6. **الإنفاق والهيكل (68–75):** مسار وأفضل/أسوأ سنة وترتيب للإنفاق على التعليم ونسبة التعليم العام، + نزول الإنفاق، + المسار الفني.
7. **مصر بين الدول (76–85):** موقع مصر مقابل وسيط الدول في 7 مؤشرات، + أعلى/أدنى في الإتمام، + مين اتحسن أكتر، + تفاوت التعليم العالي.
8. **الاتساق وجودة البيانات (86–98):** تغطية 5 مؤشرات، و5 ارتباطات بين المؤشرات عبر الزمن، + فحص الأصفار المستحيلة، + نسبة القيم التقديرية، + تفاوت آخر سنة.
9. **إلى الأمام (99–112):** 12 إسقاطاً لسنة 2035 بمعدل تاريخي، + سنوات للوصول لإتمام 100%، + اللحاق بأعلى دولة.

### البيانات والمنهج
- **المصدر:** معهد اليونسكو للإحصاء (UIS)، بيانات منشورة لكل دولة على HDX في مجموعات «Education Indicators». مصر: `unesco-data-for-egypt`.
- **الترخيص كما تعلنه HDX:** **CC BY-IGO** (نسبة العمل لمنظمة حكومية دولية). يسمح بالاستخدام التجاري بشرط نسبة العمل ورابط الترخيص وتوضيح التعديلات. مفيش ضمانات.
- **دول المقارنة:** من مجموعات HDX/UIS الخاصة بكل دولة، بنفس أكواد المؤشرات ونفس الناشر. تركيا ملفها أقدم (2021) فتكون بياناتها أقل حداثة.
- **الفراغات:** أي سنة مش منشورة بتفضل فراغ، ومفيش أي ملء أو استيفاء.
- **الأصفار المستحيلة:** فحص على كل خلية = 0 في النسب والمؤشرات والسنين، وتحوّلها لفراغ لو بين قيمتين موجبين. النتيجة: 0 صفر مستحيل (مسرودة في صفحة المصادر).

### التحقق
- **28 رقماً** لمصر وخمس دول أُعيد حسابها بسكربت مستقل (لا يشترك في أي كود مع التطبيق ولا مع بناء اللقطة) من ملفات CSV الخام، وقورنت باللقطة وبما يعرضه التطبيق فعلاً في متصفح حقيقي: **28/28 مطابق**.
- **5 مؤشرات** تحقق عدد سنواتها المتاحة: **5/5 مطابق**.
- **اختبار ذاتي** يفتح كل شاشة وكل عنصر تحكم وكل تحليل باللغتين: **0 أخطاء JavaScript**، 112/112 تحليلاً، 112 شرحاً، 4 رسوم، 7 جداول.
- التفاصيل في `verify.py` و`data/verification.json`.

**ملاحظات بيانات:** معدلات الإتمام (CR.MOD) بيانات نموذجية من اليونسكو مش مسح سنة بسنة. الإنفاق على التعليم آخر سنة منشورة 2008. نسبة التعليم العام والمسار الفني من مؤشر واحد. قفزة سنة 2009 في الالتحاق الثانوي مذكورة كقفزة تعريف محتملة في التحليلات.

### الملفات
```
Egypt-UNESCO-Education.html   التطبيق (افتحه بالدبل كليك)
shots/                        12 صورة حقيقية (6 شاشات × عربي/إنجليزي)
build/shell.html              الهيكل والتنسيق
build/app.js                  المحرك (بيانات، لغة، رسوم، شاشات، محاكاة، اختبار ذاتي)
build/ana/*.js                التحليلات (9 ملفات)
build/build.py                تجميع الملف الواحد
build_snapshot.py             بناء اللقطة من ملفات HDX الخام
data/snapshot.json            اللقطة المخزّنة (نفسها المدمجة في الملف)
data/raw/countries/           ملفات HDX الخام لكل دولة
data/verification.json        نتيجة التحقق المستقل
verify.py                     سكربت التحقق (CSV خام + المتصفح)
LOG.md                        سجل المشروع
CODE-GUIDE.md                 شرح الكود جزءاً جزءاً
```

### ملاحظات تشغيل
- يفتح في Chrome أو Edge أو Firefox حديث. مفيش أي تثبيت.
- الأرقام إنجليزية (1234.5) في العربي والإنجليزي عشان النقل لـExcel مايتلغبطش.
- زر «تنزيل CSV» بينزّل UTF-8 بعلامة BOM عشان يفتح عربي صح في Excel.

---

## English

### What this is
One HTML file that opens with a double click, works fully offline, and holds a snapshot of **Egypt's education indicators** published by the **UNESCO Institute for Statistics (UIS)** on **HDX**: **21 education indicators** for Egypt from 1971 to the latest published year, with **nine comparison countries** (Saudi Arabia, Morocco, Jordan, Türkiye, South Africa, then neighbours: Libya, Sudan, Palestine, Israel).

**File:** `Egypt-UNESCO-Education.html` (~300 KB, data embedded).

### Screens
| Screen | What it holds |
|---|---|
| Overview | Egypt's latest value for 8 headline indicators, sentences computed from the numbers, a school-life-expectancy chart, and a data-coverage table |
| Time series | Pick an indicator and countries; every year with its number, chart + table + a named list of missing years |
| Country comparison | The same indicator for available countries at each country's latest year; horizontal bars and a gap table |
| Simulation | Latest measured value + a rate you choose = a projection with the formula shown, plus the reverse: the rate needed for a target |
| Analyses | **112 numbered analyses** in nine sections, each with its figures, formula, assumption and a conclusion drawn from the numbers |
| Sources & method | Source, licence, the HDX files per country, each indicator's coverage, the limits, and a full CSV export |

### What was asked for, and is here
- **One file, double-click, offline** — data stored inside; no network request at run time; hand-written SVG charts, no external libraries.
- **Arabic and English** with a switch, **plus a configurable default language**, full RTL.
- **A collapsed “Plain explanation” block** on every screen, chart, table, indicator and analysis: what it measures, an everyday analogy, where the numbers come from, why it matters. English written in full.
- **Egypt first**, then the five named countries, then the neighbours.
- **Every figure names its indicator and year**; the code and year sit under each number.
- **Missing years stay gaps**: the line stops and resumes, and the table names the missing years.
- **Projections are labelled as projections**, with the formula visible; the dashed line is separate from the solid; no projected number is attributed to UNESCO.
- **The source licence is stated inside the app** with a commercial-use note, and the HDX files used with each one's date.
- **CSV export** from every screen.

### Analyses (112) — nine sections
1. **Access and enrolment (1–20):** trend, best/worst year and rank for each enrolment indicator (primary gross and net, lower secondary, upper secondary, pre-primary, tertiary), plus the gross-to-net gap and tertiary growth as a multiple.
2. **Completion and school life (21–34):** trend, best/worst and rank for the three completion rates and school life expectancy, plus the completion funnel (primary → lower → upper) and school life against 12 theoretical years.
3. **Out of school (35–42):** trend, best/worst and rank for the rate and the number, plus the rate-versus-number comparison and the halving time of the out-of-school rate.
4. **Literacy and gender (43–56):** trend, best/worst and rank for adult, youth and female literacy and the parity index, plus the generation gap and the year parity was reached.
5. **Teachers and quality (57–67):** trend, best/worst and rank for the female-teacher share, qualified-teacher share and pupil-qualified-teacher ratio, plus breaking down the rise and the load-versus-qualification comparison.
6. **Spending and structure (68–75):** trend, best/worst and rank for education spending and the general-programme share, plus the spending slide and the technical track.
7. **Egypt among countries (76–85):** Egypt against the countries' median on 7 indicators, plus highest/lowest on completion, who improved most, and the tertiary spread.
8. **Consistency and data quality (86–98):** coverage of 5 indicators and 5 time correlations between indicators, plus the impossible-zero check, the estimate share, and the latest-year spread.
9. **Forward (99–112):** 12 projections to 2035 at the historical rate, plus years to reach 100% completion and catching up with the top country.

### Data and method
- **Source:** UNESCO Institute for Statistics (UIS), published per country on HDX under the “Education Indicators” datasets. Egypt: `unesco-data-for-egypt`.
- **Licence as HDX states it:** **CC BY-IGO** (Attribution for Intergovernmental Organisations). It permits commercial use with attribution, a licence link and a note of changes; no warranties.
- **Comparison countries:** from each country's own HDX/UIS dataset, same indicator codes and same publisher. Türkiye's file is older (2021), so its data are less recent.
- **Gaps:** a year not published stays a gap; nothing is filled or imputed.
- **Impossible zeros:** every cell equal to 0 in a rate/index/years indicator is checked and turned into a gap if it sits between two positive values. Result: 0 impossible zeros (listed on the sources screen).

### Verification
- **28 figures** for Egypt and five countries were recomputed by an independent script (sharing no code with the app or the snapshot builder) from the raw CSVs and compared with the snapshot and with what the app actually renders in a real browser: **28/28 match**.
- **5 indicators** had their available-year counts checked: **5/5 match**.
- **Self-test** opens every screen, control and analysis in both languages: **0 JavaScript errors**, 112/112 analyses, 112 explanations, 4 charts, 7 tables.
- Details in `verify.py` and `data/verification.json`.

**Data notes:** the completion rates (CR.MOD) are UIS modelled data, not survey-year counts. Education spending has 2008 as its latest published year. The general-programme share and the technical track come from one indicator. The 2009 jump in upper-secondary enrolment is flagged as a possible definition jump in the analyses.

### Files
```
Egypt-UNESCO-Education.html   the app (double-click to open)
shots/                        12 real screenshots (6 screens × Arabic/English)
build/shell.html              shell and styles
build/app.js                  engine (data, language, charts, screens, simulation, self-test)
build/ana/*.js                the analyses (9 files)
build/build.py                single-file build
build_snapshot.py             snapshot from the raw HDX files
data/snapshot.json            stored snapshot (the same one embedded in the app)
data/raw/countries/           raw HDX files per country
data/verification.json        independent verification result
verify.py                     verification script (raw CSV + browser)
LOG.md                        project log
CODE-GUIDE.md                 code explained part by part
```

### Running notes
- Opens in a current Chrome, Edge or Firefox. No installation.
- Numbers use Latin digits (1234.5) in both languages so they paste into Excel cleanly.
- “Download CSV” writes UTF-8 with a BOM so Arabic opens correctly in Excel.

## لينكس / Linux

```bash
bash run.sh
# ثم افتح http://localhost:8000/app/Egypt-UNESCO-Education.html في المتصفح
```

نفس الخطوات من شِل: السكربت يبدأ سيرفر محلي على المنفذ 8000 (غيّره بـ `PORT=9000 bash run.sh`).

```bash
bash run.sh
# then open http://localhost:8000/app/Egypt-UNESCO-Education.html in the browser
```

The same steps from a shell: the script starts a local server on port 8000 (change it with `PORT=9000 bash run.sh`).
