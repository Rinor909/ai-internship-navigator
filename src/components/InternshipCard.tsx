"use client";

import { RankedInternship } from "@/lib/types";
import {
  ArrowUpRight,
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
  rank?: number;
  isSaved: boolean;
  onToggleSave: (internship: RankedInternship) => void;
  onTailor: (internship: RankedInternship) => void;
}

function getInitials(company: string): string {
  const words = company
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "IN";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function InternshipCard({
  internship,
  rank,
  isSaved,
  onToggleSave,
  onTailor,
}: InternshipCardProps) {
  const matchBadgeStyle =
    internship.matchScore >= 85
      ? "bg-[#EBF5EE] text-[#146C3B] ring-1 ring-[#146C3B]/20"
      : internship.matchScore >= 72
        ? "bg-[#FDF6EA] text-[#9A5B13] ring-1 ring-[#D97706]/25"
        : "bg-stone-100 text-stone-700 ring-1 ring-stone-300/60";

  const isLive = internship.source.includes("Live");
  const hasDirectPosting =
    Boolean(internship.applyUrl) && internship.applyUrl !== internship.linkedinUrl;

  return (
    <div
      style={{ animationDelay: `${(rank ?? 0) * 55}ms` }}
      className="animate-enter rounded-[1.5rem] bg-[#EFECE4]/75 p-1.5 ring-1 ring-stone-900/[0.06] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:bg-[#E7EFE9]/90 hover:ring-[#146C3B]/25"
    >
      <article className="group/card flex h-full flex-col justify-between rounded-[calc(1.5rem-0.375rem)] bg-white p-5 shadow-[0_2px_10px_rgba(28,25,23,0.03),inset_0_1px_0_rgba(255,255,255,0.9)]">
        <div className="space-y-3.5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              {/* Company Monogram Crest */}
              <div className="relative h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br from-[#F4F1EA] to-[#EAE5DA] ring-1 ring-stone-900/[0.07] flex items-center justify-center font-serif text-xs font-bold tracking-wider text-stone-800">
                {getInitials(internship.company)}
                {typeof rank === "number" && (
                  <span className="absolute -top-1.5 -left-1.5 rounded-full bg-stone-900 px-1.5 py-0.2 text-[9px] font-mono font-bold text-white shadow-2xs">
                    #{rank + 1}
                  </span>
                )}
              </div>

              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#146C3B]">
                    {internship.company}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      isLive
                        ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20"
                        : "bg-[#F5F2EB] text-stone-600 ring-1 ring-stone-900/10"
                    }`}
                  >
                    {isLive && (
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    )}
                    {internship.source}
                  </span>
                </div>
                <h3 className="text-[15px] font-bold text-stone-950 leading-snug group-hover/card:text-[#146C3B] transition-colors duration-300">
                  {internship.title}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onToggleSave(internship)}
                title={isSaved ? "Saved in Tracker" : "Save to Tracker"}
                className={`rounded-xl p-2 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-95 cursor-pointer ${
                  isSaved
                    ? "bg-[#EBF5EE] text-[#146C3B] ring-1 ring-[#146C3B]/35"
                    : "bg-[#FAF8F4] text-stone-500 ring-1 ring-stone-900/[0.07] hover:text-stone-900 hover:bg-stone-100"
                }`}
              >
                {isSaved ? (
                  <BookmarkCheck className="h-4 w-4" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )}
              </button>

              <div
                className={`rounded-xl px-2.5 py-1.5 text-center ${matchBadgeStyle}`}
              >
                <div className="text-sm font-extrabold leading-none tracking-tight">
                  {internship.matchScore}%
                </div>
                <div className="text-[9px] font-bold uppercase tracking-wider mt-0.5 opacity-80">
                  Match
                </div>
              </div>
            </div>
          </div>

          {/* Meta Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-600">
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF8F4] px-2 py-1 ring-1 ring-stone-900/[0.05]">
              <MapPin className="h-3 w-3 text-stone-400" />
              {internship.location}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF8F4] px-2 py-1 ring-1 ring-stone-900/[0.05]">
              <Briefcase className="h-3 w-3 text-stone-400" />
              {internship.workMode}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF8F4] px-2 py-1 font-semibold text-stone-800 ring-1 ring-stone-900/[0.05]">
              <Wallet className="h-3 w-3 text-[#146C3B]" />
              {internship.salaryEstimate}
            </span>
          </div>

          {/* Description */}
          <p className="text-xs text-stone-600 leading-relaxed line-clamp-2">
            {internship.description}
          </p>

          {/* Why You Fit */}
          <div className="space-y-1.5 pt-0.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400">
              Why your CV fits
            </p>
            <ul className="space-y-1.5">
              {internship.whyYouFit.map((reason, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-xs text-stone-800 leading-snug"
                >
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#EBF5EE] text-[#146C3B]">
                    <Check className="h-2.5 w-2.5 stroke-[2.5]" />
                  </span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Skill Gaps */}
          {internship.skillGaps.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mr-0.5">
                Bridge:
              </span>
              {internship.skillGaps.map((gap) => (
                <span
                  key={gap}
                  className="rounded-md bg-[#FFFBF2] ring-1 ring-amber-400/35 px-2 py-0.5 text-[11px] font-medium text-amber-900"
                >
                  {gap}
                </span>
              ))}
            </div>
          )}

          {/* Application Tip */}
          <div className="rounded-xl bg-gradient-to-r from-[#FAF8F4] to-[#F4F1EA]/70 ring-1 ring-stone-900/[0.06] p-2.5 flex items-start gap-2 text-xs text-stone-700">
            <Lightbulb className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span className="leading-snug">{internship.applicationTip}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 pt-3.5 border-t border-stone-100 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onTailor(internship)}
            className="group/btn flex-1 inline-flex items-center justify-between gap-2 rounded-full bg-[#146C3B] pl-4 pr-1.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-[#0F552E] active:scale-[0.98] cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Tailor CV &amp; Practice
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-[1px]">
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </button>

          {hasDirectPosting && (
            <a
              href={internship.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1 rounded-full bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition-all duration-300 hover:bg-stone-800 active:scale-[0.98]"
            >
              View Posting
              <ExternalLink className="h-3 w-3" />
            </a>
          )}

          <a
            href={internship.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1 rounded-full ring-1 ring-[#0A66C2]/30 bg-[#0A66C2]/[0.06] px-3 py-2 text-xs font-semibold text-[#0A66C2] transition-all duration-300 hover:bg-[#0A66C2] hover:text-white active:scale-[0.98]"
          >
            LinkedIn
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </article>
    </div>
  );
}
