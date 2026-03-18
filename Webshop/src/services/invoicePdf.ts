import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";

function euro(n: number) {
  return `€${Number(n || 0).toFixed(2)}`;
}

export function buildInvoicePdf(order: any): Promise<Buffer> {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks: Buffer[] = [];

    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));

    const pageWidth = doc.page.width;
    const left = doc.page.margins.left;
    const right = pageWidth - doc.page.margins.right;

    // ====== BRAND / HEADER ======
    const logoPath = path.join(process.cwd(), "public", "images", "logo.png");
    const hasLogo = fs.existsSync(logoPath);

    const topY = 45;

    if (hasLogo) {
      try {
        doc.image(logoPath, left, topY, { width: 80 });
      } catch {
        // ignore logo errors
      }
    }

    doc
      .font("Helvetica-Bold")
      .fontSize(22)
      .fillColor("#111")
      .text("Bestelbon", hasLogo ? left + 95 : left, topY);

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#555")
      .text(`Bestelnummer: ${order._id}`, { align: "right" })
      .text(`Datum: ${new Date(order.createdAt || Date.now()).toLocaleString("nl-BE")}`, { align: "right" })
      .text(`Status: ONBETAALD`, { align: "right" });

    // Divider line
    doc
      .moveTo(left, topY + 70)
      .lineTo(right, topY + 70)
      .lineWidth(1)
      .strokeColor("#ddd")
      .stroke();

    doc.moveDown(3);

    // ====== SHOP INFO (pas gerust aan) ======
    doc.font("Helvetica-Bold").fontSize(11).fillColor("#111").text("Verkoper");
    doc.font("Helvetica").fontSize(10).fillColor("#333");
    doc.text("Webshop");
    doc.text("Straatnaam 1");
    doc.text("1000 Brussel");
    doc.text("BE");
    doc.text("E-mail: info@webshop.be");
    doc.text("BTW: BE0123.456.789");

    // ====== CUSTOMER INFO ======
    doc.moveUp(6);
    doc.font("Helvetica-Bold").fontSize(11).fillColor("#111").text("Leveringsgegevens", 320, doc.y);

    doc.font("Helvetica").fontSize(10).fillColor("#333");
    const addr2 = order.customer?.address2 ? `, ${order.customer.address2}` : "";
    doc.text(order.customer?.fullName || "", 320);
    doc.text(order.customer?.email || "", 320);
    doc.text(order.customer?.phone || "", 320);
    doc.text(`${order.customer?.address1 || ""}${addr2}`, 320);
    doc.text(`${order.customer?.postalCode || ""} ${order.customer?.city || ""}`, 320);
    doc.text(order.customer?.country || "", 320);

    if (order.customer?.notes) {
      doc.moveDown(0.5);
      doc.fillColor("#555").text(`Opmerking: ${order.customer.notes}`, 320);
    }

    doc.moveDown(2);

    // ====== ITEMS TABLE ======
    const tableTop = doc.y;
    const colNameX = left;
    const colQtyX = 350;
    const colUnitX = 410;
    const colSubX = 480;

    // Header background
    doc
      .rect(left, tableTop, right - left, 22)
      .fill("#f3f3f3");

    doc.fillColor("#111").font("Helvetica-Bold").fontSize(10);
    doc.text("Product", colNameX + 6, tableTop + 6);
    doc.text("Aantal", colQtyX, tableTop + 6);
    doc.text("Prijs", colUnitX, tableTop + 6);
    doc.text("Subtotaal", colSubX, tableTop + 6);

    doc.moveTo(left, tableTop + 22).lineTo(right, tableTop + 22).strokeColor("#ddd").stroke();

    let y = tableTop + 30;

    doc.font("Helvetica").fontSize(10).fillColor("#222");

    for (const item of order.items || []) {
      const name = String(item.name || "");
      const qty = Number(item.quantity || 1);
      const unit = euro(item.unitPrice);
      const sub = euro(item.subtotal);

      // Item name can wrap
      doc.text(name, colNameX + 6, y, { width: 330 });

      doc.text(String(qty), colQtyX, y);
      doc.text(unit, colUnitX, y);
      doc.text(sub, colSubX, y);

      // sale line
      if (Number(item.sale || 0) > 0) {
        doc.fillColor("#b00020").fontSize(9).text(`Korting: -${item.sale}% (orig: ${euro(item.originalPrice)})`, colNameX + 6, y + 13, { width: 330 });
        doc.fillColor("#222").fontSize(10);
        y += 26;
      } else {
        y += 20;
      }

      // Row divider
      doc.moveTo(left, y).lineTo(right, y).strokeColor("#eee").stroke();
      y += 6;

      // Page break if needed
      if (y > 720) {
        doc.addPage();
        y = 60;
      }
    }

    // ====== TOTALS ======
    const total = Number(order.totals?.total || 0);

    doc.moveDown(1.5);
    doc.font("Helvetica-Bold").fontSize(12).fillColor("#111");
    doc.text(`Totaal: ${euro(total)}`, { align: "right" });

    doc.moveDown(1);
    doc.font("Helvetica").fontSize(9).fillColor("#666");
    doc.text("Betaling: Onbetaald (online betaling wordt later toegevoegd).", { align: "right" });

    // ====== FOOTER ======
    doc.moveDown(2);
    doc.fontSize(9).fillColor("#777");
    doc
      .text("Bedankt voor je bestelling! Bewaar deze bestelbon voor je administratie.", { align: "center" })
      .text("Vragen? Contacteer ons via info@webshop.be", { align: "center" });

    doc.end();
  });
}
