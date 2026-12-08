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
      <div className="rounded-2xl border border-dashed border-[#D6D0C4] bg-white/70 p-12 text-center space-y-3">
        <div className="mx-auto h-11 w-11 rounded-2xl bg-[#F5F2EB] flex items-center justify-center text-stone-500">
          <Bookmark className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-stone-900">
            Your HSG Application Tracker is empty
          </h3>
          <p className="text-xs text-stone-500 max-w-md mx-auto">
            Click the bookmark icon on any matched internship to track it from
            Shortlisted → Applied → Interview. Saved right in your browser.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {COLUMNS.map((col) => {
        const colItems = items.filter((i) => i.stage === col.id);
        return (
          <div
            key={col.id}
            className="rounded-2xl border border-[#E7E3DA] bg-[#F5F2EB]/70 p-3.5 space-y-3 min-h-[260px]"
          >
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                  {col.label}
                </h3>
              </div>
              <span className="rounded-full bg-white border border-[#E7E3DA] px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                {colItems.length}
              </span>
            </div>

            {colItems.length === 0 ? (
              <p className="text-xs text-stone-400 px-1 py-6 text-center">
                {col.emptyText}
              </p>
            ) : (
              <div className="space-y-2.5">
                {colItems.map(({ internship, stage }) => (
                  <div
                    key={internship.id}
                    className="rounded-xl border border-[#E7E3DA] bg-white p-3.5 space-y-2.5 shadow-[0_1px_2px_rgba(28,25,23,0.03)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#146C3B]">
                          {internship.company}
                        </p>
                        <h4 className="text-sm font-bold text-stone-900 leading-snug">
                          {internship.title}
                        </h4>
                        <p className="text-[11px] text-stone-500 mt-0.5">
                          {internship.location} · {internship.matchScore}% match
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(internship.id)}
                        title="Remove from tracker"
                        className="rounded-lg p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onTailor(internship)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#EBF5EE] px-2.5 py-1 text-[11px] font-semibold text-[#146C3B] hover:bg-[#D9EFE0] cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        Tailor / Prep
                      </button>
                      <a
                        href={internship.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E7E3DA] bg-[#FAF8F4] px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-100"
                      >
                        LinkedIn
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    {/* Quick Stage Switcher */}
                    <div className="flex items-center gap-1 pt-2 border-t border-[#F0EDE6]">
                      {(["saved", "applied", "interview"] as TrackerStage[]).map(
                        (target) => (
                          <button
                            key={target}
                            type="button"
                            onClick={() => onMoveStage(internship.id, target)}
                            className={`flex-1 rounded-md px-1.5 py-1 text-[10px] font-semibold capitalize transition cursor-pointer ${
                              stage === target
                                ? "bg-stone-900 text-white"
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
                          className="rounded-md p-1 bg-[#EBF5EE] text-[#146C3B] hover:bg-[#D9EFE0] cursor-pointer"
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
