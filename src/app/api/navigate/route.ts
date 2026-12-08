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

    const system = `You are an elite university career strategist and internship matching agent specializing in European & Swiss (HSG / ETH / DACH / London) student recruiting.
Analyze the student's CV and target internship goal, diagnose their CV sharply, and select & rank the TOP 6 best-fitting internships from the provided candidate pool.
Be specific, concrete, and realistic — reference real details from the student's CV.
Return ONLY valid JSON matching the exact schema requested. No markdown fences or commentary.`;

    const userText = `STUDENT TARGET GOAL:
- Target internship: ${goal}
- Preferred location: ${location}
- Work mode preference: ${workMode}

${cvText ? `STUDENT CV TEXT:\n${cvText.slice(0, 12000)}` : "STUDENT CV: Provided as attached PDF document."}

CANDIDATE INTERNSHIPS POOL (JSON):
${JSON.stringify(candidateSummary, null, 2)}

Return ONLY a valid JSON object with this exact structure:
{
  "cvProfile": {
    "headline": "1-sentence sharp positioning summary of this candidate",
    "readinessScore": 78,
    "detectedTrack": "e.g. Finance / Consulting / Tech & Product",
    "strengths": ["specific strength 1 from CV", "specific strength 2", "specific strength 3"],
    "improvements": [
      { "issue": "concrete CV flaw", "fix": "exact actionable fix" },
      { "issue": "concrete CV flaw 2", "fix": "exact actionable fix 2" },
      { "issue": "concrete CV flaw 3", "fix": "exact actionable fix 3" }
    ],
    "linkedinSearchQuery": "best 3-5 keyword LinkedIn internship search query for this student"
  },
  "rankedMatches": [
    {
      "candidateId": "exact id from the candidate pool above",
      "matchScore": 88,
      "salaryEstimate": "e.g. CHF 4,200 - 5,000 / mo",
      "whyYouFit": ["specific CV-to-role match reason 1", "specific reason 2"],
      "skillGaps": ["1-2 concrete missing skills or keywords"],
      "applicationTip": "1 razor-sharp tip to stand out when applying to this company"
    }
  ]
}
Select exactly 6 distinct candidateIds sorted from highest matchScore to lowest. Keep matchScore realistic (55-96).`;

    const { data, provider } = await generateStructuredJson<AiNavigateOutput>({
      system,
      userText,
      pdfBase64: cvPdfBase64,
      maxTokens: 3200,
    });

    const candidateMap = new Map(candidates.map((c) => [c.id, c]));
    const internships: RankedInternship[] = [];

    for (const match of data.rankedMatches ?? []) {
      const base = candidateMap.get(match.candidateId);
      if (!base) continue;
      internships.push({
        id: base.id,
        title: base.title,
        company: base.company,
        location: base.location,
        workMode: base.workMode,
        source: base.source,
        matchScore: Math.max(40, Math.min(99, Math.round(match.matchScore || 75))),
        salaryEstimate: match.salaryEstimate || base.salaryHint || "Competitive",
        whyYouFit: Array.isArray(match.whyYouFit) ? match.whyYouFit.slice(0, 3) : [],
        skillGaps: Array.isArray(match.skillGaps) ? match.skillGaps.slice(0, 3) : [],
        applicationTip: match.applicationTip || "Highlight quantified impact at the top of your CV.",
        linkedinUrl: base.linkedinUrl,
        applyUrl: base.url,
        description: base.snippet,
      });
    }

    // Ensure at least 4 internships even if an ID didn't match verbatim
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
          applicationTip: "Tailor your top 3 bullets to mirror the job's core keywords.",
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
        "Parsed student CV & extracted skills, academic profile, and positioning gaps",
        `Scanned ${candidates.length} internship candidates across ${sourcesUsed.length} sources`,
        `Ranked top ${internships.length} matches & generated LinkedIn internship deep-links`,
      ],
      cvProfile: {
        headline: data.cvProfile?.headline || "Ambitious student candidate ready for targeted internship roles.",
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
    const message = err instanceof Error ? err.message : "Failed to navigate internships.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
