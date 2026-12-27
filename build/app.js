/* ============================================================================
   تعليم مصر — اليونسكو / Egypt education — UNESCO (UIS via HDX)
   Single-file offline app built from a UNESCO Institute for Statistics snapshot
   published on HDX (one dataset per country).
   Part 1: data, language, formatting, small helpers.
   ========================================================================== */
(function () {
"use strict";

var D = JSON.parse(document.getElementById("edu-data").textContent);
var META = D.meta, SER = D.series;
var IND = {}, CODES = [], CTY = {}, CTC = [];
META.indicators.forEach(function (i) { IND[i.code] = i; CODES.push(i.code); });
META.countries.forEach(function (c) { CTY[c.code] = c; CTC.push(c.code); });

/* ---------- language ---------- */
var LS = window.localStorage;
function lsGet(k, d) { try { var v = LS.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
function lsSet(k, v) { try { LS.setItem(k, v); } catch (e) {} }
var DEFLANG = lsGet("edu.deflang", "ar") === "en" ? "en" : "ar";
var LANG = lsGet("edu.lang", DEFLANG) === "en" ? "en" : "ar";
function isAr() { return LANG === "ar"; }
function t(a, b) { return LANG === "ar" ? a : b; }
function cname(c) { return LANG === "ar" ? CTY[c].ar : CTY[c].en; }
function iname(code) { var i = IND[code]; return LANG === "ar" ? i.ar : i.en; }
function iunit(code) { var i = IND[code]; return LANG === "ar" ? i.unit_ar : i.unit_en; }
function iadd(code) { return !!IND[code].additive; }

/* ---------- DOM ---------- */
function el(id) { return document.getElementById(id); }
function esc(s) {
  return String(s === null || s === undefined ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
function nd(s) { return '<bdi class="nd">' + s + "</bdi>"; }

/* ---------- numbers ---------- */
function fmt(v, dec) {
  if (v === null || v === undefined || (typeof v === "number" && !isFinite(v))) return "—";
  var d = dec === undefined ? 2 : dec;
  var x = Number(v);
  var a = Math.abs(x);
  if (a >= 1000) d = 0;
  return x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
}
function sgn(v, dec) {
  if (v === null || v === undefined || !isFinite(v)) return "—";
  return (v > 0 ? "+" : v < 0 ? "−" : "") + fmt(Math.abs(v), dec);
}
function pct(v, dec) { return v === null || v === undefined || !isFinite(v) ? "—" : fmt(v, dec === undefined ? 1 : dec) + "%"; }
function bigNum(v) {
  if (v === null || v === undefined || !isFinite(v)) return "—";
  var a = Math.abs(v);
  if (a >= 1e6) return fmt(v / 1e6, 2) + t(" مليون", "M");
  if (a >= 1e3) return fmt(v / 1e3, 1) + t(" ألف", "k");
  return fmt(v, 0);
}

/* ---------- series access (missing years are simply absent) ---------- */
function obj(code, cty) { return (SER[code] && SER[code][cty]) || null; }
function years(code, cty) {
  var o = obj(code, cty); if (!o) return [];
  return Object.keys(o).map(Number).sort(function (a, b) { return a - b; });
}
function val(code, cty, y) {
  var o = obj(code, cty); if (!o) return null;
  var v = o[y]; return v === undefined ? null : v;
}
function latest(code, cty, yMax) {
  var ys = years(code, cty);
  if (yMax !== undefined) ys = ys.filter(function (y) { return y <= yMax; });
  if (!ys.length) return null;
  var y = ys[ys.length - 1];
  return { y: y, v: val(code, cty, y) };
}
function earliest(code, cty, yMin) {
  var ys = years(code, cty);
  if (yMin !== undefined) ys = ys.filter(function (y) { return y >= yMin; });
  if (!ys.length) return null;
  var y = ys[0];
  return { y: y, v: val(code, cty, y) };
}
function coverage(code, cty) {
  var ys = years(code, cty);
  if (!ys.length) return { n: 0, y0: null, y1: null, missing: [], span: 0 };
  var y0 = ys[0], y1 = ys[ys.length - 1], miss = [];
  for (var y = y0; y <= y1; y++) if (val(code, cty, y) === null) miss.push(y);
  return { n: ys.length, y0: y0, y1: y1, missing: miss, span: y1 - y0 + 1 };
}
function chg(code, cty, y0, y1) {
  var a = earliest(code, cty, y0), b = latest(code, cty, y1);
  if (!a || !b || a.y === b.y) return { ok: false };
  var n = b.y - a.y;
  return {
    ok: true, a: a.v, b: b.v, y0: a.y, y1: b.y, n: n, d: b.v - a.v,
    pct: a.v !== 0 ? ((b.v - a.v) / Math.abs(a.v)) * 100 : null,
    cagr: a.v > 0 && b.v > 0 ? Math.pow(b.v / a.v, 1 / n) - 1 : null
  };
}
/* latest value per country at or before a given year, sorted */
function rankAt(code, yMax, dir) {
  var rows = [];
  CTC.forEach(function (c) {
    var L = latest(code, c, yMax);
    if (L && L.v !== null) rows.push({ cty: c, y: L.y, v: L.v });
  });
  rows.sort(function (a, b) { return dir === "asc" ? a.v - b.v : b.v - a.v; });
  rows.forEach(function (r, i) { r.rank = i + 1; });
  return rows;
}
function rankOf(code, cty, yMax, dir) {
  var rows = rankAt(code, yMax, dir);
  for (var i = 0; i < rows.length; i++) if (rows[i].cty === cty) return rows[i];
  return null;
}
/* Pearson correlation over paired values */
function pearson(pairs) {
  var n = pairs.length; if (n < 3) return null;
  var sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
  pairs.forEach(function (p) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; syy += p[1] * p[1]; sxy += p[0] * p[1]; });
  var num = n * sxy - sx * sy;
  var den = Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
  return den === 0 ? null : num / den;
}
function median(arr) {
  var a = arr.slice().sort(function (x, y) { return x - y; });
  if (!a.length) return null;
  var m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}
function mean(arr) {
  if (!arr.length) return null;
  var s = 0; arr.forEach(function (x) { s += x; }); return s / arr.length;
}
/* pairs of two indicators for the same country over the years both are published */
function pairedYears(c1, c2, cty) {
  var out = [];
  years(c1, cty).forEach(function (y) {
    var a = val(c1, cty, y), b = val(c2, cty, y);
    if (a !== null && b !== null) out.push([a, b, y]);
  });
  return out;
}
/* country-level pairs: each country's latest value of both indicators */
function countryPairs(c1, c2) {
  var out = [];
  CTC.forEach(function (c) {
    var a = latest(c1, c), b = latest(c2, c);
    if (a && b) out.push([a.v, b.v, c]);
  });
  return out;
}

/* ---------- fragments ---------- */
function prov(code, y, extra) {
  var s = nd(code) + " · " + (y ? nd(String(y)) : t("كل السنوات", "all years")) +
    " · " + esc(t("اليونسكو (UIS عبر HDX)", "UNESCO (UIS via HDX)"));
  if (extra) s += " · " + extra;
  return '<div class="prov">' + s + "</div>";
}
function figs(items) {
  var h = '<div class="figs">';
  items.forEach(function (f) {
    h += '<div class="fig"><div class="fl">' + f[0] + '</div><div class="fv">' + f[1] +
      (f[2] ? '<span class="fu">' + f[2] + "</span>" : "") + "</div>" +
      (f[3] ? '<div class="fn">' + f[3] + "</div>" : "") + "</div>";
  });
  return h + "</div>";
}
function formula(txt) { return '<div class="formula">' + esc(txt) + "</div>"; }
function note(txt, cls) { return '<div class="note' + (cls ? " " + cls : "") + '">' + txt + "</div>"; }
function concl(txt) { return '<div class="concl"><span class="cl">' + t("الخلاصة", "Conclusion") + "</span>" + txt + "</div>"; }
function cap(txt) { return '<div class="cap">' + txt + "</div>"; }
function tbl(headers, rows, cls) {
  var h = '<div class="scroll"><table' + (cls ? ' class="' + cls + '"' : "") + "><thead><tr>";
  headers.forEach(function (x) { h += "<th>" + x + "</th>"; });
  h += "</tr></thead><tbody>";
  rows.forEach(function (r) {
    h += "<tr>";
    r.forEach(function (cell, i) {
      if (cell && typeof cell === "object" && cell.html !== undefined) h += "<td" + (cell.cls ? ' class="' + cell.cls + '"' : "") + ">" + cell.html + "</td>";
      else h += "<td" + (i > 0 ? ' class="num"' : "") + ">" + cell + "</td>";
    });
    h += "</tr>";
  });
  return h + "</tbody></table></div>";
}
function toast(msg) {
  var box = el("toast"); if (!box) return;
  box.textContent = msg; box.classList.add("on");
  clearTimeout(toast._t);
  toast._t = setTimeout(function () { box.classList.remove("on"); }, 2600);
}
function csvDownload(name, rows) {
  var out = rows.map(function (r) {
    return r.map(function (c) {
      var s = c === null || c === undefined ? "" : String(c);
      return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(",");
  }).join("\r\n");
  var blob = new Blob(["\ufeff" + out], { type: "text/csv;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  toast(t("تم تنزيل الملف: ", "File downloaded: ") + name);
}

/* ============================================================================
   Charts (inline SVG, no libraries)
   ========================================================================== */
function niceTicks(min, max, count) {
  var span = max - min;
  if (span <= 0) span = Math.abs(max) || 1;
  var step = Math.pow(10, Math.floor(Math.log(span / count) / Math.LN10));
  var err = (span / count) / step;
  if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
  var out = [], v = Math.ceil(min / step) * step;
  for (; v <= max + step * 0.001; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}
function svgLine(lines, opts) {
  opts = opts || {};
  var W = 940, H = opts.height || 330, ml = 54, mr = 16, mt = 14, mb = 34;
  var y0 = opts.y0, y1 = opts.y1, dec = opts.dec === undefined ? 1 : opts.dec;
  var all = [];
  lines.forEach(function (L) { L.pts.forEach(function (p) { if (p[1] !== null) all.push(p[1]); }); });
  if (!all.length) return '<div class="note">' + t("لا توجد بيانات للرسم.", "No data to plot.") + "</div>";
  var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
  var pad = (hi - lo) * 0.08 || Math.abs(hi) * 0.08 || 1;
  lo = Math.max(0, lo - pad); hi = hi + pad;
  var ticks = niceTicks(lo, hi, 5);
  lo = Math.min(lo, ticks[0]); hi = Math.max(hi, ticks[ticks.length - 1]);
  function X(y) { return ml + ((y - y0) / (y1 - y0)) * (W - ml - mr); }
  function Y(v) { return mt + (1 - (v - lo) / (hi - lo)) * (H - mt - mb); }
  var s = '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opts.aria || "") + '">';
  ticks.forEach(function (v) {
    s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="#e4e9ec" stroke-width="1"/>';
    s += '<text x="' + (ml - 8) + '" y="' + (Y(v) + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#5a6a76">' + fmt(v, Math.abs(v) < 10 ? 1 : 0) + "</text>";
  });
  var steps = [1, 2, 5, 10, 20, 25, 50], step = steps[steps.length - 1];
  for (var si = 0; si < steps.length; si++) { if ((y1 - y0) / steps[si] <= 8) { step = steps[si]; break; } }
  for (var yy = y0; yy <= y1; yy += step) {
    s += '<text x="' + X(yy).toFixed(1) + '" y="' + (H - mb + 18) + '" text-anchor="middle" font-size="11" fill="#5a6a76">' + yy + "</text>";
  }
  lines.forEach(function (L) {
    var d = "", open = false;
    L.pts.forEach(function (p) {
      if (p[1] === null) { open = false; return; }
      d += (open ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1) + " ";
      open = true;
    });
    s += '<path d="' + d + '" fill="none" stroke="' + L.color + '" stroke-width="' + (L.width || 2.2) + '"' +
      (L.dash ? ' stroke-dasharray="6 5"' : "") + ' stroke-linejoin="round" stroke-linecap="round"/>';
    L.pts.forEach(function (p) {
      if (p[1] === null) return;
      s += '<circle cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="' + (L.dot === false ? 0 : 2.4) + '" fill="' + L.color + '">' +
        "<title>" + esc(L.label + " · " + p[0] + ": " + fmt(p[1], dec)) + "</title></circle>";
    });
  });
  s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + (H - mb) + '" y2="' + (H - mb) + '" stroke="#d5dde2"/>';
  return s + "</svg>";
}
function legend(lines) {
  var h = '<div class="legend">';
  lines.forEach(function (L) {
    h += '<span><i style="background:' + L.color + (L.dash ? ";background:repeating-linear-gradient(90deg," + L.color + " 0 5px,transparent 5px 9px)" : "") + '"></i>' + esc(L.label) + "</span>";
  });
  return h + "</div>";
}
var COLORS = ["#0d6b62", "#1f4e79", "#a9551a", "#6b4c9a", "#2b7a3d", "#8c2f39", "#7a5c1e", "#3f6f8f", "#8a4a6b", "#4d6b2f"];
function ctyColor(c) { var i = CTC.indexOf(c); return COLORS[i < 0 ? 0 : i % COLORS.length]; }
function svgBars(items, opts) {
  opts = opts || {};
  var dec = opts.dec === undefined ? 1 : opts.dec;
  var W = 940, rowH = 34, ml = opts.ml || 150, mr = 96, mt = 8, mb = 26;
  var H = mt + items.length * rowH + mb;
  var hi = Math.max.apply(null, items.map(function (x) { return x.v; }));
  var lo = 0;   /* bars always start at zero */
  var span = hi - lo || 1;
  var s = '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opts.aria || "") + '">';
  items.forEach(function (it, i) {
    var y = mt + i * rowH + 8, w = Math.max(1, ((it.v - lo) / span) * (W - ml - mr));
    s += '<text x="' + (ml - 10) + '" y="' + (y + 15) + '" text-anchor="end" font-size="12" fill="#0f1d26">' + esc(it.label) + "</text>";
    s += '<rect x="' + ml + '" y="' + y + '" width="' + w.toFixed(1) + '" height="20" rx="3" fill="' + it.color + '"><title>' +
      esc(it.label + " · " + it.year + ": " + fmt(it.v, dec)) + "</title></rect>";
    s += '<text x="' + (ml + w + 8).toFixed(1) + '" y="' + (y + 15) + '" font-size="12" fill="#2f404b">' + fmt(it.v, dec) +
      ' <tspan fill="#5a6a76" font-size="10.5">' + esc(String(it.year)) + "</tspan></text>";
  });
  s += '<line x1="' + ml + '" x2="' + ml + '" y1="' + mt + '" y2="' + (H - mb) + '" stroke="#d5dde2"/>';
  return s + "</svg>";
}
function explainHtml(e) {
  if (!e) return "";
  return '<details class="explain"><summary>' + t("شرح مبسط", "Plain explanation") + '</summary><div class="ex-body">' +
    '<p><span class="ex-l">' + t("ما الذي يقيسه", "What it measures") + "</span>" + t(e.what[0], e.what[1]) + "</p>" +
    '<p><span class="ex-l">' + t("مثال من الحياة", "An everyday analogy") + "</span>" + t(e.ana[0], e.ana[1]) + "</p>" +
    '<p><span class="ex-l">' + t("من أين تأتي الأرقام", "Where the numbers come from") + "</span>" + t(e.where[0], e.where[1]) + "</p>" +
    '<p><span class="ex-l">' + t("لماذا يهم", "Why it matters") + "</span>" + t(e.why[0], e.why[1]) + "</p>" +
    "</div></details>";
}
function ex(key) { return explainHtml(EX[key]); }
function indEx(code) { return explainHtml(INDEX[code]); }

/* ============================================================================
   Part 2: plain explanations (every screen, chart, table, control, method)
   ========================================================================== */
var EX = {
 "screen:overview": {
  what: ["الصفحة دي بتعرض آخر رقم نشرته اليونسكو لكل مؤشر من مؤشرات التعليم الرئيسية في مصر، في كروت واضحة، وتحتها جدول بيقول كل مؤشر من أي سنة لأي سنة وكام سنة ناقصة.",
         "This screen shows the latest number UNESCO published for each headline education indicator in Egypt, in clear cards, followed by a table that says which years each indicator covers and how many years are missing."],
  ana: ["زي لوحة عدادات في مدرسة: كل عداد له اسم ووحدة، وتحت كل عداد ورقة مكتوب فيها مين أصدر الرقم وامتى. مش رقم واحد مبهم في نص الصفحة.",
        "Like the gauge panel of a school: every gauge has a name and a unit, and under each one a label saying who issued the reading and when. Not a mysterious number in the middle of the page."],
  where: ["كل الأرقام من معهد اليونسكو للإحصاء (UIS) منشورة على منصة HDX، ومكتوب تحت كل كارت كود المؤشر والسنة والناشر. تاريخ سحب البيانات مكتوب في صفحة المصادر والمنهج.",
          "Every number comes from the UNESCO Institute for Statistics (UIS) published on HDX, and each card names the indicator code, the year and the publisher. The download date is on the sources-and-method screen."],
  why: ["عشان تاخد صورة سريعة عن تعليم مصر في نص دقيقة، وفي نفس الوقت تقدر تتأكد من أي رقم بنفسك من صفحة المصادر.",
        "So you get a quick picture of Egypt's education in half a minute, while still being able to check any number yourself on the sources screen."]
 },
 "screen:series": {
  what: ["الصفحة دي بتعرض المؤشر اللي تختاره سنة بسنة، لأي مجموعة من الدول تحددها. الرسم بيوضح الشكل، والجدول بيعرض كل سنة برقمها.",
         "This screen shows the indicator you pick year by year, for any set of countries you choose. The chart shows the shape; the table shows every year with its number."],
  ana: ["زي كشف درجات: الرسم بيوريك الاتجاه، والجدول بيوريك كل سنة بدرجتها. الاتنين من نفس البيانات.",
        "Like a school report: the chart shows the trend, the table shows every year with its number. Both come from the same data."],
  where: ["من اليونسكو مباشرة بلا أي تعديل. لو اليونسكو مش ناشرة رقم لسنة معينة، الخلية تبقى «—» والخط يقف عند السنة دي ويكمل بعدها.",
          "Straight from UNESCO with no adjustment. If UNESCO published no number for a year, the cell shows a dash and the line stops there and resumes after the gap."],
  why: ["الاتجاه أهم من رقم سنة واحدة. الرسم بيوريك هل المؤشر بيتحسن بسرعة ولا ببطء، والجدول بيديك الرقم اللي تنقله أو تحسب بيه.",
        "The trend matters more than a single year. The chart shows whether things are improving quickly or slowly, and the table gives you the number to quote or compute with."]
 },
 "screen:compare": {
  what: ["نفس المؤشر في الدول المتاحة جانب بعض، بآخر سنة متاحة لكل دولة. الرسم أفقى عشان الأسماء تتقرأ، والجدول تحته فيه الرقم وسنته وعدد السنوات المتاحة.",
         "The same indicator for the available countries side by side, using each country's latest available year. The chart is horizontal so the names are readable; the table below gives the value, its year, and how many years are available."],
  ana: ["زي ما تحط عربيات على ميزان واحد، كل واحدة بآخر قراءة عندها، وتكتب جنب كل قراءة تاريخ القياس.",
        "Like putting several cars on one scale, each with its most recent reading, and writing the date of each reading next to it."],
  where: ["اليونسكو، مؤشر واحد لكل الدول. سنة كل دولة مكتوبة جنب رقمها لأن السنوات مش واحدة دايماً. الدولة اللي مالهاش رقم منشور للمؤشر مش بتظهر في الرسم.",
          "UNESCO, one indicator for all countries. Each country's year is written next to its value because the years are not always the same. A country with no published value for the indicator does not appear in the chart."],
  why: ["عشان تعرف موقع مصر الحقيقي بالنسبة لدول شبهها، بدل ما تشوف رقمها لوحده من غير مرجع.",
        "So you can see where Egypt really stands next to comparable countries, instead of reading its number with no reference point."]
 },
 "screen:simulate": {
  what: ["القسم ده بياخد آخر رقم مقاس ويطبّق عليه معدل تغيير تختاره أنت، لسنين جاية. مش بيانات: ده حساب ظاهر بالمعادلة، ومكتوب عليه «إسقاط» في كل مكان.",
         "This section takes the latest measured value and applies a rate of change you choose, forward in time. It is not data: it is arithmetic with the formula shown, and it is labelled a projection everywhere."],
  ana: ["زي ما تحسب ميعاد وصولك لو مشيت بنفس السرعة الحالية: الرقم مفيد للتخطيط، لكنه مش وعد — لو السرعة اتغيرت، الوصول يتغير.",
        "Like working out your arrival time if you keep your current speed: useful for planning, but not a promise. If the speed changes, the arrival time changes."],
  where: ["نقطة البداية رقم حقيقي من اليونسكو (مؤشر وسنة مكتوبين). باقي الأرقام حساب البرنامج من المعدل اللي اخترته، ومفيش أي رقم منها منشور من اليونسكو.",
          "The starting point is a real UNESCO number (indicator and year named). Every later number is this app's arithmetic from the rate you chose; none of them is published by UNESCO."],
  why: ["عشان تشوف أثر معدل معين: لو التحسن استمر بنفس السرعة، فين نكون بعد عشر سنين؟ ولو ابطأ، إيه الفرق؟",
        "So you can see what a given rate does: if improvement continues at the same speed, where do we land in ten years, and what changes if it slows?"]
 },
 "screen:analyses": {
  what: ["الصفحة دي فيها التحليلات المرقّمة: كل واحد بيحسب أرقامه من البيانات المخزّنة، ويكتب المعادلة والافتراض، وينتهي بخلاصة مستخرجة من الأرقام نفسها.",
         "This screen holds the numbered analyses: each one computes its figures from the stored data, writes the formula and the assumption, and ends with a conclusion drawn from the numbers themselves."],
  ana: ["زي تقرير طبيب: قياس، ثم شرح إزاي اتقاس، ثم جملة واحدة معناها إيه. مش جدول أرقام من غير تفسير.",
        "Like a doctor's note: a measurement, then how it was measured, then one sentence on what it means. Not a table of numbers with no reading."],
  where: ["من نفس اللقطة المخزّنة من اليونسكو. كل تحليل بيسمّي المؤشر والسنة جوه أرقامه.",
          "From the same stored UNESCO snapshot. Every analysis names the indicator and the year inside its own figures."],
  why: ["عشان تعرف مش بس الرقم، لكن إيه اللي بيقوله وإيه اللي مايقولهوش. التحليل بيقف عند الوصف والحساب، ومابيدّعيش سبب.",
        "So you get not just the number but what it does and does not say. The analyses stop at description and arithmetic and do not claim causes."]
 },
 "screen:sources": {
  what: ["الصفحة دي بتقول المصدر بالظبط: مين نشر البيانات، بأي ترخيص، إزاي البرنامج سحبها، وإيه حدودها.",
         "This screen states the source exactly: who published the data, under which licence, how the app downloaded it, and what its limits are."],
  ana: ["زي الملصق على علبة دواء: المادة، الجرعة، والتحذيرات. لو مش عارف المصدر، مش تقدر تعتمد على الرقم.",
        "Like the label on a medicine box: the ingredient, the dose, and the warnings. Without the source, you cannot rely on the number."],
  where: ["فيها كود كل مؤشر كما هو عند اليونسكو، والرابط اللي اتسحبت منه البيانات، وتاريخ السحب، وتاريخ آخر تحديث لكل دولة على HDX.",
          "It lists each indicator's code as UNESCO writes it, the link the data was downloaded from, the download date, and each country dataset's last update on HDX."],
  why: ["عشان أي حد يقدر يعيد نفس الأرقام بنفسه، ويعرف إيه اللي البرنامج ماعندهوش إجابة عليه.",
        "So anyone can reproduce the same numbers, and know what this app does not answer."]
 },
 "chart:overview": {
  what: ["خط واحد لمصر: العمر المدرسي المتوقع من 1971 لآخر سنة متاحة، يعني عدد سنين الدراسة اللي يتوقعها طفل في نظام تعليمي معين.",
         "One line for Egypt: school life expectancy from 1971 to the latest available year, meaning the number of years of schooling a child can expect in a given education system."],
  ana: ["زي ما تحسب متوسط عدد سنين الدراسة لفصل كامل: بيوصف النظام، ومش بيقول كل طالب قعد كام سنة بالظبط.",
        "Like working out the average years of schooling for a whole class: it describes the system, not exactly how many years each student stayed."],
  where: ["مؤشر <code>SLE.1T3</code> من اليونسكو، سنة بسنة، بلا أي ملء للفراغات.",
          "Indicator <code>SLE.1T3</code> from UNESCO, year by year, with no gap filling."],
  why: ["أقصر مؤشر يلخص كمية التعليم اللي بيوصله الطفل فعلاً، مش بس هل دخل المدرسة ولا لأ.",
        "The shortest summary of how much schooling a child actually gets, not just whether they enter school."]
 },
 "chart:series": {
  what: ["خط لكل دولة مختارة، سنة بسنة. لو سنة ناقصة، الخط بيقف عندها ويكمل بعدها من غير ما يوصّل النقطتين.",
         "One line per selected country, year by year. If a year is missing, the line stops there and resumes after it without joining the two points."],
  ana: ["زي صورة فيها جزء مقطوع: بنشوف الجزء الموجود، وبنسيب الفراغ فاضي بدل ما نلوّن عليه.",
        "Like a photo with a torn strip: you see what exists, and you leave the gap empty instead of painting over it."],
  where: ["البيانات المخزّنة من اليونسكو. الفراغ معناه «اليونسكو مش ناشرة رقم»، ومش معناه صفر.",
          "The stored UNESCO data. A gap means UNESCO published no number, not that the value was zero."],
  why: ["عشان ماتقارنش نقطتين بينهم فراغ كبير كأنهم متصلين، وتعرف بالظبط أي سنين فيها دليل وأي سنين مافيهاش.",
        "So you do not read two points across a big gap as if they were connected, and you know exactly which years have evidence and which do not."]
 },
 "chart:compare": {
  what: ["أعمدة أفقية: طول العمود هو قيمة المؤشر، وكل عمود مكتوب جنبه الرقم وسنته.",
         "Horizontal bars: the bar length is the indicator value, and each bar is labelled with its number and year."],
  ana: ["زي ما تصفّ مساطر جنب بعض على حيطة واحدة، كل واحدة بعلامة عند آخر قياس ليها.",
        "Like several rulers lined up on one wall, each with a mark at its most recent measurement."],
  where: ["اليونسكو، آخر سنة متاحة لكل دولة على حدة.",
          "UNESCO, each country's own latest available year."],
  why: ["المقارنة البصرية أسرع من جدول، بشرط إنك تفضل شايف سنة كل عمود.",
        "Visual comparison is faster than a table, provided you keep seeing each bar's year."]
 },
 "chart:sim": {
  what: ["الجزء المتصل هو التاريخ المقاس، والجزء المتقطع هو الإسقاط المحسوب من المعدل اللي اخترته.",
         "The solid part is measured history; the dashed part is the projection computed from the rate you chose."],
  ana: ["زي خط الرسم على الأرض: الجزء اللي اتخط فعلاً بلون، والجزء اللي متوقع تكملة بخط متقطع — لو المشية اتغيرت، التكملة تتغير.",
        "Like a line drawn on the floor: the part already walked is solid, the expected continuation is dashed. If the pace changes, the continuation changes."],
  where: ["نقطة البداية رقم منشور من اليونسكو؛ كل ما بعدها حساب البرنامج.",
          "The starting point is a published UNESCO number; everything after it is this app's arithmetic."],
  why: ["عشان تفرّق بالعين بين اللي اتقاس واللي اتوقع، من غير ما تحتاج تقرا الأرقام.",
        "So your eye separates what was measured from what was projected without reading the numbers."]
 },
 "table:coverage": {
  what: ["جدول بيقول لكل مؤشر: أول سنة، آخر سنة، عدد السنوات اللي فيها رقم، وعدد السنوات الناقصة في النص.",
         "A table that says, for each indicator: the first year, the last year, how many years carry a number, and how many years are missing in between."],
  ana: ["زي كشف حضور: مش بس درجات، لكن كام حصة اتسجلت وكام حصة فاضية.",
        "Like an attendance sheet: not only the marks, but how many sessions were recorded and how many are blank."],
  where: ["محسوب من اللقطة المخزّنة نفسها، مؤشر بمؤشر، لمصر.",
          "Computed from the stored snapshot itself, indicator by indicator, for Egypt."],
  why: ["عشان تعرف قبل ما تبني على مؤشر: بياناته كاملة ولا فيها فراغات؟ المؤشرات اللي فيها فراغات كبيرة ماينفعش ترسم عليها خط سنة بسنة.",
        "So you know before relying on an indicator whether its data is complete or has holes. Indicators with big holes are not suitable for a year-by-year line."]
 },
 "table:series": {
  what: ["كل صف سنة، وكل عمود دولة، والخلية فيها الرقم أو «—» لو مفيش رقم منشور.",
         "Each row is a year, each column a country, and each cell holds the number or a dash when none was published."],
  ana: ["زي جدول مباريات: التقاطع بين الفريق والسنة بيقول النتيجة، ولو الماتش ماتلعبش بتلاقي شرطة.",
        "Like a fixture table: the crossing of team and year gives the result, and a match that was not played leaves a dash."],
  where: ["اللقطة المخزّنة من اليونسكو بلا تعديل.",
          "The stored UNESCO snapshot, unmodified."],
  why: ["عشان تنقل رقم محدد بدقته، وتعرف إذا كانت السنة اللي بتتكلم عنها موجودة أصلاً.",
        "So you can quote a specific number precisely, and know whether the year you are talking about exists at all."]
 },
 "table:compare": {
  what: ["لكل دولة: القيمة، السنة، عدد السنوات المتاحة، والفرق عن أعلى دولة في نفس المؤشر.",
         "For each country: the value, the year, how many years are available, and the gap to the highest country on the same indicator."],
  ana: ["زي ترتيب في مسابقة مع توضيح إن كل متسابق جرى في يوم مختلف.",
        "Like a race ranking that notes each runner ran on a different day."],
  where: ["اليونسكو، وكل رقم بسنتنه.",
          "UNESCO, and every number with its year."],
  why: ["عشان المقارنة تبقى عادلة وواضحة: مين أعلى، بكم، وسنة كام.",
        "So the comparison is fair and clear: who is higher, by how much, and in which year."]
 },
 "ctl:lang": {
  what: ["زرار بيغيّر لغة العرض بين العربي والإنجليزي، والقائمة اللي جنبه بتحدد اللغة اللي البرنامج يفتح بيها في المرة الجاية.",
         "A button that switches the display language between Arabic and English, and the list beside it sets the language the app opens with next time."],
  ana: ["زي ما تختار لغة القائمة في التلفزيون: التغيير فوري، والاختيار بيفضل محفوظ.",
        "Like choosing the menu language on a TV: the change is instant and the choice is remembered."],
  where: ["إعداد محلي على جهازك، محفوظ في المتصفح، ومش بيتبعت لأي مكان.",
          "A local setting on your device, stored by the browser, not sent anywhere."],
  why: ["عشان تفتح البرنامج باللغة اللي تريحك، وتغيّرها في أي لحظة من غير ما تفقد مكانك.",
        "So you can open the app in the language you prefer and switch at any moment without losing your place."]
 },
 "ctl:indicator": {
  what: ["قائمة فيها مؤشرات التعليم المتاحة، بتسميتها ووحدتها.",
         "A list of the available education indicators with their names and units."],
  ana: ["زي اختيار القناة: كل قناة محتوى مختلف، لكن نفس الشاشة.",
        "Like changing the channel: different content, same screen."],
  where: ["أسماء المؤشرات من اليونسكو، مترجمة هنا للعربي.",
          "Indicator names come from UNESCO and are translated here into Arabic."],
  why: ["عشان تتنقل بين المؤشرات بسرعة وتقارن بينهم على نفس الشكل.",
        "So you can move between indicators quickly and compare them in the same layout."]
 },
 "ctl:countries": {
  what: ["أزرار بتضيف أو تشيل دولة من الرسم والجدول. مصر موجودة دايماً كمرجع.",
         "Buttons that add or remove a country from the chart and table. Egypt is always included as the reference."],
  ana: ["زي ما تختار مين يقف في الصورة: كل ما قللت الناس، الصورة بقت أوضح.",
        "Like choosing who stands in the photo: the fewer people, the clearer the picture."],
  where: ["قائمة الدول جزء من البرنامج؛ البيانات لكل دولة من اليونسكو عبر HDX.",
          "The country list is part of the app; each country's data comes from UNESCO via HDX."],
  why: ["عشان ماتزحمش الرسم بخطوط كتير لما تكون مهتم بدولتين.",
        "So you are not crowding the chart with many lines when you care about two."]
 },
 "ctl:export": {
  what: ["زرار بيحمّل البيانات اللي على الشاشة كملف CSV يفتح في Excel، بكل رقم وسنته.",
         "A button that downloads the data on screen as a CSV file that opens in Excel, with every number and its year."],
  ana: ["زي ما تصوّر الصفحة، لكن بدل صورة بتاخد الجدول نفسه قابل للتعديل.",
        "Like taking a photo of the page, except you get the table itself, editable."],
  where: ["من نفس اللقطة المخزّنة، بدون أي تعديل. الملف بيتنزل على جهازك.",
          "From the same stored snapshot, unadjusted. The file downloads to your device."],
  why: ["عشان تكمل شغلك في Excel أو تبعت الأرقام لحد يتحقق منها.",
        "So you can continue in Excel or send the numbers to someone to check."]
 },
 "method:source": {
  what: ["المصدر هو معهد اليونسكو للإحصاء (UIS)، والبيانات منشورة لكل دولة على منصة HDX في ملفات CSV.",
         "The source is the UNESCO Institute for Statistics (UIS), whose data are published per country on HDX as CSV files."],
  ana: ["زي ما تاخد الماء من الحنفية الرئيسية بدل ما تشتريه في زجاجات: نفس الماء، وأقرب للمصدر.",
        "Like taking water from the mains instead of buying bottles: same water, closer to the source."],
  where: ["الرابط الكامل لكل ملف مكتوب في صفحة المصادر، وتاريخ السحب محفوظ داخل الملف.",
          "The full link to each file is written on the sources screen, and the download date is stored inside the file."],
  why: ["عشان أي حد يعيد نفس الأرقام بنفسه في أي وقت.",
        "So anyone can reproduce the same numbers at any time."]
 },
 "method:limits": {
  what: ["حدود الاستخدام: بعض السلاسل نموذجية (modelled)، وبعض المؤشرات قديمة آخر سنة فيها، وفيه فراغات سنين، وتعريفات المؤشرات بتتغير أحياناً فيقفز الرقم.",
         "The limits: some series are modelled, some indicators have an old latest year, some years are missing, and indicator definitions sometimes change, which makes a number jump."],
  ana: ["زي خريطة الطريق: بتوصلك، لكنها مش صورة فضائية لكل حجر.",
        "Like a road map: it gets you there, but it is not a satellite photo of every stone."],
  where: ["كل مؤشر مكتوب جنبه اسمه الرسمي وكوده، وتقدر ترجع لصفحة المؤشر عند اليونسكو لتفاصيل طريقة التقدير.",
          "Each indicator is listed with its official name and code, and you can go to UNESCO's indicator page for how the estimate is made."],
  why: ["عشان ماتبنيش قرار كبير على رقم تقديري أو قديم كأنه إحصاء دقيق، وتعرف الفرق بين «اتقاس» و«اتقدّر».",
        "So you do not build a big decision on an estimate or an old figure as if it were an exact count, and you know the difference between measured and estimated."]
 },
 "method:formula": {
  what: ["كل معادلة مستخدمة مكتوبة نصاً تحت التحليل اللي بيستخدمها، بنفس الرموز.",
         "Every formula used is written out under the analysis that uses it, with the same symbols."],
  ana: ["زي وصفة طبخ مكتوبة: تقدر تعيدها بنفسك وتشوف النتيجة.",
        "Like a written recipe: you can repeat it yourself and see the result."],
  where: ["المعادلات مكتوبة في البرنامج، وبتشتغل على الأرقام المخزّنة فقط.",
          "The formulas live in the app and operate only on the stored numbers."],
  why: ["عشان ماتكونش مضطر تثق في رقم من غير ما تعرف إزاي اتولد.",
        "So you never have to trust a number without knowing how it was produced."]
 }
};
var INDEX = {};

/* ============================================================================
   Part 3: what each indicator measures, in plain words (21 indicators)
   ========================================================================== */
function IE(what, ana, where, why) { return { what: what, ana: ana, where: where, why: why }; }
INDEX["GER.1"] = IE(
 ["إجمالي نسبة الالتحاق بالتعليم الابتدائي = عدد المسجلين في الابتدائي مهما كان سنهم مقسوماً على عدد الأطفال في سن الابتدائي الرسمي، ×100. ممكن تعدّي 100% لو فيه مسجلين أكبر أو أصغر من السن.",
  "Gross enrolment ratio in primary = everyone enrolled in primary, whatever their age, divided by the number of children of official primary age, ×100. It can exceed 100% when older or younger children are enrolled."],
 ["زي ما تعد كل اللي دخلوا قاعة الدرس وتقسمهم على عدد الكراسي المخصصة للسن الصح: لو دخل ناس أكبر من السن، العدد يطلع أكتر من عدد الكراسي.",
  "Like counting everyone who entered the classroom and dividing by the seats meant for the right age: if older children come in, the count can exceed the number of seats."],
 ["من معهد اليونسكو للإحصاء عبر HDX، كود <code>GER.1</code>، للجنسين، 1971–2024 لمصر.",
  "From the UNESCO Institute for Statistics via HDX, code <code>GER.1</code>, both sexes, 1971–2024 for Egypt."],
 ["بيقول هل النظام بيستوعب الأطفال في سن الابتدائي؛ لو فوق 100% معناه إنه بيستوعب كمان من برّه السن، وده مؤشر على ضغط أو تسرب من مراحل تانية.",
  "It says whether the system takes in children of primary age; above 100% means it also absorbs children outside that age, a sign of pressure or spill-over from other levels."]);
INDEX["NERT.1.CP"] = IE(
 ["صافي نسبة الالتحاق بالابتدائي = عدد المسجلين في سن الابتدائي الرسمي فقط مقسوماً على عدد الأطفال في نفس السن، ×100. مابتعدّيش 100%.",
  "Net enrolment rate in primary = only those enrolled who are of official primary age, divided by children of that age, ×100. It cannot exceed 100%."],
 ["زي ما تسأل: من كل مية طفل في سن المدرسة الابتدائية، كام واحد فعلاً قاعد في الفصل الصح؟",
  "Like asking: of every hundred children of primary age, how many are actually sitting in the right classroom?"],
 ["كود <code>NERT.1.CP</code>، الجنسين، 1971–2024 لمصر، من اليونسكو عبر HDX.",
  "Code <code>NERT.1.CP</code>, both sexes, 1971–2024 for Egypt, from UNESCO via HDX."],
 ["أدق من الإجمالي في قياس التغطية الحقيقية، لأنه بيستبعد اللي دخلوا متأخرين أو بدري. الفرق بينه وبين الإجمالي بيقول حجم دخول غير السن.",
  "More precise than the gross ratio for real coverage, because it excludes those who entered late or early. The gap to the gross ratio shows how much out-of-age enrolment there is."]);
INDEX["GER.2"] = IE(
 ["إجمالي نسبة الالتحاق بالتعليم الإعدادي (الأدنى الثانوي) = المسجلون مهما كان سنهم مقسومين على عدد الأطفال في سن الإعدادي الرسمي، ×100.",
  "Gross enrolment ratio in lower secondary = those enrolled whatever their age, divided by children of official lower-secondary age, ×100."],
 ["زي ما تقيس كام واحد قاعد في المرحلة اللي بعد الابتدائي مقابل عدد الكراسي المخصصة لسنها.",
  "Like measuring how many are in the stage after primary against the seats meant for that age."],
 ["كود <code>GER.2</code>، الجنسين، 1995–2024 لمصر، من اليونسكو عبر HDX.",
  "Code <code>GER.2</code>, both sexes, 1995–2024 for Egypt, from UNESCO via HDX."],
 ["بيقيس انتقال الأطفال من الابتدائي للمرحلة اللي بعدها؛ ضعفه معناه إن كتير بيتسربوا بعد الابتدائي.",
  "It measures the move from primary to the next stage; a weak value means many drop out after primary."]);
INDEX["GER.3"] = IE(
 ["إجمالي نسبة الالتحاق بالتعليم الثانوي (الأعلى الثانوي) = المسجلون مهما كان سنهم مقسومين على عدد الأطفال في سن الثانوي الرسمي، ×100.",
  "Gross enrolment ratio in upper secondary = those enrolled whatever their age, divided by children of official upper-secondary age, ×100."],
 ["زي ما تعد كام واحد كمّل لحد آخر مرحلة قبل الجامعة، مقابل عدد الكراسي المخصصة لسنها.",
  "Like counting how many reached the last stage before university, against the seats meant for that age."],
 ["كود <code>GER.3</code>، الجنسين، 1995–2024 لمصر، من اليونسكو عبر HDX.",
  "Code <code>GER.3</code>, both sexes, 1995–2024 for Egypt, from UNESCO via HDX."],
 ["أقرب مؤشر للالتحاق بالمرحلة اللي بتسبق الجامعة؛ بيقول كام طفل بيوصل لآخر سلم التعليم المدرسي.",
  "The closest indicator to enrolment in the stage before university; it says how many children reach the top of the school ladder."]);
INDEX["NER.02.CP"] = IE(
 ["صافي نسبة الالتحاق بمرحلة ما قبل الابتدائي = عدد المسجلين في سن ما قبل الابتدائي الرسمي مقسوماً على عدد الأطفال في نفس السن، ×100.",
  "Net enrolment rate in pre-primary = those enrolled of official pre-primary age, divided by children of that age, ×100."],
 ["زي ما تسأل: من كل مية طفل في سن الحضانة/التمهيدي، كام واحد مسجل فعلاً؟",
  "Like asking: of every hundred children of nursery/kindergarten age, how many are actually enrolled?"],
 ["كود <code>NER.02.CP</code>، الجنسين، 1999–2024 لمصر، من اليونسكو عبر HDX.",
  "Code <code>NER.02.CP</code>, both sexes, 1999–2024 for Egypt, from UNESCO via HDX."],
 ["التعليم المبكر بيبني أساس القراءة والاستمرار؛ تغطيته الضعيفة بتظهر بعدين كتسرب وتأخر في الابتدائي.",
  "Early education builds the base for reading and staying on; weak coverage shows up later as dropout and delay in primary."]);
INDEX["GER.5T8"] = IE(
 ["إجمالي نسبة الالتحاق بالتعليم العالي = المسجلون في الجامعات والمعاهد العليا مقسومين على عدد السكان في سن التعليم العالي الرسمي، ×100.",
  "Gross enrolment ratio in tertiary = those enrolled in universities and higher institutes, divided by the population of official tertiary age, ×100."],
 ["زي ما تقيس كام واحد من كل مية في سن الجامعة مسجل فعلاً في تعليم عالٍ.",
  "Like measuring how many of every hundred of university age are actually enrolled in higher education."],
 ["كود <code>GER.5T8</code>، الجنسين، 1971–2025 لمصر، من اليونسكو عبر HDX.",
  "Code <code>GER.5T8</code>, both sexes, 1971–2025 for Egypt, from UNESCO via HDX."],
 ["بيقيس توسّع التعليم العالي؛ نموه السريع معناه إن مزيد من الشباب بيكمل بعد الثانوي، وده بيربط التعليم بسوق العمل.",
  "It measures the expansion of higher education; fast growth means more young people continue after secondary, linking education to the labour market."]);
INDEX["CR.MOD.1"] = IE(
 ["معدل إتمام الابتدائي = نسبة من هم في سن إتمام الابتدائي اللي خلّصوا فعلاً آخر صف ابتدائي، محسوبة بنموذج إحصائي (modelled) تنشره اليونسكو، مش عدّ مسح سنة بسنة.",
  "Primary completion rate = the share of those at the age of completing primary who actually finished the last primary grade, computed with a statistical model (modelled) published by UNESCO, not a survey-year count."],
 ["زي ما تقدّر كام طفل من كل مية بيوصل لآخر صف، بناءً على بيانات الالتحاق والاستمرار، مش على عدّ كل طفل بنفسه.",
  "Like estimating how many of every hundred reach the last grade from enrolment and survival data, rather than counting every child."],
 ["كود <code>CR.MOD.1</code>، الجنسين، 1981–2025 لمصر، بيانات نموذجية من اليونسكو عبر HDX.",
  "Code <code>CR.MOD.1</code>, both sexes, 1981–2025 for Egypt, modelled data from UNESCO via HDX."],
 ["بيقيس النتيجة النهائية للابتدائي مش الدخول بس؛ طفل بيدخل ومابيكملش مايتحسبش هنا.",
  "It measures the end result of primary, not just entry; a child who enters but does not finish is not counted here."]);
INDEX["CR.MOD.2"] = IE(
 ["معدل إتمام الإعدادي = نسبة من هم في سن إتمام الإعدادي اللي خلّصوه فعلاً، بنموذج إحصائي (modelled) من اليونسكو.",
  "Lower-secondary completion rate = the share at the age of completing lower secondary who actually finished it, a UIS modelled estimate."],
 ["زي ما تقدّر كام واحد من كل مية بيعدّي المرحلة اللي بعد الابتدائي كاملة.",
  "Like estimating how many of every hundred pass the whole stage after primary."],
 ["كود <code>CR.MOD.2</code>، الجنسين، 1981–2025 لمصر، بيانات نموذجية من اليونسكو عبر HDX.",
  "Code <code>CR.MOD.2</code>, both sexes, 1981–2025 for Egypt, modelled data from UNESCO via HDX."],
 ["المرحلة دي هي الحد الأدنى اللي بيطلبه سوق العمل عادةً؛ إتمامها بيقول كام واحد عنده أساس تعليمي كامل.",
  "This stage is usually the minimum the labour market asks for; completing it says how many have a full basic education."]);
INDEX["CR.MOD.3"] = IE(
 ["معدل إتمام الثانوي = نسبة من هم في سن إتمام الثانوي اللي خلّصوه فعلاً، بنموذج إحصائي (modelled) من اليونسكو.",
  "Upper-secondary completion rate = the share at the age of completing upper secondary who actually finished it, a UIS modelled estimate."],
 ["زي ما تعد كام واحد من كل مية خرج بشهادة الثانوي، بناءً على النمط العام مش عدّ فردي.",
  "Like counting how many of every hundred left with a secondary certificate, from the overall pattern rather than an individual count."],
 ["كود <code>CR.MOD.3</code>، الجنسين، 1981–2025 لمصر، بيانات نموذجية من اليونسكو عبر HDX.",
  "Code <code>CR.MOD.3</code>, both sexes, 1981–2025 for Egypt, modelled data from UNESCO via HDX."],
 ["إتمام الثانوي بوابة الجامعة وسوق العمل؛ الفرق بينه وبين إتمام الابتدائي بيقول حجم التسرب في النص.",
  "Secondary completion is the gateway to university and work; the gap to primary completion shows how much dropout happens in between."]);
INDEX["SLE.1T3"] = IE(
 ["العمر المدرسي المتوقع = عدد سنين الدراسة اللي يتوقعها طفل يدخل النظام، لو معدلات الالتحاق والاستمرار الحالية فضلت زي ما هي، للابتدائي والثانوي معاً.",
  "School life expectancy = the number of years of schooling a child entering the system can expect, if current enrolment and survival rates stay the same, for primary and secondary together."],
 ["زي متوسط عدد سنين الدراسة لفصل كامل: بيوصف النظام، ومش بيقول كل طالب قعد كام سنة بالظبط.",
  "Like the average years of schooling for a whole class: it describes the system, not exactly how many years each student stayed."],
 ["كود <code>SLE.1T3</code>، الجنسين، 1971–2024 لمصر، من اليونسكو عبر HDX.",
  "Code <code>SLE.1T3</code>, both sexes, 1971–2024 for Egypt, from UNESCO via HDX."],
 ["بيجمع كمية التعليم مش بس الدخول؛ طفل ممكن يدخل ويخرج بدري، فالمتوقع يبقى أقل من عدد صفوف المرحلة.",
  "It sums up the quantity of schooling, not just entry; a child may enter and leave early, so the expectation is below the number of grades in the stage."]);
INDEX["ROFST.1.CP"] = IE(
 ["نسبة الأطفال خارج المدرسة (سن الابتدائي) = نسبة الأطفال في سن الابتدائي اللي مش مسجلين في أي مدرسة ابتدائي، ×100.",
  "Out-of-school rate (primary age) = the share of children of primary age who are not enrolled in any primary school, ×100."],
 ["زي ما تعد كام كرسي فاضي من كل مية كرسي في سن الابتدائي.",
  "Like counting how many empty seats out of every hundred seats at primary age."],
 ["كود <code>ROFST.1.CP</code>، الجنسين، 1971–2024 لمصر، من اليونسكو عبر HDX.",
  "Code <code>ROFST.1.CP</code>, both sexes, 1971–2024 for Egypt, from UNESCO via HDX."],
 ["بيقيس الفجوة اللي النظام مابيوصلهاش؛ كل نقطة فيه طفل في سن المدرسة برّه الفصل.",
  "It measures the gap the system does not reach; every point is a child of school age outside the classroom."]);
INDEX["OFST.1.CP"] = IE(
 ["عدد الأطفال خارج المدرسة (سن الابتدائي) = العدد المطلق (مش النسبة) للأطفال في سن الابتدائي اللي مش مسجلين.",
  "Out-of-school children (primary age) = the absolute number (not the share) of children of primary age who are not enrolled."],
 ["زي ما تعد الكراسي الفاضية بعينها، مش نسبتها: رقم مطلق بيقول حجم المشكلة، والنسبة بتقول حدتها.",
  "Like counting the empty seats themselves, not their share: an absolute number says the size of the problem, a share says its intensity."],
 ["كود <code>OFST.1.CP</code>، الجنسين، 1971–2024 لمصر، من اليونسكو عبر HDX.",
  "Code <code>OFST.1.CP</code>, both sexes, 1971–2024 for Egypt, from UNESCO via HDX."],
 ["مهم مع نمو السكان: النسبة ممكن تقل والعدد يزيد لو عدد الأطفال زاد أسرع من التغطية.",
  "Important with population growth: the share can fall while the number rises if the child population grows faster than coverage."]);
INDEX["LR.AG15T99"] = IE(
 ["معدل القراءة والكتابة للبالغين (15 سنة وأكثر) = نسبة السكان 15+ اللي يقدروا يقرأوا ويكتبوا جملة بسيطة، ×100.",
  "Adult literacy rate (15+) = the share of the population aged 15+ who can read and write a simple sentence, ×100."],
 ["زي ما تسأل: من كل مية شخص كبير، كام واحد يقدر يقرا ورقة ويكتب اسمه؟",
  "Like asking: of every hundred adults, how many can read a page and write their name?"],
 ["كود <code>LR.AG15T99</code>، الجنسين، 1976–2022 لمصر (بيانات مسوح مش سنوية)، من اليونسكو عبر HDX.",
  "Code <code>LR.AG15T99</code>, both sexes, 1976–2022 for Egypt (survey years, not annual), from UNESCO via HDX."],
 ["بيقيس رصيد التعليم في البالغين، اللي بيأثر على الاقتصاد والصحة والمشاركة؛ بيتحرك ببطء لأنه بيقيس أجيال كاملة.",
  "It measures the stock of education in adults, which affects the economy, health and participation; it moves slowly because it measures whole generations."]);
INDEX["LR.AG15T24"] = IE(
 ["معدل القراءة والكتابة للشباب (15–24 سنة) = نسبة الشباب في السن ده اللي يقدروا يقرأوا ويكتبوا، ×100.",
  "Youth literacy rate (15-24) = the share of young people in that age who can read and write, ×100."],
 ["زي ما تبص على أحدث دفعة خرجت من المدرسة: بيقول إيه اللي النظام بيخرجه دلوقتي.",
  "Like looking at the latest cohort out of school: it says what the system is producing now."],
 ["كود <code>LR.AG15T24</code>، الجنسين، 1976–2022 لمصر (سنوات مسح)، من اليونسكو عبر HDX.",
  "Code <code>LR.AG15T24</code>, both sexes, 1976–2022 for Egypt (survey years), from UNESCO via HDX."],
 ["أسرع في الاستجابة من معدل البالغين لأنه بيقيس الأجيال الجديدة؛ الفرق بينه وبين معدل البالغين بيقول سرعة التحسن عبر الأجيال.",
  "More responsive than the adult rate because it measures newer generations; the gap to the adult rate shows how fast improvement passes across generations."]);
INDEX["LR.AG15T99.F"] = IE(
 ["معدل القراءة والكتابة للإناث البالغات (15+) = نسبة الإناث 15+ اللي يقدروا يقرأوا ويكتبوا، ×100.",
  "Adult female literacy rate (15+) = the share of women aged 15+ who can read and write, ×100."],
 ["زي ما تقيس الجانب اللي بيأثر على صحة الأطفال وتعليمهم بعدين: تعليم الأمهات.",
  "Like measuring the side that affects children's health and schooling later: mothers' education."],
 ["كود <code>LR.AG15T99.F</code>، الإناث، 1976–2022 لمصر (سنوات مسح)، من اليونسكو عبر HDX.",
  "Code <code>LR.AG15T99.F</code>, female, 1976–2022 for Egypt (survey years), from UNESCO via HDX."],
 ["الفجوة بينه وبين معدل الذكور بتقيس التفاوت بين الجنسين في التعليم الأساسي عبر الأجيال.",
  "The gap to the male rate measures the gender gap in basic education across generations."]);
INDEX["FTP.1"] = IE(
 ["نسبة المعلمات في الابتدائي = عدد المدرّسات الإناث مقسوماً على إجمالي المدرّسين في الابتدائي، ×100.",
  "Female share of primary teachers = the number of female teachers divided by all primary teachers, ×100."],
 ["زي ما تعد كام واحدة من كل مية مدرّس في الفصل، وده بيأثر على صورة المدرسة عند الأسر وخصوصاً للبنات.",
  "Like counting how many of every hundred teachers in the classroom are women, which affects how families see school, especially for girls."],
 ["كود <code>FTP.1</code>، 1971–2024 لمصر، من اليونسكو عبر HDX.",
  "Code <code>FTP.1</code>, 1971–2024 for Egypt, from UNESCO via HDX."],
 ["نسبة عالية من المعلمات بتشجع الأسر على تعليم البنات، لكنها مش مقياس مباشر لجودة التدريس.",
  "A high female share encourages families to send girls, but it is not a direct measure of teaching quality."]);
INDEX["TRTP.1"] = IE(
 ["نسبة المعلمين بالحد الأدنى من المؤهلات = نسبة مدرّسي الابتدائي اللي عندهم الحد الأدنى من المؤهل المطلوب للتدريس، ×100.",
  "Teachers with minimum required qualifications = the share of primary teachers holding the minimum qualification required to teach, ×100."],
 ["زي ما تسأل: من كل مية مدرّس، كام واحد معاه المؤهل الرسمي للوقوف في الفصل؟",
  "Like asking: of every hundred teachers, how many hold the official qualification to stand in front of a class?"],
 ["كود <code>TRTP.1</code>، 2016–2024 لمصر، من اليونسكو عبر HDX.",
  "Code <code>TRTP.1</code>, 2016–2024 for Egypt, from UNESCO via HDX."],
 ["بيقيس جودة الكادر من ناحية التأهيل؛ مؤشر قريب من جودة التدريس لكنه مش بيقيس أداء الفصل نفسه.",
  "It measures the quality of the teaching force from the qualification side; close to teaching quality but it does not measure classroom performance."]);
INDEX["PTRHC.1.QUALIFIED"] = IE(
 ["نسبة التلاميذ لكل معلم مؤهل = عدد تلاميذ الابتدائي مقسوماً على عدد المعلمين المؤهلين (بالحساب الفردي headcount)، مش على كل المعلمين.",
  "Pupil-qualified teacher ratio = primary pupils divided by qualified teachers (headcount), not by all teachers."],
 ["زي ما تقيس كام تلميذ على كل مدرّس معاه مؤهل: كل ما زاد الرقم، قلّ الوقت اللي يوصله لكل تلميذ.",
  "Like measuring how many pupils per qualified teacher: the higher the number, the less time each pupil gets."],
 ["كود <code>PTRHC.1.QUALIFIED</code>، 2013–2024 لمصر، من اليونسكو عبر HDX.",
  "Code <code>PTRHC.1.QUALIFIED</code>, 2013–2024 for Egypt, from UNESCO via HDX."],
 ["بيجمع الحمل على المعلم مع التأهيل: مدرّس مؤهل لـ40 تلميذ غير مدرّس مؤهل لـ20.",
  "It combines teacher load with qualification: a qualified teacher with 40 pupils is not the same as one with 20."]);
INDEX["XGDP.FSGOV"] = IE(
 ["الإنفاق الحكومي على التعليم كنسبة من الناتج المحلي الإجمالي = ما تدفعه الحكومة على التعليم مقسوماً على الناتج المحلي، ×100.",
  "Government expenditure on education as % of GDP = what government spends on education divided by GDP, ×100."],
 ["زي ما تقيس كام من كل مية جنيه في الاقتصاد بيروح للتعليم.",
  "Like measuring how many of every hundred pounds in the economy go to education."],
 ["كود <code>XGDP.FSGOV</code>، 1971–2008 لمصر (آخر سنة منشورة 2008، فالرقم قديم)، من اليونسكو عبر HDX.",
  "Code <code>XGDP.FSGOV</code>, 1971–2008 for Egypt (latest published year 2008, so the figure is old), from UNESCO via HDX."],
 ["بيقيس أولوية التعليم في الموازنة العامة؛ لكنه مابيقولش كفاءة الإنفاق ولا كفايته.",
  "It measures education's priority in the public budget; but it does not say how efficiently or sufficiently it is spent."]);
INDEX["GTVP.2T3.GPV"] = IE(
 ["نسبة طلاب التعليم العام من إجمالي طلاب الثانوي = عدد طلاب المسار العام (الأكاديمي) مقسوماً على كل طلاب الثانوي، ×100؛ والباقي تعليم فني/مهني.",
  "Share of secondary students in general programmes = students in the general (academic) track divided by all secondary students, ×100; the rest are technical/vocational."],
 ["زي ما تعد كام واحد من كل مية في الثانوي رايح المسار الأكاديمي مقابل الفني.",
  "Like counting how many of every hundred in secondary are on the academic track versus the technical one."],
 ["كود <code>GTVP.2T3.GPV</code>، الجنسين، 1971–2024 لمصر، من اليونسكو عبر HDX.",
  "Code <code>GTVP.2T3.GPV</code>, both sexes, 1971–2024 for Egypt, from UNESCO via HDX."],
 ["بيقول شكل التعليم الثانوي: أكاديمي بيوجّه للجامعة، أو فني بيوجّه لسوق العمل؛ وتوزيعه مهم لسياسة المهارات.",
  "It says the shape of secondary schooling: academic, pointing to university, or technical, pointing to work; its split matters for skills policy."]);
INDEX["GER.1.GPIA"] = IE(
 ["مؤشر تكافؤ النوع (GPIA) في الالتحاق الابتدائي = إجمالي التحاق الإناث مقسوماً على إجمالي التحاق الذكور؛ 1 يعني تكافؤاً تاماً، أقل من 1 لصالح الذكور، أعلى من 1 لصالح الإناث.",
  "Gender parity index (GPIA) in primary enrolment = girls' gross enrolment divided by boys'; 1 means exact parity, below 1 favours boys, above 1 favours girls."],
 ["زي ميزان بكفّتين: لو الرقم 1، الكفتين متساويتين؛ لو أقل، كفة الأولاد أتقل.",
  "Like a two-pan balance: if the number is 1 the pans are level; if below, the boys' pan is heavier."],
 ["كود <code>GER.1.GPIA</code>، 1971–2024 لمصر، من اليونسكو عبر HDX.",
  "Code <code>GER.1.GPIA</code>, 1971–2024 for Egypt, from UNESCO via HDX."],
 ["بيقيس عدالة الوصول بين الجنسين؛ الوصول لـ1 إنجاز، لكنه مايقولش هل النوعين بيكملوا بنفس النسبة بعد كده.",
  "It measures fairness of access between sexes; reaching 1 is an achievement, but it does not say whether both sexes then complete at the same rate."]);


/* ============================================================================
   State, tabs, header/footer, language switching
   ========================================================================== */
var TABS = [
  { id: "overview", ar: "نظرة عامة", en: "Overview" },
  { id: "series", ar: "السلاسل الزمنية", en: "Time series" },
  { id: "compare", ar: "مقارنة الدول", en: "Compare" },
  { id: "simulate", ar: "محاكاة", en: "Simulation" },
  { id: "analyses", ar: "التحليلات", en: "Analyses" },
  { id: "sources", ar: "المصادر والمنهج", en: "Sources" }
];
var state = {
  screen: "overview", ind: "CR.MOD.1", from: undefined,
  sel: { EGY: true, SAU: true, MAR: true, JOR: true, ZAF: true, TUR: false, LBY: false, SDN: false, PSE: false, ISR: false },
  sim: { ind: "CR.MOD.1", cty: "EGY", horizon: 2035, rate: null, target: null },
  anaQ: "", jump: null
};
function setHash() {
  var h = "#" + state.screen;
  if (state.screen === "series" || state.screen === "compare") h += "/" + state.ind;
  try { history.replaceState(null, "", h); } catch (e) {}
}
function readHash() {
  var h = (location.hash || "").replace(/^#/, "");
  if (!h) return;
  var parts = h.split("/");
  var sc = parts[0];
  if (sc === "a" && parts[1]) { state.screen = "analyses"; state.jump = Number(parts[1]); return; }
  for (var i = 0; i < TABS.length; i++) if (TABS[i].id === sc) state.screen = sc;
  if (parts[1] && IND[parts[1]]) state.ind = parts[1];
}
function renderTabs() {
  var box = el("tabs"); if (!box) return;
  box.innerHTML = TABS.map(function (x) {
    return '<button type="button" role="tab" id="tab-' + x.id + '" data-tab="' + x.id + '" aria-selected="' +
      (state.screen === x.id ? "true" : "false") + '">' + esc(t(x.ar, x.en)) + "</button>";
  }).join("");
}
function renderHead() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = isAr() ? "rtl" : "ltr";
  document.title = t("تعليم مصر — اليونسكو", "Egypt education — UNESCO (UIS via HDX)");
  var ti = el("appTitle"); if (ti) ti.textContent = t("تعليم مصر — اليونسكو", "Egypt education — UNESCO");
  var sub = el("appSub");
  if (sub) sub.textContent = t("اليونسكو (UIS) · عبر HDX · لقطة " + META.retrieved_utc.slice(0, 10),
                              "UNESCO Institute for Statistics · via HDX · snapshot " + META.retrieved_utc.slice(0, 10));
  var lbl = el("lblDefault"); if (lbl) lbl.textContent = t("اللغة الافتراضية", "Default language");
  document.querySelectorAll("[data-lang]").forEach(function (b) {
    b.setAttribute("aria-pressed", b.getAttribute("data-lang") === LANG ? "true" : "false");
  });
  var dl = document.querySelector("[data-deflang]");
  if (dl) dl.value = DEFLANG;
}
function setLang(l) {
  LANG = l === "en" ? "en" : "ar";
  lsSet("edu.lang", LANG);
  render();
}
function setDefLang(l) {
  DEFLANG = l === "en" ? "en" : "ar";
  lsSet("edu.deflang", DEFLANG);
  setLang(DEFLANG);
}
function renderFoot() {
  var f = el("foot"); if (!f) return;
  f.innerHTML = '<div class="foot-in">' + t(
    "المصدر: معهد اليونسكو للإحصاء (UIS) عبر منصة HDX، ترخيص CC BY-IGO. اللقطة: " + META.retrieved_utc.slice(0, 10) +
    ". البرنامج يعمل بالكامل بدون إنترنت من بيانات مخزّنة داخله، وكل رقم فيه يحمل اسم مؤشره وسنته.",
    "Source: UNESCO Institute for Statistics (UIS) via HDX, licence CC BY-IGO. Snapshot: " + META.retrieved_utc.slice(0, 10) +
    ". The app runs fully offline from data stored inside it, and every figure names its indicator and year.") + "</div>";
}

/* ============================================================================
   Part 4: screens — overview, series, compare
   ========================================================================== */
var KPI = ["GER.1", "NERT.1.CP", "CR.MOD.1", "GER.3", "GER.5T8", "ROFST.1.CP", "LR.AG15T99", "SLE.1T3"];

function kpiCard(code) {
  var L = latest(code, "EGY");
  if (!L) return '<div class="card kpi"><div class="n">' + esc(iname(code)) + "</div><div class=\"v\">—</div></div>";
  var i = IND[code];
  var v = i.kind === "count" ? bigNum(L.v) : fmt(L.v, i.dec);
  return '<div class="card kpi">' +
    '<div class="n">' + esc(iname(code)) + "</div>" +
    '<div class="v">' + v + '<span class="u">' + esc(iunit(code)) + "</span></div>" +
    prov(code, L.y, t("مصر", "Egypt")) +
    indEx(code) + "</div>";
}
function overviewFacts() {
  var items = [];
  var comp = chg("CR.MOD.1", "EGY", 1981, 9999);
  if (comp.ok) items.push(t(
    "معدل إتمام الابتدائي في مصر " + pct(comp.b) + " (" + comp.y1 + ")، وكان " + pct(comp.a) + " في " + comp.y0 + " — زيادة " + sgn(comp.d, 1) + " نقطة مئوية.",
    "Egypt's primary completion rate is " + pct(comp.b) + " (" + comp.y1 + "), up from " + pct(comp.a) + " in " + comp.y0 + " — a rise of " + sgn(comp.d, 1) + " percentage points."));
  var oos = chg("ROFST.1.CP", "EGY", 1971, 9999);
  if (oos.ok) items.push(t(
    "نسبة الأطفال خارج المدرسة (سن الابتدائي) نزلت من " + pct(oos.a) + " (" + oos.y0 + ") لـ" + pct(oos.b) + " (" + oos.y1 + ").",
    "The out-of-school rate (primary age) fell from " + pct(oos.a) + " (" + oos.y0 + ") to " + pct(oos.b) + " (" + oos.y1 + ")."));
  var ter = chg("GER.5T8", "EGY", 1971, 9999);
  if (ter.ok) items.push(t(
    "الالتحاق بالتعليم العالي (إجمالي) اتضاعف من " + pct(ter.a) + " (" + ter.y0 + ") لـ" + pct(ter.b) + " (" + ter.y1 + ")، أي " + fmt(ter.b / ter.a, 1) + " ضعفاً.",
    "Tertiary gross enrolment grew from " + pct(ter.a) + " (" + ter.y0 + ") to " + pct(ter.b) + " (" + ter.y1 + "), about " + fmt(ter.b / ter.a, 1) + " times."));
  var lit = chg("LR.AG15T99", "EGY", 1976, 9999);
  if (lit.ok) items.push(t(
    "معدل القراءة والكتابة للبالغين " + pct(lit.b) + " (" + lit.y1 + ")، من " + pct(lit.a) + " في " + lit.y0 + ".",
    "The adult literacy rate is " + pct(lit.b) + " (" + lit.y1 + "), up from " + pct(lit.a) + " in " + lit.y0 + "."));
  var gp = latest("GER.1.GPIA", "EGY");
  if (gp) items.push(t(
    "مؤشر تكافؤ النوع في الالتحاق الابتدائي " + fmt(gp.v, 2) + " (" + gp.y + ")، أي " + (gp.v >= 0.97 && gp.v <= 1.03 ? "تكافؤ فعلي بين الجنسين" : "لا يزال بعيداً عن التكافؤ") + ".",
    "The gender parity index in primary enrolment is " + fmt(gp.v, 2) + " (" + gp.y + "), i.e. " + (gp.v >= 0.97 && gp.v <= 1.03 ? "effective parity between sexes" : "still short of parity") + "."));
  return items;
}
function viewOverview() {
  var h = "<h2>" + t("تعليم مصر في أرقام", "Egypt's education in numbers") + "</h2>" +
    '<p class="lede">' + t(
      "آخر رقم نشرته اليونسكو لكل مؤشر رئيسي، مع اسم المؤشر وسنته تحت كل رقم. اضغط «شرح مبسط» تحت أي رقم لو عايز تعرف هو بيقيس إيه.",
      "The latest number UNESCO published for each headline indicator, with the indicator name and year under every figure. Open “Plain explanation” under any figure to see what it measures.") + "</p>" +
    ex("screen:overview");
  h += '<div class="grid g4">' + KPI.map(kpiCard).join("") + "</div>";

  var items = overviewFacts();
  if (items.length) {
    h += '<div class="card"><h3>' + t("جمل محسوبة من الأرقام فوق", "Sentences computed from the numbers above") + "</h3><ul class=\"plain\">" +
      items.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" +
      cap(t("كل جملة محسوبة من اللقطة المخزّنة؛ مفيش استنتاج عن الأسباب، ومفيش مقارنة بين مؤشرين مختلفين.",
            "Each sentence is computed from the stored snapshot; none infers a cause, and none compares two different indicators.")) + "</div>";
  }

  var y0 = 1971, y1 = IND["SLE.1T3"].y1;
  var pts = [];
  for (var y = y0; y <= y1; y++) pts.push([y, val("SLE.1T3", "EGY", y)]);
  h += '<div class="card"><h3>' + t("العمر المدرسي المتوقع في مصر", "School life expectancy in Egypt") + "</h3>" +
    svgLine([{ label: t("مصر", "Egypt"), color: COLORS[0], pts: pts }], { y0: y0, y1: y1, dec: 1, aria: t("العمر المدرسي المتوقع", "School life expectancy") }) +
    cap(t("مؤشر <code>SLE.1T3</code>، مصر، " + y0 + "–" + y1 + ". النقط هي السنوات المنشورة فقط.",
          "Indicator <code>SLE.1T3</code>, Egypt, " + y0 + "–" + y1 + ". Dots are published years only.")) +
    ex("chart:overview") + "</div>";

  var rows = CODES.map(function (code) {
    var c = coverage(code, "EGY");
    return [esc(iname(code)) + '<div class="prov">' + nd(code) + "</div>", c.y0 === null ? "—" : String(c.y0),
      c.y1 === null ? "—" : String(c.y1), String(c.n), c.missing.length ? '<span class="badge missing">' + c.missing.length + "</span>" : '<span class="badge">0</span>',
      c.missing.length ? c.missing.join(", ") : t("لا يوجد", "none")];
  });
  h += '<div class="card"><h3>' + t("تغطية البيانات لمصر", "Data coverage for Egypt") + "</h3>" +
    tbl([t("المؤشر", "Indicator"), t("أول سنة", "First year"), t("آخر سنة", "Last year"), t("سنوات فيها رقم", "Years with a number"),
         t("سنوات ناقصة", "Missing years"), t("السنوات الناقصة", "The missing years")], rows) +
    cap(t("محسوب من اللقطة المخزّنة. «سنوات ناقصة» هي السنوات بين أول وآخر سنة منشورة وليس فيها رقم.",
          "Computed from the stored snapshot. “Missing years” are years between the first and last published year that carry no number.")) +
    ex("table:coverage") +
    '<div class="ctl-notes">' + ex("ctl:export") + '<button type="button" class="dl" data-csv="overview">' +
    t("تنزيل جدول التغطية CSV", "Download coverage CSV") + "</button></div></div>";
  return h;
}

/* ---------------- series ---------------- */
function viewSeries() {
  var code = state.ind, i = IND[code], R = { y0: i.y0, y1: i.y1 };
  var startOpts = [R.y0].concat([1980, 1990, 2000, 2010].filter(function (y) { return y > R.y0 && y < R.y1; }));
  var from = state.from !== undefined && state.from >= R.y0 ? state.from : R.y0;
  var sel = CTC.filter(function (c) { return state.sel[c]; });
  var lines = sel.map(function (c) {
    var pts = [];
    for (var y = from; y <= R.y1; y++) pts.push([y, val(code, c, y)]);
    return { label: cname(c), color: ctyColor(c), pts: pts };
  });
  var h = "<h2>" + t("السلاسل الزمنية", "Time series") + "</h2>" +
    '<p class="lede">' + t("اختر مؤشراً ودولاً، وشوف كل سنة برقمها. الفراغات بتفضل فراغات.",
      "Pick an indicator and countries, and see every year with its number. Gaps stay gaps.") + "</p>" + ex("screen:series");
  h += '<div class="card"><div class="controls">' +
    '<div class="ctl-h"><span class="ctl-i">▦</span>' + t("اختيارات هذا الرسم", "This chart's settings") + "</div>" +
    '<div class="ctl-row"><div class="fld"><label for="indSel">' + t("المؤشر", "Indicator") + '</label><select id="indSel">' +
    CODES.map(function (c) { return '<option value="' + c + '"' + (c === code ? " selected" : "") + ">" + esc(iname(c)) + " (" + esc(iunit(c)) + ")</option>"; }).join("") +
    "</select></div>" +
    '<div class="fld"><label for="fromSel">' + t("من سنة", "From year") + '</label><select id="fromSel">' +
    startOpts.map(function (y) { return '<option value="' + y + '"' + (y === from ? " selected" : "") + ">" + y + "</option>"; }).join("") + "</select></div>" +
    '<div class="fld"><label>' + t("الدول", "Countries") + '</label><div class="chips" id="ctyChips">' +
    CTC.map(function (c) { return '<button type="button" class="chip" data-cty="' + c + '" aria-pressed="' + (state.sel[c] ? "true" : "false") + '">' + esc(cname(c)) + "</button>"; }).join("") +
    "</div></div></div>" +
    '<div class="ctl-notes">' + ex("ctl:indicator") + ex("ctl:countries") + ex("ctl:export") + "</div></div>" +
    '<div class="metric-pick"><span class="prov">' + nd(code) + " · " + esc(i.official) + " · " + esc(iunit(code)) + "</span></div>" +
    legend(lines) + svgLine(lines, { y0: from, y1: R.y1, dec: i.dec, aria: iname(code) }) +
    cap(t("مؤشر <code>" + code + "</code>، " + from + "–" + R.y1 + "، اليونسكو (UIS). النقط هي السنوات المنشورة فقط؛ الخط بيقف عند السنة الناقصة ويكمل بعدها.",
          "Indicator <code>" + code + "</code>, " + from + "–" + R.y1 + ", UNESCO (UIS). Dots are published years only; the line stops at a missing year and resumes after it.")) +
    ex("chart:series") + "</div>";

  var head = [t("السنة", "Year")].concat(sel.map(function (c) { return esc(cname(c)); }));
  var rows = [];
  for (var y = from; y <= R.y1; y++) {
    var r = [String(y)];
    sel.forEach(function (c) {
      var v = val(code, c, y);
      r.push(v === null ? { html: "—", cls: "miss" } : { html: fmt(v, i.dec), cls: "num" });
    });
    rows.push(r);
  }
  h += '<div class="card"><h3>' + t("نفس الأرقام في جدول", "The same numbers in a table") + "</h3>" + tbl(head, rows) + ex("table:series");
  var missNotes = sel.map(function (c) {
    var cv = coverage(code, c);
    if (!cv.missing.length) return null;
    return "<li><b>" + esc(cname(c)) + "</b>: " + cv.missing.length + " " + t("سنة ناقصة بين " + cv.y0 + " و" + cv.y1 + " — ", "missing years between " + cv.y0 + " and " + cv.y1 + " — ") + cv.missing.join(", ") + "</li>";
  }).filter(Boolean);
  if (missNotes.length) h += note(t("سنوات بلا رقم منشور (لم تُملأ ولم تُقدَّر هنا):", "Years with no published number (not filled, not estimated here):") + '<ul class="plain">' + missNotes.join("") + "</ul>");
  h += '<div class="ctl-notes"><button type="button" class="dl" data-csv="series">' + t("تنزيل هذه السلسلة CSV", "Download this series CSV") + "</button></div></div>";
  return h;
}

/* ---------------- compare ---------------- */
function viewCompare() {
  var code = state.ind, i = IND[code];
  var rows = rankAt(code, 9999);
  var top = rows[0], bot = rows[rows.length - 1];
  var eg = null; rows.forEach(function (r) { if (r.cty === "EGY") eg = r; });
  var h = "<h2>" + t("مقارنة الدول", "Country comparison") + "</h2>" +
    '<p class="lede">' + t("نفس المؤشر في الدول المتاحة، كل دولة بآخر سنة عندها. سنة كل رقم مكتوبة جنبه.",
      "The same indicator for the available countries, each at its own latest year. Every number carries its year.") + "</p>" + ex("screen:compare");
  h += '<div class="card"><div class="controls"><div class="ctl-h"><span class="ctl-i">▦</span>' +
    t("اختيار المؤشر", "Indicator choice") + '</div><div class="ctl-row"><div class="fld"><label for="indSelC">' +
    t("المؤشر", "Indicator") + '</label><select id="indSelC">' +
    CODES.map(function (c) { return '<option value="' + c + '"' + (c === code ? " selected" : "") + ">" + esc(iname(c)) + "</option>"; }).join("") +
    "</select></div></div><div class=\"ctl-notes\">" + ex("ctl:indicator") + ex("ctl:export") + "</div></div>" +
    '<div class="metric-pick"><span class="prov">' + nd(code) + " · " + esc(i.official) + " · " + esc(iunit(code)) + "</span></div>" +
    svgBars(rows.map(function (r) { return { label: cname(r.cty), v: r.v, year: r.y, color: ctyColor(r.cty) }; }), { dec: i.dec, aria: iname(code) }) +
    cap(t("آخر سنة متاحة لكل دولة على حدة، مؤشر <code>" + code + "</code>. الأعمدة مش كلها من نفس السنة، والمحور الرأسي بيبدأ من صفر. الدولة اللي مالهاش رقم منشور مش ظاهرة.",
          "Each country's own latest available year, indicator <code>" + code + "</code>. The bars are not all from the same year, and the axis starts at zero. A country with no published value is not shown.")) +
    ex("chart:compare") + "</div>";

  var trows = rows.map(function (r) {
    return ["<b>" + esc(cname(r.cty)) + "</b>", fmt(r.v, i.dec) + ' <span class="prov">' + esc(iunit(code)) + "</span>", String(r.y),
      String(coverage(code, r.cty).n), fmt(r.v - bot.v, i.dec), fmt(top.v - r.v, i.dec)];
  });
  h += '<div class="card"><h3>' + t("الأرقام والفرق", "The numbers and the gaps") + "</h3>" +
    tbl([t("الدولة", "Country"), t("القيمة", "Value"), t("السنة", "Year"), t("سنوات متاحة", "Years available"),
         t("الفرق عن الأقل", "Gap to lowest"), t("الفرق عن الأعلى", "Gap to highest")], trows) +
    cap(t("الفرق محسوب من القيم المعروضة في نفس الجدول، مش من سنة واحدة موحدة. المؤشرات اللي رقمها أعلى أفضل (زي الالتحاق) والمؤشرات اللي رقمها أعلى أسوأ (زي نسبة خارج المدرسة) الاتنين معروضين بنفس الشكل، والاتجاه مكتوب في شرح المؤشر.",
          "Gaps are computed from the values shown in this table, not from one common year. Indicators where higher is better (enrolment) and where higher is worse (out-of-school rate) are shown the same way; the direction is stated in the indicator's explanation.")) +
    ex("table:compare") + '<div class="ctl-notes"><button type="button" class="dl" data-csv="compare">' +
    t("تنزيل المقارنة CSV", "Download comparison CSV") + "</button></div></div>";
  return h;
}

/* ============================================================================
   Part 5: simulation (arithmetic projections, labelled as such)
   ========================================================================== */
var SIM_INDS = CODES.slice();
function histRate(code, cty) {
  var c = chg(code, cty, 0, 9999);
  if (!c.ok) return null;
  if (iadd(code)) return { mode: "add", r: c.d / c.n, c: c };
  return { mode: "mul", r: c.cagr, c: c };
}
function project(code, cty, horizon, rate) {
  var L = latest(code, cty);
  if (!L) return null;
  var base = L.v, t0 = L.y, out = [];
  for (var y = t0; y <= horizon; y++) {
    var v;
    if (iadd(code)) v = base + rate * (y - t0);
    else v = base * Math.pow(1 + rate, y - t0);
    if (v < 0) v = 0;
    out.push([y, Math.round(v * 1000) / 1000]);
  }
  return { base: base, t0: t0, pts: out };
}
function rateLabel(code) { return iadd(code) ? t("سنة لكل سنة", "years per year") : t("% في السنة", "% per year"); }
function viewSimulate() {
  var code = state.sim.ind, cty = state.sim.cty, horizon = state.sim.horizon;
  var i = IND[code], L = latest(code, cty);
  var hr = histRate(code, cty);
  if (hr && state.sim.rate === null) state.sim.rate = hr.r;
  var rate = state.sim.rate === null || state.sim.rate === undefined ? (hr ? hr.r : 0) : state.sim.rate;
  var rShown = iadd(code) ? rate : rate * 100;
  var pr = project(code, cty, horizon, rate);
  var h = "<h2>" + t("محاكاة", "Simulation") + "</h2>" +
    '<p class="lede">' + t("مش تنبؤ. ده حساب: آخر رقم مقاس، ومعدل تغيير تختاره أنت، والنتيجة معادلة ظاهرة — مش رقم منشور من اليونسكو.",
      "Not a forecast. It is arithmetic: the latest measured value, a rate of change you choose, and the result is a visible formula — not a number UNESCO published.") + "</p>" + ex("screen:simulate");
  if (!L) return h + note(t("لا توجد بيانات لهذا المؤشر في هذه الدولة.", "No data for this indicator in this country."));

  h += '<div class="card"><div class="controls">' +
    '<div class="ctl-h"><span class="ctl-i">▦</span>' + t("إعدادات المحاكاة", "Simulation settings") + "</div>" +
    '<div class="ctl-row">' +
    '<div class="fld"><label for="simInd">' + t("المؤشر", "Indicator") + '</label><select id="simInd">' +
    SIM_INDS.map(function (c) { return '<option value="' + c + '"' + (c === code ? " selected" : "") + ">" + esc(iname(c)) + "</option>"; }).join("") + "</select></div>" +
    '<div class="fld"><label for="simCty">' + t("الدولة", "Country") + '</label><select id="simCty">' +
    CTC.map(function (c) { return '<option value="' + c + '"' + (c === cty ? " selected" : "") + ">" + esc(cname(c)) + "</option>"; }).join("") + "</select></div>" +
    '<div class="fld"><label for="simRate">' + t("المعدل السنوي", "Annual rate") + " (" + rateLabel(code) + ')</label><input id="simRate" type="number" step="0.01" value="' + rShown.toFixed(2) + '" style="width:120px"></div>' +
    '<div class="fld"><label for="simHz">' + t("لسنة", "Until") + '</label><select id="simHz">' +
    [2030, 2035, 2040, 2045, 2050].filter(function (y) { return y > L.y; }).map(function (y) { return '<option value="' + y + '"' + (y === horizon ? " selected" : "") + ">" + y + "</option>"; }).join("") + "</select></div>" +
    (hr ? '<div class="fld"><label>&nbsp;</label><button type="button" class="chip" id="simHist">' + t("استخدم المعدل التاريخي (" + (iadd(code) ? hr.r : hr.r * 100).toFixed(2) + ")", "Use the historical rate (" + (iadd(code) ? hr.r : hr.r * 100).toFixed(2) + ")") + "</button></div>" : "") +
    "</div>" +
    '<div class="ctl-notes">' + ex("ctl:indicator") + ex("ctl:export") + "</div></div>" +
    '<div class="metric-pick"><span class="prov">' + nd(code) + " · " + esc(i.official) + " · " + esc(iunit(code)) + " · " +
    esc(t("أساس الإسقاط: ", "projection base: ")) + nd(String(L.y)) + "</span></div>";

  var hist = [];
  var y0 = IND[code].y0;
  for (var y = y0; y <= L.y; y++) hist.push([y, val(code, cty, y)]);
  var proj = pr.pts.filter(function (p) { return p[0] >= L.y; });
  var lines = [
    { label: t("مقاس", "Measured") + " · " + cname(cty), color: COLORS[0], pts: hist },
    { label: t("إسقاط", "Projection") + " · " + cname(cty), color: COLORS[2], pts: proj, dash: true }
  ];
  h += legend(lines) + svgLine(lines, { y0: y0, y1: horizon, dec: i.dec, aria: t("إسقاط", "Projection") }) +
    cap(t("الخط المتصل بيانات منشورة؛ المتقطع حساب من المعدل اللي في الخانة. سنة الأساس " + L.y + " هي آخر رقم مقاس.",
          "The solid line is published data; the dashed line is arithmetic from the rate in the box. The base year " + L.y + " is the last measured value.")) +
    ex("chart:sim") + "</div>";

  var end = pr.pts[pr.pts.length - 1];
  var formulaTxt = iadd(code)
    ? "value(t) = value(" + L.y + ") + g × (t − " + L.y + ")\nvalue(" + L.y + ") = " + fmt(L.v, i.dec) + "   g = " + rate.toFixed(3) + " years per year\nvalue(" + horizon + ") = " + fmt(end[1], i.dec)
    : "value(t) = value(" + L.y + ") × (1 + r)^(t − " + L.y + ")\nvalue(" + L.y + ") = " + fmt(L.v, i.dec) + "   r = " + rShown.toFixed(2) + "% per year\nvalue(" + horizon + ") = " + fmt(end[1], i.dec);
  h += '<div class="card"><h3>' + t("المعادلة والافتراضات", "The formula and the assumptions") + "</h3>" +
    formula(formulaTxt) +
    '<ul class="assump">' +
    '<li><span class="k">' + t("نقطة البداية", "Starting point") + '</span><span class="val">' + fmt(L.v, i.dec) + " " + esc(iunit(code)) + " · " + esc(t("مؤشر ", "indicator ") + code) + " · " + L.y + "</span></li>" +
    '<li><span class="k">' + t("المعدل المستخدم", "Rate used") + '</span><span class="val">' + rShown.toFixed(2) + " " + esc(rateLabel(code)) + "</span></li>" +
    '<li><span class="k">' + t("الأفق", "Horizon") + '</span><span class="val">' + horizon + " (" + (horizon - L.y) + " " + t("سنة", "years") + ")</span></li>" +
    '<li><span class="k">' + t("القيمة عند الأفق", "Value at the horizon") + '</span><span class="val">' + fmt(end[1], i.dec) + " " + esc(iunit(code)) + "</span></li>" +
    '<li><span class="k">' + t("الفرق عن الأساس", "Change from the base") + '</span><span class="val">' + sgn(end[1] - L.v, i.dec) + "</span></li>" +
    "</ul>" +
    note(t("<b>افتراضات صريحة:</b> المعدل ثابت طول المدة، ومفيش أوبئة أو حروب أو أزمات اقتصادية، ومفيش تغيير في تعريف المؤشر أو طريقة تقديره. أي واحد من دول يتغير، الرقم يتغير. ده مش إسقاط من اليونسكو ومش تنبؤ إحصائي.",
           "<b>Explicit assumptions:</b> the rate stays constant for the whole period; there are no epidemics, wars or economic shocks; and the indicator's definition and estimation method do not change. If any of those change, the number changes. This is not a UNESCO projection and not a statistical forecast."), "proj") +
    ex("method:formula") + "</div>";

  var trows = pr.pts.filter(function (p) { return (p[0] - L.y) % 5 === 0 || p[0] === L.y; }).map(function (p) {
    var measured = val(code, cty, p[0]);
    return [String(p[0]), measured === null ? { html: "—", cls: "miss" } : { html: fmt(measured, i.dec), cls: "num" },
      p[0] === L.y ? { html: "—", cls: "miss" } : { html: fmt(p[1], i.dec), cls: "num" },
      p[0] === L.y ? "—" : sgn(p[1] - L.v, i.dec)];
  });
  h += '<div class="card"><h3>' + t("القيم سنة بخمس سنين", "Values every five years") + "</h3>" +
    tbl([t("السنة", "Year"), t("مقاس", "Measured"), t("إسقاط", "Projection"), t("الفرق عن الأساس", "Change from base")], trows) +
    cap(t("عمود «مقاس» فيه رقم منشور فقط. عمود «إسقاط» حساب البرنامج، ومكتوب «—» عند سنة الأساس لأنها مش إسقاط.",
          "The “measured” column holds published numbers only. The “projection” column is the app's arithmetic, and shows a dash at the base year because that year is not a projection.")) +
    '<div class="ctl-notes"><button type="button" class="dl" data-csv="sim">' + t("تنزيل الإسقاط CSV", "Download projection CSV") + "</button></div></div>";

  var target = state.sim.target;
  if (target === null || target === undefined) target = Math.round((iadd(code) ? L.v + (horizon - L.y) * 0.1 : L.v * 1.2) * 100) / 100;
  var need = iadd(code)
    ? (target - L.v) / (horizon - L.y)
    : (L.v > 0 && target > 0 ? Math.pow(target / L.v, 1 / (horizon - L.y)) - 1 : null);
  h += '<div class="card"><h3>' + t("بالعكس: إيه المعدل المطلوب للوصول لهدف؟", "In reverse: what rate reaches a target?") + "</h3>" +
    '<div class="controls"><div class="ctl-row"><div class="fld"><label for="simTarget">' +
    t("الهدف سنة " + horizon, "Target in " + horizon) + " (" + esc(iunit(code)) + ')</label><input id="simTarget" type="number" step="0.1" value="' + target + '" style="width:130px"></div></div></div>' +
    (need === null ? note(t("الهدف لازم يكون أكبر من صفر لهذا المؤشر.", "The target must be above zero for this indicator.")) :
      figs([[t("الهدف", "Target"), fmt(target, i.dec), iunit(code), horizon + ""],
            [t("المعدل المطلوب", "Required rate"), (iadd(code) ? need : need * 100).toFixed(2), rateLabel(code), t("محسوب", "computed")],
            [t("المعدل الحالي في الخانة", "Rate in the box"), rShown.toFixed(2), rateLabel(code), t("اختيارك", "your choice")]]) +
      concl(t("لو الهدف " + fmt(target, i.dec) + " " + iunit(code) + " سنة " + horizon + "، فالمعدل المطلوب " + (iadd(code) ? need : need * 100).toFixed(2) + " " + rateLabel(code) +
        "، مقابل " + rShown.toFixed(2) + " في الخانة. الرقم محسوب من نفس المعادلة بالعكس، ومش معناه إن المعدل ده ممكن أو مستدام — ده حساب رياضي فقط.",
        "If the target is " + fmt(target, i.dec) + " " + iunit(code) + " in " + horizon + ", the required rate is " + (iadd(code) ? need : need * 100).toFixed(2) + " " + rateLabel(code) +
        ", against " + rShown.toFixed(2) + " in the box. The number comes from the same formula run backwards; it does not mean that rate is achievable or sustainable — it is arithmetic only.")));
  return h;
}

/* ============================================================================
   Part 6: analyses framework + generators, sources, CSV, wiring, self-test
   ========================================================================== */
var SECS = [], ANA = [];
function sec(id, ar, en) { SECS.push({ id: id, ar: ar, en: en }); }
function ana(o) { o.n = ANA.length + 1; ANA.push(o); return o; }
function secName(id) { for (var i = 0; i < SECS.length; i++) if (SECS[i].id === id) return t(SECS[i].ar, SECS[i].en); return ""; }
function E4(wa, we, aa, ae, ha, he, ya, ye) { return { what: [wa, we], ana: [aa, ae], where: [ha, he], why: [ya, ye] }; }
function dv(code, v) { var i = IND[code]; return i.kind === "count" ? bigNum(v) : fmt(v, i.dec); }
function whereOf(code) { return t("من اليونسكو (UIS عبر HDX)، مؤشر " + code + "، بيانات مصر المنشورة.",
                                     "From UNESCO (UIS via HDX), indicator " + code + ", Egypt's published data."); }

/* --- generator: trend first vs last --- */
function gTrend(code, sid) {
  var i = IND[code];
  ana({ sec: sid, inds: [code],
    t: ["مسار " + i.ar + ": من كام لكام", i.en + ": from where to where"],
    s: ["أول رقم منشور وآخر رقم، والفرق بينهم بالمعدل السنوي.", "The first and last published values, and the change at an annual rate."],
    ex: E4("بيحسب الفرق بين أول وآخر رقم منشور لمصر في المؤشر، ويقسمه على عدد السنين بينهم.",
           "It computes the difference between Egypt's first and last published values for the indicator and divides it by the years between them.",
           "زي ما تحسب طول طفل عند أول قياس وآخر قياس وتقسم على السنين: الناتج بيقول سرعة التغير.",
           "Like taking a child's height at the first and last measurement and dividing by the years: the result gives the speed of change.",
           whereOf(code),
           "عشان تعرف هل المؤشر اتحسن ولا اتأخر، وبأي سرعة، وتقدر تقارنه بمراحل تانية.",
           "So you can see whether the indicator improved or slipped, how fast, and compare it with other stages."),
    run: function () {
      var c = chg(code, "EGY", 0, 9999);
      if (!c.ok) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
      var per = iadd(code) ? (c.d / c.n) : c.d / c.n;
      var dir = c.d > 0 ? t("زاد", "rose") : c.d < 0 ? t("نزل", "fell") : t("ثبت", "held");
      var bad = ["ROFST.1.CP"].indexOf(code) >= 0;  /* higher is worse for this one */
      var good = (c.d > 0) !== bad;
      return {
        html: figs([[t("في " + c.y0, "In " + c.y0), dv(code, c.a), iunit(code), code + " · " + c.y0],
                    [t("في " + c.y1, "In " + c.y1), dv(code, c.b), iunit(code), code + " · " + c.y1],
                    [t("الفرق", "Change"), sgn(c.d, i.dec), iunit(code), c.y0 + "→" + c.y1],
                    [t("في السنة", "Per year"), sgn(per, 3), iunit(code) + t("/سنة", "/yr"), "(" + c.y1 + "−" + c.y0 + ") = " + c.n + " " + t("سنة", "yrs")]]),
        f: "change = " + code + "(" + c.y1 + ") − " + code + "(" + c.y0 + ") = " + fmt(c.b, i.dec) + " − " + fmt(c.a, i.dec) + " = " + fmt(c.d, i.dec) + "\nper year = change ÷ (" + c.y1 + " − " + c.y0 + ") = " + fmt(c.d / c.n, 4),
        as: t("الرقمين منشورين من اليونسكو بنفس التعريف، ومفيش تعديل. التغير محسوب كمتوسط خطي، ومش معناه إنه كان بنفس السرعة كل سنة.",
              "Both values are published by UNESCO under the same definition, with no adjustment. The change is a straight-line average and does not mean it was even each year."),
        cn: t(i.ar + " " + dir + " من " + dv(code, c.a) + " " + iunit(code) + " (" + c.y0 + ") لـ" + dv(code, c.b) + " (" + c.y1 + ")، أي " + sgn(c.d, i.dec) + " " + iunit(code) + " — " + (good ? "ده تحسن في اتجاه أفضل" : "ده تراجع في الاتجاه الأفضل") + "، بمتوسط " + sgn(per, 2) + " في السنة.",
              i.en + " " + dir + " from " + dv(code, c.a) + " " + iunit(code) + " (" + c.y0 + ") to " + dv(code, c.b) + " (" + c.y1 + "), a change of " + sgn(c.d, i.dec) + " " + iunit(code) + " — " + (good ? "an improvement in the better direction" : "a slip against the better direction") + ", averaging " + sgn(per, 2) + " per year.")
      };
    }});
}

/* --- generator: best/worst year + biggest drop --- */
function gExtremes(code, sid) {
  var i = IND[code];
  ana({ sec: sid, inds: [code],
    t: ["أفضل سنة وأسوأ سنة في " + i.ar, i.en + ": best and worst year"],
    s: ["أعلى قيمة وأدناها، وأكبر تغير في سنة واحدة.", "The highest and lowest values, and the largest single-year change."],
    ex: E4("بيدور على أعلى قيمة وأدناها في سلسلة مصر، وأكبر فرق بين سنة واللي قبلها.",
           "It finds the highest and lowest values in Egypt's series and the largest difference between one year and the year before.",
           "زي ما تبص على رسم القلب: مش بس المعدل، لكن كمان أكبر هبطة فيه ومتى حصلت.",
           "Like reading a heart trace: not only the average rate, but the deepest dip and when it happened.",
           whereOf(code),
           "السنة اللي فيها قفزة أو هبوط حاد تستاهل سؤال: تغيير تعريف؟ أزمة؟ الرقم لوحده مايجاوبش.",
           "A year with a sharp jump or drop deserves a question: a definition change, a crisis? The number alone does not answer."),
    run: function () {
      var ys = years(code, "EGY");
      if (ys.length < 3) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
      var hi = null, lo = null, big = null;
      ys.forEach(function (y) {
        var v = val(code, "EGY", y);
        if (!hi || v > hi.v) hi = { y: y, v: v };
        if (!lo || v < lo.v) lo = { y: y, v: v };
        var pv = val(code, "EGY", y - 1);
        if (pv !== null) { var d = v - pv; if (!big || Math.abs(d) > Math.abs(big.d)) big = { y: y, d: d }; }
      });
      return {
        html: figs([[t("أعلى قيمة", "Highest"), dv(code, hi.v), iunit(code), code + " · " + hi.y],
                    [t("أدنى قيمة", "Lowest"), dv(code, lo.v), iunit(code), code + " · " + lo.y],
                    [t("أكبر تغير سنوي", "Largest yearly change"), sgn(big.d, i.dec), iunit(code), (big.y - 1) + "→" + big.y]]),
        f: "best = max(" + code + "(y))\nworst = min(" + code + "(y))\nlargest jump = max|" + code + "(y) − " + code + "(y−1)|",
        as: t("كل القيم منشورة لمصر، ومفيش ملء لفراغات. التفسير (تغيير تعريف أو غيره) مش محسوب هنا.",
              "All values are published for Egypt with no gap filling. The explanation (definition change or otherwise) is not computed here."),
        cn: t("أعلى قيمة " + dv(code, hi.v) + " سنة " + hi.y + "، وأدنى قيمة " + dv(code, lo.v) + " سنة " + lo.y + ". أكبر تغير في سنة واحدة كان " + sgn(big.d, i.dec) + " " + iunit(code) + " من " + (big.y - 1) + " لـ" + big.y + "؛ القفزة دي أكبر من التغير المعتاد، وسببها مش ظاهر في الرقم نفسه.",
              "The highest value is " + dv(code, hi.v) + " in " + hi.y + " and the lowest " + dv(code, lo.v) + " in " + lo.y + ". The largest single-year change was " + sgn(big.d, i.dec) + " " + iunit(code) + " from " + (big.y - 1) + " to " + big.y + "; that jump is bigger than the usual change, and its cause is not visible in the number itself.")
      };
    }});
}

/* --- generator: Egypt rank among countries --- */
function gRank(code, sid) {
  var i = IND[code];
  ana({ sec: sid, inds: [code],
    t: ["موقع مصر بين الدول في " + i.ar, "Where Egypt ranks on " + i.en],
    s: ["الترتيب والفرق عن الأعلى والأدنى، وكل رقم بسنتنه.", "The rank, the gap to the top and bottom, and every number with its year."],
    ex: E4("بيرتب الدول اللي عندها رقم منشور بآخر قيمة لكل واحدة، ويحسب الفرق بين مصر وأعلى وأدنى دولة.",
           "It ranks the countries that have a published value by each one's latest value and computes Egypt's gap to the highest and the lowest.",
           "زي ترتيب في مسابقة، بس كل متسابق جرى في يوم مختلف، فمكتوب جنب كل نتيجة تاريخها.",
           "Like a race ranking where each runner ran on a different day, so every result carries its date.",
           whereOf(code),
           "عشان ماتقراش رقم مصر لوحده. الفرق عن الدول الشبه هو اللي بيديه معنى.",
           "So you do not read Egypt's number alone. The gap to similar countries is what gives it meaning."),
    run: function () {
      var rows = rankAt(code, 9999);
      var eg = null; rows.forEach(function (r) { if (r.cty === "EGY") eg = r; });
      if (!eg || rows.length < 2) return { html: note(t("لا توجد بيانات كافية للمقارنة.", "Not enough data to compare.")) };
      var top = rows[0], bot = rows[rows.length - 1];
      return {
        html: figs([[t("ترتيب مصر", "Egypt's rank"), String(eg.rank) + " / " + rows.length, "", code + " · " + eg.y],
                    [t("قيمة مصر", "Egypt's value"), dv(code, eg.v), iunit(code), code + " · " + eg.y],
                    [t("الأعلى", "Highest"), dv(code, top.v), iunit(code), cname(top.cty) + " · " + top.y],
                    [t("الفرق عن الأعلى", "Gap to highest"), sgn(eg.v - top.v, i.dec), iunit(code), "—"]]),
        f: "rank = position of Egypt among " + rows.length + " countries' latest values (high→low)\ngap = EGY(" + eg.y + ") − top(" + top.y + ")",
        as: t("كل دولة بآخر سنة عندها، فالسنوات مش موحدة (مصر " + eg.y + "، " + cname(top.cty) + " " + top.y + ").",
              "Each country at its own latest year, so the years are not uniform (Egypt " + eg.y + ", " + cname(top.cty) + " " + top.y + ")."),
        cn: t("مصر في المرتبة " + eg.rank + " من " + rows.length + " بـ" + dv(code, eg.v) + " " + iunit(code) + " (" + eg.y + "). أعلى دولة " + cname(top.cty) + " بـ" + dv(code, top.v) + " (" + top.y + ")، والفرق " + sgn(top.v - eg.v, i.dec) + "؛ وأدنى دولة " + cname(bot.cty) + " بـ" + dv(code, bot.v) + " (" + bot.y + ").",
              "Egypt ranks " + eg.rank + " of " + rows.length + " at " + dv(code, eg.v) + " " + iunit(code) + " (" + eg.y + "). The highest is " + cname(top.cty) + " at " + dv(code, top.v) + " (" + top.y + "), a gap of " + sgn(top.v - eg.v, i.dec) + "; the lowest is " + cname(bot.cty) + " at " + dv(code, bot.v) + " (" + bot.y + ").")
      };
    }});
}

/* --- generator: projection to a horizon at the historical rate --- */
function gProject(code, sid, horizon) {
  var i = IND[code];
  ana({ sec: sid, inds: [code],
    t: ["إسقاط " + i.ar + " لسنة " + horizon, "Projecting " + i.en + " to " + horizon],
    s: ["آخر رقم مقاس + المعدل التاريخي = قيمة متوقعة، بمعادلة ظاهرة.", "The latest measured value plus the historical rate gives an expected value, with the formula shown."],
    ex: E4("بياخد آخر رقم مقاس ويطبّق عليه المعدل التاريخي (من أول لآخر سنة) لحد سنة الأفق.",
           "It takes the latest measured value and applies the historical rate (first to last year) up to the horizon year.",
           "زي ما تمد خط الرسم اللي ماشي بنفس الميل لقدام: تقدير مفيد، مش وعد.",
           "Like extending the line you have drawn at the same slope: a useful estimate, not a promise.",
           whereOf(code),
           "عشان تشوف إلى فين ممكن يوصل المؤشر لو استمر بنفس السرعة، وتقارن ده بهدف أو ببلد تاني.",
           "So you can see where the indicator could reach if it keeps the same speed, and compare that with a target or another country."),
    run: function () {
      var L = latest(code, "EGY"), h = histRate(code, "EGY");
      if (!L || !h) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
      var pr = project(code, "EGY", horizon, h.r), end = pr.pts[pr.pts.length - 1];
      return {
        html: figs([[t("آخر مقاس", "Latest"), dv(code, L.v), iunit(code), code + " · " + L.y],
                    [t("المعدل التاريخي", "Historical rate"), (iadd(code) ? h.r : h.r * 100).toFixed(2), rateLabel(code), h.c.y0 + "→" + h.c.y1],
                    [t("إسقاط " + horizon, "Projection " + horizon), dv(code, end[1]), iunit(code), t("محسوب", "computed")],
                    [t("الفرق عن الأساس", "Change"), sgn(end[1] - L.v, i.dec), iunit(code), horizon + ""]]),
        f: iadd(code) ? "value(t) = " + fmt(L.v, i.dec) + " + " + h.r.toFixed(3) + "×(t−" + L.y + ") → value(" + horizon + ") = " + fmt(end[1], i.dec)
                      : "value(t) = " + fmt(L.v, i.dec) + "×(1+" + (h.r * 100).toFixed(2) + "%)^(t−" + L.y + ") → value(" + horizon + ") = " + fmt(end[1], i.dec),
        as: t("المعدل ثابت ومأخوذ من الماضي؛ أي تغيير في السياسة أو التعريف أو الأزمات يغيّر النتيجة. ده إسقاط حسابي مش تنبؤ اليونسكو.",
              "The rate is constant and taken from the past; any change in policy, definition or shocks changes the result. This is an arithmetic projection, not a UNESCO forecast."),
        cn: t("لو استمر " + i.ar + " بنفس معدل " + h.c.y0 + "–" + h.c.y1 + "، هيوصل " + dv(code, end[1]) + " " + iunit(code) + " سنة " + horizon + "، أي " + sgn(end[1] - L.v, i.dec) + " عن آخر رقم مقاس (" + L.y + "). النتيجة حساسة للمعدل: لو أبطأ، الفرق يقل.",
              "If " + i.en + " keeps its " + h.c.y0 + "–" + h.c.y1 + " pace, it would reach " + dv(code, end[1]) + " " + iunit(code) + " in " + horizon + ", " + sgn(end[1] - L.v, i.dec) + " from the latest measured value (" + L.y + "). The result is sensitive to the rate: a slower pace narrows the change.")
      };
    }});
}

/* --- generator: correlation over Egypt years --- */
function gCorrYears(c1, c2, sid) {
  ana({ sec: sid, inds: [c1, c2],
    t: ["ارتباط " + IND[c1].ar + " مع " + IND[c2].ar, "Correlation of " + IND[c1].en + " with " + IND[c2].en],
    s: ["معامل ارتباط بيرسون على السنوات اللي فيها المؤشرين معاً لمصر.", "A Pearson correlation over the years where both indicators are published for Egypt."],
    ex: E4("بيحسب معامل ارتباط بين المؤشرين على السنوات المشتركة، من −1 لـ+1؛ قريب من +1 يعني بيتحركوا مع بعض.",
           "It computes a correlation coefficient between the two indicators on shared years, from −1 to +1; near +1 means they move together.",
           "زي ما تلاحظ إن طول الطفل ووزنه بيزيدوا مع بعض: ارتباط، مش دليل إن واحد سبب التاني.",
           "Like noticing a child's height and weight rise together: a correlation, not proof that one causes the other.",
           t("من اليونسكو، مؤشرا " + c1 + " و" + c2 + "، السنوات المشتركة لمصر فقط.", "From UNESCO, indicators " + c1 + " and " + c2 + ", shared years for Egypt only."),
           "بيقول هل المؤشرين بيتحركوا مع بعض؛ لكنه مايقولش السبب، وممكن يكون فيه عامل تالت بيحرّك الاتنين.",
           "It says whether the two move together; but it does not give the cause, and a third factor may drive both."),
    run: function () {
      var py = pairedYears(c1, c2, "EGY");
      var r = pearson(py.map(function (p) { return [p[0], p[1]]; }));
      if (r === null) return { html: note(t("لا توجد سنوات مشتركة كافية.", "Not enough shared years.")) };
      var str = Math.abs(r) < 0.2 ? t("ضعيف جداً", "very weak") : Math.abs(r) < 0.4 ? t("ضعيف", "weak") : Math.abs(r) < 0.6 ? t("متوسط", "moderate") : Math.abs(r) < 0.8 ? t("قوي", "strong") : t("قوي جداً", "very strong");
      return {
        html: figs([[t("معامل الارتباط", "Correlation r"), fmt(r, 3), "", t("على " + py.length + " سنة", "over " + py.length + " years")],
                    [t("القوة", "Strength"), str, "", "—"],
                    [t("الاتجاه", "Direction"), (r >= 0 ? t("طردي", "positive") : t("عكسي", "negative")), "", "—"]]),
        f: "r = Pearson(" + c1 + "(y), " + c2 + "(y)) over " + py.length + " shared years = " + fmt(r, 3),
        as: t("الارتباط على مستوى البلد عبر الزمن؛ السنوات المشتركة " + py.length + ". الارتباط مش سببية، ومتأثر بالاتجاه العام للاتنين.",
              "Country-level correlation over time; " + py.length + " shared years. Correlation is not causation and is affected by the common trend of both."),
        cn: t("الارتباط بين " + IND[c1].ar + " و" + IND[c2].ar + " " + (r >= 0 ? "طردي" : "عكسي") + " و" + str + " (r = " + fmt(r, 2) + "). يعني الاتنين بيتحركوا " + (r >= 0 ? "في نفس الاتجاه" : "في اتجاهين متعاكسين") + "، لكن ده مش دليل إن واحد سبب التاني.",
              "The correlation between " + IND[c1].en + " and " + IND[c2].en + " is " + (r >= 0 ? "positive" : "negative") + " and " + str + " (r = " + fmt(r, 2) + "). They move " + (r >= 0 ? "together" : "in opposite directions") + ", but that is not evidence that one causes the other.")
      };
    }});
}

/* --- generator: Egypt vs median of countries --- */
function gMedian(code, sid) {
  var i = IND[code];
  ana({ sec: sid, inds: [code],
    t: ["مصر مقابل وسيط الدول في " + i.ar, "Egypt versus the countries' median on " + i.en],
    s: ["قيمة مصر مقابل الوسيط، والفرق، وعدد الدول الأعلى منها.", "Egypt's value against the median, the gap, and how many countries are above it."],
    ex: E4("بيحسب وسيط آخر قيمة للدول المتاحة، ويقارن بيه مصر.",
           "It computes the median of the available countries' latest values and compares Egypt with it.",
           "زي ما تقارن درجة طالب بمتوسط الفصل بدل ما تبص على الدرجة لوحدها.",
           "Like comparing a student's mark with the class median instead of looking at the mark alone.",
           whereOf(code),
           "الوسيط بيقول موقع مصر في نص المجموعة، بعيد عن تأثير الدول الشاذة.",
           "The median shows where Egypt sits in the middle of the group, away from the pull of outliers."),
    run: function () {
      var rows = rankAt(code, 9999), eg = null;
      rows.forEach(function (r) { if (r.cty === "EGY") eg = r; });
      if (!eg || rows.length < 3) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
      var med = median(rows.map(function (r) { return r.v; }));
      var above = rows.filter(function (r) { return r.v > eg.v; }).length;
      return {
        html: figs([[t("مصر", "Egypt"), dv(code, eg.v), iunit(code), code + " · " + eg.y],
                    [t("وسيط الدول", "Countries' median"), dv(code, med), iunit(code), rows.length + " " + t("دولة", "countries")],
                    [t("الفرق عن الوسيط", "Gap to median"), sgn(eg.v - med, i.dec), iunit(code), "—"],
                    [t("دول أعلى من مصر", "Countries above Egypt"), String(above) + " / " + (rows.length - 1), "", "—"]]),
        f: "median = middle of " + rows.length + " latest values\ngap = EGY − median = " + fmt(eg.v, i.dec) + " − " + fmt(med, i.dec),
        as: t("كل دولة بآخر سنة عندها؛ الوسيط مش متوسط مرجّح بالسكان.", "Each country at its own latest year; the median is not population-weighted."),
        cn: t("مصر بـ" + dv(code, eg.v) + " " + iunit(code) + " مقابل وسيط " + dv(code, med) + "، أي " + sgn(eg.v - med, i.dec) + "؛ و" + above + " من " + (rows.length - 1) + " دولة أعلى منها. " + (eg.v >= med ? "فمصر في النص الأعلى من المجموعة." : "فمصر في النص الأدنى من المجموعة."),
              "Egypt at " + dv(code, eg.v) + " " + iunit(code) + " against a median of " + dv(code, med) + ", a gap of " + sgn(eg.v - med, i.dec) + "; " + above + " of " + (rows.length - 1) + " countries are above it. " + (eg.v >= med ? "So Egypt is in the upper half of the group." : "So Egypt is in the lower half of the group."))
      };
    }});
}

/* --- generator: coverage / data quality note --- */
function gCoverage(code, sid) {
  var i = IND[code], cv = coverage(code, "EGY");
  ana({ sec: sid, inds: [code],
    t: ["جودة بيانات " + i.ar + " لمصر", "Data coverage of " + i.en + " for Egypt"],
    s: ["عدد السنوات المنشورة والسنوات الناقصة بين أول وآخر سنة.", "The number of published years and the missing years between the first and last."],
    ex: E4("بيعد السنوات اللي فيها رقم والسنوات الناقصة، عشان تعرف تعتمد على المؤشر في رسم سنة بسنة ولا لأ.",
           "It counts the years with a number and the missing years, so you know whether the indicator is reliable for a year-by-year line.",
           "زي كشف حضور: كام حصة اتسجلت وكام فاضية قبل ما تعتمد على السجل.",
           "Like an attendance sheet: how many sessions were recorded and how many are blank before you rely on the record.",
           whereOf(code),
           "المؤشر اللي فيه فراغات كبيرة ماينفعش ترسم عليه خط سنة بسنة كأنه متصل.",
           "An indicator with big gaps cannot be drawn as a continuous year-by-year line."),
    run: function () {
      if (!cv.n) return { html: note(t("لا توجد بيانات.", "No data.")) };
      var density = cv.n / cv.span;
      return {
        html: figs([[t("سنوات فيها رقم", "Years with a number"), String(cv.n), "", cv.y0 + "–" + cv.y1],
                    [t("سنوات ناقصة", "Missing years"), String(cv.missing.length), "", cv.missing.length ? cv.missing.join(", ") : t("لا يوجد", "none")],
                    [t("الكثافة", "Density"), pct(density * 100, 0), "", t("من السنوات بين الطرفين", "of the years between the ends")]]),
        f: "density = years with a value ÷ (last − first + 1) = " + cv.n + " ÷ " + cv.span + " = " + fmt(density, 2),
        as: t("الفراغ معناه «مش منشور»، ومش صفر، ومفيش أي ملء هنا.", "A gap means “not published”, not zero, and nothing is filled here."),
        cn: t(i.ar + " فيه " + cv.n + " سنة برقم من " + cv.y0 + " لـ" + cv.y1 + " (كثافة " + pct(density * 100, 0) + ")، و" + cv.missing.length + " سنة ناقصة. " + (density >= 0.9 ? "البيانات كاملة تقريباً، ينفع خط سنة بسنة." : "فيه فراغات، فلازم تتأكد من السنة قبل ما تنقل رقم."),
              i.en + " has " + cv.n + " years with a number from " + cv.y0 + " to " + cv.y1 + " (density " + pct(density * 100, 0) + "), and " + cv.missing.length + " missing years. " + (density >= 0.9 ? "The data are almost complete; a year-by-year line is fine." : "There are gaps, so check the year before quoting a number."))
      };
    }});
}

/*__ANALYSES__*/

function anaBody(a) {
  var r = a.run();
  var h = r.html || "";
  if (r.f) h += formula(r.f);
  if (r.as) h += cap("<b>" + t("الافتراض", "Assumption") + ":</b> " + r.as);
  if (r.cn) h += concl(r.cn);
  return h;
}
function provInline(inds) {
  if (!inds || !inds.length) return "";
  return inds.map(function (c) {
    var L = latest(c, "EGY");
    return nd(c) + " (" + esc(iname(c)) + (L ? ", " + t("آخر سنة ", "latest ") + L.y : "") + ")";
  }).join(" · ") + " · " + esc(t(META.publisher_ar, META.publisher_en));
}
function anaExplain(a) {
  var e = a.ex;
  if (!e) return "";
  return '<details class="explain"><summary>' + t("شرح مبسط", "Plain explanation") + '</summary><div class="ex-body">' +
    '<p><span class="ex-l">' + t("ما الذي يقيسه", "What it measures") + "</span>" + t(e.what[0], e.what[1]) + "</p>" +
    '<p><span class="ex-l">' + t("مثال من الحياة", "An everyday analogy") + "</span>" + t(e.ana[0], e.ana[1]) + "</p>" +
    '<p><span class="ex-l">' + t("من أين تأتي الأرقام", "Where the numbers come from") + "</span>" +
      (e.where ? t(e.where[0], e.where[1]) : provInline(a.inds)) + "</p>" +
    '<p><span class="ex-l">' + t("لماذا يهم", "Why it matters") + "</span>" + t(e.why[0], e.why[1]) + "</p>" +
    "</div></details>";
}
function anaCard(a) {
  var lbl = t("نسخ رابط التحليل ", "Copy link to analysis ");
  return '<section class="ana" id="a' + a.n + '" data-n="' + a.n + '" data-sec="' + a.sec + '">' +
    '<div class="ana-h"><span class="ana-n" aria-hidden="true">' + a.n + "</span>" +
    '<div><h4 class="ana-t">' + esc(t(a.t[0], a.t[1])) + "</h4>" +
    '<div class="ana-s">' + esc(t(a.s[0], a.s[1])) + "</div></div>" +
    '<button type="button" class="ana-link" data-copy="' + a.n + '" title="' + esc(lbl + a.n) + '" aria-label="' + esc(lbl + a.n) + '">' +
    t("رابط", "Link") + "</button></div>" +
    '<div class="ana-b">' + anaBody(a) + "</div>" + anaExplain(a) + "</section>";
}
function normQ(s) {
  return String(s || "").toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/\s+/g, " ").trim();
}
function viewAnalyses() {
  var h = "<h2>" + t("التحليلات المرقّمة", "Numbered analyses") + "</h2>" +
    '<p class="lede">' + t("كل تحليل بيحسب أرقامه من اللقطة المخزّنة، وبيعرض المعادلة والافتراض، وينتهي بخلاصة مستخرجة من الأرقام. مفيش استنتاج عن الأسباب.",
      "Each analysis computes its figures from the stored snapshot, shows the formula and the assumption, and ends with a conclusion drawn from the numbers. None infers causes.") + "</p>" + ex("screen:analyses");
  h += '<div class="card"><div class="controls"><div class="ctl-row"><div class="fld" style="flex:1 1 320px">' +
    '<label for="anaQ">' + t("ابحث في التحليلات", "Search the analyses") + '</label>' +
    '<input id="anaQ" type="search" value="' + esc(state.anaQ) + '" placeholder="' +
    esc(t("مثال: إتمام، قراءة، معلمين، 12", "e.g. completion, literacy, teachers, 12")) + '" style="width:100%"></div></div>' +
    '<div class="ctl-notes">' + ex("ctl:export") + "</div></div>";
  h += '<div class="toc">';
  SECS.forEach(function (s) {
    var list = ANA.filter(function (a) { return a.sec === s.id; });
    if (!list.length) return;
    h += '<div class="toc-s"><div class="toc-h">' + esc(t(s.ar, s.en)) + " · " + list.length + "</div><div class=\"toc-l\">" +
      list.map(function (a) { return '<a href="#a' + a.n + '" data-goto="' + a.n + '"><span class="toc-n">' + a.n + "</span>" + esc(t(a.t[0], a.t[1])) + "</a>"; }).join("") +
      "</div></div>";
  });
  h += "</div></div>";
  SECS.forEach(function (s) {
    var list = ANA.filter(function (a) { return a.sec === s.id; });
    if (!list.length) return;
    h += '<div class="sec-h"><h3>' + esc(t(s.ar, s.en)) + "</h3><span><bdi>" + list[0].n + "–" + list[list.length - 1].n + "</bdi></span></div>";
    list.forEach(function (a) {
      a._q = normQ([a.n, a.t[0], a.t[1], a.s[0], a.s[1], (a.inds || []).join(" ")].join(" "));
      h += anaCard(a);
    });
  });
  return h;
}
function applyAnaFilter() {
  var q = normQ(state.anaQ);
  ANA.forEach(function (a) {
    var card = el("a" + a.n); if (!card) return;
    var show = !q || (a._q && a._q.indexOf(q) >= 0);
    card.style.display = show ? "" : "none";
  });
  document.querySelectorAll(".sec-h").forEach(function (sh) {
    var nx = sh.nextElementSibling, any = false;
    while (nx && nx.classList && nx.classList.contains("ana")) {
      if (nx.style.display !== "none") any = true;
      nx = nx.nextElementSibling;
    }
    sh.style.display = any ? "" : "none";
  });
}

/* ---------------- sources & method ---------------- */
function viewSources() {
  var vals = 0, inds = CODES.length;
  CODES.forEach(function (c) { CTC.forEach(function (k) { vals += years(c, k).length; }); });
  var h = "<h2>" + t("المصادر والمنهج", "Sources and method") + "</h2>" +
    '<p class="lede">' + t("مين نشر البيانات، إزاي اتسحبت، وإيه اللي هي مش بتقوله.", "Who published the data, how it was downloaded, and what it does not say.") + "</p>" +
    ex("screen:sources");
  h += '<div class="card"><h3>' + t("المصدر", "The source") + "</h3>" +
    '<ul class="assump">' +
    '<li><span class="k">' + t("الناشر", "Publisher") + '</span><span class="val">' + esc(t(META.publisher_ar, META.publisher_en)) + "</span></li>" +
    '<li><span class="k">' + t("البوابة", "Portal") + '</span><span class="val"><a href="' + esc(META.portal) + '" target="_blank" rel="noopener">' + esc(META.portal) + "</a></span></li>" +
    '<li><span class="k">' + t("الترخيص كما تعلنه HDX", "Licence as HDX states it") + '</span><span class="val">' + esc(META.licence) + "</span></li>" +
    '<li><span class="k">' + t("تاريخ سحب اللقطة", "Snapshot downloaded") + '</span><span class="val">' + esc(META.retrieved_utc) + "</span></li>" +
    '<li><span class="k">' + t("حجم اللقطة", "Snapshot size") + '</span><span class="val">' + inds + " " + t("مؤشراً · ", "indicators · ") + CTC.length + " " + t("دولة · ", "countries · ") + vals + " " + t("قيمة", "values") + "</span></li>" +
    "</ul>" + ex("method:source") +
    note(t("الترخيص <b>CC BY-IGO</b> (نسبة العمل لمنظمة حكومية دولية) معناه: لازم تنسب العمل لليونسكو، وتحط رابط الترخيص، وتوضّح أي تعديل. الترخيص <b>يسمح بالاستخدام التجاري</b> بشرط نسبة العمل، على عكس ترخيص غير تجاري. مفيش أي ضمانات على البيانات.",
           "The <b>CC BY-IGO</b> licence (Attribution for Intergovernmental Organisations) requires crediting UNESCO, linking the licence, and noting any changes. It <b>permits commercial use</b> with attribution, unlike a non-commercial licence. No warranties are given for the data.")) + "</div>";

  var dsrows = META.datasets.map(function (d) {
    return [esc(CTY[d.iso] ? t(CTY[d.iso].ar, CTY[d.iso].en) : d.iso), esc(d.title), esc(String(d.last_modified).slice(0, 10)), nd(d.iso)];
  });
  h += '<div class="card"><h3>' + t("ملفات HDX المستخدمة (دولة لكل ملف)", "HDX files used (one per country)") + "</h3>" +
    tbl([t("الدولة", "Country"), t("اسم مجموعة البيانات", "Dataset title"), t("آخر تحديث على HDX", "HDX last update"), t("الرمز", "Code")], dsrows) +
    cap(t("كل دولة من مجموعة «Education Indicators» الخاصة بها على HDX، وكلها من نفس ناشر اليونسكو (UIS) وبنفس أكواد المؤشرات. مصر هي المصدر المسمّى؛ باقي الدول بنفس العائلة. تركيا ملفها أقدم (2021) فتكون بياناتها أقل حداثة.",
          "Each country from its own HDX “Education Indicators” dataset, all from the same UNESCO (UIS) publisher with identical indicator codes. Egypt is the named source; the rest are the same family. Türkiye's file is older (2021), so its data are less recent.")) + "</div>";

  var list = CODES.map(function (c) {
    var i = IND[c], cv = coverage(c, "EGY");
    return '<div class="ind-row"><div><b>' + esc(i.en) + '</b><div class="prov">' + nd(c) + " · " + esc(i.unit_en) +
      '</div><div class="prov">' + esc(i.ar) + "</div></div>" +
      '<div class="prov">' + t("السنوات", "Years") + ": " + i.egy_y0 + "–" + i.egy_y1 + "<br>" +
      t("قيم لمصر", "Egypt values") + ": " + cv.n + "<br>" +
      t("سنوات ناقصة", "Missing years") + ": " + (cv.missing.length ? cv.missing.join(", ") : t("لا يوجد", "none")) + "</div>" +
      '<div class="prov">' + esc(t("الاسم الرسمي: ", "Official name: ")) + esc(i.official) +
      (i.note_ar || i.note_en ? "<br>" + esc(t(i.note_ar, i.note_en)) : "") +
      (i.egy_est ? "<br>" + esc(t("منها " + i.egy_est + " قيمة تقديرية (UIS_EST).", i.egy_est + " values are UIS estimates (UIS_EST).")) : "") + "</div></div>";
  }).join("");
  h += '<div class="card"><h3>' + t("المؤشرات المستخدمة كما تسميها اليونسكو", "The indicators, as UNESCO names them") + "</h3>" +
    '<div class="ind-list">' + list + "</div>" +
    cap(t("الأسماء الرسمية منقولة كما هي من اليونسكو؛ الأسماء العربية ترجمة هذا البرنامج. كل مؤشر «للجنسين» إلا لو مكتوب غير ذلك في اسمه (زي نسبة المعلمات أو معدل الإناث).",
          "Official names are copied from UNESCO as they are; the Arabic names are this app's translation. Every indicator is “both sexes” unless its name says otherwise (such as the female-teacher share or the female literacy rate).")) + "</div>";

  h += '<div class="card"><h3>' + t("إزاي اتسحبت البيانات", "How the data were downloaded") + "</h3>" +
    "<p>" + t("نُزّلت ملفات CSV لكل دولة من HDX (مصدرها خدمة البيانات الكبيرة لمعهد اليونسكو للإحصاء)، واتخزنت قيم كل مؤشر لمصر والدول المقارنة في الملف نفسه. مفيش أي طلب شبكة وقت التشغيل.",
      "The per-country CSV files were downloaded from HDX (sourced from the UIS bulk-data service), and the values for every indicator, for Egypt and the comparison countries, were stored inside the file. There is no network request at run time.") + "</p>" +
    formula("GET https://data.humdata.org/dataset/<dataset-id>/resource/<resource-id>/download/sdg_data_<iso>.csv\nGET .../opri_data_<iso>.csv\nGET .../dem_data_<iso>.csv\n# one dataset per country; Egypt = unesco-data-for-egypt") +
    cap(t("الروابط الكاملة لكل ملف موجودة في مجلد data/raw داخل حزمة المصدر المرفقة.", "The full link for each file is in the data/raw folder of the attached source package.")) + "</div>";

  h += '<div class="card"><h3>' + t("حدود لازم تعرفها", "Limits you should know") + "</h3>" +
    '<ul class="plain">' +
    "<li>" + t("<b>بيانات نموذجية:</b> معدلات إتمام الابتدائي والإعدادي والثانوي (CR.MOD.*) محسوبة بنماذج من اليونسكو، مش عدّ مسح سنة بسنة.",
               "<b>Modelled data:</b> the primary, lower- and upper-secondary completion rates (CR.MOD.*) are UIS model estimates, not survey-year counts.") + "</li>" +
    "<li>" + t("<b>آخر سنة قديمة:</b> الإنفاق على التعليم كنسبة من الناتج المحلي آخر سنة منشورة 2008، فمابيوصفش الوضع الحالي.",
               "<b>An old latest year:</b> education spending as % of GDP has 2008 as its latest published year, so it does not describe the present.") + "</li>" +
    "<li>" + t("<b>فراغات:</b> بعض المؤشرات سنوية كاملة، وبعضها سنوات مسح بس (زي القراءة والكتابة)، والفراغات مسرودة بالاسم.",
               "<b>Gaps:</b> some indicators are complete annual series, others only survey years (such as literacy), and the gaps are listed by name.") + "</li>" +
    "<li>" + t("<b>قفزات التعريف:</b> أحياناً الرقم يقفز سنة معينة لأن تعريف المؤشر أو طريقة تجميعه اتغيرت، مش لأن الواقع اتغير بنفس الحجم.",
               "<b>Definition jumps:</b> sometimes a number jumps in a year because the indicator's definition or aggregation changed, not because reality changed by that amount.") + "</li>" +
    "<li>" + t("<b>مفيش سبب:</b> البرنامج بيوصف وبيحسب، ومابيقولش إن حاجة سببت حاجة. ارتباط رقمين مش دليل إن واحد سبب التاني.",
               "<b>No causes:</b> the app describes and computes; it does not say one thing caused another. Two numbers moving together is not evidence of cause.") + "</li>" +
    "<li>" + t("<b>مش تقييم مدرسة:</b> الأرقام على مستوى البلد، ومش تنفع لتقييم مدرسة أو طالب بعينه.",
               "<b>Not a school rating:</b> the numbers are country-level and cannot rate a particular school or student.") + "</li>" +
    "</ul>" + ex("method:limits") + "</div>";

  h += '<div class="card"><h3>' + t("تحقق بنفسك", "Check it yourself") + "</h3>" +
    "<p>" + t("أي رقم في البرنامج تقدر تتأكد منه: افتح صفحة مجموعة البيانات على HDX، نزّل ملف CSV، دوّر على كود المؤشر والسنة، وقارن. جدول التغطية في صفحة النظرة العامة بيقول أي سنين موجودة.",
      "Any number in the app can be checked: open the dataset page on HDX, download the CSV, find the indicator code and year, and compare. The coverage table on the overview screen says which years exist.") + "</p>" +
    '<div class="ctl-notes"><button type="button" class="dl" data-csv="sources">' + t("تنزيل كل البيانات CSV", "Download all data as CSV") + "</button></div></div>";
  return h;
}

/* ---------------- CSV builders ---------------- */
function csvRows(which) {
  var rows = [];
  if (which === "sources" || which === "overview") {
    rows.push(["indicator_code", "indicator_ar", "indicator_en", "unit_ar", "unit_en", "country", "year", "value"]);
    CODES.forEach(function (c) {
      CTC.forEach(function (k) {
        years(c, k).forEach(function (y) { rows.push([c, IND[c].ar, IND[c].en, IND[c].unit_ar, IND[c].unit_en, k, y, val(c, k, y)]); });
      });
    });
    if (which === "overview") {
      var out = [["indicator_code", "indicator_ar", "indicator_en", "unit", "latest_year", "latest_value", "first_year", "years_with_value", "missing_years"]];
      CODES.forEach(function (c) {
        var L = latest(c, "EGY"), cv = coverage(c, "EGY");
        out.push([c, IND[c].ar, IND[c].en, IND[c].unit_en, L ? L.y : "", L ? L.v : "", cv.y0 === null ? "" : cv.y0, cv.n, cv.missing.length]);
      });
      return out;
    }
    return rows;
  }
  if (which === "series") {
    var from = state.from || IND[state.ind].y0;
    rows.push(["indicator_code", "indicator_en", "country", "year", "value"]);
    CTC.filter(function (c) { return state.sel[c]; }).forEach(function (k) {
      years(state.ind, k).forEach(function (y) { if (y >= from) rows.push([state.ind, IND[state.ind].en, k, y, val(state.ind, k, y)]); });
    });
    return rows;
  }
  if (which === "compare") {
    rows.push(["indicator_code", "indicator_en", "country", "latest_year", "latest_value", "years_available"]);
    rankAt(state.ind, 9999).forEach(function (r) { rows.push([state.ind, IND[state.ind].en, r.cty, r.y, r.v, coverage(state.ind, r.cty).n]); });
    return rows;
  }
  if (which === "sim") {
    var code = state.sim.ind, cty = state.sim.cty, L = latest(code, cty);
    var hr2 = histRate(code, cty);
    var rate = state.sim.rate === null || state.sim.rate === undefined ? (hr2 ? hr2.r : 0) : state.sim.rate;
    var pr = project(code, cty, state.sim.horizon, rate);
    rows.push(["indicator_code", "indicator_en", "country", "year", "measured", "projection", "rate_per_year"]);
    pr.pts.forEach(function (p) {
      rows.push([code, IND[code].en, cty, p[0], val(code, cty, p[0]) === null ? "" : val(code, cty, p[0]), p[0] === L.y ? "" : p[1], iadd(code) ? rate : rate * 100]);
    });
    return rows;
  }
  return rows;
}
function view() {
  switch (state.screen) {
    case "series": return viewSeries();
    case "compare": return viewCompare();
    case "simulate": return viewSimulate();
    case "analyses": return viewAnalyses();
    case "sources": return viewSources();
    default: return viewOverview();
  }
}
var ERRORS = [];
window.addEventListener("error", function (e) { ERRORS.push(String(e.message || e.error || "error")); });

function render() {
  renderHead();
  renderTabs();
  var v = el("view");
  v.innerHTML = view();
  renderFoot();
  if (state.screen === "analyses") {
    applyAnaFilter();
    var q = el("anaQ");
    if (q) q.addEventListener("input", function () { state.anaQ = q.value; applyAnaFilter(); });
    if (state.jump) {
      var card = el("a" + state.jump);
      if (card) setTimeout(function () { card.scrollIntoView({ block: "start" }); }, 30);
      state.jump = null;
    }
  }
  setHash();
}

/* ---------------- events ---------------- */
document.addEventListener("click", function (ev) {
  var b = ev.target.closest ? ev.target.closest("[data-tab],[data-lang],[data-cty],[data-csv],[data-goto],[data-copy]") : null;
  if (!b) return;
  if (b.hasAttribute("data-tab")) { state.screen = b.getAttribute("data-tab"); render(); window.scrollTo(0, 0); return; }
  if (b.hasAttribute("data-lang")) { setLang(b.getAttribute("data-lang")); return; }
  if (b.hasAttribute("data-cty")) {
    var c = b.getAttribute("data-cty");
    if (c === "EGY") { state.sel.EGY = true; }
    else state.sel[c] = !state.sel[c];
    var any = CTC.some(function (k) { return k !== "EGY" && state.sel[k]; });
    if (!any) state.sel.EGY = true;
    render(); return;
  }
  if (b.hasAttribute("data-csv")) {
    var w = b.getAttribute("data-csv");
    var nm = "egypt-education-" + w + "-" + new Date().toISOString().slice(0, 10) + ".csv";
    csvDownload(nm, csvRows(w));
    return;
  }
  if (b.hasAttribute("data-goto")) {
    var n = b.getAttribute("data-goto");
    var card2 = el("a" + n);
    if (card2) card2.scrollIntoView({ block: "start" });
    return;
  }
  if (b.hasAttribute("data-copy")) {
    var nn = b.getAttribute("data-copy");
    var url = location.href.split("#")[0] + "#a" + nn;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { toast(t("تم نسخ الرابط", "Link copied")); }, function () { toast(url); });
    else toast(url);
    return;
  }
});
document.addEventListener("change", function (ev) {
  var x = ev.target;
  if (x.id === "indSel") { state.ind = x.value; state.from = undefined; render(); return; }
  if (x.id === "indSelC") { state.ind = x.value; render(); return; }
  if (x.id === "fromSel") { state.from = Number(x.value); render(); return; }
  if (x.id === "simInd") { state.sim.ind = x.value; state.sim.rate = null; state.sim.target = null; render(); return; }
  if (x.id === "simCty") { state.sim.cty = x.value; state.sim.rate = null; render(); return; }
  if (x.id === "simHz") { state.sim.horizon = Number(x.value); state.sim.target = null; render(); return; }
  if (x.id === "simRate") { state.sim.rate = iadd(state.sim.ind) ? Number(x.value) : Number(x.value) / 100; render(); return; }
  if (x.id === "simTarget") { state.sim.target = Number(x.value); render(); return; }
  if (x.hasAttribute("data-deflang")) { setDefLang(x.value); return; }
});
window.addEventListener("hashchange", function () { readHash(); render(); });

/* ---------------- boot ---------------- */
function boot() {
  var m = /[?&]lang=(ar|en)/.exec(location.search);
  if (m) { LANG = m[1]; lsSet("edu.lang", LANG); }
  var dl = document.querySelector("[data-deflang]");
  if (dl) dl.value = DEFLANG;
  document.querySelectorAll("[data-lang]").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); });
  });
  if (dl) dl.addEventListener("change", function () { setDefLang(dl.value); });
  readHash();
  render();
  if (/[?&]selftest=1/.test(location.search)) selfTest();
}
function selfTest() {
  var rep = { errors: [], steps: 0, langs: {} };
  var tabIds = TABS.map(function (x) { return x.id; });
  ["ar", "en"].forEach(function (lg) {
    LANG = lg; render();
    var r = { screens: {}, analyses: 0, details: 0, charts: 0, tables: 0 };
    tabIds.forEach(function (id) {
      state.screen = id; render();
      var v = el("view");
      var txt = v.textContent || "";
      r.screens[id] = { chars: txt.length, charts: v.querySelectorAll("svg.chart").length, tables: v.querySelectorAll("table").length, expl: v.querySelectorAll("details.explain").length };
      r.charts += v.querySelectorAll("svg.chart").length;
      r.tables += v.querySelectorAll("table").length;
      rep.steps++;
    });
    state.screen = "analyses"; render();
    ANA.forEach(function (a) {
      var card = el("a" + a.n);
      if (card && (card.textContent || "").length > 120) r.analyses++;
      var d = card ? card.querySelectorAll("details.explain").length : 0;
      r.details += d;
    });
    document.querySelectorAll("details.explain").forEach(function (x) { x.open = true; rep.steps++; });
    if (state.screen === "analyses") {
      var q = el("anaQ"); if (q) { q.value = "إتمام"; q.dispatchEvent(new Event("input", { bubbles: true })); rep.steps++; }
    }
    state.screen = "series"; state.ind = "GER.1"; render();
    var s = el("indSel"); if (s) { s.value = "CR.MOD.1"; s.dispatchEvent(new Event("change", { bubbles: true })); rep.steps++; }
    var fs = el("fromSel"); if (fs) { fs.value = fs.options[Math.min(1, fs.options.length - 1)].value; fs.dispatchEvent(new Event("change", { bubbles: true })); rep.steps++; }
    var chip = document.querySelector('[data-cty="MAR"]'); if (chip) { chip.click(); rep.steps++; }
    state.screen = "simulate"; render();
    ["simCty", "simHz", "simInd"].forEach(function (id) {
      var x = el(id);
      if (x) { x.value = x.options[x.options.length - 1].value; x.dispatchEvent(new Event("change", { bubbles: true })); rep.steps++; }
    });
    var rr = el("simRate");
    if (rr) { rr.value = "0.05"; rr.dispatchEvent(new Event("change", { bubbles: true })); rep.steps++; }
    var hb = el("simHist"); if (hb) { hb.click(); rep.steps++; }
    rep.langs[lg] = r;
  });
  rep.errors = ERRORS.slice();
  rep.counts = { analyses: ANA.length, sections: SECS.length, indicators: CODES.length, countries: CTC.length };
  var pre = document.createElement("pre");
  pre.id = "selftest";
  pre.textContent = "SELFTEST " + JSON.stringify(rep);
  document.body.appendChild(pre);
  window.__SELFTEST__ = rep;
}
boot();
})();
