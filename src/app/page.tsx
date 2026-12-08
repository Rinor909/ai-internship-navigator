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
  apiPost,
  getSavedAccessCode,
  setSavedAccessCode,
} from "@/lib/apiFetch";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Compass,
  FileCheck2,
  FileText,
  Filter,
  KeyRound,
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
  "Scanning live European & DACH internship feeds",
  "Ranking top 6 real postings & mapping skill gaps",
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
  const [hasAccessCode, setHasAccessCode] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [elapsedTenths, setElapsedTenths] = useState(0);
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

    setHasAccessCode(Boolean(getSavedAccessCode()));

    try {
      const saved = localStorage.getItem(TRACKER_STORAGE_KEY);
      if (saved) setTracked(JSON.parse(saved) as TrackedInternship[]);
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
      setElapsedTenths(0);
      return;
    }
    const t1 = setTimeout(() => setLoadingStage(1), 1600);
    const t2 = setTimeout(() => setLoadingStage(2), 3800);
    const ticker = setInterval(() => setElapsedTenths((n) => n + 1), 100);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearInterval(ticker);
    };
  }, [isNavigating]);

  function handleConfigureAccessCode() {
    const current = getSavedAccessCode();
    const next = window.prompt(
      "Set your private ACCESS_CODE (leave blank to clear):",
      current
    );
    if (next !== null) {
      setSavedAccessCode(next);
      setHasAccessCode(Boolean(next.trim()));
    }
  }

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
      setError("Paste your CV, upload a PDF, or click 'Sample HSG CV'.");
      return;
    }

    setIsNavigating(true);
    setTailorCache({});
    setActiveTab("matches");
    try {
      const res = await apiPost("/api/navigate", {
        goal,
        location,
        workMode,
        cvText: cvText.trim() || undefined,
        cvPdfBase64,
      });
      setHasAccessCode(Boolean(getSavedAccessCode()));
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
      const res = await apiPost("/api/tailor", {
        goal,
        cvText: cvText.trim() || undefined,
        cvPdfBase64,
        internship,
      });
      setHasAccessCode(Boolean(getSavedAccessCode()));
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
    <div className="min-h-[100dvh] flex flex-col lg:flex-row">
      {/* LEFT STICKY COPILOT SIDEBAR */}
      <aside className="w-full lg:w-[410px] xl:w-[432px] shrink-0 border-b lg:border-b-0 lg:border-r border-stone-900/[0.07] bg-[#F2EFE8]/85 lg:sticky lg:top-0 lg:h-[100dvh] lg:overflow-y-auto flex flex-col">
        <div className="p-5 sm:p-6 space-y-5 flex-1">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-[#198247] to-[#115930] text-white flex items-center justify-center shadow-[0_3px_10px_rgba(20,108,59,0.25),inset_0_1px_0_rgba(255,255,255,0.25)]">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <span className="font-serif font-bold text-lg tracking-tight text-stone-950 block leading-none">
                  HSG InternPilot
                </span>
                <span className="text-[11px] font-medium text-stone-500 mt-0.5 block">
                  St. Gallen · Autonomous Career Agent
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleConfigureAccessCode}
                title="Set private access code"
                className={`inline-flex items-center justify-center rounded-full p-1.5 ring-1 transition cursor-pointer ${
                  hasAccessCode
                    ? "bg-[#EBF5EE] text-[#146C3B] ring-[#146C3B]/25"
                    : "bg-white text-stone-400 ring-stone-900/[0.08] hover:text-stone-700"
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
              </button>

              {health && (
                <span className="inline-flex items-center gap-1.5 rounded-full ring-1 ring-stone-900/[0.08] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 shadow-2xs">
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
          </div>

          {missingKeys && (
            <div className="rounded-2xl ring-1 ring-amber-400/40 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Add <code className="font-mono font-semibold">ANTHROPIC_API_KEY</code> in
                Vercel Env Vars &amp; redeploy.
              </span>
            </div>
          )}

          {/* Double-Bezel Copilot Form Card */}
          <div className="rounded-[1.5rem] bg-[#E8E3D8]/70 p-1.5 ring-1 ring-stone-900/[0.06]">
            <form
              onSubmit={handleNavigate}
              className="rounded-[calc(1.5rem-0.375rem)] bg-white p-4 sm:p-5 space-y-4 shadow-[0_2px_10px_rgba(28,25,23,0.03)]"
            >
              {/* Quick HSG Track Presets */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400 block">
                  HSG Recruiting Tracks
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PRESETS.map((preset) => {
                    const isSelected = goal === preset.goal;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setGoal(preset.goal);
                          setLocation(preset.location);
                          setWorkMode(preset.workMode);
                        }}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all duration-300 cursor-pointer ${
                          isSelected
                            ? "bg-[#EBF5EE] text-[#146C3B] ring-1 ring-[#146C3B]/35"
                            : "bg-[#FAF8F4] text-stone-700 ring-1 ring-stone-900/[0.07] hover:ring-[#146C3B]/40 hover:text-[#146C3B]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Target Goal */}
              <div className="space-y-1.5">
                <label
                  htmlFor="goal"
                  className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500 block"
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
                    placeholder="e.g. Summer Consulting or IB Intern"
                    className="w-full rounded-xl ring-1 ring-stone-900/10 bg-[#FAF8F4]/70 pl-9 pr-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 transition focus:ring-2 focus:ring-[#146C3B] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Location + Mode */}
              <div className="grid grid-cols-5 gap-2.5">
                <div className="col-span-3 space-y-1.5">
                  <label
                    htmlFor="location"
                    className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500 block"
                  >
                    Location
                  </label>
                  <div className="relative">
                    <MapPin className="h-3.5 w-3.5 text-stone-400 absolute left-2.5 top-2.5" />
                    <input
                      id="location"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full rounded-xl ring-1 ring-stone-900/10 bg-[#FAF8F4]/70 pl-8 pr-2.5 py-2 text-xs text-stone-900 transition focus:ring-2 focus:ring-[#146C3B] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="col-span-2 space-y-1.5">
                  <label
                    htmlFor="workMode"
                    className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500 block"
                  >
                    Mode
                  </label>
                  <select
                    id="workMode"
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value)}
                    className="w-full rounded-xl ring-1 ring-stone-900/10 bg-[#FAF8F4]/70 px-2.5 py-2 text-xs text-stone-900 transition focus:ring-2 focus:ring-[#146C3B] focus:bg-white focus:outline-none"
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
                    className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500"
                  >
                    Your CV
                  </label>
                  <div className="flex items-center gap-1.5">
                    <label className="inline-flex items-center gap-1 rounded-full ring-1 ring-stone-900/10 bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 transition cursor-pointer">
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
                      className="inline-flex items-center gap-1 rounded-full bg-[#EBF5EE] ring-1 ring-[#146C3B]/25 px-2.5 py-1 text-[11px] font-semibold text-[#146C3B] hover:bg-[#D9EFE0] transition cursor-pointer"
                    >
                      <FileText className="h-3 w-3" />
                      Sample HSG CV
                    </button>
                  </div>
                </div>

                {pdfFileName ? (
                  <div className="flex items-center justify-between rounded-xl ring-1 ring-[#146C3B]/25 bg-[#F2F9F4] px-3.5 py-2.5 text-xs text-[#146C3B]">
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
                      className="p-1 hover:bg-[#D9EFE0] rounded-full cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <textarea
                    id="cvText"
                    rows={6}
                    value={cvText}
                    onChange={(e) => setCvText(e.target.value)}
                    placeholder="Paste your CV text here or click 'Sample HSG CV' above..."
                    className="w-full rounded-xl ring-1 ring-stone-900/10 bg-[#FAF8F4]/70 p-3 font-mono text-[11px] leading-relaxed text-stone-900 placeholder:text-stone-400 transition focus:ring-2 focus:ring-[#146C3B] focus:bg-white focus:outline-none"
                  />
                )}
              </div>

              {error && (
                <div className="rounded-xl ring-1 ring-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Button-in-Button Primary CTA */}
              <button
                type="submit"
                disabled={isNavigating}
                className="group w-full inline-flex items-center justify-between rounded-full bg-[#146C3B] pl-5 pr-2 py-2 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(20,108,59,0.25)] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-[#0F552E] active:scale-[0.985] disabled:opacity-60 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  {isNavigating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Navigating Live Postings...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Launch AI Navigator
                    </>
                  )}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5">
                  {isNavigating ? (
                    <span className="font-mono text-[10px]">
                      {(elapsedTenths / 10).toFixed(0)}s
                    </span>
                  ) : (
                    <ArrowRight className="h-4 w-4" />
                  )}
                </span>
              </button>
            </form>
          </div>

          {/* Live Agent Trace Inside Sidebar */}
          {(isNavigating || result) && (
            <div className="rounded-2xl ring-1 ring-stone-900/[0.06] bg-white/85 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">
                  {isNavigating ? "Live Agent Trace" : "Verified Run"}
                </p>
                {isNavigating && (
                  <span className="font-mono text-[11px] font-semibold text-[#146C3B]">
                    {(elapsedTenths / 10).toFixed(1)}s
                  </span>
                )}
              </div>
              <div className="space-y-2">
                {(isNavigating ? LOADING_STAGES : result?.agentSteps ?? []).map(
                  (step, idx) => {
                    const done = !isNavigating || loadingStage > idx;
                    const active = isNavigating && loadingStage === idx;
                    return (
                      <div
                        key={idx}
                        className={`flex items-start gap-2 text-xs transition-colors ${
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

        <div className="px-6 py-3 border-t border-stone-900/[0.06] text-[11px] text-stone-500">
          Built for HSG students · Transient CV processing (zero DB storage)
        </div>
      </aside>

      {/* RIGHT WORKSPACE FEED */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Floating-Pill Top Bar */}
        <header className="sticky top-0 z-20 border-b border-stone-900/[0.06] bg-[#FAF8F4]/85 backdrop-blur-md px-5 sm:px-8 py-3 flex items-center justify-between gap-4">
          <nav className="inline-flex items-center gap-1 rounded-full bg-[#EFECE4]/90 p-1 ring-1 ring-stone-900/[0.05]">
            {(
              [
                {
                  id: "matches",
                  label: "Matches",
                  badge: result ? String(result.internships.length) : null,
                  icon: Sparkles,
                },
                {
                  id: "audit",
                  label: "CV Audit",
                  badge: result ? `${result.cvProfile.readinessScore}` : null,
                  icon: FileCheck2,
                },
                {
                  id: "tracker",
                  label: "Saved Tracker",
                  badge: String(tracked.length),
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
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-300 cursor-pointer ${
                    active
                      ? "bg-white text-stone-950 shadow-xs ring-1 ring-stone-900/[0.06]"
                      : "text-stone-600 hover:text-stone-950"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 text-[#146C3B]" />
                  <span>{tab.label}</span>
                  {tab.badge !== null && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                        active
                          ? "bg-[#EBF5EE] text-[#146C3B]"
                          : "bg-stone-200/70 text-stone-600"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {result && (
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-white ring-1 ring-stone-900/[0.06] px-3 py-1 text-[11px] font-medium text-stone-600">
              <span className="h-1.5 w-1.5 rounded-full bg-[#146C3B]" />
              {result.provider}
            </span>
          )}
        </header>

        <div className="p-5 sm:p-8 flex-1 max-w-5xl w-full mx-auto space-y-6">
          {/* Empty Welcome State (Double-Bezel Editorial Hero) */}
          {!result && !isNavigating && activeTab !== "tracker" && (
            <div className="animate-enter rounded-[2rem] bg-[#EFECE4]/80 p-2 ring-1 ring-stone-900/[0.06]">
              <div className="rounded-[calc(2rem-0.5rem)] bg-white p-8 sm:p-11 space-y-7 shadow-[0_4px_20px_rgba(28,25,23,0.04)]">
                <div className="space-y-3.5 max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF5EE] ring-1 ring-[#146C3B]/20 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#146C3B]">
                    <Compass className="h-3.5 w-3.5" />
                    University of St. Gallen · Career Studio
                  </span>
                  <h1 className="font-serif text-3xl sm:text-[2.6rem] font-semibold tracking-tight text-stone-950 leading-[1.12]">
                    From raw student CV to real internship postings — in one studio.
                  </h1>
                  <p className="text-sm sm:text-[15px] text-stone-600 leading-relaxed">
                    Load the <strong>Sample HSG CV</strong> (or drop in your own PDF) on
                    the left and launch the agent. It audits your CV against European
                    recruiting standards, matches you with <strong>live open postings</strong>,
                    builds a printable 1-page tailored CV, and coaches your spoken STAR
                    answers.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    {
                      step: "01",
                      title: "Audit & Live Discovery",
                      desc: "Scores CV readiness, flags recruiter red flags, and pulls real open internships with direct links.",
                    },
                    {
                      step: "02",
                      title: "1-Page PDF Tailor",
                      desc: "Quantifies weak CV bullets, highlights edits on a clean Swiss CV sheet, and drafts <280-char alumni DMs.",
                    },
                    {
                      step: "03",
                      title: "Voice STAR Grill",
                      desc: "Answer each firm's toughest question by voice or text for instant STAR scoring + an A+ spoken rewrite.",
                    },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="rounded-2xl ring-1 ring-stone-900/[0.06] bg-[#FAF8F4] p-5 space-y-2 transition-transform duration-300 hover:-translate-y-0.5"
                    >
                      <span className="inline-flex items-center justify-center rounded-full bg-[#EBF5EE] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#146C3B]">
                        {item.step}
                      </span>
                      <h3 className="text-sm font-bold text-stone-950">{item.title}</h3>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={loadSampleDemo}
                    className="group inline-flex items-center gap-2.5 rounded-full bg-stone-950 pl-5 pr-2 py-2 text-xs font-semibold text-white transition-all duration-300 hover:bg-stone-800 active:scale-[0.98] cursor-pointer"
                  >
                    <span>Load Sample HSG CV to Try Instant Demo</span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:translate-x-0.5">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Loading Skeleton */}
          {isNavigating && activeTab !== "tracker" && (
            <div className="animate-enter space-y-4">
              <div className="rounded-[1.5rem] bg-[#E7EFE9] p-1.5 ring-1 ring-[#146C3B]/20">
                <div className="rounded-[calc(1.5rem-0.375rem)] bg-white p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-11 w-11 rounded-2xl bg-[#EBF5EE] flex items-center justify-center shrink-0">
                      <Loader2 className="h-5 w-5 animate-spin text-[#146C3B]" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-stone-950">
                        {LOADING_STAGES[loadingStage]}...
                      </p>
                      <p className="text-xs text-stone-500">
                        Cross-checking your CV against live European &amp; DACH open postings
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#146C3B] bg-[#EBF5EE] px-3 py-1 rounded-full">
                    {(elapsedTenths / 10).toFixed(1)}s
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-64 rounded-[1.5rem] ring-1 ring-stone-900/[0.05] bg-white/75 animate-pulse"
                  />
                ))}
              </div>
            </div>
          )}

          {/* TAB 1: MATCHES + INTERACTIVE FILTER/SORT BAR */}
          {result && !isNavigating && activeTab === "matches" && (
            <div className="space-y-5">
              {/* Compact CV Score Banner */}
              <div className="animate-enter rounded-[1.5rem] bg-[#EFECE4]/75 p-1.5 ring-1 ring-stone-900/[0.06]">
                <div className="rounded-[calc(1.5rem-0.375rem)] bg-white px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="rounded-xl bg-[#EBF5EE] ring-1 ring-[#146C3B]/20 px-3 py-1.5 text-center shrink-0">
                      <span className="text-lg font-extrabold text-[#146C3B] leading-none block">
                        {result.cvProfile.readinessScore}
                      </span>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#146C3B]">
                        CV Score
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-serif text-base font-semibold text-stone-950 line-clamp-1">
                        {result.cvProfile.headline}
                      </p>
                      <p className="text-xs text-stone-500">
                        {result.cvProfile.improvements.length} priority CV fixes ·{" "}
                        <button
                          type="button"
                          onClick={() => setActiveTab("audit")}
                          className="font-semibold text-[#146C3B] hover:underline cursor-pointer"
                        >
                          Open full CV Audit →
                        </button>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Filter & Sort Bar */}
              <div className="rounded-2xl ring-1 ring-stone-900/[0.06] bg-white p-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <div className="relative flex-1 min-w-[180px]">
                    <Filter className="h-3.5 w-3.5 text-stone-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      placeholder="Filter company, role, or city..."
                      className="w-full rounded-full ring-1 ring-stone-900/10 bg-[#FAF8F4] pl-8 pr-3.5 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-[#146C3B] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-1 rounded-full bg-[#F2EFE8] p-1">
                    {["All", "Hybrid", "On-site", "Remote"].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setModeFilter(mode)}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                          modeFilter === mode
                            ? "bg-white text-stone-950 shadow-2xs"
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
                    onChange={(e) => setSortBy(e.target.value as SortBy)}
                    className="rounded-full ring-1 ring-stone-900/10 bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-stone-700 focus:ring-2 focus:ring-[#146C3B] focus:outline-none"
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
                  {filteredInternships.map((internship, idx) => (
                    <InternshipCard
                      key={internship.id}
                      internship={internship}
                      rank={idx}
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
