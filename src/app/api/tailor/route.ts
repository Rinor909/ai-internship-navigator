import { NextRequest, NextResponse } from "next/server";
import { generateStructuredJson } from "@/lib/ai";
import { RankedInternship, TailorResponse } from "@/lib/types";

export const maxDuration = 60;

interface TailorRequestBody {
  cvText?: string;
  cvPdfBase64?: string;
  goal?: string;
  internship?: Partial<RankedInternship>;
}

const TAILOR_SCHEMA: Record<string, unknown> = {
  type: "object",
  required: [
    "tailoredSummary",
    "bulletRewrites",
    "keywordsToAdd",
    "coldOutreachMessage",
    "coverNote",
    "interviewQuestion",
  ],
  properties: {
    tailoredSummary: { type: "string" },
    bulletRewrites: {
      type: "array",
      items: {
        type: "object",
        required: ["before", "after", "reason"],
        properties: {
          before: { type: "string" },
          after: { type: "string" },
          reason: { type: "string" },
        },
      },
    },
    keywordsToAdd: { type: "array", items: { type: "string" } },
    coldOutreachMessage: { type: "string" },
    coverNote: { type: "string" },
    interviewQuestion: {
      type: "object",
      required: ["question", "howToAnswer"],
      properties: {
        question: { type: "string" },
        howToAnswer: { type: "string" },
      },
    },
  },
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TailorRequestBody;
    const cvText = (body.cvText ?? "").trim();
    const cvPdfBase64 = body.cvPdfBase64?.trim();
    const internship = body.internship;

    if (!internship?.title || !internship?.company) {
      return NextResponse.json(
        { error: "Missing internship details to tailor the CV for." },
        { status: 400 }
      );
    }

    if (!cvText && !cvPdfBase64) {
      return NextResponse.json(
        { error: "Please provide CV text or a CV PDF." },
        { status: 400 }
      );
    }

    const system = `You are a top-tier HSG & European student recruiting coach who turns generic student CVs into interview-winning applications.
Never fabricate fake employers or degrees — sharpen, quantify, and reframe the student's real experience to align with the target internship.
Call the submit_structured_output tool with your complete tailored package.`;

    const userText = `TARGET INTERNSHIP:
- Role: ${internship.title}
- Company: ${internship.company}
- Location: ${internship.location ?? "Europe"}
- Description: ${internship.description ?? ""}
- Identified Skill Gaps: ${(internship.skillGaps ?? []).join(", ") || "None"}

${cvText ? `STUDENT CV TEXT:\n${cvText.slice(0, 10000)}` : "STUDENT CV: Provided as attached PDF document."}

Instructions:
- tailoredSummary: 2-sentence sharp CV summary tailored specifically to this company and role.
- bulletRewrites: 3 to 4 concrete Before -> After upgrades of real bullets from the student's CV.
- keywordsToAdd: 5 high-signal ATS keywords.
- coldOutreachMessage: Under-280-character human LinkedIn DM to a recruiter or HSG alumni at this company.
- coverNote: Concise 4-sentence motivation note.
- interviewQuestion: The #1 toughest role-specific question + concrete 2-sentence strategy referencing their CV.`;

    const { data, provider } = await generateStructuredJson<
      Omit<TailorResponse, "provider">
    >({
      system,
      userText,
      schema: TAILOR_SCHEMA,
      pdfBase64: cvPdfBase64,
      maxTokens: 4500,
    });

    const response: TailorResponse = {
      provider,
      tailoredSummary: data.tailoredSummary || "",
      bulletRewrites: Array.isArray(data.bulletRewrites)
        ? data.bulletRewrites
        : [],
      keywordsToAdd: Array.isArray(data.keywordsToAdd) ? data.keywordsToAdd : [],
      coldOutreachMessage: data.coldOutreachMessage || "",
      coverNote: data.coverNote || "",
      interviewQuestion: data.interviewQuestion || {
        question: `Why ${internship.company} and why this ${internship.title} team?`,
        howToAnswer:
          "Connect one concrete project on your CV directly to the team's current priorities.",
      },
    };

    return NextResponse.json(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to tailor CV.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
