"use client";

import Link from "next/link";
import { Calendar, CheckCircle2, MapPin, PackageSearch, ShieldCheck, Sparkles } from "lucide-react";
import type { MatchResult } from "@/types";
import { Card } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export function MatchCard({
  match,
  onSubmitClaim,
  canClaim = true,
}: {
  match: MatchResult;
  onSubmitClaim?: (match: MatchResult) => void;
  canClaim?: boolean;
}) {
  const { candidate, score, method, reasons } = match;
  const scoreTone = score >= 70 ? "mint" : score >= 45 ? "lavender" : "blue";

  return (
    <Card interactive className="flex flex-col overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        {/* Image */}
        <div className="relative h-44 w-full shrink-0 overflow-hidden bg-gradient-to-br from-[#EDE9FE]/70 to-[#E0F2FE]/70 sm:h-auto sm:w-44">
          {candidate.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={candidate.image_url}
              alt={candidate.item_name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full min-h-[150px] flex-col items-center justify-center gap-2 text-slate-500">
              <PackageSearch className="h-7 w-7 text-[#8B5CF6]" />
              <span className="text-xs font-medium">{candidate.category}</span>
            </div>
          )}
          <div className="absolute left-3 top-3">
            <StatusBadge status={candidate.type} />
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={scoreTone} className="font-semibold">
                  <Sparkles className="h-3 w-3" />
                  {score}% Match
                </Badge>
                <Badge tone="neutral" className="text-[11px]">
                  {method}
                </Badge>
              </div>
              <Badge tone="blue">{candidate.category}</Badge>
            </div>

            <h3 className="mt-2.5 font-display text-lg font-bold text-[#1E293B]">
              {candidate.item_name}
            </h3>

            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#8B5CF6]" />
                {candidate.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#8B5CF6]" />
                {formatDate(candidate.date)}
              </span>
            </div>

            {/* Matching Reasons */}
            <div className="mt-3 rounded-xl border border-slate-100 bg-[#FAFAFC] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Why it matched
              </p>
              <ul className="mt-1.5 space-y-1">
                {reasons.slice(0, 4).map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 text-xs text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <Link href={`/items/${candidate.type}/${candidate.id}`}>
              <Button variant="secondary" size="sm">
                View Details
              </Button>
            </Link>
            {canClaim && onSubmitClaim ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => onSubmitClaim(match)}
              >
                <ShieldCheck className="h-4 w-4" />
                Submit Claim
              </Button>
            ) : (
              <Link href={`/items/${candidate.type}/${candidate.id}?claim=1`}>
                <Button variant="primary" size="sm">
                  <ShieldCheck className="h-4 w-4" />
                  Submit Claim
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
