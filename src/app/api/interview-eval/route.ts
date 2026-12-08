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

const INTERVIEW_EVAL_SCHEMA: Record<string, unknown> = {
  type: "object",
  required: [
    "overallScore",
    "verdict",
    "starBreakdown",
    "strengths",
    "critiques",
    "upgradedAnswer",
  ],
  properties: {
    overallScore: { type: "number" },
    verdict: { type: "string" },
    starBreakdown: {
      type: "object",
      required: [
        "situationTask",
        "actionOwnership",
        "quantifiedResult",
        "roleFit",
      ],
      properties: {
        situationTask: { type: "number" },
        actionOwnership: { type: "number" },
        quantifiedResult: { type: "number" },
        roleFit: { type: "number" },
      },
    },
    strengths: { type: "array", items: { type: "string" } },
    critiques: { type: "array", items: { type: "string" } },
    upgradedAnswer: { type: "string" },
  },
};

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
Grade honestly (don't hand out 95s for vague answers). Check STAR structure, personal ownership, quantified impact, and alignment with the target firm.
Call the submit_structured_output tool with your evaluation.`;

    const userText = `TARGET ROLE: ${internship?.title ?? "Internship"} at ${internship?.company ?? "Target Firm"} (${internship?.location ?? "Europe"})
INTERVIEW QUESTION: "${question}"
STUDENT'S ANSWER:
"${answer.slice(0, 4000)}"

${cvText ? `STUDENT CV CONTEXT:\n${cvText.slice(0, 3500)}` : ""}

Provide 2 strengths, 2 critiques, STAR scores (0-100), a 3-6 word verdict, and a natural 4-5 sentence A+ spoken upgradedAnswer.`;

    const { data, provider } = await generateStructuredJson<
      Omit<InterviewEvalResponse, "provider">
    >({
      system,
      userText,
      schema: INTERVIEW_EVAL_SCHEMA,
      maxTokens: 2500,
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
      err instanceof Error
        ? err.message
        : "Failed to evaluate interview answer.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
