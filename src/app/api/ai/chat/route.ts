import { NextRequest, NextResponse } from "next/server";
import { runPatientAgentChat } from "@/lib/ai-patient-agent";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { messages, caseId } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Messages array is required" },
        { status: 400 },
      );
    }

    const result = await runPatientAgentChat({ messages, caseId });
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Patient Agent Chat Error:", error);
    return NextResponse.json(
      {
        error:
          "The assistant is temporarily unavailable. Please try again or request a callback from the care team.",
      },
      { status: 503 },
    );
  }
}
