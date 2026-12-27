/* Section: out of school */
sec("oos", "خارج المدرسة", "Out of school");
["ROFST.1.CP", "OFST.1.CP"].forEach(function (c) { gTrend(c, "oos"); gExtremes(c, "oos"); gRank(c, "oos"); });

/* bespoke: rate vs number divergence */
ana({ sec: "oos", inds: ["ROFST.1.CP", "OFST.1.CP"],
  t: ["النسبة نزلت… والعدد؟", "The rate fell — but what about the number?"],
  s: ["مقارنة تغير النسبة مع تغير العدد المطلق للأطفال خارج المدرسة.", "Comparing the change in the rate with the change in the absolute number of out-of-school children."],
  ex: E4("بيقارن نسبة التغير في نسبة خارج المدرسة بنسبة التغير في العدد المطلق بين أول وآخر سنة.",
         "It compares the percentage change in the out-of-school rate with the percentage change in the absolute number between the first and last year.",
         "زي ما تلاحظ إن نسبة الفقراء نزلت بس عددهم زاد لأن السكان زادوا: النسبة والعدد بيرووا حكايتين.",
         "Like noticing the poverty rate fell but the number of poor rose because the population grew: the rate and the number tell two stories.",
         "من اليونسكو، مؤشرا ROFST.1.CP وOFST.1.CP، مصر.", "From UNESCO, indicators ROFST.1.CP and OFST.1.CP, Egypt."),
  run: function () {
    var r = chg("ROFST.1.CP", "EGY", 0, 9999), n = chg("OFST.1.CP", "EGY", 0, 9999);
    if (!r.ok || !n.ok) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
    return {
      html: figs([[t("نسبة خارج المدرسة", "Out-of-school rate"), pct(r.a) + " → " + pct(r.b), "", r.y0 + "→" + r.y1],
                  [t("عدد خارج المدرسة", "Out-of-school number"), bigNum(n.a) + " → " + bigNum(n.b), "", n.y0 + "→" + n.y1],
                  [t("تغير النسبة", "Rate change"), sgn(r.pct, 1), "%", "—"],
                  [t("تغير العدد", "Number change"), sgn(n.pct, 1), "%", "—"]]),
      f: "rate change% = (" + fmt(r.b, 1) + " − " + fmt(r.a, 1) + ") ÷ " + fmt(r.a, 1) + " = " + sgn(r.pct, 1) + "%\nnumber change% = (" + bigNum(n.b) + " − " + bigNum(n.a) + ") ÷ " + bigNum(n.a) + " = " + sgn(n.pct, 1) + "%",
      as: t("العدد والنسبة من نفس المصدر، لكن عدد الأطفال في السن بيتغير مع السكان.", "The number and the rate come from the same source, but the number of children of that age changes with population."),
      cn: t("النسبة نزلت " + fmt(Math.abs(r.pct), 1) + "% والعدد نزل " + fmt(Math.abs(n.pct), 1) + "% بين " + r.y0 + " و" + r.y1 + ". " + (Math.abs(n.pct) < Math.abs(r.pct) ? "العدد نزل أبطأ من النسبة، لأن عدد الأطفال في السن نفسه اتغير؛ فالنسبة لوحدها بتقلل من حجم المشكلة." : "العدد نزل أسرع من النسبة."), "The rate fell " + fmt(Math.abs(r.pct), 1) + "% and the number fell " + fmt(Math.abs(n.pct), 1) + "% between " + r.y0 + " and " + r.y1 + ". " + (Math.abs(n.pct) < Math.abs(r.pct) ? "The number fell more slowly than the rate because the child population itself changed; the rate alone understates the size of the problem." : "The number fell faster than the rate."))
    };
  }});

/* bespoke: years to halve the out-of-school rate at the historical pace */
ana({ sec: "oos", inds: ["ROFST.1.CP"],
  t: ["كام سنة عشان تنصّف نسبة خارج المدرسة؟", "How many years to halve the out-of-school rate?"],
  s: ["زمن التنصيف لو استمر المعدل التاريخي.", "The halving time if the historical rate continues."],
  ex: E4("بيحسب الزمن اللي تحتاجه النسبة عشان تنزل للنص لو استمرت بنفس معدل النزول.",
         "It computes the time the rate needs to fall to half if it keeps falling at the same rate.",
         "زي ما تسأل: لو نزّلت وزنك بنفس السرعة، بعد قد إيه توصل للنص؟",
         "Like asking: if you lose weight at the same speed, how long to reach half?",
         "من اليونسكو، مؤشر ROFST.1.CP، مصر.", "From UNESCO, indicator ROFST.1.CP, Egypt."),
  run: function () {
    var c = chg("ROFST.1.CP", "EGY", 0, 9999);
    if (!c.ok || c.a <= 0 || c.b <= 0) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
    var g = Math.pow(c.b / c.a, 1 / c.n) - 1;  /* annual rate of change (negative) */
    var halve = g < 0 ? Math.log(0.5) / Math.log(1 + g) : null;
    return {
      html: figs([[t("النسبة الحالية", "Current rate"), pct(c.b), "", c.y1],
                  [t("المعدل السنوي", "Annual rate"), sgn(g * 100, 1), "%", "—"],
                  [t("زمن التنصيف", "Halving time"), halve ? fmt(halve, 1) : "—", t("سنة", "years"), t("لو استمر", "if it continues")]]),
      f: "g = (R(" + c.y1 + ")/R(" + c.y0 + "))^(1/" + c.n + ") − 1 = " + sgn(g * 100, 2) + "%/yr\nt_half = ln(0.5) ÷ ln(1+g) = " + (halve ? fmt(halve, 1) : "—"),
      as: t("المعدل ثابت، ومفيش تغير في السكان ولا في السياسة؛ حساب حسابي فقط.", "The rate is constant, with no change in population or policy; arithmetic only."),
      cn: t("لو استمرت نسبة خارج المدرسة في النزول بنفس معدل " + c.y0 + "–" + c.y1 + "، هتوصل لنص قيمتها الحالية (" + pct(c.b / 2) + ") بعد " + (halve ? fmt(halve, 1) : "—") + " سنة تقريباً. ده يبيّن إن التقدم سريع، لكن التنصيف التالي هياخد وقت أطول بنفس المنطق.", "If the out-of-school rate keeps falling at its " + c.y0 + "–" + c.y1 + " pace, it would reach half its current value (" + pct(c.b / 2) + ") in about " + (halve ? fmt(halve, 1) : "—") + " years. That shows the progress is fast, though the next halving would take longer on the same logic.")
    };
  }});
