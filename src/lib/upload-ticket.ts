import { createHmac, timingSafeEqual } from "node:crypto";
export interface UploadTicket {
  caseId: string;
  path: string;
  name: string;
  size: number;
  category: string;
  expires: number;
}
function signature(body: string) {
  return createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY!)
    .update(body)
    .digest("base64url");
}
export function signUploadTicket(ticket: UploadTicket) {
  const body = Buffer.from(JSON.stringify(ticket)).toString("base64url");
  return body + "." + signature(body);
}
export function readUploadTicket(value: string): UploadTicket {
  const [body, sig, extra] = String(value || "").split(".");
  if (!body || !sig || extra)
    throw new Error("Invalid upload receipt. Choose the file again.");
  const expected = Buffer.from(signature(body));
  const actual = Buffer.from(sig);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual))
    throw new Error("Invalid upload receipt.");
  const ticket = JSON.parse(
    Buffer.from(body, "base64url").toString(),
  ) as UploadTicket;
  if (ticket.expires < Date.now())
    throw new Error("Upload session expired. Choose the file again.");
  return ticket;
}
