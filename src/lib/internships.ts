import { CandidateInternship } from "./types";

export function buildLinkedInInternshipUrl(keywords: string, location: string): string {
  const params = new URLSearchParams();
  params.set("keywords", keywords.trim());
  if (location.trim()) {
    params.set("location", location.trim());
  }
  // f_E=1 is LinkedIn's official Experience Level filter for Internships
  params.set("f_E", "1");
  return `https://www.linkedin.com/jobs/search/?${params.toString()}`;
}

const CURATED_INTERNSHIPS: Omit<CandidateInternship, "linkedinUrl">[] = [
  {
    id: "curated-ubs-ib",
    title: "Investment Banking Summer Intern (M&A / Advisory)",
    company: "UBS",
    location: "Zurich, Switzerland",
    workMode: "On-site",
    source: "Curated Swiss/EU",
    url: "https://www.ubs.com/global/en/careers/students-and-graduates.html",
    tags: ["Finance", "M&A", "Valuation", "Excel", "Investment Banking"],
    snippet:
      "Work alongside senior bankers on live M&A, ECM, and DCM transactions across DACH & Europe. Build DCF/LBO models, pitch books, and client market briefings.",
    salaryHint: "CHF 4,800 – 5,800 / mo",
  },
  {
    id: "curated-mckinsey-zurich",
    title: "Business Analyst Intern (Strategy Consulting)",
    company: "McKinsey & Company",
    location: "Zurich, Switzerland",
    workMode: "Hybrid",
    source: "Curated Swiss/EU",
    url: "https://www.mckinsey.com/careers/students",
    tags: ["Consulting", "Strategy", "Analytics", "Problem Solving", "DACH"],
    snippet:
      "Join client engagement teams solving C-suite strategy, AI transformation, and operational problems. Own workstreams, synthesize data, and present directly to client executives.",
    salaryHint: "CHF 4,500 – 5,200 / mo",
  },
  {
    id: "curated-bcg-zurich",
    title: "Visiting Associate Intern (Management Consulting)",
    company: "Boston Consulting Group (BCG)",
    location: "Zurich, Switzerland",
    workMode: "Hybrid",
    source: "Curated Swiss/EU",
    url: "https://careers.bcg.com/students",
    tags: ["Consulting", "Strategy", "Digital", "Sustainability", "Finance"],
    snippet:
      "8–12 week consulting internship tackling market entry, pricing, and digital transformation engagements across Switzerland and Germany.",
    salaryHint: "CHF 4,500 – 5,000 / mo",
  },
  {
    id: "curated-google-zurich-swe",
    title: "Software Engineering / AI Intern (STEP & BS/MS)",
    company: "Google",
    location: "Zurich, Switzerland",
    workMode: "Hybrid",
    source: "Curated Swiss/EU",
    url: "https://www.google.com/about/careers/applications/students/",
    tags: ["Software Engineering", "AI", "Python", "TypeScript", "Systems"],
    snippet:
      "Collaborate with engineers in Google's largest European engineering hub on Search, Cloud AI, YouTube, or Workspace infrastructure.",
    salaryHint: "CHF 5,500 – 6,500 / mo",
  },
  {
    id: "curated-on-pm",
    title: "Product & Digital Experience Intern",
    company: "On Running",
    location: "Zurich, Switzerland",
    workMode: "Hybrid",
    source: "Curated Swiss/EU",
    url: "https://www.on.com/en-ch/careers",
    tags: ["Product Management", "E-Commerce", "Analytics", "Consumer", "UX"],
    snippet:
      "Drive digital product discovery, A/B experiments, and roadmap prioritization for On's global direct-to-consumer web and mobile platforms.",
    salaryHint: "CHF 3,200 – 3,800 / mo",
  },
  {
    id: "curated-partners-group",
    title: "Private Equity / Private Markets Intern",
    company: "Partners Group",
    location: "Baar-Zug, Switzerland",
    workMode: "On-site",
    source: "Curated Swiss/EU",
    url: "",
    tags: ["Private Equity", "Finance", "Due Diligence", "Modeling", "Investing"],
    snippet:
      "Support investment teams on commercial due diligence, financial modeling, and portfolio value creation across buyout, infrastructure, and private debt.",
    salaryHint: "CHF 4,500 – 5,300 / mo",
  },
  {
    id: "curated-novartis-data",
    title: "AI & Data Science Intern (Commercial / R&D)",
    company: "Novartis",
    location: "Basel, Switzerland",
    workMode: "Hybrid",
    source: "Curated Swiss/EU",
    url: "https://www.novartis.com/careers/early-talent",
    tags: ["Data Science", "AI", "Python", "Healthcare", "Analytics"],
    snippet:
      "Build predictive models, LLM workflows, and decision-support dashboards for global pharma operations and clinical analytics teams.",
    salaryHint: "CHF 3,800 – 4,500 / mo",
  },
  {
    id: "curated-stripe-eu",
    title: "Strategy & Operations / BizOps Intern",
    company: "Stripe",
    location: "London / Dublin / Remote EU",
    workMode: "Hybrid",
    source: "Curated Swiss/EU",
    url: "https://stripe.com/jobs/university",
    tags: ["Fintech", "Strategy", "Operations", "SQL", "Growth"],
    snippet:
      "Analyze EMEA merchant growth funnels, design GTM initiatives, and partner with product and sales leadership to scale payments across Europe.",
    salaryHint: "EUR 3,500 – 4,500 / mo",
  },
  {
    id: "curated-mistral-ai",
    title: "Applied AI / Product Engineering Intern",
    company: "Mistral AI",
    location: "Paris / London / Remote EU",
    workMode: "Hybrid",
    source: "Curated Swiss/EU",
    url: "https://mistral.ai/careers/",
    tags: ["Gen AI", "LLMs", "Full-Stack", "TypeScript", "Python", "Product"],
    snippet:
      "Ship developer tools, evaluation harnesses, and enterprise AI demos working directly with applied research and product teams.",
    salaryHint: "EUR 3,200 – 4,200 / mo",
  },
  {
    id: "curated-abb-venture",
    title: "Corporate Venture Capital & Innovation Intern",
    company: "ABB",
    location: "Zurich, Switzerland",
    workMode: "Hybrid",
    source: "Curated Swiss/EU",
    url: "",
    tags: ["Venture Capital", "Climate Tech", "Strategy", "Startups", "B2B"],
    snippet:
      "Source industrial AI, robotics, and electrification startups; conduct technical/market diligence and prepare investment memos.",
    salaryHint: "CHF 3,500 – 4,200 / mo",
  },
  {
    id: "curated-n26-product",
    title: "Product Management Intern (Growth & Core Banking)",
    company: "N26",
    location: "Berlin, Germany",
    workMode: "Hybrid",
    source: "Curated Swiss/EU",
    url: "https://n26.com/en-eu/careers",
    tags: ["Product", "Fintech", "Mobile", "Analytics", "Growth"],
    snippet:
      "Co-own user onboarding and savings product features in cross-functional squads with designers, engineers, and data analysts.",
    salaryHint: "EUR 2,200 – 2,800 / mo",
  },
  {
    id: "curated-roche-finance",
    title: "Corporate Finance & M&A Intern",
    company: "Roche",
    location: "Basel, Switzerland",
    workMode: "Hybrid",
    source: "Curated Swiss/EU",
    url: "https://careers.roche.com/global/en/students-and-graduates",
    tags: ["Corporate Finance", "FP&A", "M&A", "Valuation", "Healthcare"],
    snippet:
      "Support capital allocation analysis, business case modeling, and strategic finance reporting across global diagnostics and pharma units.",
    salaryHint: "CHF 3,800 – 4,400 / mo",
  },
];

