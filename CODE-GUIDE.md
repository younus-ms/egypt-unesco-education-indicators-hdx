# Code guide — Egypt UNESCO education app

A single-file offline app assembled from a snapshot, a shell and JavaScript parts.
Everything runs in the browser; there is no build step at run time and no network.

## Assembly (`build/build.py`)
1. Reads `data/snapshot.json` (the embedded data), `build/shell.html` (HTML + CSS) and `build/app.js` (the engine).
2. Concatenates the nine files in `build/ana/` and replaces the `/*__ANALYSES__*/` marker inside `app.js`.
3. Injects the snapshot where `/*__DATA__*/` sits and the whole script where `/*__APPJS__*/` sits in `shell.html`.
4. Writes `app/Egypt-UNESCO-Education.html`.

## The snapshot (`build_snapshot.py` → `data/snapshot.json`)
- Reads the raw HDX CSVs in `data/raw/countries/<ISO>/` (sdg/opri/dem), case-insensitive, dropping header-artefact rows.
- Builds `series[code][iso][year] = value` for 21 indicators × 10 countries.
- Applies the impossible-zero rule (rate/index/years indicators: a 0 between two positives becomes a gap) and records any.
- Writes `meta` with indicator names (AR/EN), units, decimals, additive flag, kind, official UNESCO label, coverage, estimate counts, the HDX dataset list with last-modified dates, the licence and the retrieval date.

## The engine (`build/app.js`)
1. **Data and helpers** — parses the embedded JSON; language (`t`, `isAr`), formatting (`fmt`, `sgn`, `pct`, `bigNum`), series access (`val`, `latest`, `earliest`, `coverage`, `chg`), ranking (`rankAt`), correlation (`pearson`, `pairedYears`, `countryPairs`), fragments (`figs`, `tbl`, `formula`, `concl`, `cap`).
2. **Charts** — `svgLine` and `svgBars` write inline SVG by hand; missing values break the line (`open=false`), never bridge a gap.
3. **Explanations** — `EX` holds the screen/chart/table/control/method explanations; `INDEX` holds one per indicator. Each has four fields (what, analogy, where, why) in AR and EN, rendered by `explainHtml`.
4. **State and tabs** — `state` (screen, indicator, selected countries, simulation settings, search), hash routing, header/footer, language switching.
5. **Screens** — `viewOverview`, `viewSeries`, `viewCompare`, `viewSimulate`, `viewAnalyses`, `viewSources`.
6. **Analyses framework** — `sec`, `ana`, and the generators `gTrend`, `gExtremes`, `gRank`, `gProject`, `gCorrYears`, `gMedian`, `gCoverage`. Each generator pushes one complete analysis (title, subtitle, explanation, run()).
7. **CSV and wiring** — `csvRows` builds each export; the click/change handlers route controls; `boot` renders; `selfTest` walks everything.

## The analyses (`build/ana/*.js`)
Nine files, one per section. Each calls `sec(...)` once, then either loops an indicator list through the generators (e.g. `ACC.forEach(c => gTrend(c,"acc"))`) or writes a bespoke `ana({...})` for a cross-indicator computation (the funnel, the gross-net gap, the halving time, the generation gap, the parity year, the catch-up time). Every `run()` returns `figs`/`tbl` plus `f` (formula with real numbers), `as` (assumption) and `cn` (a conclusion that states the computed finding). 112 analyses in nine sections.

## Verification (`verify.py`)
Loads the raw CSVs independently (its own parser), recomputes 28 chosen figures, compares with the snapshot and with the number the app renders in headless Chrome (`#series/CODE`, reading the Egypt/peer cell), checks five year-counts, and writes `data/verification.json`. Shares no code with the app or the builder.

## Conventions
- Numbers use Latin digits in both languages.
- Missing = absent in the series object; the UI shows «—» and never 0.
- Every projected number is computed from `rate` in the box, labelled «إسقاط / Projection», and never attributed to UNESCO.
