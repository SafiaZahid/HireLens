/**
 * Builds a text-based (ATS-friendly, selectable) A4 PDF from the resume draft with jsPDF.
 * jsPDF is loaded lazily so it doesn't weigh down the rest of the app.
 */
export async function buildResumePdf(d) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 46;
  const maxW = W - M * 2;
  let y = M;

  const ensure = (h) => {
    if (y + h > H - M) {
      doc.addPage();
      y = M;
    }
  };
  const text = (str, { size = 10, bold = false, color = 30, x = M, gap = 0, width = maxW, lh = 1.28 } = {}) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color);
    const lines = doc.splitTextToSize(str, width);
    lines.forEach((ln) => {
      ensure(size * lh);
      doc.text(ln, x, y + size);
      y += size * lh;
    });
    y += gap;
  };
  const heading = (label) => {
    ensure(34);
    y += 10;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(20, 110, 245);
    doc.text(label.toUpperCase(), M, y + 10);
    y += 15;
    doc.setDrawColor(210);
    doc.line(M, y, W - M, y);
    y += 8;
  };
  const row = (left, right) => {
    ensure(16);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(20);
    doc.text(left, M, y + 10.5);
    if (right) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(110);
      doc.text(right, W - M, y + 10.5, { align: "right" });
    }
    y += 15;
  };
  const range = (a, b) => [a, b].filter(Boolean).join(" - ");

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(11, 27, 58);
  doc.text(d.name || "Your Name", M, y + 22);
  y += 30;
  if (d.headline) text(d.headline, { size: 11.5, color: 90, gap: 2 });
  const contact = [d.email, d.phone, d.location, d.links].filter(Boolean).join("  |  ");
  if (contact) text(contact, { size: 9.5, color: 100 });

  if (d.summary) { heading("Summary"); text(d.summary, { size: 10 }); }
  if (d.skills?.length) { heading("Skills"); text(d.skills.join("  •  "), { size: 10 }); }

  const exp = (d.experience || []).filter((e) => e.role || e.company);
  if (exp.length) {
    heading("Experience");
    exp.forEach((e) => {
      row([e.role, e.company].filter(Boolean).join(" - "), range(e.start, e.end));
      (e.bullets || []).forEach((b) => {
        ensure(14);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(30);
        doc.text("•", M + 4, y + 10);
        text(b, { x: M + 16, width: maxW - 16 });
      });
      y += 6;
    });
  }
  const pro = (d.projects || []).filter((p) => p.name);
  if (pro.length) {
    heading("Projects");
    pro.forEach((p) => {
      row(p.name, p.tech);
      if (p.desc) text(p.desc, { size: 10, gap: 6 });
    });
  }
  const edu = (d.education || []).filter((e) => e.degree || e.school);
  if (edu.length) {
    heading("Education");
    edu.forEach((e) => {
      row([e.degree, e.school].filter(Boolean).join(" - "), range(e.start, e.end));
      if (e.note) text(e.note, { size: 10, gap: 4 });
    });
  }
  return doc.output("blob");
}
