"use client";

import { RankedInternship, TrackedInternship, TrackerStage } from "@/lib/types";
import {
  ArrowRight,
  Bookmark,
  ExternalLink,
  Sparkles,
  Trash2,
} from "lucide-react";

interface SavedTrackerBoardProps {
  items: TrackedInternship[];
  onMoveStage: (id: string, stage: TrackerStage) => void;
  onRemove: (id: string) => void;
  onTailor: (internship: RankedInternship) => void;
}

const COLUMNS: {
  id: TrackerStage;
  label: string;
  dot: string;
  emptyText: string;
}[] = [
  {
    id: "saved",
    label: "Shortlisted",
    dot: "bg-amber-500",
    emptyText: "Bookmark roles from Matches to build your shortlist.",
  },
  {
    id: "applied",
    label: "Applied",
    dot: "bg-[#0A66C2]",
    emptyText: "Move roles here once you submit your tailored CV.",
  },
  {
    id: "interview",
    label: "Interview Prep",
    dot: "bg-[#146C3B]",
    emptyText: "Track active interviews and launch voice practice.",
  },
];

export function SavedTrackerBoard({
  items,
  onMoveStage,
  onRemove,
  onTailor,
}: SavedTrackerBoardProps) {
  if (items.length === 0) {
    return (
      <div className="animate-enter rounded-[1.75rem] bg-[#EFECE4]/75 p-1.5 ring-1 ring-stone-900/[0.06]">
        <div className="rounded-[calc(1.75rem-0.375rem)] bg-white p-12 text-center space-y-3 shadow-[0_2px_10px_rgba(28,25,23,0.03)]">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#F4F1EA] ring-1 ring-stone-900/[0.06] flex items-center justify-center text-[#146C3B]">
            <Bookmark className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif text-xl font-semibold text-stone-900">
              Your HSG Application Pipeline is empty
            </h3>
            <p className="text-xs text-stone-500 max-w-md mx-auto leading-relaxed">
              Click the bookmark icon on any matched internship to track it from
              Shortlisted → Applied → Interview Prep. Persisted locally in your browser.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-enter grid grid-cols-1 lg:grid-cols-3 gap-4">
      {COLUMNS.map((col) => {
        const colItems = items.filter((i) => i.stage === col.id);
        return (
          <div
            key={col.id}
            className="rounded-[1.5rem] bg-[#EFECE4]/75 p-3 space-y-3 min-h-[280px] ring-1 ring-stone-900/[0.06]"
          >
            <div className="flex items-center justify-between px-2 pt-1">
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-700">
                  {col.label}
                </h3>
              </div>
              <span className="rounded-full bg-white ring-1 ring-stone-900/[0.06] px-2 py-0.5 text-[11px] font-bold text-stone-700">
                {colItems.length}
              </span>
            </div>

            {colItems.length === 0 ? (
              <p className="text-xs text-stone-400 px-3 py-10 text-center leading-relaxed">
                {col.emptyText}
              </p>
            ) : (
              <div className="space-y-2.5">
                {colItems.map(({ internship, stage }) => (
                  <div
                    key={internship.id}
                    className="rounded-2xl bg-white p-4 space-y-3 ring-1 ring-stone-900/[0.05] shadow-[0_2px_8px_rgba(28,25,23,0.03)] transition-all duration-300 hover:-translate-y-0.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#146C3B]">
                          {internship.company}
                        </p>
                        <h4 className="text-sm font-bold text-stone-900 leading-snug mt-0.5">
                          {internship.title}
                        </h4>
                        <p className="text-[11px] text-stone-500 mt-1">
                          {internship.location} ·{" "}
                          <span className="font-semibold text-stone-700">
                            {internship.matchScore}% match
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(internship.id)}
                        title="Remove from tracker"
                        className="rounded-lg p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onTailor(internship)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#EBF5EE] ring-1 ring-[#146C3B]/20 px-3 py-1 text-[11px] font-semibold text-[#146C3B] hover:bg-[#D9EFE0] transition cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        Tailor / Prep
                      </button>
                      {internship.applyUrl &&
                        internship.applyUrl !== internship.linkedinUrl && (
                          <a
                            href={internship.applyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-stone-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-stone-800 transition"
                          >
                            Posting
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      <a
                        href={internship.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full ring-1 ring-stone-900/[0.08] bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-100 transition"
                      >
                        LinkedIn
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </div>

                    {/* Quick Stage Switcher */}
                    <div className="flex items-center gap-1 pt-2 border-t border-stone-100">
                      {(["saved", "applied", "interview"] as TrackerStage[]).map(
                        (target) => (
                          <button
                            key={target}
                            type="button"
                            onClick={() => onMoveStage(internship.id, target)}
                            className={`flex-1 rounded-lg px-1.5 py-1 text-[10px] font-semibold capitalize transition cursor-pointer ${
                              stage === target
                                ? "bg-stone-900 text-white shadow-2xs"
                                : "bg-[#FAF8F4] text-stone-500 hover:bg-stone-200/70"
                            }`}
                          >
                            {target === "saved" ? "Shortlist" : target}
                          </button>
                        )
                      )}
                      {stage !== "interview" && (
                        <button
                          type="button"
                          onClick={() =>
                            onMoveStage(
                              internship.id,
                              stage === "saved" ? "applied" : "interview"
                            )
                          }
                          title="Advance stage"
                          className="rounded-lg p-1 bg-[#EBF5EE] text-[#146C3B] hover:bg-[#D9EFE0] cursor-pointer"
                        >
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
