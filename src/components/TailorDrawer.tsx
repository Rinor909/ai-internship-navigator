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
      const res = await fetch("/api/interview-eval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: data.interviewQuestion.question,
          answer: answerText.trim(),
          cvText,
          internship,
        }),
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

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-[#FAF8F4] shadow-2xl border-l border-[#E7E3DA]">
        {/* Header */}
        <div className="border-b border-[#E7E3DA] bg-white px-6 pt-4 pb-0 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-0.5 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#146C3B]">
                <Sparkles className="h-3.5 w-3.5" />
                Tailor &amp; Interview Studio · {internship.company}
              </div>
              <h2 className="font-serif text-xl font-semibold text-stone-900 truncate">
                {internship.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {data && (
                <button
                  type="button"
                  onClick={downloadBrief}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E3DA] bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  .md
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close studio"
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Sub-Tabs */}
          <div className="flex items-center gap-1 -mb-px">
            {(
              [
                { id: "upgrades", label: "CV Upgrades & DM", icon: Sparkles },
                { id: "preview", label: "Live CV Preview (PDF)", icon: FileText },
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
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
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
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading && (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-[#EBF5EE] flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#146C3B]" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-stone-900">
                  Tailoring your CV &amp; prep pack for {internship.company}...
                </p>
                <p className="text-xs text-stone-500">
                  Quantifying bullets, aligning ATS keywords, and generating role questions
                </p>
              </div>
            </div>
          )}

          {error && !loading && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* TAB 1: BULLET UPGRADES & OUTREACH */}
          {data && !loading && activeTab === "upgrades" && (
            <div className="space-y-5">
              {/* Tailored Summary */}
              <div className="rounded-xl border border-[#C6E6D0] bg-[#F2F9F4] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#146C3B]">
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
                  <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    ATS Keywords to Mirror
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {data.keywordsToAdd.map((kw) => (
                      <span
                        key={kw}
                        className="rounded-lg border border-[#E7E3DA] bg-white px-2.5 py-1 text-xs font-semibold text-stone-800"
                      >
                        + {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Before -> After Bullets */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Before → After CV Bullet Upgrades
                </h3>
                {data.bulletRewrites.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#E7E3DA] bg-white p-4 space-y-2.5"
                  >
                    <div className="rounded-lg bg-rose-50/70 border border-rose-100 p-2.5 text-xs text-rose-900">
                      <span className="font-bold uppercase tracking-wider text-[10px] text-rose-600 block mb-0.5">
                        Before
                      </span>
                      <span className="line-through opacity-80">{item.before}</span>
                    </div>

                    <div className="rounded-lg bg-[#F2F9F4] border border-[#C6E6D0] p-3 text-xs text-stone-900 space-y-1.5">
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
              <div className="rounded-xl border border-[#0A66C2]/25 bg-white p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#0A66C2] flex items-center gap-1.5">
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
              <div className="rounded-xl border border-[#E7E3DA] bg-white p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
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
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7E3DA] bg-white px-4 py-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={highlightChanges}
                    onChange={(e) => setHighlightChanges(e.target.checked)}
                    className="rounded accent-[#146C3B]"
                  />
                  Highlight AI upgrades in green
                </label>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save as PDF
                </button>
              </div>

              {/* Printable 1-Page Swiss CV Sheet */}
              <div
                id="printable-cv-sheet"
                className="rounded-xl border border-[#D6D0C4] bg-white p-7 sm:p-8 shadow-sm space-y-5 text-stone-900"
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
            <div className="space-y-5">
              <div className="rounded-2xl border border-amber-200/90 bg-[#FFFBF2] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-900">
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
                  <p className="rounded-lg bg-white/80 border border-amber-200/70 p-3 text-xs text-stone-700 leading-relaxed">
                    <strong>Tip:</strong> {data.interviewQuestion.howToAnswer}
                  </p>
                )}
              </div>

              {/* Answer Input + Voice Mic */}
              <div className="rounded-2xl border border-[#E7E3DA] bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="mockAnswer"
                    className="text-xs font-bold uppercase tracking-wider text-stone-600"
                  >
                    Your Spoken or Typed Answer
                  </label>
                  <button
                    type="button"
                    onClick={toggleVoiceRecording}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      isRecording
                        ? "bg-rose-600 text-white animate-pulse"
                        : "border border-[#E7E3DA] bg-[#FAF8F4] text-stone-800 hover:bg-stone-100"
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
                  className="w-full rounded-xl border border-[#E7E3DA] bg-[#FAF8F4] p-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#146C3B] focus:bg-white focus:outline-none"
                />

                {evalError && (
                  <p className="text-xs text-rose-600 font-medium">{evalError}</p>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={evalLoading || !answerText.trim()}
                    onClick={submitInterviewAnswer}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#146C3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F552E] disabled:opacity-50 cursor-pointer"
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
                <div className="rounded-2xl border border-[#E7E3DA] bg-white p-5 space-y-4">
                  <div className="flex items-center justify-between gap-4 border-b border-[#F0EDE6] pb-3.5">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block">
                        Recruiter Evaluation
                      </span>
                      <h4 className="text-base font-bold text-stone-900">
                        {evalResult.verdict}
                      </h4>
                    </div>
                    <div className="rounded-xl bg-[#EBF5EE] border border-[#C6E6D0] px-3.5 py-2 text-center">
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
                            className="h-full rounded-full bg-[#146C3B] transition-all duration-500"
                            style={{ width: `${val}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Strengths vs Critiques */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-[#F2F9F4] p-3 space-y-1.5">
                      <p className="font-bold text-[#146C3B]">What landed well</p>
                      {evalResult.strengths.map((s, i) => (
                        <p key={i} className="flex items-start gap-1.5 text-stone-800">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#146C3B] shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </p>
                      ))}
                    </div>
                    <div className="rounded-xl bg-[#FFFBF2] p-3 space-y-1.5">
                      <p className="font-bold text-amber-900">Panel critiques</p>
                      {evalResult.critiques.map((c, i) => (
                        <p key={i} className="text-stone-700">
                          • {c}
                        </p>
                      ))}
                    </div>
                  </div>

                  {/* A+ Upgraded Spoken Version */}
                  <div className="rounded-xl border border-[#C6E6D0] bg-[#FAF8F4] p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#146C3B]">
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
        <div className="border-t border-[#E7E3DA] px-6 py-3.5 bg-white flex items-center justify-between gap-3">
          <span className="text-[11px] text-stone-500">
            {data ? `Powered by ${data.provider}` : "HSG InternPilot Studio"}
          </span>
          <a
            href={internship.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0955a3]"
          >
            Apply on LinkedIn
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
