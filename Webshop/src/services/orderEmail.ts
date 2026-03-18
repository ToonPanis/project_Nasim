import { transporter } from "../mail";
import { buildInvoicePdf } from "./invoicePdf";

function linesFromOrder(order: any) {
  return (order.items || [])
    .map((i: any) => `- ${i.name} x${i.quantity} = €${Number(i.subtotal).toFixed(2)}`)
    .join("\n");
}

export async function sendAdminOrderEmail(order: any) {
  const to = process.env.ADMIN_ORDERS_EMAIL;
  if (!to) {
    console.warn("⚠️ ADMIN_ORDERS_EMAIL ontbreekt in .env");
    return;
  }

  const pdf = await buildInvoicePdf(order);
  const lines = linesFromOrder(order);

  const text =
`Nieuwe bestelling: ${order._id}

Klant:
${order.customer.fullName}
${order.customer.email}
${order.customer.phone}

Levering:
${order.customer.address1} ${order.customer.address2 || ""}
${order.customer.postalCode} ${order.customer.city}
${order.customer.country}

Items:
${lines}

Totaal: €${Number(order.totals.total).toFixed(2)}

Opmerking:
${order.customer.notes || "-"}`;

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to,
    subject: `Nieuwe bestelling ${order._id}`,
    text,
    attachments: [
      {
        filename: `bestelbon-${order._id}.pdf`,
        content: pdf,
        contentType: "application/pdf"
      }
    ]
  });
}

export async function sendCustomerOrderEmail(order: any) {
  const to = order?.customer?.email;
  if (!to) {
    console.warn("⚠️ Klant email ontbreekt op order");
    return;
  }

  const pdf = await buildInvoicePdf(order);

  const text =
`Bedankt voor je bestelling!

Bestelnummer: ${order._id}
Totaal: €${Number(order.totals.total).toFixed(2)}

In bijlage vind je je bestelbon (PDF).
We nemen contact op voor verdere opvolging.`;

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to,
    subject: `Je bestelbon ${order._id}`,
    text,
    attachments: [
      {
        filename: `bestelbon-${order._id}.pdf`,
        content: pdf,
        contentType: "application/pdf"
      }
    ]
  });
}
