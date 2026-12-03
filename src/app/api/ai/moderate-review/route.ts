import { NextRequest, NextResponse } from 'next/server';
import { groq, GROQ_MODELS } from '@/lib/groq';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: NextRequest) {
  try {
    const { review_text, rating, hospital_name, doctor_name, patient_name, entity_id } = await req.json();

    if (!review_text || typeof review_text !== 'string') {
      return NextResponse.json({ error: 'review_text string is required' }, { status: 400 });
    }

    const systemPrompt = `You are the MedBridge Review Moderation & Authenticity Inspector (PRD TRUST-3).
You enforce Indian Medical Council (Professional Conduct, Etiquette and Ethics) Regulations 2002:
1. Medical Ethics: Prohibit unverified guarantees of 100% cure ("cured my incurable cancer completely with zero chance of return", "miracle hands").
2. No commercial superlatives: "no. 1 in world", "best surgeon in entire universe".
3. Prohibit profanity, harassment, or competitor defamation.
4. Allow honest, factual feedback on waiting times, coordinator support, hospital cleanliness, and bedside manners.

Return ONLY a valid JSON object matching:
{
  "approved": boolean,
  "moderation_status": "APPROVED" | "FLAGGED_SUPERLATIVE" | "REJECTED_SPAM",
  "has_violations": boolean,
  "violations": ["string"],
  "suggested_clean_text": "string with superlatives or unrealistic cure guarantees moderated to neutral, honest patient reflection",
  "authenticity_score": number (0 to 100)
}

Do not include any markdown backticks or commentary outside the JSON object.`;

    const completion = await groq.chat.completions.create({
      model: GROQ_MODELS.FAST_COPILOT,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Review for: ${hospital_name || doctor_name || 'Hospital'}\nRating: ${rating || 5}/5\nPatient: ${patient_name || 'International Patient'}\nReview Text:\n"""\n${review_text}\n"""`,
        },
      ],
      temperature: 0.1,
      response_format: { type: 'json_object' },
    });

    const responseText = completion.choices[0]?.message?.content || '{}';
    let moderation: any = {};
    try {
      moderation = JSON.parse(responseText);
    } catch {
      moderation = {
        approved: true,
        moderation_status: 'APPROVED',
        has_violations: false,
        violations: [],
        suggested_clean_text: review_text,
        authenticity_score: 85,
      };
    }

    // If flagged and entity_id provided, enqueue into compliance_reviews
    if (!moderation.approved && entity_id) {
      await supabaseAdmin.from('compliance_reviews').insert({
        entity_type: doctor_name ? 'doctor' : 'hospital',
        entity_id: entity_id,
        review_reason: moderation.moderation_status,
        flagged_text: review_text,
        status: 'pending',
        reviewer_notes: `AI suggested clean text: ${moderation.suggested_clean_text}`,
      });
    }

    return NextResponse.json({
      success: true,
      moderation,
    });
  } catch (error: any) {
    console.error('Review Moderation Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to moderate patient review' }, { status: 500 });
  }
}
