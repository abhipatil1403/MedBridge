import assert from "node:assert/strict";
import { test } from "node:test";
import { renderConsultationReceipt } from "../src/lib/consultation-receipt";

const consultation = {
  id: "appointment-example",
  consult_type: "video_consult",
  patient: { full_name: "Patient Example", account_holder_name: "Payer Example", email: "payer@example.invalid", country: "India" },
  doctor: { full_name: "Dr. Example" },
  hospital: { name: "Example Hospital" },
  case: { case_number: "MB-EXAMPLE" },
  starts_at: "2026-12-08T06:00:00Z",
};
const payment = {
  id: "12345678-1234-1234-1234-123456789012", amount: 1599, currency: "USD", status: "captured",
  captured_at: "2026-12-08T04:00:00Z", payment_id: "pay_example", order_id: "order_example", refund_id: null, key_id: "rzp_test_example",
};
test("receipt shows the actual charged amount, payer, patient and transaction references without inventing tax", () => {
  const html = renderConsultationReceipt(consultation, [payment], "Asia/Kolkata");
  for (const value of ["Payment receipt", "$15.99", "Payer Example", "Patient: Patient Example", "MB-EXAMPLE", "pay_example", "order_example", "Asia/Kolkata", "TEST PAYMENT", "not a hospital tax invoice"])
    assert(html.includes(value), value);
  assert(!html.includes("GST"));
  assert(html.includes("@media print"));
  assert(html.includes('class="editorial-button"'));
});
test("receipts respect zero- and three-decimal currencies and do not label live payments as tests", () => {
  const zero = renderConsultationReceipt(consultation, [{ ...payment, currency: "JPY", key_id: "rzp_live_example" }]);
  assert(zero.includes("1,599"));
  assert(!zero.includes("TEST PAYMENT"));
  const three = renderConsultationReceipt(consultation, [{ ...payment, amount: 1234, currency: "BHD", key_id: null }]);
  assert(three.includes("1.234"));
});
test("pending refunds remain distinct from completed refunds and each payment keeps its own receipt", () => {
  const html = renderConsultationReceipt(consultation, [
    { ...payment, status: "refund_pending" },
    { ...payment, id: "different-payment", status: "refunded", refund_id: "rfnd_example" },
  ]);
  assert.equal((html.match(/<article class="receipt-sheet">/g) || []).length, 2);
  assert(html.includes("refund is not yet confirmed"));
  assert(html.includes("This payment is marked refunded"));
  assert(html.includes("rfnd_example"));
});
test("receipt content escapes untrusted fields and an invalid timezone falls back safely", () => {
  const html = renderConsultationReceipt({ ...consultation, doctor: { full_name: '<img src=x onerror="alert(1)">' } }, [{ ...payment, payment_id: "<script>alert(1)</script>" }], "not-a-timezone");
  assert(!html.includes("<script>"));
  assert(!html.includes("<img src=x"));
  assert(html.includes("&lt;script&gt;"));
  assert(html.includes("&lt;img"));
  assert(html.includes("UTC"));
});
