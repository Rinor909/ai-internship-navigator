"use client";

import { CvProfile } from "@/lib/types";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  Sparkles,
  Wrench,
} from "lucide-react";

interface CvReadinessCardProps {
  profile: CvProfile;
  provider: string;
  sourcesUsed: string[];
  agentSteps: string[];
}

export function CvReadinessCard({
  profile,
  provider,
  sourcesUsed,
  agentSteps,
}: CvReadinessCardProps) {
  const score = profile.readinessScore;
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const scoreColor =
    score >= 80
      ? "text-[#146C3B] stroke-[#16803C]"
      : score >= 65
        ? "text-[#B45309] stroke-[#D97706]"
        : "text-rose-700 stroke-rose-600";

  return (
    <section className="rounded-2xl border border-[#E7E3DA] bg-white p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-6">
      {/* Top row */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-5">
          {/* Circular Gauge */}
          <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 88 88">
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="7"
                className="text-[#F0EDE6]"
              />
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className={`${scoreColor} transition-all duration-700`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={`text-2xl font-bold tracking-tight ${scoreColor.split(" ")[0]}`}
              >
                {score}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                CV Score
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF5EE] border border-[#C6E6D0] px-2.5 py-0.5 text-xs font-semibold text-[#146C3B]">
                <Compass className="h-3.5 w-3.5" />
                {profile.detectedTrack}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F2EB] border border-[#E7E3DA] px-2.5 py-0.5 text-[11px] font-medium text-stone-600">
                <Sparkles className="h-3 w-3 text-[#146C3B]" />
                {provider}
              </span>
            </div>
            <h2 className="font-serif text-xl font-semibold text-stone-900 leading-snug">
              {profile.headline}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {sourcesUsed.map((src) => (
                <span
                  key={src}
                  className="rounded-md border border-[#E7E3DA] bg-[#FAF8F4] px-2 py-0.5 text-[11px] text-stone-600"
                >
                  {src}
                </span>
              ))}
            </div>
          </div>
        </div>

        <a
          href={profile.linkedinSearchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0A66C2] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0955a3]"
        >
          Open LinkedIn Search
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Agent Trace */}
      {agentSteps.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-[#FAF8F4] border border-[#E7E3DA] px-4 py-2.5 text-xs text-stone-600">
          {agentSteps.map((step, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#146C3B] shrink-0" />
              <span>{step}</span>
            </div>
          ))}
        </div>
      )}

      {/* Strengths vs Priority CV Fixes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-xl border border-[#C6E6D0] bg-[#F2F9F4] p-4 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#146C3B] flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-[#146C3B]" />
            Strong Signals for HSG Recruiters
          </h3>
          <ul className="space-y-2">
            {profile.strengths.map((s, idx) => (
              <li
                key={idx}
                className="text-sm text-stone-800 flex items-start gap-2"
              >
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#146C3B] shrink-0" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-amber-200/90 bg-[#FFFBF2] p-4 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
            <Wrench className="h-4 w-4 text-amber-700" />
            Priority Fixes Before Sending Applications
          </h3>
          <ul className="space-y-3">
            {profile.improvements.map((imp, idx) => (
              <li key={idx} className="text-sm space-y-0.5">
                <div className="flex items-start gap-1.5 font-medium text-stone-900">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 mt-0.5 shrink-0" />
                  <span>{imp.issue}</span>
                </div>
                <p className="pl-5 text-xs text-stone-600 flex items-start gap-1">
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#146C3B] shrink-0 mt-0.5" />
                  <span>{imp.fix}</span>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
