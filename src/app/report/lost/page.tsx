"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { ITEM_CATEGORIES, type ItemCategory, type MatchResult, type UnifiedItem } from "@/types";
import { CAMPUS_LOCATIONS, COMMON_COLORS, cn } from "@/lib/utils";
import { useApp } from "@/components/providers/app-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ImageDropzone } from "@/components/items/image-dropzone";
import { MatchCard } from "@/components/items/match-card";
import { ClaimModal } from "@/components/items/claim-modal";

const STEPS = [
  { id: 1, title: "Item Information" },
  { id: 2, title: "Location & Date" },
  { id: 3, title: "Image Upload & Submit" },
];

export default function ReportLostPage() {
  const { user, toast, refreshNotifications } = useApp();
  const [step, setStep] = React.useState(1);

  const [itemName, setItemName] = React.useState("");
  const [category, setCategory] = React.useState<ItemCategory>("Electronics");
  const [description, setDescription] = React.useState("");
  const [color, setColor] = React.useState("");

  const [lastSeenLocation, setLastSeenLocation] = React.useState("");
  const [dateLost, setDateLost] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [additionalDetails, setAdditionalDetails] = React.useState("");

  const [imageUrl, setImageUrl] = React.useState("");
  const [error, setError] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const [submittedItem, setSubmittedItem] = React.useState<UnifiedItem | null>(null);
  const [matches, setMatches] = React.useState<MatchResult[]>([]);
  const [engineUsed, setEngineUsed] = React.useState("");
  const [claimTarget, setClaimTarget] = React.useState<MatchResult | null>(null);

  const validateStep = (targetStep: number): boolean => {
    setError("");
    if (targetStep === 1) {
      if (itemName.trim().length < 2) {
        setError("Please enter the item name (at least 2 characters).");
        return false;
      }
      if (description.trim().length < 5) {
        setError("Please add a short description (at least 5 characters) to help AI matching.");
        return false;
      }
      if (color.trim().length < 2) {
        setError("Please enter or choose the primary color of the item.");
        return false;
      }
    }
    if (targetStep === 2) {
      if (lastSeenLocation.trim().length < 2) {
        setError("Please enter the last seen campus location.");
        return false;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateLost)) {
        setError("Please select the date when you lost the item.");
        return false;
      }
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(3, s + 1));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(1) || !validateStep(2)) return;
    if (!user) {
      setError("Please sign in to submit your lost item report.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          report_type: "lost",
          item_name: itemName,
          category,
          description,
          color,
          last_seen_location: lastSeenLocation,
          date_lost: dateLost,
          image_url: imageUrl,
          additional_details: additionalDetails,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        item?: UnifiedItem;
        matches?: MatchResult[];
        engineUsed?: string;
      };
      if (!res.ok || !data.item) {
        setError(data.error || "Unable to submit report.");
        return;
      }

      setSubmittedItem(data.item);
      setMatches(data.matches ?? []);
      setEngineUsed(data.engineUsed || "Rule-Based Attribute Matching");
      await refreshNotifications();
      toast({
        title: "Your report has been submitted successfully!",
        description:
          (data.matches?.length ?? 0) > 0
            ? `Mirevanta found ${data.matches?.length} potential match(es) right away.`
            : "We'll notify you as soon as a matching found item is reported.",
        variant: "success",
      });
    } catch {
      setError("Network error while submitting your report.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="bg-pastel-mesh px-4 py-16">
        <Card className="mx-auto max-w-xl p-8 text-center">
          <Badge tone="peach">Report Lost Item</Badge>
          <h1 className="mt-3 font-display text-2xl font-bold text-[#1E293B]">
            Sign in to Submit a Lost Report
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Creating an account lets Mirevanta AI alert you immediately when a matching
            item is found and keeps your claim verification private.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/login">
              <Button variant="primary">Sign In</Button>
            </Link>
            <Link href="/signup">
              <Button variant="secondary">Create Account</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (submittedItem) {
    return (
      <div className="bg-pastel-mesh min-h-[calc(100vh-10rem)] px-4 py-12">
        <div className="mx-auto max-w-4xl space-y-6">
          <Card className="p-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#15803D]">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <Badge tone="mint">Report Submitted</Badge>
                  <h1 className="mt-2 font-display text-2xl font-bold text-[#1E293B]">
                    Your report has been submitted successfully!
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Tracking <strong>{submittedItem.item_name}</strong> ({submittedItem.category})
                    last seen near {submittedItem.location}.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/items/lost/${submittedItem.id}`}>
                  <Button variant="secondary" size="sm">
                    View Item Page
                  </Button>
                </Link>
                <Link href="/dashboard">
                  <Button variant="primary" size="sm">
                    Go to Dashboard
                  </Button>
                </Link>
              </div>
            </div>
          </Card>

          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#8B5CF6]" />
                <h2 className="font-display text-xl font-bold text-[#1E293B]">
                  Smart Match Results ({matches.length})
                </h2>
              </div>
              <Badge tone="lavender">{engineUsed}</Badge>
            </div>

            {matches.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-sm font-medium text-[#1E293B]">
                  No matching items found yet. We&apos;ll help you keep looking.
                </p>
                <p className="mt-1.5 text-xs text-slate-500">
                  Whenever someone submits a found item that matches your description,
                  Mirevanta AI will automatically notify you.
                </p>
                <div className="mt-5 flex justify-center gap-3">
                  <Link href="/explore?type=found">
                    <Button variant="secondary" size="sm">
                      Browse Found Items
                    </Button>
                  </Link>
                </div>
              </Card>
            ) : (
              <div className="space-y-4">
                {matches.map((match) => (
                  <MatchCard
                    key={match.candidate.id}
                    match={match}
                    onSubmitClaim={(m) => setClaimTarget(m)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {claimTarget && (
          <ClaimModal
            open={Boolean(claimTarget)}
            onClose={() => setClaimTarget(null)}
            itemType={claimTarget.candidate.type}
            itemId={claimTarget.candidate.id}
            itemName={claimTarget.candidate.item_name}
          />
        )}
      </div>
    );
  }

  return (
    <div className="bg-pastel-mesh min-h-[calc(100vh-10rem)] px-4 py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 text-center">
          <Badge tone="peach">Lost Item Report</Badge>
          <h1 className="mt-3 font-display text-3xl font-bold text-[#1E293B]">
            Report a Lost Item
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Complete these three quick steps so Mirevanta AI can scan found reports for matches.
          </p>
        </div>

        {/* 3-Step Progress Indicator */}
        <div className="mb-8 grid grid-cols-3 gap-3">
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step || validateStep(step)) {
                    setStep(s.id);
                  }
                }}
                className={cn(
                  "flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-left transition-all",
                  active
                    ? "border-[#8B5CF6] bg-white shadow-soft"
                    : done
                    ? "border-[#BBF7D0] bg-[#DCFCE7]/60"
                    : "border-slate-200/80 bg-white/70 opacity-75"
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    active
                      ? "bg-[#8B5CF6] text-white"
                      : done
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  {done ? "✓" : s.id}
                </span>
                <span className="truncate text-xs font-semibold text-[#1E293B] sm:text-sm">
                  {s.title}
                </span>
              </button>
            );
          })}
        </div>

        <Card className="p-6 sm:p-8">
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {step === 1 && (
              <div className="space-y-5 animate-fade-up">
                <div>
                  <label htmlFor="item_name" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                    Item Name *
                  </label>
                  <input
                    id="item_name"
                    type="text"
                    required
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g., Space Gray MacBook Air 13-inch, Hydro Flask Bottle"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="category" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                      Category *
                    </label>
                    <select
                      id="category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as ItemCategory)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
                    >
                      {ITEM_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="color" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                      Primary Color *
                    </label>
                    <input
                      id="color"
                      type="text"
                      list="common-colors"
                      required
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      placeholder="e.g., Black, Pastel Blue, Silver"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
                    />
                    <datalist id="common-colors">
                      {COMMON_COLORS.map((col) => (
                        <option key={col} value={col} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div>
                  <label htmlFor="description" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                    Description *
                  </label>
                  <textarea
                    id="description"
                    rows={4}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe brand, size, protective case, stickers, or visible details..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button variant="primary" onClick={nextStep}>
                    Continue to Location &amp; Date
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5 animate-fade-up">
                <div>
                  <label htmlFor="last_seen" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                    Last Seen Location *
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B5CF6]" />
                    <input
                      id="last_seen"
                      type="text"
                      list="campus-locations"
                      required
                      value={lastSeenLocation}
                      onChange={(e) => setLastSeenLocation(e.target.value)}
                      placeholder="e.g., Main Library - 2nd Floor Study Hall"
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
                    />
                    <datalist id="campus-locations">
                      {CAMPUS_LOCATIONS.map((loc) => (
                        <option key={loc} value={loc} />
                      ))}
                    </datalist>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {CAMPUS_LOCATIONS.slice(0, 4).map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => setLastSeenLocation(loc)}
                        className="rounded-full border border-slate-200 bg-[#FAFAFC] px-2.5 py-1 text-[11px] text-slate-600 hover:border-[#8B5CF6] hover:bg-[#EDE9FE]/50 hover:text-[#6D28D9]"
                      >
                        {loc}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="date_lost" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                    Date Lost *
                  </label>
                  <input
                    id="date_lost"
                    type="date"
                    required
                    value={dateLost}
                    onChange={(e) => setDateLost(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="additional_details" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                    Additional Details (Optional)
                  </label>
                  <textarea
                    id="additional_details"
                    rows={3}
                    value={additionalDetails}
                    onChange={(e) => setAdditionalDetails(e.target.value)}
                    placeholder="Time window, nearby landmarks, or special context..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Button variant="ghost" onClick={() => setStep(1)}>
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button variant="primary" onClick={nextStep}>
                    Continue to Image Upload
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6 animate-fade-up">
                <div>
                  <label className="mb-2 block text-xs font-semibold text-[#1E293B]">
                    Upload Item Photo (Optional)
                  </label>
                  <ImageDropzone
                    value={imageUrl}
                    onChange={setImageUrl}
                    onError={(msg) => setError(msg)}
                  />
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-[#FAFAFC] p-4 text-xs">
                  <p className="font-semibold text-[#1E293B]">Review Summary</p>
                  <dl className="mt-2.5 grid gap-2 sm:grid-cols-2">
                    <div>
                      <dt className="text-slate-500">Item</dt>
                      <dd className="font-medium text-[#1E293B]">{itemName}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Category &amp; Color</dt>
                      <dd className="font-medium text-[#1E293B]">
                        {category} · {color}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Last Seen</dt>
                      <dd className="font-medium text-[#1E293B]">{lastSeenLocation}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Date Lost</dt>
                      <dd className="font-medium text-[#1E293B]">{dateLost}</dd>
                    </div>
                  </dl>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Button variant="ghost" onClick={() => setStep(2)} disabled={submitting}>
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button type="submit" variant="primary" isLoading={submitting}>
                    <UploadCloud className="h-4 w-4" />
                    Submit &amp; Run Smart Matching
                  </Button>
                </div>
              </div>
            )}
          </form>
        </Card>
      </div>
    </div>
  );
}