interface ArbeitnowJob {
  slug?: string;
  company_name?: string;
  title?: string;
  description?: string;
  remote?: boolean;
  url?: string;
  tags?: string[];
  location?: string;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchArbeitnowInternships(
  goal: string,
  location: string
): Promise<CandidateInternship[]> {
  try {
    const pages = await Promise.all(
      [1, 2, 3, 4].map(async (page) => {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 6000);
          const res = await fetch(
            `https://www.arbeitnow.com/api/job-board-api?page=${page}`,
            {
              signal: controller.signal,
              headers: { Accept: "application/json" },
              cache: "no-store",
            }
          );
          clearTimeout(timeout);
          if (!res.ok) return [];
          const json = (await res.json()) as { data?: ArbeitnowJob[] };
          return json.data ?? [];
        } catch {
          return [];
        }
      })
    );
    const jobs = pages.flat().filter((j) => j.url);
    const tokens = `${goal} ${location}`
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3);

    const scored = jobs
      .map((job) => {
        const title = job.title ?? "";
        const company = job.company_name ?? "Company";
        const loc = job.location ?? "Europe";
        const desc = stripHtml(job.description ?? "").slice(0, 420);
        const hay = `${title} ${company} ${loc} ${(job.tags ?? []).join(" ")} ${desc}`.toLowerCase();

        let score = 0;
        const isInternLike =
          /\b(intern|internship|praktikum|praktikant|werkstudent|working student|trainee|graduate|junior)\b/i.test(
            title
          ) ||
          /\b(intern|internship|praktikum|werkstudent)\b/i.test(
            (job.tags ?? []).join(" ")
          );

        if (isInternLike) score += 8;
        for (const token of tokens) {
          if (title.toLowerCase().includes(token)) score += 4;
          else if (hay.includes(token)) score += 1.5;
        }
        return { job, desc, score, isInternLike };
      })
      .filter((item) => item.isInternLike)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);

    return scored.map(({ job, desc }, idx) => {
      const title = job.title ?? "Internship Role";
      const company = job.company_name ?? "European Employer";
      const loc = job.location ?? (job.remote ? "Remote Europe" : "DACH / Europe");
      return {
        id: `arbeitnow-${job.slug ?? idx}`,
        title,
        company,
        location: loc,
        workMode: job.remote ? "Remote" : "On-site / Hybrid",
        source: "Arbeitnow Live",
        url: job.url ?? buildLinkedInInternshipUrl(`${company} ${title}`, loc),
        linkedinUrl: buildLinkedInInternshipUrl(`${company} ${title}`, loc),
        tags: (job.tags ?? []).slice(0, 5),
        snippet: desc,
      };
    });
  } catch {
    return [];
  }
}

