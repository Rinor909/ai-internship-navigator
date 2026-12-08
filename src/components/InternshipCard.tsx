"use client";

import { RankedInternship } from "@/lib/types";
import {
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
  onTailor: (internship: RankedInternship) => void;
}

export function InternshipCard({ internship, onTailor }: InternshipCardProps) {
  const matchBadgeStyle =
    internship.matchScore >= 85
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : internship.matchScore >= 72
        ? "bg-indigo-50 text-indigo-700 border-indigo-200"
        : "bg-amber-50 text-amber-700 border-amber-200";

  const sourcePillStyle = internship.source.includes("Live")
    ? "bg-sky-50 text-sky-700 border-sky-200"
    : "bg-zinc-100 text-zinc-600 border-zinc-200";

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs transition hover:border-indigo-300 hover:shadow-md">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                {internship.company}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${sourcePillStyle}`}
              >
                {internship.source}
              </span>
            </div>
            <h3 className="text-base font-bold text-zinc-950 leading-snug group-hover:text-indigo-700 transition-colors">
              {internship.title}
            </h3>
          </div>

          <div
            className={`shrink-0 rounded-xl border px-2.5 py-1.5 text-center ${matchBadgeStyle}`}
          >
            <div className="text-base font-extrabold leading-none">
              {internship.matchScore}%
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wide mt-0.5">
              Match
            </div>
          </div>
        </div>

        {/* Meta strip */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-600">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-zinc-400" />
            {internship.location}
          </span>
          <span className="inline-flex items-center gap-1">
            <Briefcase className="h-3.5 w-3.5 text-zinc-400" />
            {internship.workMode}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-zinc-800">
            <Wallet className="h-3.5 w-3.5 text-zinc-400" />
            {internship.salaryEstimate}
          </span>
        </div>

        {/* Description */}
        <p className="text-xs text-zinc-600 leading-relaxed line-clamp-2">
          {internship.description}
        </p>

        {/* Why You Fit */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            Why you fit
          </p>
          <ul className="space-y-1">
            {internship.whyYouFit.map((reason, idx) => (
              <li
                key={idx}
                className="flex items-start gap-1.5 text-xs text-zinc-800"
              >
                <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Skill Gaps */}
        {internship.skillGaps.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-zinc-500 mr-0.5">
              Gaps to bridge:
            </span>
            {internship.skillGaps.map((gap) => (
              <span
                key={gap}
                className="rounded-md bg-amber-50 border border-amber-200/80 px-2 py-0.5 text-[11px] font-medium text-amber-800"
              >
                {gap}
              </span>
            ))}
          </div>
        )}

        {/* Application Tip */}
        <div className="rounded-xl bg-indigo-50/60 border border-indigo-100 p-3 flex items-start gap-2 text-xs text-indigo-950">
          <Lightbulb className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
          <span>{internship.applicationTip}</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-5 pt-4 border-t border-zinc-100 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onTailor(internship)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Tailor My CV
        </button>

        <a
          href={internship.linkedinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0A66C2]/30 bg-[#0A66C2]/5 px-3.5 py-2.5 text-xs font-semibold text-[#0A66C2] transition hover:bg-[#0A66C2] hover:text-white"
        >
          LinkedIn
          <ExternalLink className="h-3.5 w-3.5" />
        </a>

        {internship.applyUrl && internship.applyUrl !== internship.linkedinUrl && (
          <a
            href={internship.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
          >
            Careers
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </article>
  );
}
