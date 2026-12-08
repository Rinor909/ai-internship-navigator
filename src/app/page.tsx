"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import {
  NavigateResponse,
  RankedInternship,
  TailorResponse,
  TrackedInternship,
  TrackerStage,
} from "@/lib/types";
import { QUICK_PRESETS, SAMPLE_HSG_CV } from "@/components/SampleData";
import { CvReadinessCard } from "@/components/CvReadinessCard";
import { InternshipCard } from "@/components/InternshipCard";
import { SavedTrackerBoard } from "@/components/SavedTrackerBoard";
import { TailorDrawer } from "@/components/TailorDrawer";
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  Compass,
  FileCheck2,
  FileText,
  Filter,
  Loader2,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

interface HealthStatus {
  anthropic: boolean;
  gemini: boolean;
}

type MainTab = "matches" | "audit" | "tracker";
type SortBy = "match" | "pay" | "company";

const TRACKER_STORAGE_KEY = "hsg-internpilot-tracker-v1";

const LOADING_STAGES = [
  "Auditing HSG CV structure & impact metrics",
  "Scanning LinkedIn & live EU internship boards",
  "Ranking top 6 roles & mapping skill gaps",
];

function parsePayValue(salary: string): number {
  const nums = salary.replace(/[,']/g, "").match(/\d{3,5}/g);
  if (!nums || nums.length === 0) return 0;
  return Math.max(...nums.map(Number));
}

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

  // Right-pane tabs + filters
  const [activeTab, setActiveTab] = useState<MainTab>("matches");
  const [searchFilter, setSearchFilter] = useState("");
  const [modeFilter, setModeFilter] = useState<string>("All");
  const [sortBy, setSortBy] = useState<SortBy>("match");

  // Saved Application Tracker (localStorage)
  const [tracked, setTracked] = useState<TrackedInternship[]>([]);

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

    try {
      const saved = localStorage.getItem(TRACKER_STORAGE_KEY);
      if (saved) setTracked(JSON.parse(saved) as TrackedInternship[]);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(tracked));
    } catch {
      // ignore
    }
  }, [tracked]);

  useEffect(() => {
    if (!isNavigating) {
      setLoadingStage(0);
      return;
    }
    const t1 = setTimeout(() => setLoadingStage(1), 1500);
    const t2 = setTimeout(() => setLoadingStage(2), 3400);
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
      setError("Paste your CV, upload a PDF, or click 'Use Sample HSG CV'.");
      return;
    }

    setIsNavigating(true);
    setTailorCache({});
    setActiveTab("matches");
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

    if (tailorCache[internship.id]) return;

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

  function toggleSaveInternship(internship: RankedInternship) {
    setTracked((prev) => {
      const exists = prev.some((t) => t.internship.id === internship.id);
      if (exists) {
        return prev.filter((t) => t.internship.id !== internship.id);
      }
      return [
        { internship, stage: "saved", savedAt: new Date().toISOString() },
        ...prev,
      ];
    });
  }

  function moveTrackerStage(id: string, stage: TrackerStage) {
    setTracked((prev) =>
      prev.map((t) => (t.internship.id === id ? { ...t, stage } : t))
    );
  }

  function removeTracked(id: string) {
    setTracked((prev) => prev.filter((t) => t.internship.id !== id));
  }

  const filteredInternships = useMemo(() => {
    const list = result?.internships ?? [];
    const q = searchFilter.trim().toLowerCase();
    return list
      .filter((item) => {
        if (
          modeFilter !== "All" &&
          !item.workMode.toLowerCase().includes(modeFilter.toLowerCase())
        ) {
          return false;
        }
        if (q) {
          const hay =
            `${item.company} ${item.title} ${item.location} ${item.description}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "pay") {
          return parsePayValue(b.salaryEstimate) - parsePayValue(a.salaryEstimate);
        }
        if (sortBy === "company") {
          return a.company.localeCompare(b.company);
        }
        return b.matchScore - a.matchScore;
      });
  }, [result?.internships, searchFilter, modeFilter, sortBy]);

  const savedIds = useMemo(
    () => new Set(tracked.map((t) => t.internship.id)),
    [tracked]
  );

  const missingKeys = health && !health.anthropic && !health.gemini;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* LEFT STICKY COPILOT SIDEBAR */}
      <aside className="w-full lg:w-[400px] xl:w-[420px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#E7E3DA] bg-[#F4F1EA] lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto flex flex-col">
        <div className="p-5 sm:p-6 space-y-5 flex-1">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#146C3B] text-white flex items-center justify-center shadow-xs">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <span className="font-serif font-bold text-lg tracking-tight text-stone-950 block leading-none">
                  HSG InternPilot
                </span>
                <span className="text-[11px] font-medium text-stone-500">
                  University of St. Gallen · AI Career Copilot
                </span>
              </div>
            </div>

            {health && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E3DA] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700">
                <span
                  className={`h-2 w-2 rounded-full ${
                    health.anthropic || health.gemini
                      ? "bg-[#146C3B]"
                      : "bg-amber-500"
                  }`}
                />
                {health.anthropic ? "Claude" : health.gemini ? "Gemini" : "No Key"}
              </span>
            )}
          </div>

          {missingKeys && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Add <code className="font-mono font-semibold">ANTHROPIC_API_KEY</code> in
                Vercel Env Vars &amp; redeploy.
              </span>
            </div>
          )}

          {/* Copilot Form */}
          <form onSubmit={handleNavigate} className="space-y-4">
            {/* Quick HSG Track Presets */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                HSG Recruiting Tracks
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setGoal(preset.goal);
                      setLocation(preset.location);
                      setWorkMode(preset.workMode);
                    }}
                    className="rounded-lg border border-[#DFDBD2] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 transition hover:border-[#146C3B] hover:text-[#146C3B] cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Goal */}
            <div className="space-y-1.5">
              <label
                htmlFor="goal"
                className="text-[11px] font-bold uppercase tracking-wider text-stone-600 block"
              >
                Target Internship
              </label>
              <div className="relative">
                <Search className="h-4 w-4 text-stone-400 absolute left-3 top-2.5" />
                <input
                  id="goal"
                  type="text"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="e.g. Summer Consulting or IB Intern"
                  className="w-full rounded-xl border border-[#DFDBD2] bg-white pl-9 pr-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#146C3B] focus:outline-none focus:ring-2 focus:ring-[#146C3B]/15"
                />
              </div>
            </div>

            {/* Location + Mode */}
            <div className="grid grid-cols-5 gap-2.5">
              <div className="col-span-3 space-y-1.5">
                <label
                  htmlFor="location"
                  className="text-[11px] font-bold uppercase tracking-wider text-stone-600 block"
                >
                  Location
                </label>
                <div className="relative">
                  <MapPin className="h-3.5 w-3.5 text-stone-400 absolute left-2.5 top-3" />
                  <input
                    id="location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-xl border border-[#DFDBD2] bg-white pl-8 pr-2.5 py-2 text-xs text-stone-900 focus:border-[#146C3B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="col-span-2 space-y-1.5">
                <label
                  htmlFor="workMode"
                  className="text-[11px] font-bold uppercase tracking-wider text-stone-600 block"
                >
                  Mode
                </label>
                <select
                  id="workMode"
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value)}
                  className="w-full rounded-xl border border-[#DFDBD2] bg-white px-2.5 py-2 text-xs text-stone-900 focus:border-[#146C3B] focus:outline-none"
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
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="cvText"
                  className="text-[11px] font-bold uppercase tracking-wider text-stone-600"
                >
                  Your CV
                </label>
                <div className="flex items-center gap-1.5">
                  <label className="inline-flex items-center gap-1 rounded-lg border border-[#DFDBD2] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer">
                    <Upload className="h-3 w-3 text-[#146C3B]" />
                    PDF / TXT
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
                    className="inline-flex items-center gap-1 rounded-lg bg-[#EBF5EE] border border-[#C6E6D0] px-2.5 py-1 text-[11px] font-semibold text-[#146C3B] hover:bg-[#D9EFE0] cursor-pointer"
                  >
                    <FileText className="h-3 w-3" />
                    Sample HSG CV
                  </button>
                </div>
              </div>

              {pdfFileName ? (
                <div className="flex items-center justify-between rounded-xl border border-[#C6E6D0] bg-[#F2F9F4] px-3.5 py-2.5 text-xs text-[#146C3B]">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 shrink-0" />
                    <span className="font-semibold truncate">{pdfFileName}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCvPdfBase64(undefined);
                      setPdfFileName(null);
                    }}
                    className="p-1 hover:bg-[#D9EFE0] rounded cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <textarea
                  id="cvText"
                  rows={7}
                  value={cvText}
                  onChange={(e) => setCvText(e.target.value)}
                  placeholder="Paste your CV text here or click 'Sample HSG CV' above..."
                  className="w-full rounded-xl border border-[#DFDBD2] bg-white p-3 font-mono text-[11px] leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-[#146C3B] focus:outline-none focus:ring-2 focus:ring-[#146C3B]/15"
                />
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isNavigating}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#146C3B] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0F552E] disabled:opacity-60 cursor-pointer"
            >
              {isNavigating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Navigating Internships...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Launch AI Navigator
                </>
              )}
            </button>
          </form>

          {/* Live Agent Trace Inside Sidebar */}
          {(isNavigating || result) && (
            <div className="rounded-xl border border-[#DFDBD2] bg-white/80 p-3.5 space-y-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                {isNavigating ? "Agent Execution Trace" : "Last Agent Run"}
              </p>
              <div className="space-y-2">
                {(isNavigating ? LOADING_STAGES : result?.agentSteps ?? []).map(
                  (step, idx) => {
                    const done = !isNavigating || loadingStage > idx;
                    const active = isNavigating && loadingStage === idx;
                    return (
                      <div
                        key={idx}
                        className={`flex items-start gap-2 text-xs ${
                          done
                            ? "text-stone-800"
                            : active
                              ? "text-[#146C3B] font-semibold"
                              : "text-stone-400"
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#146C3B] shrink-0 mt-0.5" />
                        ) : active ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#146C3B] shrink-0 mt-0.5" />
                        ) : (
                          <span className="h-3.5 w-3.5 rounded-full border border-stone-300 shrink-0 mt-0.5" />
                        )}
                        <span>{step}</span>
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-3 border-t border-[#E7E3DA] text-[11px] text-stone-500">
          Built for HSG students · Transient CV processing (zero DB storage)
        </div>
      </aside>

      {/* RIGHT WORKSPACE FEED */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Notion-style Top Tab Bar */}
        <header className="sticky top-0 z-20 border-b border-[#E7E3DA] bg-[#FAF8F4]/90 backdrop-blur-md px-5 sm:px-8 h-14 flex items-center justify-between gap-4">
          <nav className="flex items-center gap-1 h-full">
            {(
              [
                {
                  id: "matches",
                  label: `Matches${result ? ` (${result.internships.length})` : ""}`,
                  icon: Sparkles,
                },
                {
                  id: "audit",
                  label: `CV Audit${result ? ` (${result.cvProfile.readinessScore})` : ""}`,
                  icon: FileCheck2,
                },
                {
                  id: "tracker",
                  label: `Saved Tracker (${tracked.length})`,
                  icon: Bookmark,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 h-full px-3.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                    active
                      ? "border-[#146C3B] text-[#146C3B]"
                      : "border-transparent text-stone-500 hover:text-stone-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {result && (
            <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-500">
              <span className="h-1.5 w-1.5 rounded-full bg-[#146C3B]" />
              {result.provider}
            </span>
          )}
        </header>

        <div className="p-5 sm:p-8 flex-1 max-w-5xl w-full mx-auto space-y-6">
          {/* Empty Welcome State */}
          {!result && !isNavigating && activeTab !== "tracker" && (
            <div className="rounded-2xl border border-[#E7E3DA] bg-white p-8 sm:p-10 space-y-6 shadow-[0_1px_2px_rgba(28,25,23,0.03)]">
              <div className="space-y-2.5 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF5EE] border border-[#C6E6D0] px-3 py-1 text-xs font-semibold text-[#146C3B]">
                  <Compass className="h-3.5 w-3.5" />
                  HSG Career Copilot · Ready
                </span>
                <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-stone-950 leading-tight">
                  From raw student CV to tailored internship offers — in one workspace.
                </h1>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Paste your CV (or click <strong>Sample HSG CV</strong> on the left) and
                  launch the agent. It audits your CV against Swiss/European recruiting
                  standards, surfaces matching internships with LinkedIn deep-links, lets you
                  export a tailored PDF CV per role, and grades your spoken interview answers.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                {[
                  {
                    step: "01",
                    title: "Audit & Match",
                    desc: "Scores CV readiness, flags recruiter red flags, and ranks 6 best-fit roles with LinkedIn deep-links.",
                  },
                  {
                    step: "02",
                    title: "Tailor & Export PDF",
                    desc: "Rewrites weak CV bullets with metrics, highlights edits on a formatted 1-page CV, and writes LinkedIn DMs.",
                  },
                  {
                    step: "03",
                    title: "Practice by Voice",
                    desc: "Answer each firm's toughest question via mic or text and get instant STAR scoring + an A+ rewrite.",
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="rounded-xl border border-[#E7E3DA] bg-[#FAF8F4] p-4 space-y-1.5"
                  >
                    <span className="font-mono text-xs font-bold text-[#146C3B]">
                      {item.step}
                    </span>
                    <h3 className="text-sm font-bold text-stone-900">{item.title}</h3>
                    <p className="text-xs text-stone-600 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Loading Skeleton */}
          {isNavigating && activeTab !== "tracker" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#C6E6D0] bg-white p-6 flex items-center gap-4">
                <div className="h-11 w-11 rounded-2xl bg-[#EBF5EE] flex items-center justify-center shrink-0">
                  <Loader2 className="h-5 w-5 animate-spin text-[#146C3B]" />
                </div>
                <div>
                  <p className="text-sm font-bold text-stone-900">
                    {LOADING_STAGES[loadingStage]}...
                  </p>
                  <p className="text-xs text-stone-500">
                    Cross-checking your CV against live European &amp; Swiss internship programs
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-60 rounded-2xl border border-[#E7E3DA] bg-white/70 animate-pulse"
                  />
                ))}
              </div>
            </div>
          )}

          {/* TAB 1: MATCHES + INTERACTIVE FILTER/SORT BAR */}
          {result && !isNavigating && activeTab === "matches" && (
            <div className="space-y-5">
              {/* Compact CV Score Banner */}
              <div className="rounded-2xl border border-[#E7E3DA] bg-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="rounded-xl bg-[#EBF5EE] border border-[#C6E6D0] px-3 py-1.5 text-center shrink-0">
                    <span className="text-lg font-extrabold text-[#146C3B] leading-none block">
                      {result.cvProfile.readinessScore}
                    </span>
                    <span className="text-[9px] font-bold uppercase text-[#146C3B]">
                      CV Score
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900 line-clamp-1">
                      {result.cvProfile.headline}
                    </p>
                    <p className="text-xs text-stone-500">
                      {result.cvProfile.improvements.length} priority CV fixes found ·{" "}
                      <button
                        type="button"
                        onClick={() => setActiveTab("audit")}
                        className="font-semibold text-[#146C3B] hover:underline cursor-pointer"
                      >
                        View full CV Audit →
                      </button>
                    </p>
                  </div>
                </div>
              </div>

              {/* Filter & Sort Bar */}
              <div className="rounded-2xl border border-[#E7E3DA] bg-white p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <div className="relative flex-1 min-w-[180px]">
                    <Filter className="h-3.5 w-3.5 text-stone-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      placeholder="Filter company, role, or city..."
                      className="w-full rounded-xl border border-[#E7E3DA] bg-[#FAF8F4] pl-8 pr-3 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-[#146C3B] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-1 rounded-xl bg-[#F5F2EB] p-1">
                    {["All", "Hybrid", "On-site", "Remote"].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setModeFilter(mode)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                          modeFilter === mode
                            ? "bg-white text-stone-900 shadow-xs"
                            : "text-stone-500 hover:text-stone-800"
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-stone-400" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortBy)}
                    className="rounded-xl border border-[#E7E3DA] bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-semibold text-stone-700 focus:border-[#146C3B] focus:outline-none"
                  >
                    <option value="match">Sort: Highest Match %</option>
                    <option value="pay">Sort: Highest Est. Pay</option>
                    <option value="company">Sort: Company A–Z</option>
                  </select>
                </div>
              </div>

              {/* Cards Grid */}
              {filteredInternships.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#D6D0C4] bg-white p-10 text-center text-xs text-stone-500">
                  No roles match your current filter. Try clearing the search or switching
                  mode to <strong>All</strong>.
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {filteredInternships.map((internship) => (
                    <InternshipCard
                      key={internship.id}
                      internship={internship}
                      isSaved={savedIds.has(internship.id)}
                      onToggleSave={toggleSaveInternship}
                      onTailor={handleTailor}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: FULL CV AUDIT */}
          {result && !isNavigating && activeTab === "audit" && (
            <CvReadinessCard
              profile={result.cvProfile}
              provider={result.provider}
              sourcesUsed={result.sourcesUsed}
              agentSteps={result.agentSteps}
            />
          )}

          {/* TAB 3: SAVED APPLICATION TRACKER */}
          {activeTab === "tracker" && (
            <SavedTrackerBoard
              items={tracked}
              onMoveStage={moveTrackerStage}
              onRemove={removeTracked}
              onTailor={handleTailor}
            />
          )}
        </div>
      </main>

      {/* SLIDE-OVER TAILOR & PRACTICE INTERVIEW STUDIO */}
      <TailorDrawer
        internship={selectedInternship}
        cvText={cvText}
        loading={tailorLoading}
        error={tailorError}
        data={selectedInternship ? tailorCache[selectedInternship.id] ?? null : null}
        onClose={() => setSelectedInternship(null)}
      />
    </div>
  );
}
