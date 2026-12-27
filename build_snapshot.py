#!/usr/bin/env python3
"""Build the offline snapshot from the UNESCO Institute for Statistics (UIS)
education data published on HDX (one dataset per country).

Each country's data comes from the HDX "Education Indicators" dataset for that
country, whose CSV files are the UIS bulk-data service output. Egypt is the
named source (HDX showcase "Egypt - Education Indicators"); the comparison
countries come from the same HDX/UIS family with identical indicator codes.

No value is invented, interpolated or summed across countries. A published
zero between two positive values is treated as a gap for rate/ratio indicators
(recorded, never estimated). Rows that carry a header artefact (indicator ids
that start with '#') are dropped.
"""
import csv, json, os, datetime

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(ROOT, "data", "raw", "countries")

# code, ar, en, unit_ar, unit_en, dec, additive, kind, note_ar, note_en
IND = [
 ("GER.1", "إجمالي نسبة الالتحاق بالتعليم الابتدائي", "Gross enrolment ratio, primary",
  "%", "%", 1, False, "rate", "", ""),
 ("NERT.1.CP", "صافي نسبة الالتحاق بالتعليم الابتدائي", "Net enrolment rate, primary",
  "%", "%", 1, False, "rate", "", ""),
 ("GER.2", "إجمالي نسبة الالتحاق بالتعليم الإعدادي (الأدنى الثانوي)", "Gross enrolment ratio, lower secondary",
  "%", "%", 1, False, "rate", "", ""),
 ("GER.3", "إجمالي نسبة الالتحاق بالتعليم الثانوي (الأعلى الثانوي)", "Gross enrolment ratio, upper secondary",
  "%", "%", 1, False, "rate", "", ""),
 ("NER.02.CP", "صافي نسبة الالتحاق بمرحلة ما قبل الابتدائي", "Net enrolment rate, pre-primary",
  "%", "%", 1, False, "rate", "", ""),
 ("GER.5T8", "إجمالي نسبة الالتحاق بالتعليم العالي", "Gross enrolment ratio, tertiary",
  "%", "%", 1, False, "rate", "", ""),
 ("CR.MOD.1", "معدل إتمام التعليم الابتدائي", "Completion rate, primary",
  "%", "%", 1, False, "rate",
  "بيانات نموذجية (modelled) تنشرها اليونسكو، مش مسح سنة بسنة.",
  "UIS modelled data, not a survey-year count."),
 ("CR.MOD.2", "معدل إتمام التعليم الإعدادي (الأدنى الثانوي)", "Completion rate, lower secondary",
  "%", "%", 1, False, "rate",
  "بيانات نموذجية (modelled) تنشرها اليونسكو، مش مسح سنة بسنة.",
  "UIS modelled data, not a survey-year count."),
 ("CR.MOD.3", "معدل إتمام التعليم الثانوي (الأعلى الثانوي)", "Completion rate, upper secondary",
  "%", "%", 1, False, "rate",
  "بيانات نموذجية (modelled) تنشرها اليونسكو، مش مسح سنة بسنة.",
  "UIS modelled data, not a survey-year count."),
 ("SLE.1T3", "العمر المدرسي المتوقع (ابتدائي وثانوي)", "School life expectancy, primary and secondary",
  "سنة", "years", 1, True, "years", "", ""),
 ("ROFST.1.CP", "نسبة الأطفال خارج المدرسة (سن الابتدائي)", "Out-of-school rate, primary age",
  "%", "%", 1, False, "rate", "", ""),
 ("OFST.1.CP", "عدد الأطفال خارج المدرسة (سن الابتدائي)", "Out-of-school children, primary age",
  "طفل", "children", 0, False, "count", "", ""),
 ("LR.AG15T99", "معدل القراءة والكتابة للبالغين (15 سنة وأكثر)", "Adult literacy rate (15+)",
  "%", "%", 1, False, "rate", "", ""),
 ("LR.AG15T24", "معدل القراءة والكتابة للشباب (15–24 سنة)", "Youth literacy rate (15-24)",
  "%", "%", 1, False, "rate", "", ""),
 ("LR.AG15T99.F", "معدل القراءة والكتابة للإناث البالغات (15 سنة وأكثر)", "Adult literacy rate, female (15+)",
  "%", "%", 1, False, "rate", "", ""),
 ("FTP.1", "نسبة المعلمات في التعليم الابتدائي", "Female share of primary teachers",
  "%", "%", 1, False, "rate", "", ""),
 ("TRTP.1", "نسبة المعلمين بالحد الأدنى من المؤهلات (ابتدائي)", "Teachers with minimum required qualifications, primary",
  "%", "%", 1, False, "rate", "", ""),
 ("PTRHC.1.QUALIFIED", "نسبة التلاميذ لكل معلم مؤهل (ابتدائي)", "Pupil-qualified teacher ratio, primary",
  "تلميذ/معلم", "pupils per teacher", 1, False, "ratio", "", ""),
 ("XGDP.FSGOV", "الإنفاق الحكومي على التعليم كنسبة من الناتج المحلي الإجمالي", "Government expenditure on education, % of GDP",
  "%", "%", 1, False, "rate",
  "آخر سنة منشورة في هذا المؤشر 2008، فالرقم قديم.",
  "The latest published year for this indicator is 2008, so the figure is old."),
 ("GTVP.2T3.GPV", "نسبة طلاب التعليم العام من إجمالي طلاب الثانوي", "Share of secondary students in general programmes",
  "%", "%", 1, False, "rate", "", ""),
 ("GER.1.GPIA", "مؤشر تكافؤ النوع في الالتحاق الابتدائي (GPIA)", "Gender parity index, primary gross enrolment (GPIA)",
  "نسبة", "index", 2, False, "index",
  "قيمة 1 تعني تكافؤاً تاماً بين الجنسين؛ أقل من 1 لصالح الذكور، وأعلى من 1 لصالح الإناث.",
  "A value of 1 means exact gender parity; below 1 favours boys, above 1 favours girls."),
]

