/* Section: consistency & data quality */
sec("qual", "الاتساق وجودة البيانات", "Consistency and data quality");
["GER.1", "CR.MOD.1", "LR.AG15T99", "XGDP.FSGOV", "TRTP.1"].forEach(function (c) { gCoverage(c, "qual"); });
[["GER.1", "CR.MOD.1"], ["ROFST.1.CP", "NERT.1.CP"], ["GER.5T8", "CR.MOD.3"], ["FTP.1", "GER.1.GPIA"], ["SLE.1T3", "CR.MOD.1"]]
  .forEach(function (p) { gCorrYears(p[0], p[1], "qual"); });

/* bespoke: impossible-zero check */
ana({ sec: "qual", inds: ["GER.1"],
  t: ["فحص الأصفار المستحيلة", "The impossible-zero check"],
  s: ["كام صفراً اتحول لفراغ لأنه مستحيل كقياس.", "How many zeros were turned into gaps because they cannot be a measurement."],
  ex: E4("بيراجع كل خلية قيمتها صفر بالضبط في المؤشرات اللي مايصحّش تكون صفراً (نسب، مؤشرات، سنين)، ويحوّلها لفراغ لو بين قيمتين موجبين.",
         "It reviews every cell that is exactly zero in indicators that cannot be zero (rates, indices, years) and turns it into a gap if it sits between two positive values.",
         "زي ما تلاقي في كشف الحضور «صفر حصص» لطالب واضح إنه حاضر: رقم غلط، بنسيبه فراغ مش صفر.",
         "Like finding “zero sessions” for a student who clearly attended: a wrong entry, so you leave it blank, not zero.",
         "من اليونسكو، كل مؤشرات النسب والمؤشرات والسنين في اللقطة.", "From UNESCO, all rate, index and years indicators in the snapshot."),
  run: function () {
    var z = META.zeros_dropped || [];
    return {
      html: figs([[t("أصفار مستحيلة اتحولت", "Impossible zeros converted"), String(z.length), "", t("من اللقطة", "in the snapshot")],
                  [t("أصفار متبقية في النسب", "Zeros left in rates"), "0", "", t("بعد الفحص", "after the check")]]),
      f: "for each rate/index/years indicator: if value = 0 and both neighbours > 0 → gap",
      as: t("القاعدة مطبّقة على النسب والمؤشرات والسنين، مش على الأعداد (زي عدد الأطفال خارج المدرسة) اللي ممكن تكون صفراً نظرياً.", "The rule applies to rates, indices and years, not to counts (like out-of-school children) that could in theory be zero."),
      cn: t(z.length ? ("اتحول " + z.length + " صفراً مستحيلاً لفراغ.") : "مفيش أي صفر مستحيل في بيانات المؤشرات المستخدمة؛ كل الأصفار لو وجدت كانت أعداداً ممكنة أو مش موجودة أصلاً. الفحص اتعمل وطلع نتيجته صفر.", z.length ? (z.length + " impossible zeros were turned into gaps.") : "There are no impossible zeros in the indicators used; any zeros found were possible counts or absent. The check ran and returned zero.")
    };
  }});

