# Project log — Egypt UNESCO education app (Open Data, one source)

**Date:** 26 December 2026
**Requested by:** Mohamed, via Instinct (one full bilingual analysis-and-simulation app per source; Open Data folder).
**Delivered:** `Egypt-UNESCO-Education.html` + source + README (AR/EN) + this log + CODE-GUIDE, in the folder «تعليم مصر (اليونسكو) — Egypt UNESCO education indicators (HDX)».

## 1. Source check (before building)
- HDX showcase "Egypt - Education Indicators" (`unesco-data-for-egypt-showcase`) → dataset `unesco-data-for-egypt`, 8 CSV resources, last modified 2026-03-02. Reachable and open.
- Underlying publisher: UNESCO Institute for Statistics (UIS) bulk data (batch "2026 February" per the dataset notes).
- Licence as HDX states it: **CC BY-IGO** (Attribution for Intergovernmental Organisations), `creativecommons.org/licenses/by/3.0/igo/legalcode`. The deed confirms commercial use is permitted with attribution.
- The HDX dataset is **Egypt only**, so peer countries were pulled from each country's own HDX "Education Indicators" dataset (same UIS publisher, same indicator codes). This mirrors the World Bank pilot, which used the publisher API for peers.

## 2. Indicator set (21)
Enrolment: GER.1, NERT.1.CP, GER.2, GER.3, NER.02.CP, GER.5T8. Completion and flow: CR.MOD.1/2/3, SLE.1T3. Out of school: ROFST.1.CP, OFST.1.CP. Literacy and gender: LR.AG15T99, LR.AG15T24, LR.AG15T99.F, GER.1.GPIA. Teachers: FTP.1, TRTP.1, PTRHC.1.QUALIFIED. Spending and structure: XGDP.FSGOV, GTVP.2T3.GPV.
Countries: Egypt first, then Saudi Arabia, Morocco, Jordan, Türkiye, South Africa, then Libya, Sudan, Palestine, Israel.

## 3. Data checks
- Loader is case-insensitive (Türkiye's file uses uppercase headers) and drops header-artefact rows (indicator id `#indicator+code`).
- One row per indicator-country-year; no duplicates found.
- Impossible-zero rule applied to every rate/index/years indicator: a 0 between two positive values becomes a gap. Result: **0 impossible zeros** in the 21 indicators.
- The published series carry no dimensions (sex/level are in the code), so no sub-band risk of the kind that bit the WHO pilot.

## 4. Data notes carried into the app
- Completion rates CR.MOD.1/2/3 are UIS **modelled** data (1981–2025), labelled as such everywhere.
- Education spending XGDP.FSGOV has 2008 as its latest published year; stated on the sources screen and in its analyses.
- Türkiye's HDX file is from 2021, so its values are older; noted on the sources screen.
- The 2009 jump in upper-secondary gross enrolment (43.6 vs ~68 in 2004) is flagged as a possible definition/reporting jump in the best/worst analysis, not explained as a real change.

## 5. Build
- Single self-contained HTML (~304 KB): shell + engine + 112 analyses + snapshot embedded as JSON.
- Reused the approved visual language of the World Bank and WHO pilots (same CSS system, cards, analysis cards, explanation blocks).
- Bilingual AR/EN with a configurable default language (localStorage), full RTL.
- Every screen, chart, table, control and indicator carries a collapsed «شرح مبسط» / “Plain explanation”.
- Simulation is arithmetic with the formula printed; additive for school life expectancy, compound for rates and counts; reverse calculation for a target.
- CSV export on every screen.
- Self-test (`?selftest=1`) walks all six screens in both languages and reports errors.

## 6. Checks performed
1. **Self-test in headless Chrome:** 0 JS errors; 6 screens × 2 languages; **112/112 analyses** rendered; 112 explanation blocks per language; 4 charts; 7 tables.
2. **Independent figure check:** 28 figures across 21 indicators (Egypt + SAU/MAR/JOR/ZAF), each recomputed from the raw CSV by a script sharing no code with the app or the snapshot builder, compared with the snapshot and with the rendered app. **28/28 match**; **5/5** indicator year-counts match (`data/verification.json`).
3. **Visual check:** 12 screenshots (6 screens × AR/EN) inspected for layout, RTL, charts, tables and text overflow. Bars start at zero, years are shown next to bars, the analyses index shows all 112 with section counts.
4. **Text check:** every figure in every analysis is computed at render time from the snapshot; conclusions interpolate those computed values, so no conclusion can drift from the data. No causal claim is made; every correlation states what it does and does not show.

## 7. Known limits (stated in the app too)
- Completion rates are modelled, not survey counts.
- Education spending ends 2008.
- Literacy is survey years, not annual; gaps are named.
- Türkiye's file is older (2021) and its coverage of the chosen indicators is thin, so it appears on fewer comparisons.
- Country-level data only: no school, district or student breakdown.
- No causes: the analyses describe and compute.

## 8. Files
`Egypt-UNESCO-Education.html`, `README.md`, `LOG.md`, `CODE-GUIDE.md`, `shots/` (12 PNG), `build/` (shell, app.js, ana/*.js, build.py), `build_snapshot.py`, `data/snapshot.json`, `data/raw/` (HDX CSVs + manifest), `data/verification.json`, `verify.py`, and the source zip.

## 9. Next
- Same treatment for the next sources in the hundred, one folder each inside «Open Data».