# official English labels exactly as UIS/HDX state them
OFFICIAL = {
 "GER.1": "Gross enrolment ratio, primary, both sexes (%)",
 "NERT.1.CP": "Total net enrolment rate, primary, both sexes (%)",
 "GER.2": "Gross enrolment ratio, lower secondary, both sexes (%)",
 "GER.3": "Gross enrolment ratio, upper secondary, both sexes (%)",
 "NER.02.CP": "Net enrolment rate, pre-primary, both sexes (%)",
 "GER.5T8": "Gross enrolment ratio for tertiary education, both sexes (%)",
 "CR.MOD.1": "Completion rate, primary education, both sexes (modelled data) (%)",
 "CR.MOD.2": "Completion rate, lower secondary education, both sexes (modelled data) (%)",
 "CR.MOD.3": "Completion rate, upper secondary education, both sexes (modelled data) (%)",
 "SLE.1T3": "School life expectancy, primary and secondary, both sexes (years)",
 "ROFST.1.CP": "Out-of-school rate for children of primary school age, both sexes (%)",
 "OFST.1.CP": "Out-of-school children of primary school age, both sexes (number)",
 "LR.AG15T99": "Adult literacy rate, population 15+ years, both sexes (%)",
 "LR.AG15T24": "Youth literacy rate, population 15-24 years, both sexes (%)",
 "LR.AG15T99.F": "Adult literacy rate, population 15+ years, female (%)",
 "FTP.1": "Percentage of teachers in primary education who are female (%)",
 "TRTP.1": "Proportion of teachers with the minimum required qualifications in primary education, both sexes (%)",
 "PTRHC.1.QUALIFIED": "Pupil-qualified teacher ratio in primary education (headcount basis)",
 "XGDP.FSGOV": "Government expenditure on education as a percentage of GDP (%)",
 "GTVP.2T3.GPV": "Share of all students in secondary education enrolled in general programmes, both sexes (%)",
 "GER.1.GPIA": "Gross enrolment ratio, primary, adjusted gender parity index (GPIA)",
}

CT = [
 ("EGY", "مصر", "Egypt"),
 ("SAU", "السعودية", "Saudi Arabia"),
 ("MAR", "المغرب", "Morocco"),
 ("JOR", "الأردن", "Jordan"),
 ("TUR", "تركيا", "Türkiye"),
 ("ZAF", "جنوب أفريقيا", "South Africa"),
 ("LBY", "ليبيا", "Libya"),
 ("SDN", "السودان", "Sudan"),
 ("PSE", "فلسطين", "State of Palestine"),
 ("ISR", "إسرائيل", "Israel"),
]
CODES = [i[0] for i in IND]
ADDITIVE = {i[0] for i in IND if i[6]}
# indicators where an exact zero cannot be a real measurement (rate/ratio/index/years)
ZERO_IMPOSSIBLE = {i[0] for i in IND if i[7] in ("rate", "ratio", "index", "years")}


