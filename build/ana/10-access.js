/* Section: access & enrolment */
sec("acc", "الوصول والالتحاق", "Access and enrolment");
var ACC = ["GER.1", "NERT.1.CP", "GER.2", "GER.3", "NER.02.CP", "GER.5T8"];
ACC.forEach(function (c) { gTrend(c, "acc"); gExtremes(c, "acc"); gRank(c, "acc"); });

/* bespoke: gross minus net in primary = out-of-age enrolment */
ana({ sec: "acc", inds: ["GER.1", "NERT.1.CP"],
  t: ["الفجوة بين الإجمالي والصافي في الابتدائي", "The gap between gross and net enrolment in primary"],
  s: ["الفرق بين إجمالي وصافي نسبة الالتحاق: حجم الدخول خارج السن.", "The difference between gross and net enrolment: the size of out-of-age entry."],
  ex: E4("بيحسب في كل سنة الفرق بين إجمالي الالتحاق وصافي الالتحاق في الابتدائي؛ الفرق هو نسبة المسجلين اللي أكبر أو أصغر من السن الرسمي.",
         "For each year it computes the difference between gross and net primary enrolment; the gap is the share of pupils older or younger than the official age.",
         "زي ما تفرّق بين كل اللي في الفصل واللي في السن الصح: الفرق هو اللي دخل متأخر أو بدري.",
         "Like separating everyone in the class from those of the right age: the gap is those who entered late or early.",
         "من اليونسكو، مؤشرا GER.1 وNERT.1.CP، السنوات المشتركة لمصر.",
         "From UNESCO, indicators GER.1 and NERT.1.CP, shared years for Egypt."),
  run: function () {
    var py = pairedYears("GER.1", "NERT.1.CP", "EGY");
    if (py.length < 3) return { html: note(t("لا توجد سنوات مشتركة كافية.", "Not enough shared years.")) };
    var first = py[0], last = py[py.length - 1];
    var gapFirst = first[0] - first[1], gapLast = last[0] - last[1];
    return {
      html: figs([[t("الفجوة " + first[2], "Gap " + first[2]), fmt(gapFirst, 1), t("نقطة", "pts"), "GER.1−NERT.1.CP"],
                  [t("الفجوة " + last[2], "Gap " + last[2]), fmt(gapLast, 1), t("نقطة", "pts"), "GER.1−NERT.1.CP"],
                  [t("التغير في الفجوة", "Change in gap"), sgn(gapLast - gapFirst, 1), t("نقطة", "pts"), first[2] + "→" + last[2]]]),
      f: "gap(y) = GER.1(y) − NERT.1.CP(y)\ngap(" + first[2] + ") = " + fmt(first[0], 1) + " − " + fmt(first[1], 1) + " = " + fmt(gapFirst, 1) + "\ngap(" + last[2] + ") = " + fmt(last[0], 1) + " − " + fmt(last[1], 1) + " = " + fmt(gapLast, 1),
      as: t("المؤشران بنفس تعريف السنة، والفرق مش دقيق تماماً لأن الإجمالي بيعدّ كل الأعمار والصافي بيعتمد على تقدير السكان في السن.", "Both use the same year's definition; the gap is not exact because the gross ratio counts all ages and the net ratio relies on an age estimate."),
      cn: t("الفجوة بين الإجمالي والصافي نزلت من " + fmt(gapFirst, 1) + " نقطة (" + first[2] + ") لـ" + fmt(gapLast, 1) + " (" + last[2] + "). " + (gapLast < gapFirst ? "ده معناه إن نسبة أقل من التلاميذ بقت خارج السن الرسمي، فالنظام بقى أكتر انتظاماً في السن." : "ده معناه إن نسبة أكبر من التلاميذ بقت خارج السن الرسمي."), "The gross-to-net gap fell from " + fmt(gapFirst, 1) + " points (" + first[2] + ") to " + fmt(gapLast, 1) + " (" + last[2] + "). " + (gapLast < gapFirst ? "That means a smaller share of pupils is outside the official age, so the system is more age-regular." : "That means a larger share of pupils is outside the official age."))
    };
  }});

/* bespoke: tertiary growth multiple */
ana({ sec: "acc", inds: ["GER.5T8"],
  t: ["نمو التعليم العالي: كام ضعفاً؟", "Tertiary growth: how many times over?"],
  s: ["نسبة آخر رقم لأول رقم في إجمالي الالتحاق بالتعليم العالي.", "The ratio of the last to the first value in tertiary gross enrolment."],
  ex: E4("بيقسم آخر قيمة على أول قيمة في الالتحاق بالتعليم العالي، ويقول كام ضعفاً اتضاعف.",
         "It divides the last value by the first in tertiary enrolment and says how many times it multiplied.",
         "زي ما تقول إن مصروف البيت بقى 5 أضعاف ما كان قبل عشر سنين.",
         "Like saying a household's spending is now five times what it was ten years ago.",
         "من اليونسكو، مؤشر GER.5T8، مصر.", "From UNESCO, indicator GER.5T8, Egypt."),
  run: function () {
    var c = chg("GER.5T8", "EGY", 0, 9999);
    if (!c.ok || c.a <= 0) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
    return {
      html: figs([[t("في " + c.y0, "In " + c.y0), fmt(c.a, 1), "%", "GER.5T8"],
                  [t("في " + c.y1, "In " + c.y1), fmt(c.b, 1), "%", "GER.5T8"],
                  [t("المضاعف", "Multiple"), fmt(c.b / c.a, 2) + "×", "", t("آخر ÷ أول", "last ÷ first")]]),
      f: "multiple = GER.5T8(" + c.y1 + ") ÷ GER.5T8(" + c.y0 + ") = " + fmt(c.b, 1) + " ÷ " + fmt(c.a, 1) + " = " + fmt(c.b / c.a, 2),
      as: t("نسبة إجمالية، مش عدد طلاب؛ النمو في النسبة ممكن يجي من نمو السكان في السن أو من زيادة الالتحاق.", "A ratio, not a student count; growth can come from growth in the age population or from higher enrolment."),
      cn: t("الالتحاق بالتعليم العالي اتضاعف " + fmt(c.b / c.a, 1) + " مرة بين " + c.y0 + " و" + c.y1 + " (من " + fmt(c.a, 1) + "% لـ" + fmt(c.b, 1) + "%). التوسع ده أسرع من نمو الالتحاق في المراحل الأدنى، يعني مزيد من الطلاب بيكملوا بعد الثانوي.", "Tertiary enrolment multiplied " + fmt(c.b / c.a, 1) + " times between " + c.y0 + " and " + c.y1 + " (from " + fmt(c.a, 1) + "% to " + fmt(c.b, 1) + "%). That expansion is faster than growth at the lower stages, meaning more students continue after secondary.")
    };
  }});
