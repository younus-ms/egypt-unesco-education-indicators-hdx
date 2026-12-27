/* Section: spending & structure */
sec("spend", "الإنفاق والهيكل", "Spending and structure");
["XGDP.FSGOV", "GTVP.2T3.GPV"].forEach(function (c) { gTrend(c, "spend"); gExtremes(c, "spend"); gRank(c, "spend"); });

/* bespoke: the education spending slide */
ana({ sec: "spend", inds: ["XGDP.FSGOV"],
  t: ["الإنفاق على التعليم: من أين إلى أين؟", "Education spending: from where to where?"],
  s: ["أول وآخر نسبة من الناتج المحلي، والفارق.", "The first and last share of GDP, and the difference."],
  ex: E4("بيقارن أول نسبة إنفاق حكومي على التعليم من الناتج بآخر نسبة منشورة (2008).",
         "It compares the first share of government education spending in GDP with the last published share (2008).",
         "زي ما تقارن نسبة ميزانية التعليم من الدخل القومي في بداية فترة وآخرها.",
         "Like comparing education's share of national income at the start and end of a period.",
         "من اليونسكو، مؤشر XGDP.FSGOV، مصر (آخر سنة 2008).", "From UNESCO, indicator XGDP.FSGOV, Egypt (latest year 2008)."),
  run: function () {
    var c = chg("XGDP.FSGOV", "EGY", 0, 9999);
    if (!c.ok) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
    return {
      html: figs([[t("في " + c.y0, "In " + c.y0), pct(c.a), "", "XGDP.FSGOV"],
                  [t("في " + c.y1, "In " + c.y1), pct(c.b), "", "XGDP.FSGOV"],
                  [t("الفارق", "Change"), sgn(c.d, 2), t("نقطة", "pts"), "—"]]),
      f: "change = " + fmt(c.b, 2) + " − " + fmt(c.a, 2) + " = " + fmt(c.d, 2) + " pts of GDP",
      as: t("آخر سنة منشورة 2008، فمابيوصفش الوضع الحالي؛ التغير بين أول وآخر سنة فقط.", "The latest published year is 2008, so it does not describe the present; this is the change between first and last year only."),
      cn: t("الإنفاق الحكومي على التعليم نزل من " + pct(c.a) + " من الناتج (" + c.y0 + ") لـ" + pct(c.b) + " (" + c.y1 + ")، أي " + sgn(c.d, 2) + " نقطة. النزول ده حصل في فترة ما قبل 2008، فمش دليل على الوضع الحالي، لكنه بيبيّن إن أولوية التعليم في الموازنة اتقلّت في الفترة دي.", "Government spending on education fell from " + pct(c.a) + " of GDP (" + c.y0 + ") to " + pct(c.b) + " (" + c.y1 + "), a change of " + sgn(c.d, 2) + " points. That fall happened before 2008, so it is not evidence about the present, but it shows education's budget priority weakened over that period.")
    };
  }});

/* bespoke: vocational share */
ana({ sec: "spend", inds: ["GTVP.2T3.GPV"],
  t: ["المسار الفني: الباقي من التعليم العام", "The technical track: the rest of general education"],
  s: ["نسبة الطلاب في التعليم الفني = 100 ناقص نسبة التعليم العام.", "The share of students in technical education = 100 minus the general share."],
  ex: E4("بيحسب نسبة الطلاب في التعليم الفني/المهني بطرح نسبة التعليم العام من 100، في آخر سنة.",
         "It computes the share of students in technical/vocational education by subtracting the general share from 100, in the latest year.",
         "زي ما تقسم فصل لنصين: اللي في المسار العام واللي في المسار الفني.",
         "Like splitting a class in two: those on the general track and those on the technical one.",
         "من اليونسكو، مؤشر GTVP.2T3.GPV، مصر.", "From UNESCO, indicator GTVP.2T3.GPV, Egypt."),
  run: function () {
    var L = latest("GTVP.2T3.GPV", "EGY");
    if (!L) return { html: note(t("لا توجد بيانات.", "No data.")) };
    return {
      html: figs([[t("التعليم العام", "General"), pct(L.v), "", "GTVP.2T3.GPV · " + L.y],
                  [t("التعليم الفني", "Technical"), pct(100 - L.v), "", "100 − " + fmt(L.v, 1)],
                  [t("السنة", "Year"), String(L.y), "", "—"]]),
      f: "technical = 100 − GTVP.2T3.GPV(" + L.y + ") = 100 − " + fmt(L.v, 1) + " = " + fmt(100 - L.v, 1) + "%",
      as: t("بيغطي الثانوي كله (عام وفني)، ومش بيفرّق بين أنواع التعليم الفني.", "It covers all secondary (general and technical) and does not split technical types."),
      cn: t("في " + L.y + " كان " + pct(L.v) + " من طلاب الثانوي في المسار العام و" + pct(100 - L.v) + " في المسار الفني. يعني قرب " + (100 - L.v >= 50 ? "نص" : "خُمس") + " الطلاب بيتوجهوا لمسار مهني، وده بيحدد حجم القوى العاملة الفنية اللي بتتخرج كل سنة.", "In " + L.y + ", " + pct(L.v) + " of secondary students were on the general track and " + pct(100 - L.v) + " on the technical track. So about " + (100 - L.v >= 50 ? "half" : "a fifth") + " head toward a vocational path, which sets the size of the technical workforce graduating each year.")
    };
  }});
