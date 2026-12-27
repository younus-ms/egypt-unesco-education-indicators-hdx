#!/usr/bin/env python3
"""Independent check: recompute figures straight from the raw HDX CSVs (no
shared code with the app or the snapshot builder), compare them with the stored
snapshot, and compare with the number the app renders in a real headless browser."""
import csv, json, os, re, subprocess, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(ROOT, "data", "raw", "countries")
APP = "file://" + os.path.join(ROOT, "app", "Egypt-UNESCO-Education.html")
DEC = {i["code"]: i["dec"] for i in json.load(open(os.path.join(ROOT,"data","snapshot.json")))["meta"]["indicators"]}
KIND = {i["code"]: i["kind"] for i in json.load(open(os.path.join(ROOT,"data","snapshot.json")))["meta"]["indicators"]}
SEL = ["EGY","SAU","MAR","JOR","ZAF"]  # default series selection in the app

def raw_value(code, iso, year):
    """Recompute from the raw CSV, independent of build_snapshot.py."""
    for kind in ("sdg","opri","dem"):
        p = os.path.join(RAW, iso, kind+"_data.csv")
        if not os.path.exists(p): continue
        with open(p, newline="", encoding="utf-8-sig") as fh:
            for r in csv.DictReader(fh):
                k = {(a or '').strip().lower(): b for a,b in r.items()}
                if (k.get("indicator_id") or "").strip() != code: continue
                if (k.get("country_id") or "").strip() != iso: continue
                try: y = int(k["year"])
                except: continue
                if y != year: continue
                try: return float(k["value"])
                except: return None
    return None

def raw_year_count(code, iso):
    n=0
    for kind in ("sdg","opri","dem"):
        p=os.path.join(RAW,iso,kind+"_data.csv")
        if not os.path.exists(p): continue
        with open(p,newline="",encoding="utf-8-sig") as fh:
            for r in csv.DictReader(fh):
                k={(a or '').strip().lower():b for a,b in r.items()}
                if (k.get("indicator_id") or "").strip()==code and (k.get("country_id") or "").strip()==iso:
                    try: float(k["value"]); n+=1
                    except: pass
    return n

PICKS = [
 ("GER.1","EGY",2024),("GER.1","EGY",1971),("NERT.1.CP","EGY",2024),("GER.2","EGY",2024),
 ("GER.3","EGY",2009),("GER.3","EGY",2024),("NER.02.CP","EGY",2024),("GER.5T8","EGY",2025),
 ("CR.MOD.1","EGY",2025),("CR.MOD.2","EGY",1990),("CR.MOD.3","EGY",2025),("SLE.1T3","EGY",2024),
 ("ROFST.1.CP","EGY",2024),("OFST.1.CP","EGY",2024),("LR.AG15T99","EGY",2022),("LR.AG15T24","EGY",2014),
 ("LR.AG15T99.F","EGY",2022),("FTP.1","EGY",2024),("TRTP.1","EGY",2024),("PTRHC.1.QUALIFIED","EGY",2022),
 ("XGDP.FSGOV","EGY",2008),("GTVP.2T3.GPV","EGY",2024),("GER.1.GPIA","EGY",2024),
 ("GER.1","SAU",2024),("CR.MOD.1","MAR",2025),("GER.3","JOR",2024),("GER.1","ZAF",2023),
 ("GER.1.GPIA","MAR",2024),
]

def dom(code):
    out = subprocess.run(["google-chrome","--headless=new","--no-sandbox","--disable-gpu",
                          "--virtual-time-budget=6000","--dump-dom", APP+"#series/"+code],
                         capture_output=True, text=True, timeout=120).stdout
    return out

def cell(html, year, iso):
    m = re.search(r"<tbody>(.*?)</tbody>", html, re.S)
    if not m: return None
    idx = SEL.index(iso)+1 if iso in SEL else None
    if idx is None: return None
    for tr in re.findall(r"<tr>(.*?)</tr>", m.group(1), re.S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)
        if not cells or cells[0].strip()!=str(year): continue
        if idx>=len(cells): return None
        txt = re.sub(r"<[^>]+>","",cells[idx]).replace(",","").strip()
        if txt in ("—",""): return None
        try: return float(txt)
        except: return None
    return None

def main():
    snap = json.load(open(os.path.join(ROOT,"data","snapshot.json")))
    results=[]; cache={}
    for code,iso,year in PICKS:
        fresh = raw_value(code,iso,year)
        stored = snap["series"].get(code,{}).get(iso,{}).get(str(year))
        if code not in cache: cache[code]=dom(code)
        shown = cell(cache[code],year,iso)
        results.append({"code":code,"country":iso,"year":year,"raw":fresh,"snapshot":stored,"app":shown})
    # year-count checks
    yc=[]
    for code,iso in [("GER.1","EGY"),("CR.MOD.1","EGY"),("LR.AG15T99","EGY"),("FTP.1","EGY"),("XGDP.FSGOV","EGY")]:
        yc.append({"code":code,"country":iso,"raw_n":raw_year_count(code,iso),"snap_n":len(snap["series"].get(code,{}).get(iso,{}))})
    ok=0
    print("%-20s %-4s %-5s %12s %12s %12s  %s" % ("indicator","cty","year","raw","snapshot","app","verdict"))
    for r in results:
        dec=DEC.get(r["code"],1); tol=0.5*(10**-dec)+1e-6
        good = (r["raw"] is not None and r["snapshot"] is not None and r["app"] is not None
                and abs(r["raw"]-r["snapshot"])<0.0006 and abs(r["snapshot"]-r["app"])<=tol)
        ok+=1 if good else 0
        print("%-20s %-4s %-5d %12.4f %12.4f %12.4f  %s" % (r["code"],r["country"],r["year"],
              r["raw"] if r["raw"] is not None else float("nan"),
              r["snapshot"] if r["snapshot"] is not None else float("nan"),
              r["app"] if r["app"] is not None else float("nan"), "PASS" if good else "FAIL"))
    yok=sum(1 for x in yc if x["raw_n"]==x["snap_n"])
    print("\n%d / %d figures match raw CSV, snapshot and rendered app" % (ok,len(results)))
    print("%d / %d indicator year-counts match" % (yok,len(yc)))
    json.dump({"checked_at":__import__("datetime").datetime.utcnow().isoformat()+"Z","figures":results,
               "passed":ok,"total":len(results),"yearcounts":yc,"yearcounts_passed":yok},
              open(os.path.join(ROOT,"data","verification.json"),"w"), indent=1)
    return 0 if (ok==len(results) and yok==len(yc)) else 1

if __name__=="__main__":
    sys.exit(main())
