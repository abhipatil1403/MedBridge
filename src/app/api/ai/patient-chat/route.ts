import { NextRequest, NextResponse } from "next/server";
import { runPatientAgentChat } from "@/lib/ai-patient-agent";
import { getAiActor, AiError } from "@/lib/ai-workspace";
export const maxDuration = 60;
export async function POST(req: NextRequest) {
  try {
    await getAiActor();
    const body = await req.json();
    return NextResponse.json(await runPatientAgentChat(body));
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof AiError
            ? e.message
            : "The assistant is temporarily unavailable. Please try again.",
      },
      { status: e instanceof AiError ? e.status : 503 },
    );
  }
}
