import { NextRequest, NextResponse } from 'next/server';
import { runPatientAgentChat } from '@/lib/ai-patient-agent';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { messages, caseId } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'Messages array is required' }, { status: 400 });
    }

    const result = await runPatientAgentChat({ messages, caseId });
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Patient Agent Chat Error:', error);
    return NextResponse.json({
      emergency_triggered: false,
      clinical_refusal_triggered: false,
      message: {
        role: 'assistant',
        content:
          'I am currently synchronizing live hospital packages and specialist availability. You can retry your request or connect directly with our coordination desk at +91 11 4084 4500.',
        agentSteps: [{ label: 'Fallback Safe Response', status: 'done' }],
        uiCards: [],
      },
    });
  }
}
