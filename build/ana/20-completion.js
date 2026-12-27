/* Section: completion, school life, flow */
sec("comp", "الإتمام والاستمرار", "Completion and school life");
var CMP = ["CR.MOD.1", "CR.MOD.2", "CR.MOD.3", "SLE.1T3"];
CMP.forEach(function (c) { gTrend(c, "comp"); gExtremes(c, "comp"); gRank(c, "comp"); });

/* bespoke: the completion funnel */
ana({ sec: "comp", inds: ["CR.MOD.1", "CR.MOD.2", "CR.MOD.3"],
  t: ["قمع الإتمام: ابتدائي ← إعدادي ← ثانوي", "The completion funnel: primary → lower → upper secondary"],
  s: ["نسبة المكملين في كل مرحلة، والفرق بينها.", "The completion share at each stage, and the gap between them."],
  ex: E4("بياخد آخر قيمة في كل مرحلة من مراحل الإتمام الثلاثة ويحسب الفرق بين المراحل، عشان يبان كام واحد بيسقط بين كل مرحلة واللي بعدها.",
         "It takes the latest value at each of the three completion stages and computes the gaps, so you can see how many are lost between each stage and the next.",
         "زي ما تعد كام واحد كمّل الابتدائي، وكام منهم كمّل الإعدادي، وكام كمّل الثانوي: كل خطوة بتنقص.",
         "Like counting how many finished primary, how many of those finished lower secondary, and how many finished upper secondary: each step loses some.",
         "من اليونسكو، مؤشرات CR.MOD.1/2/3، بيانات نموذجية، مصر.", "From UNESCO, indicators CR.MOD.1/2/3, modelled data, Egypt."),
  run: function () {
    var a = latest("CR.MOD.1", "EGY"), b = latest("CR.MOD.2", "EGY"), c = latest("CR.MOD.3", "EGY");
    if (!a || !b || !c) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
    return {
      html: figs([[t("إتمام الابتدائي", "Primary"), pct(a.v), "", "CR.MOD.1 · " + a.y],
                  [t("إتمام الإعدادي", "Lower sec"), pct(b.v), "", "CR.MOD.2 · " + b.y],
                  [t("إتمام الثانوي", "Upper sec"), pct(c.v), "", "CR.MOD.3 · " + c.y],
                  [t("فقد ابتدائي→إعدادي", "Lost primary→lower"), fmt(a.v - b.v, 1), t("نقطة", "pts"), "—"],
                  [t("فقد إعدادي→ثانوي", "Lost lower→upper"), fmt(b.v - c.v, 1), t("نقطة", "pts"), "—"]]),
      f: "lost1 = CR.MOD.1 − CR.MOD.2 = " + fmt(a.v, 1) + " − " + fmt(b.v, 1) + " = " + fmt(a.v - b.v, 1) + "\nlost2 = CR.MOD.2 − CR.MOD.3 = " + fmt(b.v, 1) + " − " + fmt(c.v, 1) + " = " + fmt(b.v - c.v, 1),
      as: t("المراحل بسنين مختلفة، والقيم نموذجية مش من نفس الجيل؛ الفرق تقريبي بيوصف حجم الفقد بين المراحل.", "The stages cover different years and the values are modelled, not the same cohort; the gap is an approximate measure of loss between stages."),
      cn: t("من كل مية بيكملوا الابتدائي، " + fmt(b.v, 1) + " بيكملوا الإعدادي، و" + fmt(c.v, 1) + " بيكملوا الثانوي. أكبر فقد بين ابتدائي وإعدادي (" + fmt(a.v - b.v, 1) + " نقطة) مقارنة بـ" + fmt(b.v - c.v, 1) + " بين إعدادي وثانوي. الفقد الأول أكبر، يعني التسرب الأكبر بيحصل في الانتقال للتعليم الإعدادي.", "Of every hundred who complete primary, " + fmt(b.v, 1) + " complete lower secondary and " + fmt(c.v, 1) + " complete upper secondary. The loss between primary and lower secondary (" + fmt(a.v - b.v, 1) + " points) is larger than between lower and upper (" + fmt(b.v - c.v, 1) + "). The first loss is bigger, so the heaviest dropout is in the move to lower secondary.")
    };
  }});

/* bespoke: school life vs 12 years */
ana({ sec: "comp", inds: ["SLE.1T3"],
  t: ["العمر المدرسي المتوقع مقابل 12 سنة نظرية", "School life expectancy against the 12 theoretical years"],
  s: ["كام سنة دراسة فعلية مقابل مدة المرحلتين نظرياً.", "How many years of schooling actually, against the two stages' theoretical length."],
  ex: E4("بياخد آخر عمر مدرسي متوقع ويقارنه بـ12 سنة (مدة الابتدائي والإعدادي والثانوي النموذجية)، ويحسب الفرق.",
         "It takes the latest school life expectancy and compares it with 12 years (the typical primary-plus-secondary length) and computes the gap.",
         "زي ما تقارن كام سنة قعدها الطالب فعلاً مع كام سنة المفروض يقعدها.",
         "Like comparing how many years a student actually spends with how many they should.",
         "من اليونسكو، مؤشر SLE.1T3، مصر.", "From UNESCO, indicator SLE.1T3, Egypt."),
  run: function () {
    var L = latest("SLE.1T3", "EGY");
    if (!L) return { html: note(t("لا توجد بيانات.", "No data.")) };
    return {
      html: figs([[t("متوقع فعلياً", "Actually expected"), fmt(L.v, 2), t("سنة", "years"), "SLE.1T3 · " + L.y],
                  [t("المدة النظرية", "Theoretical"), "12", t("سنة", "years"), t("ابتدائي+إعدادي+ثانوي", "primary+lower+upper")],
                  [t("الفجوة", "Gap"), fmt(12 - L.v, 2), t("سنة", "years"), "12 − " + fmt(L.v, 2)]]),
      f: "gap = 12 − SLE.1T3(" + L.y + ") = 12 − " + fmt(L.v, 2) + " = " + fmt(12 - L.v, 2),
      as: t("12 سنة هي المدة النموذجية للمراحل الثلاث؛ بعض الأنظمة أطول أو أقصر، والفجوة تقريبية.", "12 years is the typical length of the three stages; some systems differ, so the gap is approximate."),
      cn: t("الطفل في مصر يتوقع " + fmt(L.v, 2) + " سنة دراسة (" + L.y + ") من أصل 12 نظرية، أي فجوة " + fmt(12 - L.v, 2) + " سنة. الفجوة بتعكس تسرباً مبكراً ورسوباً، مش نقصاً في عدد الصفوف.", "A child in Egypt can expect " + fmt(L.v, 2) + " years of schooling (" + L.y + ") out of 12 theoretical, a gap of " + fmt(12 - L.v, 2) + " years. The gap reflects early dropout and repetition, not fewer grades.")
    };
  }});
