"use client";

import { useEffect, useState } from "react";
import { RankedInternship, TailorResponse } from "@/lib/types";
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MessageSquare,
  Sparkles,
  Target,
  X,
} from "lucide-react";

interface TailorDrawerProps {
  internship: RankedInternship | null;
  loading: boolean;
  error: string | null;
  data: TailorResponse | null;
  onClose: () => void;
}

export function TailorDrawer({
  internship,
  loading,
  error,
  data,
  onClose,
}: TailorDrawerProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
      `# Application Pack: ${internship.title} @ ${internship.company}`,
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
      "## ATS Keywords to Include",
      data.keywordsToAdd.join(", "),
      "",
      "## LinkedIn Cold Outreach DM",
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
    a.download = `tailored-cv-${internship.company
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-zinc-950/40 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl border-l border-zinc-200">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-6 py-4 bg-zinc-50/80">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
              <Sparkles className="h-3.5 w-3.5" />
              AI CV Tailor Studio · {internship.company}
            </div>
            <h2 className="text-lg font-bold text-zinc-950 truncate">
              {internship.title}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {data && (
              <button
                type="button"
                onClick={downloadBrief}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Export .md
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close tailor studio"
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading && (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-indigo-50 flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-zinc-900">
                  Rewriting your CV bullets for {internship.company}...
                </p>
                <p className="text-xs text-zinc-500">
                  Matching ATS keywords, quantifying impact, and drafting recruiter outreach
                </p>
              </div>
            </div>
          )}

          {error && !loading && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {data && !loading && (
            <>
              {/* Tailored CV Summary */}
              <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900">
                    Tailored CV Profile Summary
                  </h3>
                  <button
                    type="button"
                    onClick={() => copyText("summary", data.tailoredSummary)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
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
                <p className="text-sm text-zinc-800 leading-relaxed">
                  {data.tailoredSummary}
                </p>
              </div>

              {/* ATS Keywords */}
              {data.keywordsToAdd.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    ATS Keywords to Mirror in Your CV
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {data.keywordsToAdd.map((kw) => (
                      <span
                        key={kw}
                        className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-semibold text-zinc-800"
                      >
                        + {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Before -> After Bullet Rewrites */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Before → After CV Bullet Upgrades
                </h3>
                <div className="space-y-3">
                  {data.bulletRewrites.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-zinc-200 bg-white p-4 space-y-3"
                    >
                      <div className="rounded-lg bg-rose-50/70 border border-rose-100 p-2.5 text-xs text-rose-900">
                        <span className="font-bold uppercase tracking-wider text-[10px] text-rose-600 block mb-0.5">
                          Before
                        </span>
                        <span className="line-through opacity-80">{item.before}</span>
                      </div>

                      <div className="rounded-lg bg-emerald-50/70 border border-emerald-200/70 p-3 text-xs text-emerald-950 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold uppercase tracking-wider text-[10px] text-emerald-700 inline-flex items-center gap-1">
                            <ArrowRight className="h-3 w-3" /> Upgraded Bullet
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText(`bullet-${idx}`, item.after)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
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

                      <p className="text-[11px] text-zinc-500">
                        <strong className="text-zinc-700">Why it works:</strong>{" "}
                        {item.reason}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* LinkedIn Cold Outreach DM */}
              <div className="rounded-xl border border-[#0A66C2]/25 bg-[#0A66C2]/[0.03] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#0A66C2] flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5" />
                    LinkedIn Recruiter / Alumni DM ({data.coldOutreachMessage.length} chars)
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
                <p className="text-sm text-zinc-800 leading-relaxed whitespace-pre-line">
                  {data.coldOutreachMessage}
                </p>
              </div>

              {/* Short Cover Note */}
              <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-600">
                    Short Motivation / Cover Note
                  </h3>
                  <button
                    type="button"
                    onClick={() => copyText("cover", data.coverNote)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 hover:text-zinc-950 cursor-pointer"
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
                <p className="text-sm text-zinc-700 leading-relaxed">
                  {data.coverNote}
                </p>
              </div>

              {/* Likely Interview Question */}
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-4 space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                  <Target className="h-3.5 w-3.5 text-amber-600" />
                  #1 Tough Interview Question to Prep
                </h3>
                <p className="text-sm font-semibold text-zinc-900">
                  “{data.interviewQuestion.question}”
                </p>
                <p className="text-xs text-zinc-700 leading-relaxed">
                  {data.interviewQuestion.howToAnswer}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-zinc-200 px-6 py-3.5 bg-zinc-50 flex items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-500">
            {data ? `Generated with ${data.provider}` : "Ready to apply"}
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
