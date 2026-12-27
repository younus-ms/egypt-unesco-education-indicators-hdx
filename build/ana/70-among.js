/* Section: Egypt among countries */
sec("among", "مصر بين الدول", "Egypt among countries");
["GER.1", "CR.MOD.1", "GER.3", "GER.5T8", "ROFST.1.CP", "LR.AG15T99", "FTP.1"].forEach(function (c) { gMedian(c, "among"); });

/* bespoke: leaders and trailers on primary completion */
ana({ sec: "among", inds: ["CR.MOD.1"],
  t: ["أعلى وأدنى دولة في إتمام الابتدائي", "Highest and lowest on primary completion"],
  s: ["الترتيب الكامل ومدى التفاوت بين الدول.", "The full ranking and the spread between countries."],
  ex: E4("بيرتب الدول في إتمام الابتدائي ويحسب الفرق بين أعلى وأدنى دولة.",
         "It ranks countries on primary completion and computes the gap between the highest and lowest.",
         "زي ما تقيس المسافة بين أول طالب في الفصل وآخر طالب في نفس الاختبار.",
         "Like measuring the distance between the top and bottom student on the same test.",
         "من اليونسكو، مؤشر CR.MOD.1، كل الدول المتاحة.", "From UNESCO, indicator CR.MOD.1, all available countries."),
  run: function () {
    var rows = rankAt("CR.MOD.1", 9999);
    if (rows.length < 2) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
    var t0 = rows[0], b0 = rows[rows.length - 1];
    return {
      html: tbl([t("الدولة", "Country"), t("إتمام الابتدائي", "Completion"), t("السنة", "Year")],
        rows.map(function (r) { return ["<b>" + esc(cname(r.cty)) + "</b>", pct(r.v), String(r.y)]; })),
      f: "spread = top − bottom = " + fmt(t0.v, 1) + " − " + fmt(b0.v, 1) + " = " + fmt(t0.v - b0.v, 1) + " pts",
      as: t("كل دولة بآخر سنة عندها، والسنوات مختلفة.", "Each country at its own latest year, and the years differ."),
      cn: t("أعلى إتمام ابتدائي " + cname(t0.cty) + " (" + pct(t0.v) + "، " + t0.y + ") وأدنى " + cname(b0.cty) + " (" + pct(b0.v) + "، " + b0.y + ")، بفارق " + fmt(t0.v - b0.v, 1) + " نقطة. التفاوت ده بيقول إن الوصول للابتدائي لسه مش متساوي بين دول المنطقة.", "The highest primary completion is " + cname(t0.cty) + " (" + pct(t0.v) + ", " + t0.y + ") and the lowest " + cname(b0.cty) + " (" + pct(b0.v) + ", " + b0.y + "), a gap of " + fmt(t0.v - b0.v, 1) + " points. That spread shows primary completion is still not equal across the region.")
    };
  }});

/* bespoke: who improved most on gross primary enrolment since 2000 */
ana({ sec: "among", inds: ["GER.1"],
  t: ["مين اتحسن أكتر في الالتحاق الابتدائي من 2000؟", "Who improved most on primary enrolment since 2000?"],
  s: ["الزيادة لكل دولة من أول سنة بعد 2000 لآخر سنة.", "Each country's gain from its first year after 2000 to its latest."],
  ex: E4("بيحسب لكل دولة الفرق في إجمالي الالتحاق الابتدائي بين أول سنة بعد 2000 وآخر سنة، ويرتبهم.",
         "For each country it computes the change in gross primary enrolment between the first year after 2000 and the latest, then ranks them.",
         "زي ما تقارن كام نقطة اتحسنت كل عربية بعد الصيانة: الفرق بيقول مين استفاد أكتر، مش مين أحسن حالاً.",
         "Like comparing how many points each car improved after servicing: the difference says who gained most, not who is in the best shape.",
         "من اليونسكو، مؤشر GER.1، كل الدول المتاحة.", "From UNESCO, indicator GER.1, all available countries."),
  run: function () {
    var rows = CTC.map(function (c) { var x = chg("GER.1", c, 2000, 9999); return { c: c, x: x }; })
      .filter(function (r) { return r.x.ok; }).sort(function (a, b) { return b.x.d - a.x.d; });
    if (!rows.length) return { html: note(t("لا توجد بيانات.", "No data.")) };
    var eg = rows.filter(function (r) { return r.c === "EGY"; })[0];
    return {
      html: tbl([t("الدولة", "Country"), t("من", "From"), t("إلى", "To"), t("الزيادة", "Gain")],
        rows.slice(0, 8).map(function (r) { return ["<b>" + esc(cname(r.c)) + "</b>", fmt(r.x.a, 1) + " (" + r.x.y0 + ")", fmt(r.x.b, 1) + " (" + r.x.y1 + ")", sgn(r.x.d, 1)]; })),
      f: "gain(c) = GER.1(c, latest) − GER.1(c, first year ≥ 2000)",
      as: t("كل دولة من أول سنة متاحة بعد 2000 لآخر سنة، والمدد مش متساوية.", "Each country from its first year after 2000 to its latest, and the periods are not equal."),
      cn: t("أكبر زيادة كانت في " + cname(rows[0].c) + " (" + sgn(rows[0].x.d, 1) + " نقطة)، وأقل زيادة في " + cname(rows[rows.length - 1].c) + " (" + sgn(rows[rows.length - 1].x.d, 1) + "). " + (eg ? "مصر زادت " + sgn(eg.x.d, 1) + " نقطة، وهي " + (eg.x.d >= rows[0].x.d ? "من أعلى الدول تحسناً" : "أقل من أعلى دولة تحسناً") + "." : ""), "The largest gain was " + cname(rows[0].c) + " (" + sgn(rows[0].x.d, 1) + " points) and the smallest " + cname(rows[rows.length - 1].c) + " (" + sgn(rows[rows.length - 1].x.d, 1) + "). " + (eg ? "Egypt gained " + sgn(eg.x.d, 1) + " points, " + (eg.x.d >= rows[0].x.d ? "among the top improvers" : "below the top improver") + "." : ""))
    };
  }});

