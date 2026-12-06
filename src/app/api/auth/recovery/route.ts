import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sameOrigin, limitRequest } from "@/lib/request-security";
import { baseUrl } from "@/lib/consultations";
import { supabaseAdmin } from "@/lib/supabase/admin";
import nodemailer from "nodemailer";
import { gmailSettings, gmailTransportOptions } from "@/lib/gmail";
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const body = await req.json();
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
      throw Error("Enter a valid email address.");
    await limitRequest(
      "recovery:" + (req.headers.get("x-forwarded-for") || "unknown"),
      5,
      900,
    );
    await limitRequest("recovery-email:" + email, 1, 60);
    if (gmailSettings().configured) {
      const link = await supabaseAdmin.auth.admin.generateLink({
        type: "recovery",
        email,
      });
      if (!link.error && link.data.properties?.hashed_token) {
        const url =
          baseUrl() +
          "/auth/recovery?token_hash=" +
          encodeURIComponent(link.data.properties.hashed_token);
        const transport = nodemailer.createTransport(gmailTransportOptions());
        try {
          await transport.sendMail({
            from: `MedBridge India <${gmailSettings().user}>`,
            to: email,
            subject: "Reset your MedBridge password",
            text: `A password reset was requested for your MedBridge account. Open this private, single-use link to choose a new password:\n\n${url}\n\nIf you did not request this, ignore this email. Do not forward the link.`,
            html: `<div style="font:16px Arial;line-height:1.7;max-width:560px;margin:auto;padding:24px"><h1>Reset your MedBridge password</h1><p>Use this private, single-use link to choose a new password.</p><a href="${url}">Choose a new password</a><p>If you did not request this, ignore this email. Do not forward the link.</p></div>`,
          });
        } catch {
          console.error("Recovery SMTP delivery unavailable");
        } finally {
          transport.close();
        }
      }
    } else {
      const client = await createClient();
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: baseUrl() + "/auth/callback?next=/reset-password",
      });
      if (error)
        console.error("Recovery delivery unavailable", {
          status: error.status,
          code: error.code,
        });
    }
    // Never disclose whether the address has an account.
    return NextResponse.json(
      {
        message:
          "If this address has an account, a password reset link will arrive. Check spam too. You can request another link after a minute.",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Please try again." },
      { status: Number((e as any)?.status) || 400 },
    );
  }
}
