"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Lock, MapPin, Sparkles, UploadCloud } from "lucide-react";
import { ITEM_CATEGORIES, type ItemCategory, type MatchResult, type UnifiedItem } from "@/types";
import { CAMPUS_LOCATIONS, COMMON_COLORS } from "@/lib/utils";
import { useApp } from "@/components/providers/app-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ImageDropzone } from "@/components/items/image-dropzone";
import { MatchCard } from "@/components/items/match-card";

export default function ReportFoundPage() {
  const { user, toast, refreshNotifications } = useApp();
  const [itemName, setItemName] = React.useState("");
  const [category, setCategory] = React.useState<ItemCategory>("Electronics");
  const [description, setDescription] = React.useState("");
  const [color, setColor] = React.useState("");
  const [foundLocation, setFoundLocation] = React.useState("");
  const [dateFound, setDateFound] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [imageUrl, setImageUrl] = React.useState("");
  const [additionalInformation, setAdditionalInformation] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");

  const [submittedItem, setSubmittedItem] = React.useState<UnifiedItem | null>(null);
  const [matches, setMatches] = React.useState<MatchResult[]>([]);
  const [engineUsed, setEngineUsed] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!user) {
      setError("Please sign in to report a found item.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          report_type: "found",
          item_name: itemName,
          category,
          description,
          color,
          found_location: foundLocation,
          date_found: dateFound,
          image_url: imageUrl,
          additional_information: additionalInformation,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        item?: UnifiedItem;
        matches?: MatchResult[];
        engineUsed?: string;
      };
      if (!res.ok || !data.item) {
        setError(data.error || "Unable to submit found item report.");
        return;
      }

      setSubmittedItem(data.item);
      setMatches(data.matches ?? []);
      setEngineUsed(data.engineUsed || "Rule-Based Attribute Matching");
      await refreshNotifications();
      toast({
        title: "Found item report published!",
        description: "Matching lost-item owners have been notified automatically.",
        variant: "success",
      });
    } catch {
      setError("Network error while submitting report.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="bg-pastel-mesh px-4 py-16">
        <Card className="mx-auto max-w-xl p-8 text-center">
          <Badge tone="mint">Report Found Item</Badge>
          <h1 className="mt-3 font-display text-2xl font-bold text-[#1E293B]">
            Sign in to Report a Found Item
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your email and private details stay protected—owners verify their identity
            through secure claim questions before any handoff.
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
                  <Badge tone="mint">Found Item Listed</Badge>
                  <h1 className="mt-2 font-display text-2xl font-bold text-[#1E293B]">
                    Thank you for helping the campus!
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    <strong>{submittedItem.item_name}</strong> is now live in Explore Items
                    with your contact details kept private.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/items/found/${submittedItem.id}`}>
                  <Button variant="secondary" size="sm">
                    View Listing
                  </Button>
                </Link>
                <Link href="/explore">
                  <Button variant="primary" size="sm">
                    Explore Items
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
                  Possible Lost Item Matches ({matches.length})
                </h2>
              </div>
              <Badge tone="lavender">{engineUsed}</Badge>
            </div>
            {matches.length === 0 ? (
              <Card className="p-8 text-center text-sm text-slate-600">
                No matching lost reports yet. If the owner posts a matching report later,
                Mirevanta AI will connect you automatically.
              </Card>
            ) : (
              <div className="space-y-4">
                {matches.map((m) => (
                  <MatchCard key={m.candidate.id} match={m} canClaim={false} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-pastel-mesh min-h-[calc(100vh-10rem)] px-4 py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 text-center">
          <Badge tone="mint">Found Item Report</Badge>
          <h1 className="mt-3 font-display text-3xl font-bold text-[#1E293B]">
            Report a Found Item
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Log where you found the item so Mirevanta AI can reconnect it with its owner.
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#BAE6FD] bg-[#E0F2FE]/60 p-4 text-xs text-[#0369A1]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Privacy protection: your personal email is never shown publicly. Claimants
              must answer verification questions before you approve a handoff.
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="found_item_name" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                Item Name *
              </label>
              <input
                id="found_item_name"
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g., Silver Keychain with Campus Tag, Apple AirPods Case"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="found_category" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                  Category *
                </label>
                <select
                  id="found_category"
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
                <label htmlFor="found_color" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                  Color *
                </label>
                <input
                  id="found_color"
                  type="text"
                  list="found-colors"
                  required
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="e.g., White, Navy Blue"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
                />
                <datalist id="found-colors">
                  {COMMON_COLORS.map((col) => (
                    <option key={col} value={col} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label htmlFor="found_description" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                Description *
              </label>
              <textarea
                id="found_description"
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe visible traits while holding back one private detail (like inner notes or wallpaper) for verification..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="found_location" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                  Found Location *
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B5CF6]" />
                  <input
                    id="found_location"
                    type="text"
                    list="found-campus-locations"
                    required
                    value={foundLocation}
                    onChange={(e) => setFoundLocation(e.target.value)}
                    placeholder="e.g., Student Union Cafeteria"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
                  />
                  <datalist id="found-campus-locations">
                    {CAMPUS_LOCATIONS.map((loc) => (
                      <option key={loc} value={loc} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label htmlFor="date_found" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                  Date Found *
                </label>
                <input
                  id="date_found"
                  type="date"
                  required
                  value={dateFound}
                  onChange={(e) => setDateFound(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-[#1E293B]">
                Image Upload (Optional)
              </label>
              <ImageDropzone
                value={imageUrl}
                onChange={setImageUrl}
                onError={(msg) => setError(msg)}
              />
            </div>

            <div>
              <label htmlFor="additional_information" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                Additional Information (Optional)
              </label>
              <textarea
                id="additional_information"
                rows={3}
                value={additionalInformation}
                onChange={(e) => setAdditionalInformation(e.target.value)}
                placeholder="e.g., Dropped off at Campus Security Desk, or holding safely for pickup"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" size="lg" isLoading={submitting}>
                <UploadCloud className="h-4 w-4" />
                Submit Found Item Report
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
