import { NextRequest, NextResponse } from "next/server";
import { accessibleCase } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { reportStorageCategory, validateReport } from "@/lib/upload-policy";
import { signUploadTicket } from "@/lib/upload-ticket";
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    await accessibleCase(body.caseId);
    validateReport({ name: body.name, size: body.size });
    const category = reportStorageCategory(body.category);
    const path = `cases/${body.caseId}/${crypto.randomUUID()}-${body.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { data, error } = await supabaseAdmin.storage
      .from("case-vault")
      .createSignedUploadUrl(path);
    if (error) throw error;
    return NextResponse.json({
      path,
      token: data.token,
      receipt: signUploadTicket({
        caseId: body.caseId,
        path,
        name: body.name,
        size: body.size,
        category,
        expires: Date.now() + 2 * 3600000,
      }),
    });
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof Error
            ? e.message
            : "Could not prepare the report upload.",
      },
      { status: 400 },
    );
  }
}