/* bespoke: the tertiary spread */
ana({ sec: "among", inds: ["GER.5T8"],
  t: ["تفاوت التعليم العالي بين الدول", "The tertiary spread across countries"],
  s: ["الفرق بين أعلى وأدنى إجمالي التحاق بالتعليم العالي.", "The gap between the highest and lowest tertiary gross enrolment."],
  ex: E4("بيحسب الفرق بين أعلى وأدنى دولة في الالتحاق بالتعليم العالي، ويقارن مصر بالطرفين.",
         "It computes the gap between the highest and lowest country in tertiary enrolment and places Egypt against both ends.",
         "زي ما تقيس الفرق بين أغنى وأفقر بيت في حي في نسبة الالتحاق بالجامعة.",
         "Like measuring the difference between the richest and poorest household on a street in university enrolment.",
         "من اليونسكو، مؤشر GER.5T8، كل الدول المتاحة.", "From UNESCO, indicator GER.5T8, all available countries."),
  run: function () {
    var rows = rankAt("GER.5T8", 9999), eg = null;
    rows.forEach(function (r) { if (r.cty === "EGY") eg = r; });
    if (!eg || rows.length < 2) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
    var t0 = rows[0], b0 = rows[rows.length - 1];
    return {
      html: figs([[t("الأعلى", "Highest"), pct(t0.v), "", cname(t0.cty) + " · " + t0.y],
                  [t("مصر", "Egypt"), pct(eg.v), "", "· " + eg.y],
                  [t("الأدنى", "Lowest"), pct(b0.v), "", cname(b0.cty) + " · " + b0.y],
                  [t("التفاوت", "Spread"), fmt(t0.v - b0.v, 1), t("نقطة", "pts"), "—"]]),
      f: "spread = " + fmt(t0.v, 1) + " − " + fmt(b0.v, 1) + " = " + fmt(t0.v - b0.v, 1) + " pts",
      as: t("كل دولة بآخر سنة عندها.", "Each country at its own latest year."),
      cn: t("التعليم العالي أوسع تفاوتاً من المراحل الأدنى: من " + pct(b0.v) + " (" + cname(b0.cty) + ") لـ" + pct(t0.v) + " (" + cname(t0.cty) + ")، بفارق " + fmt(t0.v - b0.v, 1) + " نقطة. مصر عند " + pct(eg.v) + "، أي في " + (eg.rank <= rows.length / 2 ? "النص الأعلى" : "النص الأدنى") + " من المجموعة.", "Tertiary education is more unequal than the lower stages: from " + pct(b0.v) + " (" + cname(b0.cty) + ") to " + pct(t0.v) + " (" + cname(t0.cty) + "), a gap of " + fmt(t0.v - b0.v, 1) + " points. Egypt sits at " + pct(eg.v) + ", in the " + (eg.rank <= rows.length / 2 ? "upper" : "lower") + " half of the group.")
    };
  }});
