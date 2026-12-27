/* Section: literacy & gender */
sec("lit", "محو الأمية والنوع", "Literacy and gender");
["LR.AG15T99", "LR.AG15T24", "LR.AG15T99.F", "GER.1.GPIA"].forEach(function (c) { gTrend(c, "lit"); gExtremes(c, "lit"); gRank(c, "lit"); });

/* bespoke: youth minus adult = generational progress */
ana({ sec: "lit", inds: ["LR.AG15T24", "LR.AG15T99"],
  t: ["فرق الأجيال: الشباب مقابل البالغين", "The generation gap: youth against adults"],
  s: ["الفرق بين محو أمية الشباب والبالغين في نفس السنة، عبر الزمن.", "The gap between youth and adult literacy in the same year, over time."],
  ex: E4("بيحسب في كل سنة الفرق بين محو أمية الشباب (15–24) والبالغين (15+)، والفرق بيعكس تقدم الأجيال الجديدة.",
         "For each year it computes the gap between youth literacy (15-24) and adult literacy (15+); the gap reflects the progress of newer generations.",
         "زي ما تلاحظ إن أولادك بيقروا أحسن من جدودهم: الفرق بيقيس تحسن الأجيال.",
         "Like noticing your children read better than their grandparents: the gap measures generational improvement.",
         "من اليونسكو، مؤشرا LR.AG15T24 وLR.AG15T99، مصر.", "From UNESCO, indicators LR.AG15T24 and LR.AG15T99, Egypt."),
  run: function () {
    var py = pairedYears("LR.AG15T24", "LR.AG15T99", "EGY");
    if (py.length < 2) return { html: note(t("لا توجد سنوات مشتركة كافية.", "Not enough shared years.")) };
    var f = py[0], l = py[py.length - 1];
    return {
      html: figs([[t("الفرق " + f[2], "Gap " + f[2]), fmt(f[0] - f[1], 1), t("نقطة", "pts"), "شباب−بالغين"],
                  [t("الفرق " + l[2], "Gap " + l[2]), fmt(l[0] - l[1], 1), t("نقطة", "pts"), "شباب−بالغين"],
                  [t("التغير", "Change"), sgn((l[0] - l[1]) - (f[0] - f[1]), 1), t("نقطة", "pts"), f[2] + "→" + l[2]]]),
      f: "gap(y) = youth(y) − adult(y)\ngap(" + f[2] + ") = " + fmt(f[0], 1) + " − " + fmt(f[1], 1) + " = " + fmt(f[0] - f[1], 1) + "\ngap(" + l[2] + ") = " + fmt(l[0], 1) + " − " + fmt(l[1], 1) + " = " + fmt(l[0] - l[1], 1),
      as: t("المؤشران من سنوات مسح مختلفة قليلاً؛ الفرق تقريبي.", "The two indicators come from slightly different survey years; the gap is approximate."),
      cn: t("فرق الأجيال كان " + fmt(f[0] - f[1], 1) + " نقطة (" + f[2] + ") وبقى " + fmt(l[0] - l[1], 1) + " (" + l[2] + "). " + ((l[0] - l[1]) > (f[0] - f[1]) ? "الفرق اتسع، يعني الأجيال الجديدة بتتعلم أسرع من تحسن البالغين، فمحو الأمية بيقدم جيلاً بعد جيل." : "الفرق ضاق، يعني البالغين لحقوا بالشباب."), "The generation gap was " + fmt(f[0] - f[1], 1) + " points (" + f[2] + ") and is now " + fmt(l[0] - l[1], 1) + " (" + l[2] + "). " + ((l[0] - l[1]) > (f[0] - f[1]) ? "The gap widened, meaning new generations learn faster than adults improve, so literacy advances generation by generation." : "The gap narrowed, meaning adults caught up with youth."))
    };
  }});

/* bespoke: the year gender parity was reached in primary enrolment */
ana({ sec: "lit", inds: ["GER.1.GPIA"],
  t: ["متى وصلت مصر لتكافؤ النوع في الالتحاق الابتدائي؟", "When did Egypt reach gender parity in primary enrolment?"],
  s: ["أول سنة دخل فيها مؤشر التكافؤ نطاق 0.97–1.03.", "The first year the parity index entered the 0.97–1.03 band."],
  ex: E4("بيدور على أول سنة بقى فيها مؤشر التكافؤ بين 0.97 و1.03، وده النطاق اللي بيتحسب تكافؤاً فعلياً.",
         "It finds the first year the parity index fell between 0.97 and 1.03, the band usually counted as effective parity.",
         "زي ما تحدد أول يوم بقى فيه عدد الأولاد والبنات في الفصل متساوٍ تقريباً.",
         "Like finding the first day the number of boys and girls in the class became roughly equal.",
         "من اليونسكو، مؤشر GER.1.GPIA، مصر.", "From UNESCO, indicator GER.1.GPIA, Egypt."),
  run: function () {
    var ys = years("GER.1.GPIA", "EGY"), hit = null;
    for (var i = 0; i < ys.length; i++) { var v = val("GER.1.GPIA", "EGY", ys[i]); if (v >= 0.97 && v <= 1.03) { hit = { y: ys[i], v: v }; break; } }
    var L = latest("GER.1.GPIA", "EGY");
    if (!L) return { html: note(t("لا توجد بيانات.", "No data.")) };
    return {
      html: figs([[t("أول سنة تكافؤ", "First parity year"), hit ? String(hit.y) : t("لم تتحقق", "not reached"), "", hit ? "GPIA = " + fmt(hit.v, 2) : "—"],
                  [t("آخر قيمة", "Latest value"), fmt(L.v, 2), "", "GER.1.GPIA · " + L.y],
                  [t("من سنة", "Since"), hit ? String(hit.y) : "—", "", t("دخل نطاق 0.97–1.03", "entered 0.97–1.03")]]),
      f: "parity year = first y where 0.97 ≤ GPIA(y) ≤ 1.03",
      as: t("النطاق 0.97–1.03 هو العُرف الشائع للتكافؤ الفعلي؛ الفترة الأخيرة قد تكون تقديرية.", "The 0.97–1.03 band is the common convention for effective parity; recent points may be estimates."),
      cn: hit ? t("مصر وصلت تكافؤ النوع في الالتحاق الابتدائي سنة " + hit.y + " (GPIA = " + fmt(hit.v, 2) + ")، وفضلت قريبة من 1 بعد كده (آخر قيمة " + fmt(L.v, 2) + " في " + L.y + "). يعني الفجوة بين الجنسين في الدخول للابتدائي اتقفلت، والتركيز بقى على الإتمام والجودة.", "Egypt reached gender parity in primary enrolment in " + hit.y + " (GPIA = " + fmt(hit.v, 2) + ") and stayed near 1 since (latest " + fmt(L.v, 2) + " in " + L.y + "). The gender gap in primary entry has closed, and the focus shifts to completion and quality.") : t("مصر مازالت ماتوصلتش لنطاق التكافؤ 0.97–1.03 في الالتحاق الابتدائي.", "Egypt has not yet reached the 0.97–1.03 parity band in primary enrolment.")
    };
  }});
