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

    const system = `You are a top-tier student recruiting coach who turns generic student CVs into interview-winning applications for competitive European/Swiss internships.
Never fabricate fake employers or degrees — instead sharpen, quantify, and reframe the student's real experience to align with the target internship.
Return ONLY valid JSON matching the exact schema. No markdown fences.`;

    const userText = `TARGET INTERNSHIP:
- Role: ${internship.title}
- Company: ${internship.company}
- Location: ${internship.location ?? "Europe"}
- Description: ${internship.description ?? ""}
- Identified Skill Gaps: ${(internship.skillGaps ?? []).join(", ") || "None"}

${cvText ? `STUDENT CV TEXT:\n${cvText.slice(0, 12000)}` : "STUDENT CV: Provided as attached PDF document."}

Return ONLY a valid JSON object with this exact structure:
{
  "tailoredSummary": "2-sentence sharp CV summary/profile rewritten specifically for this role at this company",
  "bulletRewrites": [
    {
      "before": "Exact or paraphrased weak bullet from the student's CV",
      "after": "Upgraded, quantified, high-impact bullet tailored to this exact internship",
      "reason": "1 short sentence explaining why recruiters prefer the new version"
    }
  ],
  "keywordsToAdd": ["ATS keyword 1", "ATS keyword 2", "ATS keyword 3", "ATS keyword 4", "ATS keyword 5"],
  "coldOutreachMessage": "Under-280-character human, non-cringe LinkedIn DM to a recruiter or alumni at this company",
  "coverNote": "Concise 4-sentence motivation note tailored to this specific company and role",
  "interviewQuestion": {
    "question": "The #1 toughest role-specific interview question this company is likely to ask this candidate",
    "howToAnswer": "2-3 sentence concrete strategy referencing the student's actual CV"
  }
}
Provide 3 to 4 bulletRewrites.`;

    const { data, provider } = await generateStructuredJson<
      Omit<TailorResponse, "provider">
    >({
      system,
      userText,
      pdfBase64: cvPdfBase64,
      maxTokens: 2500,
    });

    const response: TailorResponse = {
      provider,
      tailoredSummary: data.tailoredSummary || "",
      bulletRewrites: Array.isArray(data.bulletRewrites) ? data.bulletRewrites : [],
      keywordsToAdd: Array.isArray(data.keywordsToAdd) ? data.keywordsToAdd : [],
      coldOutreachMessage: data.coldOutreachMessage || "",
      coverNote: data.coverNote || "",
      interviewQuestion: data.interviewQuestion || {
        question: `Why ${internship.company} and why this ${internship.title} team?`,
        howToAnswer: "Connect one concrete project on your CV directly to the team's current priorities.",
      },
    };

    return NextResponse.json(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to tailor CV.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
