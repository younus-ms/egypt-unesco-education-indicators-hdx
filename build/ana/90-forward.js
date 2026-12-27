/* Section: forward — projections and scenarios */
sec("fwd", "إلى الأمام: إسقاطات وسيناريوهات", "Forward: projections and scenarios");
["GER.1", "NERT.1.CP", "CR.MOD.1", "CR.MOD.3", "GER.5T8", "ROFST.1.CP", "LR.AG15T99", "SLE.1T3", "NER.02.CP", "GER.2", "GER.3", "TRTP.1"]
  .forEach(function (c) { gProject(c, "fwd", 2035); });

/* bespoke: years to reach 100% primary completion at the historical pace */
ana({ sec: "fwd", inds: ["CR.MOD.1"],
  t: ["كام سنة عشان إتمام الابتدائي يوصل 100%؟", "How many years to reach 100% primary completion?"],
  s: ["الزمن اللازم للوصول لـ100% بالمعدل التاريخي.", "The time needed to reach 100% at the historical rate."],
  ex: E4("بياخد آخر معدل إتمام ابتدائي والمعدل التاريخي، ويحسب كام سنة يحتاج للوصول لـ100%.",
         "It takes the latest primary completion rate and the historical rate, and computes how many years to reach 100%.",
         "زي ما تسأل: لو بتحسن بنفس السرعة، بعد قد إيه توصل للدرجة النهائية؟",
         "Like asking: if you improve at the same speed, how long to reach full marks?",
         "من اليونسكو، مؤشر CR.MOD.1، مصر.", "From UNESCO, indicator CR.MOD.1, Egypt."),
  run: function () {
    var c = chg("CR.MOD.1", "EGY", 0, 9999);
    if (!c.ok) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
    var g = c.d / c.n;  /* points per year */
    var need = g > 0 ? (100 - c.b) / g : null;
    return {
      html: figs([[t("آخر قيمة", "Latest"), pct(c.b), "", c.y1],
                  [t("المعدل السنوي", "Annual gain"), sgn(g, 2), t("نقطة/سنة", "pts/yr"), "—"],
                  [t("سنوات لـ100%", "Years to 100%"), need ? fmt(need, 1) : t("لا يصل", "not reached"), t("سنة", "years"), "—"]]),
      f: "g = (" + fmt(c.b, 1) + " − " + fmt(c.a, 1) + ") ÷ " + c.n + " = " + fmt(g, 3) + " pts/yr\nyears = (100 − " + fmt(c.b, 1) + ") ÷ g = " + (need ? fmt(need, 1) : "—"),
      as: t("المعدل ثابت، والحد الأعلى 100%؛ حساب حسابي فقط.", "The rate is constant and the ceiling is 100%; arithmetic only."),
      cn: t(need ? ("بمعدل " + sgn(g, 2) + " نقطة في السنة، إتمام الابتدائي هيوصل 100% بعد " + fmt(need, 1) + " سنة تقريباً (سنة " + Math.round(c.y1 + need) + "). لكن المعدل مش هيقدر يفضل ثابت عند القرب من 100%، فالوصول الفعلي غالباً أبطأ.") : "إتمام الابتدائي مش بيتحسن في الفترة الأخيرة، فمش هيوصل 100% بالمعدل الحالي.", need ? ("At " + sgn(g, 2) + " points a year, primary completion would reach 100% in about " + fmt(need, 1) + " years (around " + Math.round(c.y1 + need) + "). But the rate cannot stay constant near 100%, so the actual arrival is usually slower.") : "Primary completion is not improving recently, so it will not reach 100% at the current rate.")
    };
  }});

/* bespoke: catching up to the top country on primary completion */
ana({ sec: "fwd", inds: ["CR.MOD.1"],
  t: ["اللحاق بأعلى دولة في إتمام الابتدائي", "Catching up with the top country on primary completion"],
  s: ["الفرق الحالي، والزمن اللازم للوصول بمعدل مصر التاريخي.", "The current gap, and the time to close it at Egypt's historical rate."],
  ex: E4("بيحسب الفرق بين مصر وأعلى دولة في إتمام الابتدائي، ويقسمه على معدل تحسن مصر التاريخي.",
         "It computes the gap between Egypt and the top country on primary completion and divides it by Egypt's historical rate of improvement.",
         "زي ما تحسب: لو بتقرب من اللي قدامك بخطوة كل سنة، كام سنة وتوصله؟",
         "Like working out: if you close the gap by one step a year, how many years to reach them?",
         "من اليونسكو، مؤشر CR.MOD.1، مصر والدول المتاحة.", "From UNESCO, indicator CR.MOD.1, Egypt and available countries."),
  run: function () {
    var c = chg("CR.MOD.1", "EGY", 0, 9999), rows = rankAt("CR.MOD.1", 9999), eg = null;
    rows.forEach(function (r) { if (r.cty === "EGY") eg = r; });
    if (!c.ok || !eg || rows.length < 2) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
    var top = rows[0]; if (top.cty === "EGY") top = rows[1];
    var g = c.d / c.n, gap = top.v - eg.v, yrs = g > 0 ? gap / g : null;
    return {
      html: figs([[t("مصر", "Egypt"), pct(eg.v), "", eg.y],
                  [t("أعلى دولة", "Top country"), pct(top.v) + " (" + cname(top.cty) + ")", "", String(top.y)],
                  [t("الفرق", "Gap"), fmt(gap, 1), t("نقطة", "pts"), "—"],
                  [t("سنوات للّحاق", "Years to catch up"), yrs ? fmt(yrs, 1) : t("لا يلحق", "not closing"), t("سنة", "years"), "—"]]),
      f: "gap = top − EGY = " + fmt(top.v, 1) + " − " + fmt(eg.v, 1) + " = " + fmt(gap, 1) + "\nyears = gap ÷ g = " + fmt(gap, 1) + " ÷ " + fmt(g, 3) + " = " + (yrs ? fmt(yrs, 1) : "—"),
      as: t("أعلى دولة ثابتة، ومعدل مصر ثابت؛ حساب حسابي مش تنبؤ.", "The top country and Egypt's rate are held constant; arithmetic, not a forecast."),
      cn: t(yrs ? ("مصر متأخرة عن " + cname(top.cty) + " بـ" + fmt(gap, 1) + " نقطة. بمعدل تحسنها التاريخي (" + sgn(g, 2) + " نقطة/سنة) هتلحق بيها بعد " + fmt(yrs, 1) + " سنة تقريباً، لكن أعلى دولة بتتحسن هي كمان، فاللحاق الفعلي ممكن ياخد أطول.") : "مصر مش بتقرب من أعلى دولة في إتمام الابتدائي بالمعدل الحالي.", yrs ? ("Egypt trails " + cname(top.cty) + " by " + fmt(gap, 1) + " points. At its historical pace (" + sgn(g, 2) + " pts/yr) it would catch up in about " + fmt(yrs, 1) + " years, but the top country is improving too, so actual catch-up may take longer.") : "Egypt is not closing on the top country in primary completion at the current rate.")
    };
  }});
