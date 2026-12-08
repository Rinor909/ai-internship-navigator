export interface CandidateInternship {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: string;
  source: "Live Web (LinkedIn/Careers)" | "Arbeitnow Live" | "Curated Swiss/EU";
  url: string;
  linkedinUrl: string;
  tags: string[];
  snippet: string;
  salaryHint?: string;
}

export interface RankedInternship {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: string;
  source: string;
  matchScore: number;
  salaryEstimate: string;
  whyYouFit: string[];
  skillGaps: string[];
  applicationTip: string;
  linkedinUrl: string;
  applyUrl: string;
  description: string;
}

export interface CvProfile {
  headline: string;
  readinessScore: number;
  detectedTrack: string;
  strengths: string[];
  improvements: {
    issue: string;
    fix: string;
  }[];
  linkedinSearchQuery: string;
  linkedinSearchUrl: string;
}

export interface NavigateResponse {
  provider: string;
  sourcesUsed: string[];
  agentSteps: string[];
  cvProfile: CvProfile;
  internships: RankedInternship[];
}

export interface BulletRewrite {
  before: string;
  after: string;
  reason: string;
}

export interface TailorResponse {
  provider: string;
  tailoredSummary: string;
  bulletRewrites: BulletRewrite[];
  keywordsToAdd: string[];
  coldOutreachMessage: string;
  coverNote: string;
  interviewQuestion: {
    question: string;
    howToAnswer: string;
  };
}

export interface InterviewEvalResponse {
  provider: string;
  overallScore: number;
  verdict: string;
  starBreakdown: {
    situationTask: number;
    actionOwnership: number;
    quantifiedResult: number;
    roleFit: number;
  };
  strengths: string[];
  critiques: string[];
  upgradedAnswer: string;
}

export type TrackerStage = "saved" | "applied" | "interview";

export interface TrackedInternship {
  internship: RankedInternship;
  stage: TrackerStage;
  savedAt: string;
}