export async function fetchGeminiGroundedInternships(
  goal: string,
  location: string
): Promise<CandidateInternship[]> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return [];

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const prompt = `Search the live web (including LinkedIn Jobs and company career pages) for 5 real, current or recurring student internship programs matching:
Target role: ${goal}
Preferred location: ${location}

Return ONLY a valid JSON array (no markdown fences) where each item has:
{
  "title": "Exact internship title",
  "company": "Company name",
  "location": "City, Country",
  "workMode": "On-site | Hybrid | Remote",
  "url": "Direct careers or LinkedIn URL if found, otherwise empty string",
  "salaryHint": "Estimated monthly pay in local currency or Competitive",
  "tags": ["skill1", "skill2", "skill3"],
  "snippet": "2-sentence concrete description of what the intern does"
}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          tools: [{ google_search: {} }],
        }),
      }
    );
    clearTimeout(timeout);
    if (!res.ok) return [];

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
        groundingMetadata?: {
          groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
        };
      }>;
    };

    const rawText =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("\n")
        .trim() ?? "";

    const jsonMatch = rawText.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return [];

    const parsed = JSON.parse(jsonMatch[0]) as Array<{
      title?: string;
      company?: string;
      location?: string;
      workMode?: string;
      url?: string;
      salaryHint?: string;
      tags?: string[];
      snippet?: string;
    }>;

    const groundingUrls =
      data.candidates?.[0]?.groundingMetadata?.groundingChunks
        ?.map((c) => c.web?.uri)
        .filter((u): u is string => Boolean(u)) ?? [];

    return parsed
      .filter((item) => item.title && item.company)
      .slice(0, 5)
      .map((item, idx) => {
        const title = item.title!.trim();
        const company = item.company!.trim();
        const loc = item.location?.trim() || location;
        const linkedinUrl = buildLinkedInInternshipUrl(`${company} ${title}`, loc);
        const directUrl =
          item.url && item.url.startsWith("http")
            ? item.url
            : groundingUrls[idx] || linkedinUrl;
        return {
          id: `web-${idx}-${company.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
          title,
          company,
          location: loc,
          workMode: item.workMode || "Hybrid",
          source: "Live Web (LinkedIn/Careers)",
          url: directUrl,
          linkedinUrl,
          tags: Array.isArray(item.tags) ? item.tags.slice(0, 5) : [],
          snippet: item.snippet || "Live internship discovered via web search.",
          salaryHint: item.salaryHint,
        };
      });
  } catch {
    return [];
  }
}

export function getCuratedInternships(): CandidateInternship[] {
  return CURATED_INTERNSHIPS.map((item) => ({
    ...item,
    linkedinUrl: buildLinkedInInternshipUrl(
      `${item.company} ${item.title}`,
      item.location
    ),
  }));
}

export async function gatherCandidateInternships(
  goal: string,
  location: string
): Promise<{ candidates: CandidateInternship[]; sourcesUsed: string[] }> {
  const [geminiJobs, arbeitnowJobs] = await Promise.all([
    fetchGeminiGroundedInternships(goal, location),
    fetchArbeitnowInternships(goal, location),
  ]);

  const sourcesUsed: string[] = [];
  if (geminiJobs.length > 0) {
    sourcesUsed.push(`Live Web Search / LinkedIn (${geminiJobs.length} found)`);
  }
  if (arbeitnowJobs.length > 0) {
    sourcesUsed.push(`Arbeitnow Live DACH/EU Feed (${arbeitnowJobs.length} found)`);
  }

  const liveCount = geminiJobs.length + arbeitnowJobs.length;
  // Only fall back to curated examples if not enough real postings were found
  const curated = liveCount >= 4 ? [] : getCuratedInternships();
  if (curated.length > 0) {
    sourcesUsed.push("Curated Swiss & European Top Internship Index");
  }

  // Combine & deduplicate by company+title
  const seen = new Set<string>();
  const merged: CandidateInternship[] = [];
  for (const job of [...geminiJobs, ...arbeitnowJobs, ...curated]) {
    const key = `${job.company.toLowerCase()}|${job.title.toLowerCase().slice(0, 24)}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(job);
    }
  }

  return { candidates: merged.slice(0, 16), sourcesUsed };
}
