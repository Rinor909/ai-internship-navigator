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
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const scoreColor =
    score >= 80
      ? "text-[#146C3B] stroke-[#16803C]"
      : score >= 65
        ? "text-[#B45309] stroke-[#D97706]"
        : "text-rose-700 stroke-rose-600";

  return (
    <div className="animate-enter rounded-[1.75rem] bg-[#EFECE4]/80 p-1.5 ring-1 ring-stone-900/[0.06]">
      <section className="rounded-[calc(1.75rem-0.375rem)] bg-white p-6 sm:p-7 shadow-[0_2px_12px_rgba(28,25,23,0.04)] space-y-6">
        {/* Top row */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5">
            {/* Circular Gauge */}
            <div className="relative h-24 w-24 shrink-0 flex items-center justify-center rounded-2xl bg-[#FAF8F4] ring-1 ring-stone-900/[0.05]">
              <svg className="h-22 w-22 -rotate-90" viewBox="0 0 92 92">
                <circle
                  cx="46"
                  cy="46"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6.5"
                  className="text-[#EAE5DA]"
                />
                <circle
                  cx="46"
                  cy="46"
                  r={radius}
                  fill="none"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  className={`${scoreColor} transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  className={`text-2xl font-extrabold tracking-tight leading-none ${scoreColor.split(" ")[0]}`}
                >
                  {score}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-stone-400 mt-1">
                  Readiness
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF5EE] ring-1 ring-[#146C3B]/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#146C3B]">
                  <Compass className="h-3 w-3" />
                  {profile.detectedTrack}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F2EB] ring-1 ring-stone-900/[0.07] px-2.5 py-0.5 text-[11px] font-medium text-stone-600">
                  <Sparkles className="h-3 w-3 text-[#146C3B]" />
                  {provider}
                </span>
              </div>
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-stone-950 leading-snug">
                {profile.headline}
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {sourcesUsed.map((src) => (
                  <span
                    key={src}
                    className="rounded-md ring-1 ring-stone-900/[0.06] bg-[#FAF8F4] px-2 py-0.5 text-[11px] font-medium text-stone-600"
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
            className="group inline-flex shrink-0 items-center justify-between gap-2.5 rounded-full bg-[#0A66C2] pl-4 pr-1.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all duration-300 hover:bg-[#0955a3] active:scale-[0.98]"
          >
            <span>Open LinkedIn Search</span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:translate-x-0.5">
              <ExternalLink className="h-3 w-3" />
            </span>
          </a>
        </div>

        {/* Agent Trace */}
        {agentSteps.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-[#FAF8F4] ring-1 ring-stone-900/[0.06] px-4 py-2.5 text-xs text-stone-600">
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
          <div className="rounded-2xl ring-1 ring-[#146C3B]/20 bg-[#F2F9F4]/80 p-5 space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#146C3B] flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#146C3B]" />
              Strong Signals for HSG Recruiters
            </h3>
            <ul className="space-y-2.5">
              {profile.strengths.map((s, idx) => (
                <li
                  key={idx}
                  className="text-sm text-stone-800 flex items-start gap-2.5 leading-snug"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#146C3B] shrink-0" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl ring-1 ring-amber-500/25 bg-[#FFFBF2] p-5 space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-900 flex items-center gap-1.5">
              <Wrench className="h-4 w-4 text-amber-700" />
              Priority Fixes Before Sending Applications
            </h3>
            <ul className="space-y-3.5">
              {profile.improvements.map((imp, idx) => (
                <li key={idx} className="text-sm space-y-1">
                  <div className="flex items-start gap-2 font-semibold text-stone-900 leading-snug">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600 mt-0.5 shrink-0" />
                    <span>{imp.issue}</span>
                  </div>
                  <p className="pl-5 text-xs text-stone-600 flex items-start gap-1.5 leading-relaxed">
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#146C3B] shrink-0 mt-0.5" />
                    <span>{imp.fix}</span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
