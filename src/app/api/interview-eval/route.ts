import { NextRequest, NextResponse } from "next/server";
import { generateStructuredJson } from "@/lib/ai";
import { InterviewEvalResponse, RankedInternship } from "@/lib/types";

export const maxDuration = 45;

interface InterviewEvalRequest {
  question?: string;
  answer?: string;
  cvText?: string;
  internship?: Partial<RankedInternship>;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as InterviewEvalRequest;
    const question = (body.question ?? "").trim();
    const answer = (body.answer ?? "").trim();
    const cvText = (body.cvText ?? "").trim();
    const internship = body.internship;

    if (!question || !answer) {
      return NextResponse.json(
        { error: "Please provide your answer before requesting an evaluation." },
        { status: 400 }
      );
    }

    const system = `You are a demanding but constructive HSG / top European campus recruiter evaluating a student's mock interview answer for a competitive internship.
Grade honestly (don't hand out 95s for vague answers). Check STAR structure, concrete ownership ("I" vs "we"), quantified impact, and alignment with the target firm.
Return ONLY valid JSON matching the exact schema. No markdown fences.`;

    const userText = `TARGET ROLE: ${internship?.title ?? "Internship"} at ${internship?.company ?? "Target Firm"} (${internship?.location ?? "Europe"})
INTERVIEW QUESTION: "${question}"
STUDENT'S ANSWER:
"${answer.slice(0, 4000)}"

${cvText ? `STUDENT CV CONTEXT (use real facts when writing upgradedAnswer):\n${cvText.slice(0, 3500)}` : ""}

Return ONLY a valid JSON object with this exact structure:
{
  "overallScore": 74,
  "verdict": "3-6 word punchy verdict e.g. 'Solid logic, needs sharper metrics'",
  "starBreakdown": {
    "situationTask": 80,
    "actionOwnership": 72,
    "quantifiedResult": 60,
    "roleFit": 82
  },
  "strengths": ["specific thing that landed well 1", "specific strength 2"],
  "critiques": ["concrete critique / what an interviewer would push back on 1", "concrete critique 2"],
  "upgradedAnswer": "A crisp, natural 4-5 sentence A+ spoken STAR version of the student's own answer (grounded in their real details, ready to say out loud in 45 seconds)"
}`;

    const { data, provider } = await generateStructuredJson<
      Omit<InterviewEvalResponse, "provider">
    >({
      system,
      userText,
      maxTokens: 1400,
    });

    const clamp = (n: number | undefined) =>
      Math.max(20, Math.min(100, Math.round(n ?? 70)));

    const response: InterviewEvalResponse = {
      provider,
      overallScore: clamp(data.overallScore),
      verdict: data.verdict || "Clear direction — sharpen your impact metrics",
      starBreakdown: {
        situationTask: clamp(data.starBreakdown?.situationTask),
        actionOwnership: clamp(data.starBreakdown?.actionOwnership),
        quantifiedResult: clamp(data.starBreakdown?.quantifiedResult),
        roleFit: clamp(data.starBreakdown?.roleFit),
      },
      strengths: Array.isArray(data.strengths) ? data.strengths.slice(0, 3) : [],
      critiques: Array.isArray(data.critiques) ? data.critiques.slice(0, 3) : [],
      upgradedAnswer: data.upgradedAnswer || "",
    };

    return NextResponse.json(response);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to evaluate interview answer.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