def rows(path):
    with open(path, newline="", encoding="utf-8-sig") as fh:
        for r in csv.DictReader(fh):
            yield {(k or "").strip().lower(): v for k, v in r.items()}


def main():
    manifest = json.load(open(os.path.join(ROOT, "data", "raw", "manifest.json")))
    series = {c: {} for c in CODES}
    est = {c: {} for c in CODES}      # code -> iso -> count of UIS_EST cells
    zeros_dropped = []                # (code, iso, year) impossible zeros turned into gaps

    for iso, _, _ in CT:
        for kind in ("sdg", "opri", "dem"):
            p = os.path.join(RAW, iso, f"{kind}_data.csv")
            if not os.path.exists(p):
                continue
            for r in rows(p):
                c = r.get("indicator_id") or ""
                if c.startswith("#") or c not in series:
                    continue
                try:
                    v = float(r["value"]); y = int(r["year"])
                except (TypeError, ValueError):
                    continue
                series[c].setdefault(iso, {})[y] = round(v, 4)
                if (r.get("qualifier") or "").strip() == "UIS_EST":
                    est[c][iso] = est[c].get(iso, 0) + 1

    # impossible zeros -> gaps (only for rate/ratio/index/years indicators)
    for c in CODES:
        if c not in ZERO_IMPOSSIBLE:
            continue
        for iso in list(series[c].keys()):
            ys = series[c][iso]
            for y in list(ys.keys()):
                if ys[y] == 0.0:
                    zeros_dropped.append((c, iso, y))
                    del ys[y]

    meta_inds = []
    for code, ar, en, uar, uen, dec, add, kind, nar, nen in IND:
        all_years = [y for iso in series[code] for y in series[code][iso]]
        egy = series[code].get("EGY", {})
        meta_inds.append({
            "code": code, "ar": ar, "en": en, "unit_ar": uar, "unit_en": uen,
            "dec": dec, "additive": add, "kind": kind,
            "official": OFFICIAL.get(code, ""),
            "note_ar": nar, "note_en": nen,
            "y0": min(all_years) if all_years else None,
            "y1": max(all_years) if all_years else None,
            "egy_n": len(egy),
            "egy_y0": min(egy) if egy else None,
            "egy_y1": max(egy) if egy else None,
            "egy_est": est[code].get("EGY", 0),
        })

    datasets = []
    for iso, _, _ in CT:
        m = manifest.get(iso, {})
        datasets.append({"iso": iso, "title": m.get("title", ""),
                         "last_modified": m.get("last_modified", ""),
                         "name": m.get("name", "")})

    snap = {
        "meta": {
            "app": "Egypt UNESCO Education",
            "app_ar": "تعليم مصر — اليونسكو",
            "app_en": "Egypt education — UNESCO (UIS via HDX)",
            "publisher_ar": "معهد اليونسكو للإحصاء (UIS) — منشور عبر منصة HDX",
            "publisher_en": "UNESCO Institute for Statistics (UIS) — published via HDX",
            "portal": "https://data.humdata.org/showcase/unesco-data-for-egypt-showcase",
            "licence": "Creative Commons Attribution 3.0 IGO (CC BY-IGO)",
            "licence_url": "http://creativecommons.org/licenses/by/3.0/igo/legalcode",
            "retrieved_utc": datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
            "countries": [{"code": c, "ar": a, "en": e} for c, a, e in CT],
            "indicators": meta_inds,
            "datasets": datasets,
            "zeros_dropped": [{"code": c, "country": iso, "year": y} for c, iso, y in zeros_dropped],
            "year_min": min(i["y0"] for i in meta_inds if i["y0"]),
            "year_max": max(i["y1"] for i in meta_inds if i["y1"]),
        },
        "series": series,
    }
    os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
    with open(os.path.join(ROOT, "data", "snapshot.json"), "w", encoding="utf-8") as fh:
        json.dump(snap, fh, ensure_ascii=False, separators=(",", ":"))

    print("indicators:", len(CODES), "countries:", len(CT))
    for i in meta_inds:
        print("%-20s %-8s EGY n=%-2d %s-%s  est=%d  y=%s-%s" % (
            i["code"], i["kind"], i["egy_n"], i["egy_y0"], i["egy_y1"], i["egy_est"], i["y0"], i["y1"]))
    print("impossible zeros turned into gaps:", len(zeros_dropped))
    print("snapshot bytes:", os.path.getsize(os.path.join(ROOT, "data", "snapshot.json")),
          "range", snap["meta"]["year_min"], snap["meta"]["year_max"])


if __name__ == "__main__":
    main()
