"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  InterviewEvalResponse,
  RankedInternship,
  TailorResponse,
} from "@/lib/types";
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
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
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function parseBasicCvHeader(cvText: string) {
  const lines = cvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const name = lines[0] && lines[0].length < 55 ? lines[0] : "HSG Student Candidate";
  const contact =
    lines[1] && (lines[1].includes("@") || lines[1].includes("|") || lines[1].includes("Switzerland"))
      ? lines[1]
      : "University of St. Gallen (HSG) · St. Gallen / Zurich, Switzerland";

  const eduIdx = lines.findIndex((l) => /^education/i.test(l));
  const expIdx = lines.findIndex((l) => /^(experience|work experience|professional)/i.test(l));
  const skillIdx = lines.findIndex((l) => /^(skills|technical|languages)/i.test(l));

  const educationLines =
    eduIdx !== -1
      ? lines.slice(eduIdx + 1, expIdx > eduIdx ? expIdx : eduIdx + 5).slice(0, 4)
      : [
          "University of St. Gallen (HSG) — B.A. Business Administration",
          "Relevant Coursework: Finance, Strategy, Analytics, Quantitative Methods",
        ];

  const skillLines =
    skillIdx !== -1 ? lines.slice(skillIdx + 1, skillIdx + 4) : [];

  return { name, contact, educationLines, skillLines };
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
  const [highlightUpgrades, setHighlightUpgrades] = useState(true);

  // Interview practice state
  const [showHint, setShowHint] = useState(false);
  const [answerText, setAnswerText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [speechUnsupported, setSpeechUnsupported] = useState(false);
  const [evalLoading, setEvalLoading] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evalResult, setEvalResult] = useState<InterviewEvalResponse | null>(
    null
  );
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const parsedCv = useMemo(() => parseBasicCvHeader(cvText), [cvText]);

  // Reset per-internship interactive state when switching cards
  useEffect(() => {
    setActiveTab("upgrades");
    setShowHint(false);
    setAnswerText("");
    setEvalResult(null);
    setEvalError(null);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    setIsListening(false);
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

  function toggleVoiceMic() {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setSpeechUnsupported(true);
      return;
    }

    setSpeechUnsupported(false);
    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-US";
    rec.onresult = (event) => {
      let appended = "";
      for (let i = 0; i < event.results.length; i++) {
        appended += event.results[i][0].transcript + " ";
      }
      setAnswerText((prev) =>
        `${prev ? prev.trim() + " " : ""}${appended.trim()}`.trim()
      );
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
  }

  async function evaluateInterviewAnswer() {
    if (!data || !internship || !answerText.trim()) return;
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }

    setEvalLoading(true);
    setEvalError(null);
    try {
      const res = await fetch("/api/interview-eval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: data.interviewQuestion.question,
          answer: answerText,
          cvText,
          internship,
        }),
      });
      const json = (await res.json()) as InterviewEvalResponse & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "Failed to evaluate your answer.");
      }
      setEvalResult(json);
    } catch (err) {
      setEvalError(
        err instanceof Error ? err.message : "Could not evaluate answer."
      );
    } finally {
      setEvalLoading(false);
    }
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
        `### Upgrade ${i + 1}`,
        `- **Before:** ${b.before}`,
        `- **After:** ${b.after}`,
        `- **Why:** ${b.reason}`,
        "",
      ]),
      "## ATS Keywords to Include",
      data.keywordsToAdd.join(", "),
      "",
      "## LinkedIn Cold Outreach DM",
      data.coldOutreachMessage,
      "",
      "## Short Motivation Note",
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

  function printPdf() {
    setActiveTab("preview");
    setTimeout(() => window.print(), 120);
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-[#FAF8F4] shadow-2xl border-l border-[#E7E3DA]">
        {/* Header */}
        <div className="border-b border-[#E7E3DA] bg-white px-6 pt-4 pb-3 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-0.5 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#146C3B]">
                <Sparkles className="h-3.5 w-3.5" />
                HSG Tailor &amp; Prep Studio · {internship.company}
              </div>
              <h2 className="font-serif text-xl font-semibold text-stone-900 truncate">
                {internship.title}
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              {data && (
                <button
                  type="button"
                  onClick={downloadBrief}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E7E3DA] bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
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

          {/* 3 Clean Studio Tabs */}
          {data && !loading && (
            <div className="flex items-center gap-1 rounded-xl bg-[#F5F2EB] p-1 border border-[#E7E3DA]">
              <button
                type="button"
                onClick={() => setActiveTab("upgrades")}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  activeTab === "upgrades"
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#146C3B]" />
                CV Upgrades &amp; DM
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("preview")}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  activeTab === "preview"
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <FileText className="h-3.5 w-3.5 text-[#146C3B]" />
                CV Preview (PDF)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("interview")}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  activeTab === "interview"
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <Mic className="h-3.5 w-3.5 text-[#146C3B]" />
                Practice Interview
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading && (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-[#EBF5EE] flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#146C3B]" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-stone-900">
                  Tailoring your CV for {internship.company}...
                </p>
                <p className="text-xs text-stone-500">
                  Rewriting impact bullets, mapping ATS keywords &amp; preparing your
                  mock interview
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
              <div className="rounded-2xl border border-[#C6E6D0] bg-[#F2F9F4] p-4 space-y-2">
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

              {/* Before -> After Bullet Rewrites */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Before → After CV Bullet Upgrades
                </h3>
                {data.bulletRewrites.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[#E7E3DA] bg-white p-4 space-y-2.5"
                  >
                    <div className="rounded-xl bg-rose-50/70 border border-rose-100 p-2.5 text-xs text-rose-900">
                      <span className="font-bold uppercase tracking-wider text-[10px] text-rose-600 block mb-0.5">
                        Before
                      </span>
                      <span className="line-through opacity-80">
                        {item.before}
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#F2F9F4] border border-[#C6E6D0] p-3 text-xs text-stone-900 space-y-1.5">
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
                      <strong className="text-stone-700">Why recruiters prefer it:</strong>{" "}
                      {item.reason}
                    </p>
                  </div>
                ))}
              </div>

              {/* LinkedIn Cold Outreach DM */}
              <div className="rounded-2xl border border-[#0A66C2]/25 bg-white p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#0A66C2] flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5" />
                    LinkedIn Recruiter / HSG Alumni DM (
                    {data.coldOutreachMessage.length} chars)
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

              {/* Short Cover Note */}
              <div className="rounded-2xl border border-[#E7E3DA] bg-white p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
                    Short Motivation Note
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

          {/* TAB 2: LIVE FORMATTED TAILORED CV PREVIEW (PRINT/PDF) */}
          {data && !loading && activeTab === "preview" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7E3DA] bg-white px-4 py-2.5">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={highlightUpgrades}
                    onChange={(e) => setHighlightUpgrades(e.target.checked)}
                    className="rounded accent-[#146C3B]"
                  />
                  <Eye className="h-3.5 w-3.5 text-[#146C3B]" />
                  Highlight AI-upgraded lines
                </label>

                <button
                  type="button"
                  onClick={printPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save as PDF
                </button>
              </div>

              {/* Printable Swiss 1-Page CV Sheet */}
              <div
                id="printable-cv-sheet"
                className="rounded-xl border border-[#D8D3C8] bg-white p-7 shadow-sm space-y-5 text-stone-900"
              >
                <div className="border-b border-stone-900 pb-3 text-center space-y-1">
                  <h1 className="font-serif text-2xl font-bold tracking-tight uppercase">
                    {parsedCv.name}
                  </h1>
                  <p className="text-xs text-stone-600">{parsedCv.contact}</p>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-[#146C3B] pt-0.5">
                    Tailored Application · {internship.title} @ {internship.company}
                  </p>
                </div>

                {/* Profile Summary */}
                <div className="space-y-1.5">
                  <h2 className="text-[11px] font-bold uppercase tracking-widest text-stone-500 border-b border-stone-200 pb-1">
                    Profile Summary
                  </h2>
                  <p
                    className={`text-xs leading-relaxed rounded px-2 py-1.5 ${
                      highlightUpgrades
                        ? "bg-[#EBF5EE] border-l-2 border-[#146C3B]"
                        : ""
                    }`}
                  >
                    {data.tailoredSummary}
                  </p>
                </div>

                {/* Education */}
                <div className="space-y-1.5">
                  <h2 className="text-[11px] font-bold uppercase tracking-widest text-stone-500 border-b border-stone-200 pb-1">
                    Education
                  </h2>
                  <div className="space-y-1 text-xs text-stone-800">
                    {parsedCv.educationLines.map((line, i) => (
                      <p key={i} className={i === 0 ? "font-semibold" : ""}>
                        {line}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Tailored Experience Highlights */}
                <div className="space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-widest text-stone-500 border-b border-stone-200 pb-1">
                    Tailored Experience &amp; Impact Highlights
                  </h2>
                  <ul className="space-y-2">
                    {data.bulletRewrites.map((b, i) => (
                      <li
                        key={i}
                        className={`text-xs leading-relaxed rounded px-2 py-1.5 flex items-start gap-2 ${
                          highlightUpgrades
                            ? "bg-[#EBF5EE] border-l-2 border-[#146C3B]"
                            : ""
                        }`}
                      >
                        <span className="font-bold text-[#146C3B]">•</span>
                        <span>{b.after}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Core Skills & Role Keywords */}
                <div className="space-y-1.5">
                  <h2 className="text-[11px] font-bold uppercase tracking-widest text-stone-500 border-b border-stone-200 pb-1">
                    Skills &amp; Role-Aligned Keywords
                  </h2>
                  <p
                    className={`text-xs leading-relaxed rounded px-2 py-1.5 ${
                      highlightUpgrades
                        ? "bg-[#EBF5EE] border-l-2 border-[#146C3B]"
                        : ""
                    }`}
                  >
                    <span className="font-semibold">Core Focus: </span>
                    {data.keywordsToAdd.join(" · ")}
                  </p>
                  {parsedCv.skillLines.map((line, i) => (
                    <p key={i} className="text-xs text-stone-700 px-2">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: INTERACTIVE VOICE + STAR PRACTICE INTERVIEW */}
          {data && !loading && activeTab === "interview" && (
            <div className="space-y-5">
              {/* Question Card */}
              <div className="rounded-2xl border border-[#E7E3DA] bg-white p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#146C3B]">
                    <Target className="h-3.5 w-3.5" />
                    {internship.company} Mock Question
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowHint((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline cursor-pointer"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    {showHint ? "Hide Strategy Hint" : "Show Strategy Hint"}
                  </button>
                </div>

                <p className="font-serif text-lg font-semibold text-stone-900 leading-snug">
                  “{data.interviewQuestion.question}”
                </p>

                {showHint && (
                  <div className="rounded-xl bg-[#FFFBF2] border border-amber-200 p-3 text-xs text-amber-950 leading-relaxed">
                    <strong>Coach Hint:</strong> {data.interviewQuestion.howToAnswer}
                  </div>
                )}
              </div>

              {/* Answer Input + Mic */}
              <div className="rounded-2xl border border-[#E7E3DA] bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="mock-answer"
                    className="text-xs font-bold uppercase tracking-wider text-stone-600"
                  >
                    Your Spoken or Typed Answer
                  </label>

                  <button
                    type="button"
                    onClick={toggleVoiceMic}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                      isListening
                        ? "bg-rose-600 text-white animate-pulse"
                        : "border border-[#E7E3DA] bg-[#FAF8F4] text-stone-800 hover:bg-stone-100"
                    }`}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="h-3.5 w-3.5" /> Stop Mic
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-[#146C3B]" /> Speak Answer
                      </>
                    )}
                  </button>
                </div>

                {speechUnsupported && (
                  <p className="text-[11px] text-amber-700">
                    Voice dictation requires Chrome/Edge/Safari Speech Recognition —
                    type your answer below instead.
                  </p>
                )}

                <textarea
                  id="mock-answer"
                  rows={5}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Speak with the mic or type a 30–60 second STAR answer (Situation, Task, Action, Quantified Result)..."
                  className="w-full rounded-xl border border-[#E7E3DA] bg-[#FAF8F4] p-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#146C3B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#146C3B]/15"
                />

                {evalError && (
                  <p className="text-xs text-rose-700 font-medium">{evalError}</p>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={evalLoading || !answerText.trim()}
                    onClick={evaluateInterviewAnswer}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#146C3B] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#0F552E] disabled:opacity-50 cursor-pointer"
                  >
                    {evalLoading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Grading STAR Structure...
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

              {/* Evaluation Result */}
              {evalResult && (
                <div className="rounded-2xl border border-[#E7E3DA] bg-white p-5 space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                        AI Interview Panel Score
                      </span>
                      <h4 className="font-serif text-lg font-semibold text-stone-900">
                        {evalResult.verdict}
                      </h4>
                    </div>
                    <div className="rounded-2xl bg-[#EBF5EE] border border-[#C6E6D0] px-4 py-2 text-center">
                      <div className="text-2xl font-extrabold text-[#146C3B] leading-none">
                        {evalResult.overallScore}
                      </div>
                      <div className="text-[10px] font-semibold uppercase text-[#146C3B]/80">
                        / 100
                      </div>
                    </div>
                  </div>

                  {/* 4 STAR Bars */}
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      {
                        label: "Situation & Context",
                        val: evalResult.starBreakdown.situationTask,
                      },
                      {
                        label: "Personal Ownership",
                        val: evalResult.starBreakdown.actionOwnership,
                      },
                      {
                        label: "Quantified Result",
                        val: evalResult.starBreakdown.quantifiedResult,
                      },
                      {
                        label: `${internship.company} Role Fit`,
                        val: evalResult.starBreakdown.roleFit,
                      },
                    ].map((bar) => (
                      <div key={bar.label} className="space-y-1">
                        <div className="flex justify-between text-[11px] font-semibold text-stone-700">
                          <span>{bar.label}</span>
                          <span>{bar.val}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#F0EDE6] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#146C3B] transition-all duration-500"
                            style={{ width: `${bar.val}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Strengths & Critiques */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-[#F2F9F4] border border-[#C6E6D0] p-3 space-y-1.5">
                      <p className="font-bold text-[#146C3B] uppercase text-[10px] tracking-wider">
                        What Landed Well
                      </p>
                      <ul className="space-y-1 text-stone-800">
                        {evalResult.strengths.map((s, i) => (
                          <li key={i}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl bg-[#FFFBF2] border border-amber-200 p-3 space-y-1.5">
                      <p className="font-bold text-amber-900 uppercase text-[10px] tracking-wider">
                        Interviewer Pushback
                      </p>
                      <ul className="space-y-1 text-stone-800">
                        {evalResult.critiques.map((c, i) => (
                          <li key={i}>• {c}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* A+ Upgraded Spoken Answer */}
                  <div className="rounded-xl bg-[#FAF8F4] border border-[#E7E3DA] p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#146C3B]">
                        A+ Upgraded Spoken Version
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyText("upgraded-answer", evalResult.upgradedAnswer)
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#146C3B] hover:underline cursor-pointer"
                      >
                        {copiedId === "upgraded-answer" ? (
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
