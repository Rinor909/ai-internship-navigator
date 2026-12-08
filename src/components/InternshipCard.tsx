"use client";

import { RankedInternship } from "@/lib/types";
import {
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Check,
  ExternalLink,
  Lightbulb,
  MapPin,
  Sparkles,
  Wallet,
} from "lucide-react";

interface InternshipCardProps {
  internship: RankedInternship;
  isSaved: boolean;
  onToggleSave: (internship: RankedInternship) => void;
  onTailor: (internship: RankedInternship) => void;
}

export function InternshipCard({
  internship,
  isSaved,
  onToggleSave,
  onTailor,
}: InternshipCardProps) {
  const matchBadgeStyle =
    internship.matchScore >= 85
      ? "bg-[#EBF5EE] text-[#146C3B] border-[#C6E6D0]"
      : internship.matchScore >= 72
        ? "bg-[#FDF6EA] text-[#9A5B13] border-[#F0D9B5]"
        : "bg-stone-100 text-stone-700 border-stone-200";

  const sourcePillStyle = internship.source.includes("Live")
    ? "bg-sky-50 text-sky-800 border-sky-200/80"
    : "bg-[#F5F2EB] text-stone-600 border-[#E7E3DA]";

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-[#E7E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.03)] transition hover:border-[#146C3B]/45 hover:shadow-[0_6px_20px_rgba(28,25,23,0.06)]">
      <div className="space-y-3.5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#146C3B]">
                {internship.company}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${sourcePillStyle}`}
              >
                {internship.source}
              </span>
            </div>
            <h3 className="text-base font-bold text-stone-900 leading-snug group-hover:text-[#146C3B] transition-colors">
              {internship.title}
            </h3>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(internship)}
              title={isSaved ? "Saved in Tracker" : "Save to Tracker"}
              className={`rounded-xl border p-2 transition cursor-pointer ${
                isSaved
                  ? "border-[#146C3B] bg-[#EBF5EE] text-[#146C3B]"
                  : "border-[#E7E3DA] bg-[#FAF8F4] text-stone-500 hover:text-stone-900 hover:border-stone-300"
              }`}
            >
              {isSaved ? (
                <BookmarkCheck className="h-4 w-4" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
            </button>

            <div
              className={`rounded-xl border px-2.5 py-1 text-center ${matchBadgeStyle}`}
            >
              <div className="text-sm font-extrabold leading-none">
                {internship.matchScore}%
              </div>
              <div className="text-[9px] font-semibold uppercase tracking-wide mt-0.5">
                Match
              </div>
            </div>
          </div>
        </div>

        {/* Meta strip */}
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-stone-600">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-stone-400" />
            {internship.location}
          </span>
          <span className="inline-flex items-center gap-1">
            <Briefcase className="h-3.5 w-3.5 text-stone-400" />
            {internship.workMode}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-stone-800">
            <Wallet className="h-3.5 w-3.5 text-stone-400" />
            {internship.salaryEstimate}
          </span>
        </div>

        {/* Description */}
        <p className="text-xs text-stone-600 leading-relaxed line-clamp-2">
          {internship.description}
        </p>

        {/* Why You Fit */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
            Why you fit
          </p>
          <ul className="space-y-1">
            {internship.whyYouFit.map((reason, idx) => (
              <li
                key={idx}
                className="flex items-start gap-1.5 text-xs text-stone-800"
              >
                <Check className="h-3.5 w-3.5 text-[#146C3B] shrink-0 mt-0.5" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Skill Gaps */}
        {internship.skillGaps.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-stone-500 mr-0.5">
              Gaps:
            </span>
            {internship.skillGaps.map((gap) => (
              <span
                key={gap}
                className="rounded-md bg-[#FFFBF2] border border-amber-200/80 px-2 py-0.5 text-[11px] font-medium text-amber-900"
              >
                {gap}
              </span>
            ))}
          </div>
        )}

        {/* Application Tip */}
        <div className="rounded-xl bg-[#FAF8F4] border border-[#E7E3DA] p-2.5 flex items-start gap-2 text-xs text-stone-700">
          <Lightbulb className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
          <span>{internship.applicationTip}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-4 pt-3.5 border-t border-[#F0EDE6] flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onTailor(internship)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#146C3B] px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0F552E] cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Tailor CV &amp; Practice
        </button>

        <a
          href={internship.linkedinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0A66C2]/30 bg-[#0A66C2]/5 px-3 py-2.5 text-xs font-semibold text-[#0A66C2] transition hover:bg-[#0A66C2] hover:text-white"
        >
          LinkedIn
          <ExternalLink className="h-3.5 w-3.5" />
        </a>

        {internship.applyUrl && internship.applyUrl !== internship.linkedinUrl && (
          <a
            href={internship.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E7E3DA] bg-[#FAF8F4] px-3 py-2.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
          >
            View Real Posting
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </article>
  );
}