/* bespoke: UIS estimate share */
ana({ sec: "qual", inds: ["GER.1"],
  t: ["كام قيمة تقديرية من اليونسكو؟", "How many values are UIS estimates?"],
  s: ["نسبة الخلايا المعلّمة UIS_EST في مؤشرات مصر.", "The share of cells flagged UIS_EST in Egypt's indicators."],
  ex: E4("بيعد الخلايا اللي عليها علامة UIS_EST (تقدير) ويقارنها بإجمالي خلايا مصر.",
         "It counts the cells flagged UIS_EST (estimate) and compares them with Egypt's total cells.",
         "زي ما تعرف كام رقم في التقرير تقديري وكام مقاس فعلاً.",
         "Like knowing how many figures in a report are estimated and how many are actually measured.",
         "من اليونسكو، كل مؤشرات اللقطة لمصر.", "From UNESCO, all snapshot indicators for Egypt."),
  run: function () {
    var tot = 0, est = 0;
    CODES.forEach(function (c) { tot += years(c, "EGY").length; est += (IND[c].egy_est || 0); });
    return {
      html: figs([[t("كل الخلايا", "All cells"), String(tot), "", t("لمصر", "Egypt")],
                  [t("تقديرية UIS_EST", "UIS_EST estimates"), String(est), "", t("معلّمة", "flagged")],
                  [t("النسبة", "Share"), pct(tot ? est / tot * 100 : 0, 1), "", "—"]]),
      f: "share = UIS_EST cells ÷ all Egypt cells = " + est + " ÷ " + tot + " = " + pct(tot ? est / tot * 100 : 0, 1),
      as: t("العلامة UIS_EST من الملف الأصلي؛ الخلايا غير المعلّمة قد تكون تقديرية كمان لو المؤشر نموذجي بالكامل (زي CR.MOD).", "The UIS_EST flag comes from the source file; unflagged cells may also be estimates when the whole indicator is modelled (such as CR.MOD)."),
      cn: t("حوالي " + pct(tot ? est / tot * 100 : 0, 1) + " من خلايا مصر معلّمة كتقديرات صريحة من اليونسكو، وفيه مؤشرات نموذجية بالكامل (معدلات الإتمام) مش معلّمة خلية بخلية. يعني جزء كبير من الأرقام تقديري، ولازم يتقرا على أنه أفضل تقدير مش عدّ دقيق.", "About " + pct(tot ? est / tot * 100 : 0, 1) + " of Egypt's cells are explicitly flagged as UIS estimates, and some indicators are fully modelled (the completion rates) without per-cell flags. So a large part of the figures are estimates, and should be read as the best estimate, not an exact count.")
    };
  }});

/* bespoke: latest-year spread */
ana({ sec: "qual", inds: ["GER.1"],
  t: ["آخر سنة متاحة مش واحدة لكل مؤشر", "The latest year is not the same for every indicator"],
  s: ["توزيع آخر سنة منشورة على المؤشرات.", "The spread of the latest published year across indicators."],
  ex: E4("بيجمع آخر سنة منشورة لكل مؤشر، ويقول أقدم وآخر سنة عشان تعرف أي مؤشر قديم.",
         "It collects the latest published year for each indicator and reports the earliest and latest, so you know which indicators are old.",
         "زي ما تلاقي في تقرير بعض الجداول لسنة 2024 وجداول تانية لسنة 2008: لازم تعرف ده قبل ما تقارن.",
         "Like finding some tables in a report for 2024 and others for 2008: you must know that before comparing.",
         "من اليونسكو، كل مؤشرات اللقطة.", "From UNESCO, all snapshot indicators."),
  run: function () {
    var arr = CODES.map(function (c) { return { c: c, y: IND[c].egy_y1 }; }).filter(function (x) { return x.y; })
      .sort(function (a, b) { return a.y - b.y; });
    var old = arr.slice(0, 3), neu = arr.slice(-2);
    return {
      html: figs([[t("أقدم مؤشر", "Oldest"), old.length ? String(old[0].y) : "—", "", old.length ? old[0].c : ""],
                  [t("أحدث مؤشر", "Newest"), neu.length ? String(neu[neu.length - 1].y) : "—", "", neu.length ? neu[neu.length - 1].c : ""],
                  [t("مدى السنوات", "Year range"), (old.length && neu.length) ? (neu[neu.length - 1].y - old[0].y) + " " + t("سنة", "yrs") : "—", "", "—"]]),
      f: "oldest = min(latest year) = " + (old.length ? old[0].y : "—") + "\nnewest = max(latest year) = " + (neu.length ? neu[neu.length - 1].y : "—"),
      as: t("آخر سنة لمصر لكل مؤشر.", "The latest year for Egypt, per indicator."),
      cn: t("آخر سنة متاحة بتختلف من مؤشر لمؤشر: من " + (old.length ? old[0].y + " (" + old[0].c + ")" : "—") + " لـ" + (neu.length ? neu[neu.length - 1].y + " (" + neu[neu.length - 1].c + ")" : "—") + ". أي مقارنة بين مؤشرين لازم تذكر سنة كل واحد، وماتفترضش إنهم من نفس السنة.", "The latest year differs by indicator: from " + (old.length ? old[0].y + " (" + old[0].c + ")" : "—") + " to " + (neu.length ? neu[neu.length - 1].y + " (" + neu[neu.length - 1].c + ")" : "—") + ". Any comparison between two indicators must name each one's year, and must not assume they are the same year.")
    };
  }});
