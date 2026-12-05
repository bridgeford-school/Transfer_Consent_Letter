/* Builds the PDF directly with jsPDF (no screenshotting), so it can't come out blank.
   Loaded after script.js; uses its lastSubmission / currentBranch / BRANCHES. */

(function () {
  // drop any older click handler on the button, then attach this one
  const oldBtn = document.getElementById("pdfBtn");
  const btn = oldBtn.cloneNode(true);
  oldBtn.replaceWith(btn);

  const GREEN = [22, 80, 45], ORANGE = [224, 123, 18], INK = [28, 28, 28];
  const BLUE = [11, 42, 107], LINE = [43, 58, 85], GREY = [110, 120, 130];
  const L = 18, R = 192, W = 174;

  function loadLogo() {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext("2d").drawImage(img, 0, 0);
        resolve({ data: c.toDataURL("image/png"), w: img.naturalWidth, h: img.naturalHeight });
      };
      img.onerror = () => resolve(null);
      img.src = "logo.png";
    });
  }

  function buildPdf(doc, d, branch, logo) {
    const font = (style, size, color) => {
      doc.setFont("times", style);
      doc.setFontSize(size);
      doc.setTextColor(...(color || INK));
    };
    const hline = (x1, x2, y, w, color) => {
      doc.setLineWidth(w); doc.setDrawColor(...color); doc.line(x1, y, x2, y);
    };
    const box = (x, y, checked) => {
      doc.setLineWidth(0.35); doc.setDrawColor(40, 40, 40);
      doc.rect(x, y - 3.2, 3.4, 3.4);
      if (checked) {
        doc.setLineWidth(0.6); doc.setDrawColor(...GREEN);
        doc.line(x + 0.7, y - 1.3, x + 1.5, y - 0.4);
        doc.line(x + 1.5, y - 0.4, x + 2.8, y - 2.5);
      }
    };

    // flow text + filled blanks across lines. seg: {t, bold, color} or {v, min}
    function flow(segs, x, y, w, lh) {
      let cx = x;
      for (const seg of segs) {
        if (seg.v !== undefined) {
          font("bold", 10.5, BLUE);
          const bw = Math.max(seg.min, doc.getTextWidth(seg.v) + 3);
          if (cx + bw > x + w) { cx = x; y += lh; }
          doc.text(seg.v, cx + 1.5, y);
          hline(cx, cx + bw, y + 1.2, 0.35, LINE);
          cx += bw;
        } else {
          font(seg.bold ? "bold" : "normal", 10.5, seg.color || INK);
          const sp = doc.getTextWidth(" ");
          for (const tok of seg.t.match(/\s+|[^\s]+/g) || []) {
            if (/^\s+$/.test(tok)) { if (cx > x) cx += sp; continue; }
            const ww = doc.getTextWidth(tok);
            if (cx + ww > x + w && cx > x) { cx = x; y += lh; }
            doc.text(tok, cx, y);
            cx += ww;
          }
        }
      }
      return y + lh;
    }

    /* ---- letterhead ---- */
    if (logo) {
      const lh = 27, lw = (lh * logo.w) / logo.h;
      doc.addImage(logo.data, "PNG", 28, 12, lw, lh);
    }
    doc.setFont("times", "bold"); doc.setFontSize(25); doc.setTextColor(...GREEN);
    doc.text("BRIDGEFORD SCHOOL", 118, 23, { align: "center" });
    font("bold", 11.5, INK);
    doc.text("TUPUDANA, RANCHI", 118, 30, { align: "center" });
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(60, 60, 60);
    doc.text("Co-Ed, Pre-Nursery to Std. XII | CBSE Affiliation No. 3430177", 118, 35.5, { align: "center" });
    doc.setFont("helvetica", "bolditalic"); doc.setFontSize(9.5); doc.setTextColor(...ORANGE);
    doc.text("Striving for Excellence Since 2001", 118, 40.5, { align: "center" });
    hline(L, R, 46, 0.9, GREEN);
    hline(L, R, 47.6, 0.5, ORANGE);

    /* ---- title ---- */
    const title = "ACADEMIC ASSESSMENT AND TRANSFER CONSENT LETTER";
    font("bold", 13, GREEN);
    doc.text(title, 105, 57, { align: "center" });
    const tw = doc.getTextWidth(title);
    hline(105 - tw / 2, 105 + tw / 2, 58.2, 0.4, GREEN);

    /* ---- To / Date ---- */
    let y = 67;
    font("bold", 10.5); doc.text("To,", L, y);
    font("normal", 10.5);
    doc.text("The Principal", L, y + 5.4);
    doc.text("Bridgeford School, Tupudana Branch", L, y + 10.8);
    doc.text("Ranchi", L, y + 16.2);
    font("bold", 10.5); doc.text("Date:", 148, y);
    font("bold", 10.5, BLUE); doc.text(d.letterDate, 160, y);
    hline(158, R, y + 1.2, 0.35, LINE);

    y = 90;
    font("bold", 10.5); doc.text("Subject: Academic Report and Consent for Student Transfer", L, y);
    y += 8;
    font("normal", 10.5); doc.text("Dear Sir/Madam,", L, y);
    y += 7;

    /* ---- certify paragraph ---- */
    y = flow([
      { t: "This is to certify that Master/Miss " }, { v: d.studentName, min: 55 },
      { t: ", presently studying in Class " }, { v: d.currentClass, min: 14 },
      { t: ", Section " }, { v: d.section, min: 14 },
      { t: " at " + branch.full + ", has been assessed on the basis of his/her academic performance." },
    ], L, y, W, 6.2);

    /* ---- performance ---- */
    y += 2;
    font("bold", 10.5, GREEN); doc.text("Overall Academic Performance:", L, y);
    const hw = doc.getTextWidth("Overall Academic Performance: ");
    font("normal", 8.5, GREY); doc.text("(Please tick one)", L + hw, y);
    y += 7;
    let cx = L;
    font("normal", 10);
    for (const opt of ["Very Good", "Good", "Average", "Below Average", "Needs Additional Academic Support"]) {
      font("normal", 10);
      const ow = doc.getTextWidth(opt) + 7;
      if (cx + ow > R) { cx = L; y += 6; }
      box(cx, y, d.performance === opt);
      doc.text(opt, cx + 5, y);
      cx += ow + 5;
    }
    y += 9;

    /* ---- remarks ---- */
    font("bold", 10.5, GREEN); doc.text("Remarks (if any):", L, y);
    font("bold", 10, BLUE);
    const rem = doc.splitTextToSize(d.remarks || "", W - 2).slice(0, 4);
    const lines = Math.max(2, rem.length);
    for (let i = 0; i < lines; i++) {
      y += 7.5;
      if (rem[i]) { font("bold", 10, BLUE); doc.text(rem[i], L + 1, y - 1); }
      hline(L, R, y, 0.35, LINE);
    }
    y += 8;

    /* ---- fee + recommendation ---- */
    y = flow([
      { t: "Fee Clearance:", bold: true, color: GREEN },
      { t: " All school fees have been cleared, and there are no outstanding dues against the student." },
    ], L, y, W, 6);
    y += 2;
    y = flow([
      { t: "Recommendation:", bold: true, color: GREEN },
      { t: " The student is recommended for admission to Class " }, { v: d.recommendedClass, min: 14 },
      { t: " at Bridgeford School, Tupudana Branch, for the academic session " }, { v: d.session, min: 30 }, { t: "." },
    ], L, y, W, 6.2);

    /* ---- consent ---- */
    y += 2;
    font("bold", 10.5, GREEN); doc.text("Consent:", L, y);
    y += 6.5;
    const consents = [
      "The student may be transferred directly from " + branch.short + " to Tupudana Branch.",
      "No admission charges shall be levied on students transferring from " + branch.short + ".",
      "The transfer shall be processed as per the applicable school rules and regulations.",
    ];
    const flags = [d.consent1, d.consent2, d.consent3];
    const skip = branch.hideConsent2 ? 1 : -1; // Florets: no "admission charges" line
    consents.forEach((txt, i) => {
      if (i === skip) return;
      font("normal", 10);
      const parts = doc.splitTextToSize(txt, W - 7);
      box(L, y, flags[i] === "Yes");
      parts.forEach((p, k) => doc.text(p, L + 6, y + k * 5));
      y += parts.length * 5 + 1.8;
    });

    /* ---- closing ---- */
    y += 3;
    y = flow([{ t: "I hereby confirm that the above information is correct and give my consent for the student's transfer to Bridgeford School, Tupudana Branch." }], L, y, W, 6);
    y += 3;
    font("normal", 10.5); doc.text("Yours faithfully,", L, y);
    y += 10;
    font("bold", 10.5); doc.text("Name of Branch Head:", L, y);
    const nw = doc.getTextWidth("Name of Branch Head: ");
    font("bold", 10.5, BLUE); doc.text(d.branchHead, L + nw + 1.5, y);
    hline(L + nw, L + nw + 70, y + 1.2, 0.35, LINE);
    y += 8;
    font("bold", 10.5); doc.text("Date:", L, y);
    const dw = doc.getTextWidth("Date: ");
    font("bold", 10.5, BLUE); doc.text(d.signDate, L + dw + 1.5, y);
    hline(L + dw, L + dw + 34, y + 1.2, 0.35, LINE);

    /* ---- footer ---- */
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...GREY);
    doc.text("Bridgeford School, Tupudana, Ranchi", L, 288);
    doc.text("Reference no. " + d.refNo, R, 288, { align: "right" });
  }

  btn.addEventListener("click", async () => {
    if (!lastSubmission) return;
    btn.disabled = true;
    btn.textContent = "Preparing PDF...";
    try {
      if (!window.jspdf) {
        await new Promise((ok, fail) => {
          const s = document.createElement("script");
          s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
          s.onload = ok; s.onerror = fail;
          document.head.appendChild(s);
        });
      }
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const logo = await loadLogo();
      const branch = Object.assign({}, BRANCHES[currentBranch] || BRANCHES.karamtoli, { hideConsent2: currentBranch === "florets" });
      buildPdf(doc, lastSubmission, branch, logo);
      const safe = lastSubmission.studentName.replace(/[^\w]+/g, "_");
      doc.save("Transfer_Consent_" + safe + ".pdf");
    } catch (err) {
      console.error(err);
      alert("Could not create the PDF. Please try again.");
    } finally {
      btn.disabled = false;
      btn.textContent = "Download PDF";
    }
  });

  window.__buildPdf = buildPdf; // for testing
})();
