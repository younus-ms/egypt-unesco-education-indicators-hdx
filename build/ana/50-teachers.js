/* Section: teachers & quality */
sec("teach", "المعلمون والجودة", "Teachers and quality");
["FTP.1", "TRTP.1", "PTRHC.1.QUALIFIED"].forEach(function (c) { gTrend(c, "teach"); gExtremes(c, "teach"); gRank(c, "teach"); });

/* bespoke: female teachers rise */
ana({ sec: "teach", inds: ["FTP.1"],
  t: ["تفكيك صعود المعلمات", "Breaking down the rise in female teachers"],
  s: ["الفرق بين أول وآخر نسبة معلمات، ومقارنته بالمنتصف.", "The gap between the first and last female-teacher share, compared with the midpoint."],
  ex: E4("بيحسب الفرق بين نسبة المعلمات في أول وآخر سنة، ويقارن نص التحسن اللي حصل في النص بالتحسن الكلي.",
         "It computes the change in the female-teacher share between the first and last year and compares the gain by the midpoint with the total gain.",
         "زي ما تقول نص الزيادة حصلت في أول عشر سنين والنص التاني في الباقي.",
         "Like saying half the increase came in the first ten years and the other half later.",
         "من اليونسكو، مؤشر FTP.1، مصر.", "From UNESCO, indicator FTP.1, Egypt."),
  run: function () {
    var c = chg("FTP.1", "EGY", 0, 9999);
    if (!c.ok) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
    var midY = c.y0 + Math.round(c.n / 2), mid = latest("FTP.1", "EGY", midY);
    var firstHalf = mid ? mid.v - c.a : null;
    return {
      html: figs([[t("في " + c.y0, "In " + c.y0), pct(c.a), "", "FTP.1"],
                  [t("في " + (mid ? mid.y : midY), "In " + (mid ? mid.y : midY)), mid ? pct(mid.v) : "—", "", "FTP.1"],
                  [t("في " + c.y1, "In " + c.y1), pct(c.b), "", "FTP.1"],
                  [t("نص أول من الزيادة", "First-half gain"), mid ? fmt(firstHalf, 1) : "—", t("نقطة", "pts"), "—"]]),
      f: "total gain = " + fmt(c.b, 1) + " − " + fmt(c.a, 1) + " = " + fmt(c.d, 1) + " pts\nfirst-half gain = " + (mid ? fmt(mid.v, 1) + " − " + fmt(c.a, 1) + " = " + fmt(firstHalf, 1) : "—"),
      as: t("المنتصف تقريبي؛ النسب من سنوات مختلفة.", "The midpoint is approximate; the shares come from different years."),
      cn: t("نسبة المعلمات زادت " + fmt(c.d, 1) + " نقطة (" + pct(c.a) + " → " + pct(c.b) + ")، منها " + (mid ? fmt(firstHalf, 1) : "—") + " في النص الأول من الفترة. " + (mid && firstHalf > c.d / 2 ? "أغلب الزيادة حصلت في النص الأول، وبعدها استقرت النسبة نسبياً." : "الزيادة توزعت على الفترة كلها تقريباً."), "The female-teacher share rose " + fmt(c.d, 1) + " points (" + pct(c.a) + " → " + pct(c.b) + "), of which " + (mid ? fmt(firstHalf, 1) : "—") + " in the first half of the period. " + (mid && firstHalf > c.d / 2 ? "Most of the gain came in the first half, after which the share was fairly stable." : "The gain was spread across the period."))
    };
  }});

/* bespoke: teacher load vs qualification */
ana({ sec: "teach", inds: ["PTRHC.1.QUALIFIED", "TRTP.1"],
  t: ["حمل المعلم المؤهل وجودته", "Qualified-teacher load and quality"],
  s: ["نسبة التلاميذ للمعلم المؤهل مقابل نسبة المعلمين المؤهلين.", "Pupils per qualified teacher against the share of qualified teachers."],
  ex: E4("بياخد آخر نسبة تلاميذ لكل معلم مؤهل وآخر نسبة معلمين مؤهلين، ويقارنهم ببعض عشان يبان هل الزيادة في التأهيل قللت الحمل.",
         "It takes the latest pupils-per-qualified-teacher ratio and the latest share of qualified teachers, and compares them to see whether more qualification eased the load.",
         "زي ما تقيس كام مريض على كل دكتور معاه شهادة، وكام دكتور معاه شهادة أصلاً.",
         "Like measuring how many patients per certified doctor, and how many doctors are certified at all.",
         "من اليونسكو، مؤشرا PTRHC.1.QUALIFIED وTRTP.1، مصر.", "From UNESCO, indicators PTRHC.1.QUALIFIED and TRTP.1, Egypt."),
  run: function () {
    var a = latest("PTRHC.1.QUALIFIED", "EGY"), b = latest("TRTP.1", "EGY");
    if (!a || !b) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
    return {
      html: figs([[t("تلاميذ لكل معلم مؤهل", "Pupils per qualified teacher"), fmt(a.v, 1), t("تلميذ", "pupils"), "PTRHC.1.QUALIFIED · " + a.y],
                  [t("نسبة المعلمين المؤهلين", "Qualified teacher share"), pct(b.v), "", "TRTP.1 · " + b.y],
                  [t("المعلمون غير المؤهلين تقريباً", "Approx. unqualified share"), pct(100 - b.v), "", "100 − " + fmt(b.v, 1)]]),
      f: "unqualified share ≈ 100 − TRTP.1 = 100 − " + fmt(b.v, 1) + " = " + fmt(100 - b.v, 1) + "%\nload = " + fmt(a.v, 1) + " pupils per qualified teacher",
      as: t("المؤشران من سنين قريبة لكن مش نفس السنة؛ النسبة تقريبية.", "The two indicators come from nearby but not identical years; the ratio is approximate."),
      cn: t("فيه " + fmt(a.v, 1) + " تلميذ لكل معلم مؤهل (" + a.y + ")، و" + pct(b.v) + " من المعلمين مؤهلين (" + b.y + "). يعني قرب " + pct(100 - b.v) + " من المعلمين مش مؤهلين، والحمل على المؤهل أعلى من الحمل العام على كل المعلمين — فجودة الكادر لسه فيها مساحة.", "There are " + fmt(a.v, 1) + " pupils per qualified teacher (" + a.y + "), and " + pct(b.v) + " of teachers are qualified (" + b.y + "). So about " + pct(100 - b.v) + " of teachers are not qualified, and the load on qualified teachers is higher than the overall load — the teaching force still has room to improve.")
    };
  }});
