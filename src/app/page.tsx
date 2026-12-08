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

type RightTab = "matches" | "audit" | "tracker";
type SortOption = "match" | "pay" | "company";

const TRACKER_STORAGE_KEY = "hsg-internpilot-tracker-v1";

const LOADING_STAGES = [
  "Auditing your HSG CV structure & metrics...",
  "Scanning LinkedIn & live European boards...",
  "Scoring top 6 matches & skill gaps...",
];

function extractMonthlyPayNumber(salary: string): number {
  const nums = salary
    .replace(/,/g, "")
    .match(/\d{3,5}/g)
    ?.map((n) => parseInt(n, 10));
  if (!nums || nums.length === 0) return 0;
  return Math.max(...nums);
}

export default function HomePage() {
  const [goal, setGoal] = useState(
    "Summer 2026 Strategy Consulting, Finance, or Product Internship"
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
  const [activeTab, setActiveTab] = useState<RightTab>("matches");
  const [searchQuery, setSearchQuery] = useState("");
  const [modeFilter, setModeFilter] = useState("All");
  const [sortBy, setSortBy] = useState<SortOption>("match");

  // Saved Tracker (persisted in localStorage)
  const [tracked, setTracked] = useState<TrackedInternship[]>([]);

  // Tailor Studio Drawer state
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
      if (saved) {
        const parsed = JSON.parse(saved) as TrackedInternship[];
        if (Array.isArray(parsed)) setTracked(parsed);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(tracked));
    } catch {}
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
    if (
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf")
    ) {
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
      setError(
        "Paste your CV, upload a PDF, or click 'Sample HSG CV' to test."
      );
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
        throw new Error(json.error || "Failed to run HSG InternPilot.");
      }
      setResult(json);
      setActiveTab("matches");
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
      prev.map((item) =>
        item.internship.id === id ? { ...item, stage } : item
      )
    );
  }

  function removeTracked(id: string) {
    setTracked((prev) => prev.filter((item) => item.internship.id !== id));
  }

  const filteredInternships = useMemo(() => {
    if (!result) return [];
    const q = searchQuery.trim().toLowerCase();
    return result.internships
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
          return (
            extractMonthlyPayNumber(b.salaryEstimate) -
            extractMonthlyPayNumber(a.salaryEstimate)
          );
        }
        if (sortBy === "company") {
          return a.company.localeCompare(b.company);
        }
        return b.matchScore - a.matchScore;
      });
  }, [result, searchQuery, modeFilter, sortBy]);

  const savedIds = useMemo(
    () => new Set(tracked.map((t) => t.internship.id)),
    [tracked]
  );

  const missingKeys = health && !health.anthropic && !health.gemini;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* LEFT STICKY COPILOT SIDEBAR */}
      <aside className="w-full lg:w-[400px] xl:w-[430px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#E7E3DA] bg-[#F4F1EA] lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto flex flex-col">
        {/* Sidebar Header */}
        <div className="px-5 py-4 border-b border-[#E7E3DA] flex items-center justify-between gap-2 bg-[#F4F1EA]/95 sticky top-0 z-10 backdrop-blur-xs">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#146C3B] text-white flex items-center justify-center shadow-xs">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-base tracking-tight text-stone-900 leading-none">
                  HSG InternPilot
                </span>
              </div>
              <span className="text-[11px] text-stone-500">
                University of St. Gallen · AI Career Agent
              </span>
            </div>
          </div>

          {health && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD7CB] bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700">
              <span
                className={`h-2 w-2 rounded-full ${
                  health.anthropic || health.gemini
                    ? "bg-[#146C3B]"
                    : "bg-amber-500"
                }`}
              />
              {health.anthropic
                ? "Claude"
                : health.gemini
                  ? "Gemini"
                  : "No Key"}
            </div>
          )}
        </div>

        {/* Form Controls */}
        <form onSubmit={handleNavigate} className="p-5 space-y-4 flex-1">
          {missingKeys && (
            <div className="rounded-xl border border-amber-300 bg-[#FFFBF2] p-3 text-xs text-amber-950 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Add <code className="font-mono font-semibold">ANTHROPIC_API_KEY</code> in
                Vercel Env Vars &amp; redeploy.
              </span>
            </div>
          )}

          {/* HSG Quick Presets */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
              HSG Quick Tracks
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
                  className="rounded-full border border-[#DDD7CB] bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 transition hover:border-[#146C3B] hover:text-[#146C3B] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Target Internship */}
          <div className="space-y-1.5">
            <label
              htmlFor="goal"
              className="text-[11px] font-bold uppercase tracking-wider text-stone-600 block"
            >
              Target Internship
            </label>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-stone-400 absolute left-3 top-3" />
              <input
                id="goal"
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="e.g. Summer Consulting or M&A Intern"
                className="w-full rounded-xl border border-[#DDD7CB] bg-white pl-9 pr-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#146C3B] focus:outline-none focus:ring-2 focus:ring-[#146C3B]/15"
              />
            </div>
          </div>

          {/* Location + Work Mode */}
          <div className="grid grid-cols-5 gap-2.5">
            <div className="col-span-3 space-y-1.5">
              <label
                htmlFor="location"
                className="text-[11px] font-bold uppercase tracking-wider text-stone-600 block"
              >
                Location
              </label>
              <div className="relative">
                <MapPin className="h-3.5 w-3.5 text-stone-400 absolute left-3 top-3" />
                <input
                  id="location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD7CB] bg-white pl-8 pr-2.5 py-2 text-xs text-stone-900 focus:border-[#146C3B] focus:outline-none"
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
                className="w-full rounded-xl border border-[#DDD7CB] bg-white px-2.5 py-2 text-xs text-stone-900 focus:border-[#146C3B] focus:outline-none"
              >
                <option value="Any">Any</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
                <option value="Remote">Remote</option>
              </select>
            </div>
          </div>

          {/* CV Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="cvText"
                className="text-[11px] font-bold uppercase tracking-wider text-stone-600"
              >
                Your CV
              </label>
              <div className="flex items-center gap-1.5">
                <label className="inline-flex items-center gap-1 rounded-lg border border-[#DDD7CB] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer">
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
                  className="inline-flex items-center gap-1 rounded-lg border border-[#C6E6D0] bg-[#EBF5EE] px-2.5 py-1 text-[11px] font-semibold text-[#146C3B] hover:bg-[#D9EFE0] cursor-pointer"
                >
                  <FileText className="h-3 w-3" />
                  Sample HSG CV
                </button>
              </div>
            </div>

            {pdfFileName ? (
              <div className="flex items-center justify-between rounded-xl border border-[#C6E6D0] bg-[#F2F9F4] px-3.5 py-3 text-xs text-stone-900">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-[#146C3B] shrink-0" />
                  <div className="truncate">
                    <span className="font-semibold block truncate">
                      {pdfFileName}
                    </span>
                    <span className="text-[10px] text-[#146C3B]">
                      PDF attached · Native AI reader
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCvPdfBase64(undefined);
                    setPdfFileName(null);
                  }}
                  className="rounded-lg p-1 text-stone-500 hover:bg-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <textarea
                id="cvText"
                rows={8}
                value={cvText}
                onChange={(e) => setCvText(e.target.value)}
                placeholder="Paste your CV text here — or click 'Sample HSG CV' above for an instant demo..."
                className="w-full rounded-xl border border-[#DDD7CB] bg-white p-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-[#146C3B] focus:outline-none focus:ring-2 focus:ring-[#146C3B]/15 font-mono leading-relaxed"
              />
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Primary CTA */}
          <button
            type="submit"
            disabled={isNavigating}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#146C3B] px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0F552E] disabled:opacity-60 cursor-pointer"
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

          {/* Live Agent Trace inside Sidebar */}
          {isNavigating && (
            <div className="rounded-xl border border-[#DDD7CB] bg-white p-3.5 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#146C3B]">
                Live Agent Execution
              </p>
              {LOADING_STAGES.map((stage, idx) => {
                const active = loadingStage === idx;
                const done = loadingStage > idx;
                return (
                  <div
                    key={stage}
                    className={`flex items-start gap-2 text-xs ${
                      done
                        ? "text-[#146C3B]"
                        : active
                          ? "text-stone-900 font-semibold"
                          : "text-stone-400"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    ) : active ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0 mt-0.5 text-[#146C3B]" />
                    ) : (
                      <span className="h-3.5 w-3.5 rounded-full border border-stone-300 shrink-0 mt-0.5" />
                    )}
                    <span>{stage}</span>
                  </div>
                );
              })}
            </div>
          )}

          {result && !isNavigating && (
            <div className="rounded-xl border border-[#DDD7CB] bg-white/80 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                  Last Agent Run
                </span>
                <span className="font-semibold text-[#146C3B]">
                  CV Score: {result.cvProfile.readinessScore}/100
                </span>
              </div>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                {result.cvProfile.headline}
              </p>
            </div>
          )}
        </form>
      </aside>

      {/* RIGHT WORKSPACE FEED */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* Top Notion-Style Navigation Tabs */}
        <header className="sticky top-0 z-20 border-b border-[#E7E3DA] bg-[#FAF8F4]/90 backdrop-blur-md px-5 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <nav className="inline-flex items-center gap-1 rounded-xl border border-[#E7E3DA] bg-[#F2EFE8] p-1">
            <button
              type="button"
              onClick={() => setActiveTab("matches")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === "matches"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#146C3B]" />
              Matches
              {result && (
                <span className="rounded-full bg-[#EBF5EE] px-1.5 py-0.2 text-[10px] font-bold text-[#146C3B]">
                  {result.internships.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("audit")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === "audit"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <FileCheck2 className="h-3.5 w-3.5 text-[#146C3B]" />
              CV Audit
              {result && (
                <span className="rounded-full bg-stone-100 px-1.5 text-[10px] font-bold text-stone-700">
                  {result.cvProfile.readinessScore}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("tracker")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === "tracker"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <Bookmark className="h-3.5 w-3.5 text-[#146C3B]" />
              Saved Tracker
              <span className="rounded-full bg-stone-100 px-1.5 text-[10px] font-bold text-stone-700">
                {tracked.length}
              </span>
            </button>
          </nav>

          <p className="hidden sm:block text-[11px] text-stone-500">
            Transient processing · CV never stored on servers
          </p>
        </header>

        {/* Workspace Content */}
        <div className="flex-1 px-5 sm:px-8 py-6 max-w-5xl w-full space-y-6">
          {/* TAB: SAVED TRACKER (always accessible even before searching) */}
          {activeTab === "tracker" && (
            <div className="space-y-4">
              <div>
                <h1 className="font-serif text-2xl font-semibold text-stone-900">
                  Application Pipeline
                </h1>
                <p className="text-xs text-stone-500">
                  Track your shortlisted HSG internships from first save to final
                  interview.
                </p>
              </div>
              <SavedTrackerBoard
                items={tracked}
                onMoveStage={moveTrackerStage}
                onRemove={removeTracked}
                onTailor={handleTailor}
              />
            </div>
          )}

          {/* EMPTY WELCOME STATE BEFORE FIRST RUN */}
          {!result && !isNavigating && activeTab !== "tracker" && (
            <div className="rounded-2xl border border-[#E7E3DA] bg-white p-8 sm:p-10 space-y-6 shadow-[0_1px_2px_rgba(28,25,23,0.03)]">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF5EE] border border-[#C6E6D0] px-3 py-1 text-xs font-semibold text-[#146C3B]">
                <Compass className="h-3.5 w-3.5" />
                Built for HSG Students
              </div>

              <div className="space-y-2.5 max-w-2xl">
                <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 leading-tight">
                  Your autonomous internship navigator — from CV audit to interview
                  offer.
                </h1>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Paste your CV (or load our sample HSG student CV on the left),
                  describe your dream internship, and let the agent scan live
                  LinkedIn &amp; European listings, rank your best odds, rewrite
                  your CV bullets into a printable PDF, and grill you on mock
                  interview questions.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
                {[
                  {
                    step: "01",
                    title: "Audit & Match",
                    desc: "Instant CV score, recruiter fixes, and top 6 Swiss/EU internships with LinkedIn deep-links.",
                  },
                  {
                    step: "02",
                    title: "Tailor & Export PDF",
                    desc: "Before→After CV bullets, live formatted Swiss 1-page CV preview, and <280-char alumni DM.",
                  },
                  {
                    step: "03",
                    title: "Voice Mock Interview",
                    desc: "Practice the #1 toughest question for each firm using your mic and get a STAR score.",
                  },
                ].map((card) => (
                  <div
                    key={card.step}
                    className="rounded-xl border border-[#E7E3DA] bg-[#FAF8F4] p-4 space-y-1.5"
                  >
                    <span className="font-mono text-[11px] font-bold text-[#146C3B]">
                      {card.step}
                    </span>
                    <h3 className="text-sm font-bold text-stone-900">
                      {card.title}
                    </h3>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                ))}
              </div>

              <div>
                <button
                  type="button"
                  onClick={loadSampleDemo}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#146C3B]/30 bg-[#EBF5EE] px-4 py-2.5 text-xs font-semibold text-[#146C3B] hover:bg-[#D9EFE0] cursor-pointer"
                >
                  <FileText className="h-4 w-4" />
                  Load Sample HSG CV in Sidebar to Try Now
                </button>
              </div>
            </div>
          )}

          {/* LOADING SKELETON IN RIGHT PANE */}
          {isNavigating && activeTab !== "tracker" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#E7E3DA] bg-white p-6 space-y-3 animate-pulse">
                <div className="h-4 w-48 bg-[#EAE6DD] rounded" />
                <div className="h-6 w-3/4 bg-[#EAE6DD] rounded" />
                <div className="h-3 w-1/2 bg-[#F0EDE6] rounded" />
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="rounded-2xl border border-[#E7E3DA] bg-white p-5 h-56 animate-pulse space-y-3"
                  >
                    <div className="h-3 w-24 bg-[#EAE6DD] rounded" />
                    <div className="h-5 w-3/4 bg-[#EAE6DD] rounded" />
                    <div className="h-3 w-full bg-[#F0EDE6] rounded" />
                    <div className="h-3 w-2/3 bg-[#F0EDE6] rounded" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: CV AUDIT */}
          {result && !isNavigating && activeTab === "audit" && (
            <div className="space-y-4">
              <div>
                <h1 className="font-serif text-2xl font-semibold text-stone-900">
                  CV Readiness Audit
                </h1>
                <p className="text-xs text-stone-500">
                  Recruiter-level breakdown of your strengths and highest-ROI CV
                  fixes.
                </p>
              </div>
              <CvReadinessCard
                profile={result.cvProfile}
                provider={result.provider}
                sourcesUsed={result.sourcesUsed}
                agentSteps={result.agentSteps}
              />
            </div>
          )}

          {/* TAB: MATCHES + INTERACTIVE FILTER & SORT BAR */}
          {result && !isNavigating && activeTab === "matches" && (
            <div className="space-y-5">
              {/* Compact Summary Strip */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl font-semibold text-stone-900">
                    Proposed Internships ({filteredInternships.length})
                  </h1>
                  <p className="text-xs text-stone-500">
                    Ranked for your CV · Click{" "}
                    <strong className="text-stone-700">
                      Tailor CV &amp; Practice
                    </strong>{" "}
                    for PDF CV preview &amp; voice mock interviews.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("audit")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#C6E6D0] bg-[#F2F9F4] px-3 py-1.5 text-xs font-semibold text-[#146C3B] hover:bg-[#EBF5EE] cursor-pointer self-start sm:self-auto"
                >
                  CV Readiness: {result.cvProfile.readinessScore}/100 · View Audit
                </button>
              </div>

              {/* Interactive Filter & Sort Bar */}
              <div className="rounded-2xl border border-[#E7E3DA] bg-white p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <div className="relative flex-1 min-w-[180px]">
                    <Filter className="h-3.5 w-3.5 text-stone-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter company, role, city..."
                      className="w-full rounded-lg border border-[#E7E3DA] bg-[#FAF8F4] pl-8 pr-3 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-[#146C3B] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="inline-flex items-center gap-1 rounded-lg bg-[#F5F2EB] p-0.5 border border-[#E7E3DA]">
                    {["All", "Hybrid", "On-site", "Remote"].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setModeFilter(mode)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                          modeFilter === mode
                            ? "bg-white text-stone-900 shadow-2xs"
                            : "text-stone-500 hover:text-stone-900"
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
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="rounded-lg border border-[#E7E3DA] bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-semibold text-stone-700 focus:border-[#146C3B] focus:outline-none"
                  >
                    <option value="match">Sort: Highest Match %</option>
                    <option value="pay">Sort: Highest Est. Pay</option>
                    <option value="company">Sort: Company A–Z</option>
                  </select>
                </div>
              </div>

              {/* Cards Grid */}
              {filteredInternships.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#D6D0C4] bg-white p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-stone-800">
                    No roles match your current filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setModeFilter("All");
                    }}
                    className="text-xs font-semibold text-[#146C3B] hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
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
        </div>
      </main>

      {/* Slide-Over Tailor, PDF Preview & Voice Interview Studio */}
      <TailorDrawer
        internship={selectedInternship}
        cvText={cvText}
        loading={tailorLoading}
        error={tailorError}
        data={
          selectedInternship ? tailorCache[selectedInternship.id] ?? null : null
        }
        onClose={() => setSelectedInternship(null)}
      />
    </div>
  );
}
