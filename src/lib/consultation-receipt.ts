type ReceiptPayment = {
  id: string;
  amount: number;
  currency: string;
  status: string;
  captured_at: string | null;
  payment_id: string | null;
  order_id: string | null;
  refund_id: string | null;
  key_id: string | null;
};

const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (character) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!,
  );

export function renderConsultationReceipt(consultation: any, payments: ReceiptPayment[], timezone = "UTC") {
  let zone = timezone;
  try { new Intl.DateTimeFormat("en", { timeZone: zone }).format(); }
  catch { zone = "UTC"; }
  const date = (value: unknown) => {
    if (!value || !Number.isFinite(Date.parse(String(value)))) return "Not recorded";
    return new Intl.DateTimeFormat("en", { timeZone: zone, dateStyle: "medium", timeStyle: "short" }).format(new Date(String(value)));
  };
  const name = consultation.patient?.account_holder_name || consultation.patient?.full_name || "Account holder";
  const specialist = consultation.doctor?.full_name || "Specialist consultation";
  const service = consultation.consult_type === "written_opinion" ? "Written specialist opinion" : "Video consultation";
  const pages = payments.map((payment) => {
    const formatter = new Intl.NumberFormat("en", { style: "currency", currency: payment.currency });
    const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
    const charged = formatter.format(payment.amount / 10 ** digits);
    const reference = "MB-RCPT-" + payment.id.replaceAll("-", "").toUpperCase();
    const status = ({ captured: "Paid", refund_pending: "Refund pending", refunded: "Refunded" })[payment.status] || payment.status;
    const test = payment.key_id?.startsWith("rzp_test_");
    return `<article class="receipt-sheet">
      <header class="receipt-header">
        <div class="receipt-brand"><img src="/medbridge-logo.webp" width="34" height="34" alt=""><div><strong>MedBridge India</strong><span>Consultation payments</span></div></div>
        <div class="receipt-heading"><p>CONSULTATION PAYMENTS</p><h1>Payment receipt</h1><span class="receipt-status">${escapeHtml(status)}</span></div>
      </header>
      ${test ? '<p class="receipt-test">TEST PAYMENT · No real money was transferred.</p>' : ""}
      <dl class="receipt-meta"><div><dt>Receipt number</dt><dd>${escapeHtml(reference)}</dd></div><div><dt>Payment date</dt><dd>${escapeHtml(date(payment.captured_at))}<small>${escapeHtml(zone)}</small></dd></div></dl>
      <section class="receipt-parties"><div><h2>Received from</h2><p class="receipt-name">${escapeHtml(name)}</p>${consultation.patient?.email ? `<p>${escapeHtml(consultation.patient.email)}</p>` : ""}${consultation.patient?.country ? `<p>${escapeHtml(consultation.patient.country)}</p>` : ""}</div><div><h2>Consultation details</h2><p class="receipt-name">${escapeHtml(specialist)}</p>${consultation.hospital?.name ? `<p>${escapeHtml(consultation.hospital.name)}</p>` : ""}<p>Patient: ${escapeHtml(consultation.patient_subject_name || consultation.patient?.full_name || name)}</p><p>Appointment: ${escapeHtml(consultation.case?.case_number || consultation.id)}</p>${consultation.starts_at ? `<p>${escapeHtml(date(consultation.starts_at))} · ${escapeHtml(zone)}</p>` : ""}</div></section>
      <table class="receipt-items"><thead><tr><th scope="col">Description</th><th scope="col" class="receipt-amount">Amount charged</th></tr></thead><tbody><tr><td><strong>${escapeHtml(service)}</strong><span>${escapeHtml(specialist)}</span></td><td class="receipt-amount">${escapeHtml(charged)} <small>${escapeHtml(payment.currency)}</small></td></tr></tbody></table>
      <dl class="receipt-total"><div><dt>Amount charged</dt><dd>${escapeHtml(charged)} <small>${escapeHtml(payment.currency)}</small></dd></div></dl>
      <section class="receipt-transactions"><h2>Transaction details</h2><dl><div><dt>Payment reference</dt><dd>${escapeHtml(payment.payment_id || "Not recorded")}</dd></div><div><dt>Order reference</dt><dd>${escapeHtml(payment.order_id || "Not recorded")}</dd></div><div><dt>Payment gateway</dt><dd>Razorpay${test ? " · Test mode" : ""}</dd></div>${payment.refund_id ? `<div><dt>Refund reference</dt><dd>${escapeHtml(payment.refund_id)}</dd></div>` : ""}</dl></section>
      ${payment.status === "refund_pending" ? '<p class="receipt-note">A refund has been requested. This receipt records the original charge; the refund is not yet confirmed.</p>' : payment.status === "refunded" ? '<p class="receipt-note">This payment is marked refunded. The original charge and refund reference are retained for your records.</p>' : ""}
      <footer><p>This receipt records the gateway transaction. It is not a hospital tax invoice. Your provider supplies any required clinical-service invoice.</p><p>Generated from the recorded payment. No signature is required.</p></footer>
    </article>`;
  }).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Payment receipt | MedBridge India</title><style>
    @font-face{font-family:"DM Sans";src:url("/fonts/dm-sans-latin-variable.woff2") format("woff2");font-weight:100 1000;font-style:normal;font-display:swap}*{box-sizing:border-box}body{margin:0;background:#f5f8f6;color:#0b1f3a;font-family:"DM Sans",Inter,system-ui,sans-serif;font-size:14px;line-height:1.6}.receipt-page{max-width:880px;margin:28px auto 60px;padding:0 24px}.receipt-toolbar{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:20px}.receipt-toolbar p{color:#62766b;font-size:13px;margin:0}.editorial-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:10px 20px;border:1px solid #0b5c4c;border-radius:999px;background:#0b5c4c;color:white;font-family:inherit;font-weight:500;font-size:14px;line-height:1.4;cursor:pointer}.editorial-button:hover{background:#084b3e}.editorial-button:focus-visible{outline:2px solid #0b5c4c;outline-offset:4px}.editorial-button svg{width:16px;height:16px}.receipt-sheet{background:#fff;border:1px solid #dce6df;padding:44px;margin-bottom:28px;border-radius:5px}.receipt-header{display:flex;justify-content:space-between;gap:24px;padding-bottom:28px;border-bottom:2px solid #0b5c4c}.receipt-brand{display:flex;align-items:flex-start;gap:12px}.receipt-brand strong{display:block;font-size:19px;letter-spacing:-.03em}.receipt-brand span{display:block;color:#687b70;font-size:12px;margin-top:3px}.receipt-heading{text-align:right}.receipt-heading>p{letter-spacing:.12em;font-size:11px;margin:0;color:#61766a;font-weight:600}.receipt-heading h1{font-size:28px;line-height:1.2;font-weight:500;letter-spacing:-.04em;margin:6px 0 10px}.receipt-status{display:inline-block;color:#0b5c4c;border:1px solid #bfd5c7;padding:2px 10px;border-radius:4px;font-size:11px}.receipt-test{border:1px dashed #b7cdbf;padding:10px 14px;font-size:12px;background:#f5f9f6;margin:24px 0 0}.receipt-meta{display:grid;grid-template-columns:minmax(0,1fr) minmax(180px,.7fr);gap:24px;margin:28px 0}.receipt-meta div,.receipt-parties>div{min-width:0}dt{font-size:11px;color:#687b70}dd{margin:5px 0 0;overflow-wrap:anywhere;font-size:12px}small{display:block;font-size:11px;font-weight:400;color:#687b70}.receipt-meta>div:last-child{text-align:right}.receipt-parties{display:grid;grid-template-columns:1fr 1fr;gap:32px;margin:30px 0}h2{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:#687b70;margin:0 0 10px}.receipt-parties p{margin:3px 0;overflow-wrap:anywhere;font-size:12px}.receipt-parties .receipt-name{font-size:14px;font-weight:500;color:#0b1f3a}.receipt-items{border-collapse:collapse;width:100%;margin:32px 0 0}.receipt-items th{background:#f2f6f3;font-size:11px;color:#52695b;font-weight:600;text-align:left;padding:12px 14px;border-block:1px solid #dce6df}.receipt-items td{padding:20px 14px;border-bottom:1px solid #dce6df;vertical-align:top}.receipt-items td>span{display:block;color:#687b70;font-size:12px;margin-top:4px}.receipt-items .receipt-amount{text-align:right;white-space:nowrap}.receipt-items strong{font-weight:500}.receipt-total{display:flex;justify-content:flex-end;margin:0 0 32px}.receipt-total>div{display:flex;justify-content:space-between;align-items:center;gap:30px;min-width:270px;border-bottom:2px solid #0b5c4c;padding:18px 0}.receipt-total dt{font-size:13px;color:#0b1f3a}.receipt-total dd{font-size:21px;font-weight:600;text-align:right;color:#0b5c4c;margin:0}.receipt-transactions{border-top:1px solid #e1e9e4;padding-top:22px}.receipt-transactions dl{margin:0;display:grid;gap:8px}.receipt-transactions dl>div{display:grid;grid-template-columns:140px minmax(0,1fr);gap:18px}.receipt-transactions dd{margin:0;font-size:11px}.receipt-note{font-size:12px;color:#536b5e;line-height:1.8}footer{margin-top:28px;padding-top:20px;border-top:1px solid #e1e9e4;color:#687b70;font-size:11px}footer p{margin:6px 0}@media(max-width:600px){.receipt-page{padding:0 12px;margin-top:16px}.receipt-toolbar{align-items:flex-start}.receipt-toolbar p{max-width:150px}.receipt-sheet{padding:24px 20px}.receipt-header{gap:18px;flex-direction:column}.receipt-heading{text-align:left}.receipt-heading h1{font-size:24px}.receipt-parties,.receipt-meta{grid-template-columns:1fr;gap:22px}.receipt-meta>div:last-child{text-align:left}.receipt-total>div{min-width:0;width:100%}.receipt-transactions dl>div{grid-template-columns:1fr;gap:2px}.receipt-items td,.receipt-items th{padding:12px 8px}.receipt-items .receipt-amount{white-space:normal}}@page{size:A4;margin:12mm}@media print{body{background:#fff;font-size:11px}.receipt-page{max-width:none;margin:0;padding:0}.receipt-toolbar{display:none}.receipt-sheet{border:0;border-radius:0;padding:12px;margin:0;break-after:page}.receipt-sheet:last-child{break-after:auto}.receipt-header{break-inside:avoid}.receipt-items tr,.receipt-transactions,footer{break-inside:avoid}.receipt-parties{grid-template-columns:1fr 1fr}.receipt-meta{grid-template-columns:1fr 1fr}.receipt-meta>div:last-child{text-align:right}.receipt-heading{text-align:right}.receipt-header{flex-direction:row}.receipt-test,.receipt-items th{print-color-adjust:exact}}
  </style></head><body><main class="receipt-page"><div class="receipt-toolbar"><p>Keep a copy for your payment records.</p><button class="editorial-button" type="button" onclick="window.print()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z"/></svg>Print / save PDF</button></div>${pages}</main></body></html>`;
}
