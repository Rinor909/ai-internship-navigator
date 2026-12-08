"use client";

import { useEffect, useRef, useState } from "react";
import {
  InterviewEvalResponse,
  RankedInternship,
  TailorResponse,
} from "@/lib/types";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Lightbulb,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Printer,
  Send,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { apiPost } from "@/lib/apiFetch";

interface TailorDrawerProps {
  internship: RankedInternship | null;
  cvText: string;
  loading: boolean;
  error: string | null;
  data: TailorResponse | null;
  onClose: () => void;
}

type DrawerTab = "upgrades" | "preview" | "interview";

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function extractCandidateName(cvText: string): { name: string; contact: string } {
  const lines = cvText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return {
      name: "HSG Student Candidate",
      contact: "University of St. Gallen (HSG) · St. Gallen / Zurich, Switzerland",
    };
  }
  const name = lines[0].length <= 48 ? lines[0] : "HSG Student Candidate";
  const contact =
    lines[1] && lines[1].length <= 120
      ? lines[1]
      : "University of St. Gallen (HSG) · Switzerland";
  return { name, contact };
}

export function TailorDrawer({
  internship,
  cvText,
  loading,
  error,
  data,
  onClose,
}: TailorDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>("upgrades");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [highlightChanges, setHighlightChanges] = useState(true);

  // Practice Interview state
  const [showHint, setShowHint] = useState(false);
  const [answerText, setAnswerText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [micUnsupported, setMicUnsupported] = useState(false);
  const [evalLoading, setEvalLoading] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evalResult, setEvalResult] = useState<InterviewEvalResponse | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setActiveTab("upgrades");
    setShowHint(false);
    setAnswerText("");
    setEvalResult(null);
    setEvalError(null);
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
    }
  }, [internship?.id]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (internship) {
      window.addEventListener("keydown", handleKey);
      return () => window.removeEventListener("keydown", handleKey);
    }
  }, [internship, onClose]);

  if (!internship) return null;

  function copyText(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  }

  function downloadBrief() {
    if (!data || !internship) return;
    const md = [
      `# HSG InternPilot Pack: ${internship.title} @ ${internship.company}`,
      `Location: ${internship.location} | Match: ${internship.matchScore}%`,
      `Posting: ${internship.applyUrl || internship.linkedinUrl}`,
      `LinkedIn: ${internship.linkedinUrl}`,
      "",
      "## Tailored CV Summary",
      data.tailoredSummary,
      "",
      "## Upgraded CV Bullets",
      ...data.bulletRewrites.flatMap((b, i) => [
        `### Bullet ${i + 1}`,
        `- **Before:** ${b.before}`,
        `- **After:** ${b.after}`,
        `- **Why:** ${b.reason}`,
        "",
      ]),
      "## ATS Keywords to Mirror",
      data.keywordsToAdd.join(", "),
      "",
      "## LinkedIn Recruiter / Alumni DM",
      data.coldOutreachMessage,
      "",
      "## Short Cover Note",
      data.coverNote,
      "",
      "## #1 Likely Interview Question",
      `**Q:** ${data.interviewQuestion.question}`,
      `**Strategy:** ${data.interviewQuestion.howToAnswer}`,
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hsg-internpilot-${internship.company
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function toggleVoiceRecording() {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicUnsupported(true);
      return;
    }

    setMicUnsupported(false);
    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.continuous = true;
    rec.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + " ";
      }
      setAnswerText((prev) => `${prev ? prev.trim() + " " : ""}${transcript.trim()}`);
    };
    rec.onerror = () => setIsRecording(false);
    rec.onend = () => setIsRecording(false);
    recognitionRef.current = rec;
    rec.start();
    setIsRecording(true);
  }

  async function submitInterviewAnswer() {
    if (!data || !internship || !answerText.trim()) return;
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    }

    setEvalLoading(true);
    setEvalError(null);
    try {
      const res = await apiPost("/api/interview-eval", {
        question: data.interviewQuestion.question,
        answer: answerText.trim(),
        cvText,
        internship,
      });
      const json = (await res.json()) as InterviewEvalResponse & { error?: string };
      if (!res.ok) throw new Error(json.error || "Evaluation failed.");
      setEvalResult(json);
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : "Evaluation failed.");
    } finally {
      setEvalLoading(false);
    }
  }

  const candidate = extractCandidateName(cvText);
  const hasDirectPosting =
    Boolean(internship.applyUrl) && internship.applyUrl !== internship.linkedinUrl;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Tailor CV for ${internship.title}`}
      className="fixed inset-0 z-50 flex justify-end overscroll-contain"
    >
      <div
        className="fixed inset-0 overflow-hidden overscroll-contain bg-stone-950/45 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="animate-drawer relative z-10 flex h-full w-full max-w-2xl flex-col bg-[#FAF8F4] shadow-2xl border-l border-[#E7E3DA] overscroll-contain">
        {/* Header */}
        <div className="border-b border-[#E7E3DA] bg-white px-6 pt-5 pb-3.5 space-y-3.5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF5EE] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#146C3B]">
                <Sparkles className="h-3 w-3" />
                {internship.company} · {internship.matchScore}% Match
              </div>
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-stone-950 truncate">
                {internship.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {data && (
                <button
                  type="button"
                  onClick={downloadBrief}
                  className="inline-flex items-center gap-1.5 rounded-full ring-1 ring-stone-900/10 bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export .md
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close studio"
                className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Segmented Pill Sub-Tabs */}
          <div className="flex items-center gap-1 rounded-full bg-[#F2EFE8] p-1 ring-1 ring-stone-900/[0.05]">
            {(
              [
                { id: "upgrades", label: "CV Upgrades & DM", icon: Sparkles },
                { id: "preview", label: "CV Preview (PDF)", icon: FileText },
                { id: "interview", label: "Practice Interview", icon: Mic },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-300 cursor-pointer ${
                    active
                      ? "bg-white text-stone-950 shadow-xs ring-1 ring-stone-900/[0.06]"
                      : "text-stone-600 hover:text-stone-950"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 text-[#146C3B]" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-6 space-y-5">
          {loading && (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-[#EBF5EE] ring-1 ring-[#146C3B]/20 flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#146C3B]" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-stone-900">
                  Crafting your tailored pack for {internship.company}...
                </p>
                <p className="text-xs text-stone-500">
                  Quantifying bullets, aligning ATS keywords, and generating role questions
                </p>
              </div>
            </div>
          )}

          {error && !loading && (
            <div className="rounded-2xl ring-1 ring-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* TAB 1: BULLET UPGRADES & OUTREACH */}
          {data && !loading && activeTab === "upgrades" && (
            <div className="animate-enter space-y-5">
              {/* Tailored Summary */}
              <div className="rounded-2xl ring-1 ring-[#146C3B]/20 bg-[#F2F9F4] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#146C3B]">
                    Tailored CV Profile Summary
                  </h3>
                  <button
                    type="button"
                    onClick={() => copyText("summary", data.tailoredSummary)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#146C3B] hover:underline cursor-pointer"
                  >
                    {copiedId === "summary" ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </>
                    )}
                  </button>
                </div>
                <p className="text-sm text-stone-800 leading-relaxed">
                  {data.tailoredSummary}
                </p>
              </div>

              {/* ATS Keywords */}
              {data.keywordsToAdd.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-500">
                    ATS Keywords to Mirror
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {data.keywordsToAdd.map((kw) => (
                      <span
                        key={kw}
                        className="rounded-full ring-1 ring-stone-900/[0.08] bg-white px-3 py-1 text-xs font-semibold text-stone-800 shadow-2xs"
                      >
                        + {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Before -> After Bullets */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-500">
                  Before → After CV Bullet Upgrades
                </h3>
                {data.bulletRewrites.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl ring-1 ring-stone-900/[0.06] bg-white p-4 space-y-2.5 shadow-2xs"
                  >
                    <div className="rounded-xl bg-rose-50/70 ring-1 ring-rose-200/70 p-2.5 text-xs text-rose-900">
                      <span className="font-bold uppercase tracking-wider text-[10px] text-rose-600 block mb-0.5">
                        Before
                      </span>
                      <span className="line-through opacity-80">{item.before}</span>
                    </div>

                    <div className="rounded-xl bg-[#F2F9F4] ring-1 ring-[#146C3B]/20 p-3 text-xs text-stone-900 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold uppercase tracking-wider text-[10px] text-[#146C3B] inline-flex items-center gap-1">
                          <ArrowRight className="h-3 w-3" /> Upgraded Bullet
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(`bullet-${idx}`, item.after)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#146C3B] hover:underline cursor-pointer"
                        >
                          {copiedId === `bullet-${idx}` ? (
                            <>
                              <Check className="h-3 w-3" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> Copy
                            </>
                          )}
                        </button>
                      </div>
                      <p className="font-medium leading-relaxed">{item.after}</p>
                    </div>

                    <p className="text-[11px] text-stone-500">
                      <strong className="text-stone-700">Why recruiters prefer this:</strong>{" "}
                      {item.reason}
                    </p>
                  </div>
                ))}
              </div>

              {/* LinkedIn Cold DM */}
              <div className="rounded-2xl ring-1 ring-[#0A66C2]/25 bg-white p-4 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0A66C2] flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5" />
                    LinkedIn Recruiter / HSG Alumni DM ({data.coldOutreachMessage.length} chars)
                  </h3>
                  <button
                    type="button"
                    onClick={() => copyText("dm", data.coldOutreachMessage)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A66C2] hover:underline cursor-pointer"
                  >
                    {copiedId === "dm" ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy DM
                      </>
                    )}
                  </button>
                </div>
                <p className="text-sm text-stone-800 leading-relaxed whitespace-pre-line">
                  {data.coldOutreachMessage}
                </p>
              </div>

              {/* Cover Note */}
              <div className="rounded-2xl ring-1 ring-stone-900/[0.06] bg-white p-4 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-600">
                    Short Motivation / Cover Note
                  </h3>
                  <button
                    type="button"
                    onClick={() => copyText("cover", data.coverNote)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-stone-700 hover:text-stone-950 cursor-pointer"
                  >
                    {copiedId === "cover" ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </>
                    )}
                  </button>
                </div>
                <p className="text-sm text-stone-700 leading-relaxed">
                  {data.coverNote}
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: LIVE FORMATTED CV PREVIEW + SAVE AS PDF */}
          {data && !loading && activeTab === "preview" && (
            <div className="animate-enter space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl ring-1 ring-stone-900/[0.06] bg-white px-4 py-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={highlightChanges}
                    onChange={(e) => setHighlightChanges(e.target.checked)}
                    className="rounded accent-[#146C3B]"
                  />
                  <span>Highlight AI upgrades in green</span>
                </label>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition active:scale-[0.98] cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save as PDF
                </button>
              </div>

              {/* Printable 1-Page Swiss CV Sheet */}
              <div
                id="printable-cv-sheet"
                className="rounded-2xl ring-1 ring-stone-900/[0.08] bg-white p-7 sm:p-8 shadow-sm space-y-5 text-stone-900"
              >
                <div className="border-b-2 border-stone-900 pb-3 space-y-1">
                  <h3 className="font-serif text-2xl font-bold tracking-tight">
                    {candidate.name}
                  </h3>
                  <p className="text-xs text-stone-600">{candidate.contact}</p>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#146C3B] pt-1">
                    Tailored Application · {internship.title} @ {internship.company}
                  </p>
                </div>

                {/* Tailored Profile */}
                <div className="space-y-1.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-widest text-stone-500">
                    Profile Summary
                  </h4>
                  <p
                    className={`text-xs leading-relaxed rounded-md ${
                      highlightChanges
                        ? "bg-[#EBF5EE] px-2.5 py-2 border-l-2 border-[#146C3B]"
                        : ""
                    }`}
                  >
                    {data.tailoredSummary}
                  </p>
                </div>

                {/* Upgraded High-Impact Experience Bullets */}
                <div className="space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-widest text-stone-500">
                    Tailored Experience Highlights
                  </h4>
                  <ul className="space-y-2 text-xs leading-relaxed">
                    {data.bulletRewrites.map((b, i) => (
                      <li
                        key={i}
                        className={`flex items-start gap-2 rounded-md ${
                          highlightChanges
                            ? "bg-[#EBF5EE]/80 px-2.5 py-1.5 border-l-2 border-[#146C3B]"
                            : ""
                        }`}
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-stone-800 shrink-0" />
                        <span>{b.after}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Core Role Keywords & Skills */}
                <div className="space-y-1.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-widest text-stone-500">
                    Targeted Skills &amp; Role Keywords
                  </h4>
                  <p
                    className={`text-xs leading-relaxed rounded-md ${
                      highlightChanges
                        ? "bg-[#EBF5EE]/60 px-2.5 py-1.5 border-l-2 border-[#146C3B]"
                        : ""
                    }`}
                  >
                    {data.keywordsToAdd.join(" · ")}
                  </p>
                </div>

                {/* Original Education / Reference Context */}
                {cvText.trim() && (
                  <div className="space-y-1.5 pt-2 border-t border-stone-200">
                    <h4 className="text-[11px] font-bold uppercase tracking-widest text-stone-500">
                      Original CV Reference
                    </h4>
                    <pre className="whitespace-pre-wrap font-sans text-[11px] text-stone-600 leading-relaxed max-h-48 overflow-hidden">
                      {cvText.slice(0, 900)}
                      {cvText.length > 900 ? "..." : ""}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: INTERACTIVE PRACTICE INTERVIEW (VOICE + TEXT) */}
          {data && !loading && activeTab === "interview" && (
            <div className="animate-enter space-y-5">
              <div className="rounded-2xl ring-1 ring-amber-500/25 bg-[#FFFBF2] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-amber-900">
                    <Target className="h-4 w-4 text-amber-700" />
                    #1 Likely {internship.company} Interview Question
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowHint((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline cursor-pointer"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    {showHint ? "Hide hint" : "Show strategy hint"}
                  </button>
                </div>

                <p className="font-serif text-lg font-semibold text-stone-900 leading-snug">
                  “{data.interviewQuestion.question}”
                </p>

                {showHint && (
                  <p className="rounded-xl bg-white/90 ring-1 ring-amber-300/50 p-3 text-xs text-stone-700 leading-relaxed">
                    <strong>Tip:</strong> {data.interviewQuestion.howToAnswer}
                  </p>
                )}
              </div>

              {/* Answer Input + Voice Mic */}
              <div className="rounded-2xl ring-1 ring-stone-900/[0.06] bg-white p-4 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="mockAnswer"
                    className="text-[11px] font-bold uppercase tracking-[0.12em] text-stone-600"
                  >
                    Your Spoken or Typed Answer
                  </label>
                  <button
                    type="button"
                    onClick={toggleVoiceRecording}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      isRecording
                        ? "bg-rose-600 text-white animate-pulse"
                        : "ring-1 ring-stone-900/10 bg-[#FAF8F4] text-stone-800 hover:bg-stone-100"
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <MicOff className="h-3.5 w-3.5" /> Stop Recording
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-[#146C3B]" /> Answer by Voice
                      </>
                    )}
                  </button>
                </div>

                {micUnsupported && (
                  <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
                    Browser voice recognition works best in Chrome/Edge — you can type your
                    answer below instead.
                  </p>
                )}

                <textarea
                  id="mockAnswer"
                  rows={5}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Click 'Answer by Voice' and speak for 30–45 seconds, or type how you would answer in a real interview..."
                  className="w-full rounded-xl ring-1 ring-stone-900/10 bg-[#FAF8F4] p-3 text-sm text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-[#146C3B] focus:bg-white focus:outline-none"
                />

                {evalError && (
                  <p className="text-xs text-rose-600 font-medium">{evalError}</p>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={evalLoading || !answerText.trim()}
                    onClick={submitInterviewAnswer}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#146C3B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0F552E] transition active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                  >
                    {evalLoading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Grading STAR Clarity...
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        Grade My Answer
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* AI Evaluation Results */}
              {evalResult && (
                <div className="animate-enter rounded-2xl ring-1 ring-stone-900/[0.06] bg-white p-5 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between gap-4 border-b border-stone-100 pb-3.5">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400 block">
                        Recruiter Evaluation
                      </span>
                      <h4 className="font-serif text-lg font-semibold text-stone-900">
                        {evalResult.verdict}
                      </h4>
                    </div>
                    <div className="rounded-2xl bg-[#EBF5EE] ring-1 ring-[#146C3B]/20 px-4 py-2 text-center">
                      <div className="text-xl font-extrabold text-[#146C3B] leading-none">
                        {evalResult.overallScore}
                      </div>
                      <div className="text-[10px] font-semibold uppercase text-[#146C3B]/80">
                        / 100
                      </div>
                    </div>
                  </div>

                  {/* STAR Bars */}
                  <div className="grid grid-cols-2 gap-3">
                    {(
                      [
                        ["Situation & Task", evalResult.starBreakdown.situationTask],
                        ["Action & Ownership", evalResult.starBreakdown.actionOwnership],
                        ["Quantified Result", evalResult.starBreakdown.quantifiedResult],
                        ["Role Fit", evalResult.starBreakdown.roleFit],
                      ] as const
                    ).map(([label, val]) => (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between text-[11px] font-semibold text-stone-600">
                          <span>{label}</span>
                          <span>{val}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#F0EDE6] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#146C3B] transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]"
                            style={{ width: `${val}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Strengths vs Critiques */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-[#F2F9F4] ring-1 ring-[#146C3B]/15 p-3 space-y-1.5">
                      <p className="font-bold text-[#146C3B]">What landed well</p>
                      {evalResult.strengths.map((s, i) => (
                        <p key={i} className="flex items-start gap-1.5 text-stone-800">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#146C3B] shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </p>
                      ))}
                    </div>
                    <div className="rounded-xl bg-[#FFFBF2] ring-1 ring-amber-400/25 p-3 space-y-1.5">
                      <p className="font-bold text-amber-900">Panel critiques</p>
                      {evalResult.critiques.map((c, i) => (
                        <p key={i} className="text-stone-700">
                          • {c}
                        </p>
                      ))}
                    </div>
                  </div>

                  {/* A+ Upgraded Spoken Version */}
                  <div className="rounded-xl ring-1 ring-[#146C3B]/20 bg-[#FAF8F4] p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#146C3B]">
                        A+ Upgraded Spoken Answer (45s)
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText("upgraded-ans", evalResult.upgradedAnswer)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#146C3B] hover:underline cursor-pointer"
                      >
                        {copiedId === "upgraded-ans" ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-sm text-stone-800 leading-relaxed">
                      {evalResult.upgradedAnswer}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[#E7E3DA] px-6 py-3.5 bg-white flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-stone-500">
            {data ? `Powered by ${data.provider}` : "HSG InternPilot Studio"}
          </span>
          <div className="flex items-center gap-2">
            {hasDirectPosting && (
              <a
                href={internship.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition"
              >
                View Real Posting
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <a
              href={internship.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0955a3] transition"
            >
              LinkedIn Search
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
