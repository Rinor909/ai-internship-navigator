"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import {
  NavigateResponse,
  RankedInternship,
  TailorResponse,
} from "@/lib/types";
import { QUICK_PRESETS, SAMPLE_HSG_CV } from "@/components/SampleData";
import { CvReadinessCard } from "@/components/CvReadinessCard";
import { InternshipCard } from "@/components/InternshipCard";
import { TailorDrawer } from "@/components/TailorDrawer";
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  FileText,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

interface HealthStatus {
  anthropic: boolean;
  gemini: boolean;
}

const LOADING_STAGES = [
  "Auditing your CV structure, metrics, and positioning...",
  "Scanning LinkedIn & live European internship feeds...",
  "Scoring top 6 matches & identifying skill gaps...",
];

export default function HomePage() {
  const [goal, setGoal] = useState(
    "Summer 2026 Management Consulting or Product Internship"
  );
  const [location, setLocation] = useState("Zurich, Switzerland");
  const [workMode, setWorkMode] = useState("Hybrid");
  const [cvText, setCvText] = useState("");
  const [cvPdfBase64, setCvPdfBase64] = useState<string | undefined>(undefined);
  const [pdfFileName, setPdfFileName] = useState<string | null>(null);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NavigateResponse | null>(null);

  // Tailor Studio state
  const [selectedInternship, setSelectedInternship] =
    useState<RankedInternship | null>(null);
  const [tailorLoading, setTailorLoading] = useState(false);
  const [tailorError, setTailorError] = useState<string | null>(null);
  const [tailorCache, setTailorCache] = useState<Record<string, TailorResponse>>(
    {}
  );

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d: { providers?: HealthStatus }) => {
        if (d.providers) setHealth(d.providers);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isNavigating) {
      setLoadingStage(0);
      return;
    }
    const t1 = setTimeout(() => setLoadingStage(1), 1600);
    const t2 = setTimeout(() => setLoadingStage(2), 3600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isNavigating]);

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 4.5 * 1024 * 1024) {
      setError("Please upload a CV smaller than 4.5 MB.");
      return;
    }

    setError(null);
    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === "string" ? reader.result : "";
        const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
        setCvPdfBase64(base64);
        setPdfFileName(file.name);
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === "string" ? reader.result : "";
        setCvText(text);
        setCvPdfBase64(undefined);
        setPdfFileName(null);
      };
      reader.readAsText(file);
    }
    e.target.value = "";
  }

  function loadSampleDemo() {
    setCvPdfBase64(undefined);
    setPdfFileName(null);
    setCvText(SAMPLE_HSG_CV);
    setGoal("Summer 2026 Strategy Consulting, Finance, or Product Internship");
    setLocation("Zurich, Switzerland");
    setWorkMode("Hybrid");
    setError(null);
  }

  async function handleNavigate(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!goal.trim()) {
      setError("Tell the agent what kind of internship you're aiming for.");
      return;
    }
    if (!cvText.trim() && !cvPdfBase64) {
      setError("Paste your CV, upload a PDF, or click 'Load Sample Student CV'.");
      return;
    }

    setIsNavigating(true);
    setTailorCache({});
    try {
      const res = await fetch("/api/navigate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goal,
          location,
          workMode,
          cvText: cvText.trim() || undefined,
          cvPdfBase64,
        }),
      });
      const json = (await res.json()) as NavigateResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Failed to run internship navigator.");
      }
      setResult(json);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Please retry."
      );
    } finally {
      setIsNavigating(false);
    }
  }

  async function handleTailor(internship: RankedInternship) {
    setSelectedInternship(internship);
    setTailorError(null);

    if (tailorCache[internship.id]) {
      return;
    }

    setTailorLoading(true);
    try {
      const res = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goal,
          cvText: cvText.trim() || undefined,
          cvPdfBase64,
          internship,
        }),
      });
      const json = (await res.json()) as TailorResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Failed to tailor CV for this role.");
      }
      setTailorCache((prev) => ({ ...prev, [internship.id]: json }));
    } catch (err) {
      setTailorError(
        err instanceof Error ? err.message : "Failed to tailor CV."
      );
    } finally {
      setTailorLoading(false);
    }
  }

  const missingKeys = health && !health.anthropic && !health.gemini;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-zinc-950 block leading-none">
                InternPilot
              </span>
              <span className="text-[11px] text-zinc-500">
                AI Internship Navigator
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {health && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700">
                <span
                  className={`h-2 w-2 rounded-full ${
                    health.anthropic || health.gemini
                      ? "bg-emerald-500"
                      : "bg-amber-500"
                  }`}
                />
                {health.anthropic
                  ? "Claude Active"
                  : health.gemini
                    ? "Gemini Active"
                    : "API Key Needed"}
                {health.gemini && health.anthropic && " + Live Web Search"}
              </div>
            )}

            <button
              type="button"
              onClick={loadSampleDemo}
              className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 cursor-pointer"
            >
              Load Sample CV
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-8 space-y-8">
        {/* Missing API key notice */}
        {missingKeys && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-900">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>No AI API key detected yet.</strong> Add{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-mono">
                ANTHROPIC_API_KEY
              </code>{" "}
              (and optionally{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-mono">
                GEMINI_API_KEY
              </code>
              ) in <code className="font-mono text-xs">.env.local</code> or Vercel
              Environment Variables.
            </div>
          </div>
        )}

        {/* Hero Heading */}
        <section className="max-w-3xl space-y-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/70 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            Autonomous CV Audit · Live LinkedIn & EU Discovery · 1-Click Role Tailoring
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-950 leading-tight">
            Find the right internship — and tailor your CV for it in seconds.
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
            Describe your target internship and drop in your CV. Our AI agent audits
            your profile, hunts real LinkedIn & European internship opportunities, and
            rewrites your bullets for each role.
          </p>
        </section>

        {/* Mission Control Input Form */}
        <form
          onSubmit={handleNavigate}
          className="rounded-2xl border border-zinc-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-5"
        >
          {/* Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-zinc-500 mr-1">
              Quick targets:
            </span>
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setGoal(preset.goal);
                  setLocation(preset.location);
                  setWorkMode(preset.workMode);
                }}
                className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Goal + Location + Work Mode */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6 space-y-1.5">
              <label
                htmlFor="goal"
                className="text-xs font-bold uppercase tracking-wider text-zinc-600 block"
              >
                What internship are you looking for?
              </label>
              <div className="relative">
                <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3" />
                <input
                  id="goal"
                  type="text"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="e.g. Summer 2026 Consulting, Finance, or AI Product Internship"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/60 pl-10 pr-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label
                htmlFor="location"
                className="text-xs font-bold uppercase tracking-wider text-zinc-600 block"
              >
                Location
              </label>
              <div className="relative">
                <MapPin className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3" />
                <input
                  id="location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Zurich, Switzerland"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/60 pl-10 pr-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label
                htmlFor="workMode"
                className="text-xs font-bold uppercase tracking-wider text-zinc-600 block"
              >
                Mode
              </label>
              <select
                id="workMode"
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3 py-2.5 text-sm text-zinc-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <option value="Any">Any</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
                <option value="Remote">Remote</option>
              </select>
            </div>
          </div>

          {/* CV Input */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="cvText"
                className="text-xs font-bold uppercase tracking-wider text-zinc-600"
              >
                Your CV (Paste text or upload PDF)
              </label>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer">
                  <Upload className="h-3.5 w-3.5 text-indigo-600" />
                  Upload PDF / TXT
                  <input
                    type="file"
                    accept=".pdf,.txt,.md"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={loadSampleDemo}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Use Sample HSG CV
                </button>
              </div>
            </div>

            {pdfFileName ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-sm text-emerald-900">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="h-5 w-5 text-emerald-600 shrink-0" />
                  <div className="truncate">
                    <span className="font-semibold">{pdfFileName}</span>
                    <span className="text-xs text-emerald-700 block">
                      PDF attached — Claude/Gemini will read it natively
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCvPdfBase64(undefined);
                    setPdfFileName(null);
                  }}
                  className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <textarea
                id="cvText"
                rows={6}
                value={cvText}
                onChange={(e) => setCvText(e.target.value)}
                placeholder="Paste your CV text here (education, experience, clubs, skills) — or click 'Use Sample HSG CV' above to test instantly..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/60 p-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 font-mono text-xs leading-relaxed"
              />
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Submit */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-xs text-zinc-500">
              Your CV is processed transiently in-memory and never stored in a database.
            </p>
            <button
              type="submit"
              disabled={isNavigating}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {isNavigating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Agent Navigating...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Launch AI Navigator
                </>
              )}
            </button>
          </div>
        </form>

        {/* Live 3-Step Agent Progress */}
        {isNavigating && (
          <section className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-indigo-900">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              AI Agent Running...
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {LOADING_STAGES.map((stage, idx) => {
                const active = loadingStage === idx;
                const done = loadingStage > idx;
                return (
                  <div
                    key={stage}
                    className={`rounded-xl border p-3.5 text-xs flex items-start gap-2.5 transition-all ${
                      done
                        ? "border-emerald-200 bg-emerald-50/50 text-emerald-900"
                        : active
                          ? "border-indigo-300 bg-indigo-50/60 text-indigo-950 font-semibold"
                          : "border-zinc-200 bg-zinc-50 text-zinc-400"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : active ? (
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600 shrink-0 mt-0.5" />
                    ) : (
                      <span className="h-4 w-4 rounded-full border border-zinc-300 shrink-0 mt-0.5" />
                    )}
                    <span>{stage}</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Results Dashboard */}
        {result && !isNavigating && (
          <div className="space-y-8">
            <CvReadinessCard
              profile={result.cvProfile}
              provider={result.provider}
              sourcesUsed={result.sourcesUsed}
              agentSteps={result.agentSteps}
            />

            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-zinc-950">
                    Proposed Internships ({result.internships.length})
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Ranked by CV fit. Click{" "}
                    <strong className="text-zinc-700">Tailor My CV</strong> on any
                    role for custom bullet rewrites & recruiter outreach.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {result.internships.map((internship) => (
                  <InternshipCard
                    key={internship.id}
                    internship={internship}
                    onTailor={handleTailor}
                  />
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Slide-over CV Tailor Studio */}
      <TailorDrawer
        internship={selectedInternship}
        loading={tailorLoading}
        error={tailorError}
        data={selectedInternship ? tailorCache[selectedInternship.id] ?? null : null}
        onClose={() => setSelectedInternship(null)}
      />
    </div>
  );
}
