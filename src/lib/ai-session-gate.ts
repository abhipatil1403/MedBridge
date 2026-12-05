import { NextRequest, NextResponse } from "next/server";
import { getAiActor, AiError } from "./ai-workspace";
/** Legacy role tools use the same genuine Supabase-session gate as the workspace. */
export function withAiSession(
  handler: (request: NextRequest) => Promise<Response>,
) {
  return async (request: NextRequest) => {
    try {
      await getAiActor();
    } catch (e) {
      return NextResponse.json(
        {
          error:
            e instanceof AiError
              ? e.message
              : "Your session could not be checked. Please try again.",
        },
        { status: e instanceof AiError ? e.status : 503 },
      );
    }
    return handler(request);
  };
}
