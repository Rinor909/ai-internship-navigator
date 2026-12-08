import { NextRequest, NextResponse } from "next/server";
import { generateStructuredJson } from "@/lib/ai";
import {
  buildLinkedInInternshipUrl,
  gatherCandidateInternships,
} from "@/lib/internships";
import { CvProfile, NavigateResponse, RankedInternship } from "@/lib/types";

export const maxDuration = 60;

interface NavigateRequestBody {
  goal?: string;
  location?: string;
  workMode?: string;
  cvText?: string;
  cvPdfBase64?: string;
}

interface AiNavigateOutput {
  cvProfile: Omit<CvProfile, "linkedinSearchUrl">;
  rankedMatches: Array<{
    candidateId: string;
    matchScore: number;
    salaryEstimate: string;
    whyYouFit: string[];
    skillGaps: string[];
    applicationTip: string;
  }>;
}

const NAVIGATE_SCHEMA: Record<string, unknown> = {
  type: "object",
  required: ["cvProfile", "rankedMatches"],
  properties: {
    cvProfile: {
      type: "object",
      required: [
        "headline",
        "readinessScore",
        "detectedTrack",
        "strengths",
        "improvements",
        "linkedinSearchQuery",
      ],
      properties: {
        headline: { type: "string" },
        readinessScore: { type: "number" },
        detectedTrack: { type: "string" },
        strengths: { type: "array", items: { type: "string" } },
        improvements: {
          type: "array",
          items: {
            type: "object",
            required: ["issue", "fix"],
            properties: {
              issue: { type: "string" },
              fix: { type: "string" },
            },
          },
        },
        linkedinSearchQuery: { type: "string" },
      },
    },
    rankedMatches: {
      type: "array",
      items: {
        type: "object",
        required: [
          "candidateId",
          "matchScore",
          "salaryEstimate",
          "whyYouFit",
          "skillGaps",
          "applicationTip",
        ],
        properties: {
          candidateId: { type: "string" },
          matchScore: { type: "number" },
          salaryEstimate: { type: "string" },
          whyYouFit: { type: "array", items: { type: "string" } },
          skillGaps: { type: "array", items: { type: "string" } },
          applicationTip: { type: "string" },
        },
      },
    },
  },
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as NavigateRequestBody;
    const goal = (body.goal ?? "").trim();
    const location = (body.location ?? "Zurich, Switzerland").trim();
    const workMode = (body.workMode ?? "Any").trim();
    const cvText = (body.cvText ?? "").trim();
    const cvPdfBase64 = body.cvPdfBase64?.trim();

    if (!goal) {
      return NextResponse.json(
        { error: "Please specify what kind of internship you are targeting." },
        { status: 400 }
      );
    }

    if (!cvText && !cvPdfBase64) {
      return NextResponse.json(
        { error: "Please paste your CV text or upload a CV PDF." },
        { status: 400 }
      );
    }

    const { candidates, sourcesUsed } = await gatherCandidateInternships(
      goal,
      location
    );

    const candidateSummary = candidates.map((c) => ({
      id: c.id,
      title: c.title,
      company: c.company,
      location: c.location,
      workMode: c.workMode,
      source: c.source,
      tags: c.tags,
      salaryHint: c.salaryHint ?? "",
      snippet: c.snippet,
    }));

    const system = `You are an elite university career strategist and internship matching agent for University of St. Gallen (HSG) and European students.
Audit the student's CV sharply and select & rank the TOP 6 best-fitting internships from the candidate pool.
Keep every bullet concise (max 15-20 words each) and grounded in real details from the CV.
Call the submit_structured_output tool with your complete structured result.`;

    const userText = `STUDENT TARGET GOAL:
- Target internship: ${goal}
- Preferred location: ${location}
- Work mode preference: ${workMode}

${cvText ? `STUDENT CV TEXT:\n${cvText.slice(0, 10000)}` : "STUDENT CV: Provided as attached PDF document."}

CANDIDATE INTERNSHIPS POOL:
${JSON.stringify(candidateSummary)}

Instructions:
- Provide 3 strengths and 3 improvements in cvProfile.
- Select exactly 6 distinct candidateIds from the pool above, sorted highest matchScore to lowest (range 58-96).
- Give 2 concise whyYouFit bullets, 1-2 skillGaps, and 1 razor-sharp applicationTip per match.`;

    const { data, provider } = await generateStructuredJson<AiNavigateOutput>({
      system,
      userText,
      schema: NAVIGATE_SCHEMA,
      pdfBase64: cvPdfBase64,
      maxTokens: 5500,
    });

    const candidateMap = new Map(candidates.map((c) => [c.id, c]));
    const internships: RankedInternship[] = [];

    for (const match of data.rankedMatches ?? []) {
      const base = candidateMap.get(match.candidateId);
      if (!base) continue;
      if (internships.some((i) => i.id === base.id)) continue;
      internships.push({
        id: base.id,
        title: base.title,
        company: base.company,
        location: base.location,
        workMode: base.workMode,
        source: base.source,
        matchScore: Math.max(40, Math.min(99, Math.round(match.matchScore || 75))),
        salaryEstimate: match.salaryEstimate || base.salaryHint || "Competitive",
        whyYouFit: Array.isArray(match.whyYouFit)
          ? match.whyYouFit.slice(0, 3)
          : [],
        skillGaps: Array.isArray(match.skillGaps)
          ? match.skillGaps.slice(0, 3)
          : [],
        applicationTip:
          match.applicationTip ||
          "Highlight quantified impact at the top of your CV.",
        linkedinUrl: base.linkedinUrl,
        applyUrl: base.url,
        description: base.snippet,
      });
    }

    if (internships.length < 4) {
      for (const fallback of candidates) {
        if (internships.some((i) => i.id === fallback.id)) continue;
        internships.push({
          id: fallback.id,
          title: fallback.title,
          company: fallback.company,
          location: fallback.location,
          workMode: fallback.workMode,
          source: fallback.source,
          matchScore: 72,
          salaryEstimate: fallback.salaryHint || "Competitive",
          whyYouFit: [
            `Aligns with your target focus: ${goal}`,
            `Strong campus-to-industry stepping stone in ${fallback.location}`,
          ],
          skillGaps: fallback.tags.slice(0, 2),
          applicationTip:
            "Tailor your top 3 bullets to mirror the job's core keywords.",
          linkedinUrl: fallback.linkedinUrl,
          applyUrl: fallback.url,
          description: fallback.snippet,
        });
        if (internships.length >= 6) break;
      }
    }

    const searchQuery = data.cvProfile?.linkedinSearchQuery || `${goal} Intern`;
    const response: NavigateResponse = {
      provider,
      sourcesUsed,
      agentSteps: [
        "Audited student CV & identified strengths and recruiter fixes",
        `Scanned ${candidates.length} internship candidates across ${sourcesUsed.length} sources`,
        `Ranked top ${internships.length} matches with LinkedIn internship deep-links`,
      ],
      cvProfile: {
        headline:
          data.cvProfile?.headline ||
          "Ambitious HSG student candidate ready for targeted internship roles.",
        readinessScore: Math.max(
          35,
          Math.min(99, Math.round(data.cvProfile?.readinessScore || 75))
        ),
        detectedTrack: data.cvProfile?.detectedTrack || goal,
        strengths: data.cvProfile?.strengths ?? [],
        improvements: data.cvProfile?.improvements ?? [],
        linkedinSearchQuery: searchQuery,
        linkedinSearchUrl: buildLinkedInInternshipUrl(searchQuery, location),
      },
      internships,
    };

    return NextResponse.json(response);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to navigate internships.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
