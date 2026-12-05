"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Lock,
  MapPin,
  MessageSquareHeart,
  PackageSearch,
  Palette,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
} from "lucide-react";
import type { MatchResult, UnifiedItem } from "@/types";
import { useApp } from "@/components/providers/app-provider";
import { Card } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { MatchCard } from "@/components/items/match-card";
import { ClaimModal } from "@/components/items/claim-modal";
import { formatDate } from "@/lib/utils";

export function ItemDetailClient({
  initialItem,
  initialMatches,
  engineUsed,
  autoOpenClaim = false,
}: {
  initialItem: UnifiedItem;
  initialMatches: MatchResult[];
  engineUsed: string;
  autoOpenClaim?: boolean;
}) {
  const router = useRouter();
  const { user, toast } = useApp();
  const [item, setItem] = React.useState(initialItem);
  const [matches] = React.useState(initialMatches);
  const [showMatches, setShowMatches] = React.useState(true);
  const [claimOpen, setClaimOpen] = React.useState(autoOpenClaim);
  const [claimTarget, setClaimTarget] = React.useState<{
    type: UnifiedItem["type"];
    id: string;
    name: string;
  }>({
    type: initialItem.type,
    id: initialItem.id,
    name: initialItem.item_name,
  });

  const [contactOpen, setContactOpen] = React.useState(false);
  const [contactMsg, setContactMsg] = React.useState("");
  const [sendingMsg, setSendingMsg] = React.useState(false);
  const [updatingStatus, setUpdatingStatus] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  const isOwnerOrAdmin = Boolean(
    user && (user.id === item.user_id || user.role === "admin")
  );
  const canClaimThisItem =
    item.status !== "recovered" &&
    item.status !== "closed" &&
    (!user || user.id !== item.user_id);

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to send a protected inquiry.",
        variant: "info",
      });
      router.push("/login");
      return;
    }

    setSendingMsg(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_type: item.type,
          item_id: item.id,
          message: contactMsg,
        }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        toast({ title: "Could not send message", description: data.error, variant: "error" });
        return;
      }
      toast({
        title: "Safe message delivered!",
        description: data.message,
        variant: "success",
      });
      setContactMsg("");
      setContactOpen(false);
    } finally {
      setSendingMsg(false);
    }
  };

  const handleMarkRecovered = async () => {
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/items/${item.type}/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "recovered" }),
      });
      if (res.ok) {
        setItem((prev) => ({ ...prev, status: "recovered" }));
        toast({
          title: "Marked as recovered!",
          description: "Glad this belonging made it back safely.",
          variant: "success",
        });
      }
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/items/${item.type}/${item.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast({ title: "Report removed", variant: "info" });
        router.push("/explore");
        router.refresh();
      }
    } finally {
      setUpdatingStatus(false);
      setDeleteOpen(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/explore"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#7C3AED]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore Items
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Image Column */}
        <div className="lg:col-span-5">
          <Card className="overflow-hidden p-3">
            <div className="relative flex h-80 w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#EDE9FE]/70 via-[#E0F2FE]/60 to-[#DCFCE7]/50 sm:h-96">
              {item.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.image_url}
                  alt={item.item_name}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-3 text-slate-500">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm">
                    <PackageSearch className="h-8 w-8 text-[#8B5CF6]" />
                  </div>
                  <span className="text-sm font-medium">No photo uploaded</span>
                </div>
              )}
              <div className="absolute left-4 top-4 flex gap-2">
                <StatusBadge status={item.type} />
                <StatusBadge status={item.status} />
              </div>
            </div>
          </Card>

          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs text-slate-600 shadow-soft">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
            <span>
              <strong>Privacy Protected:</strong> Reporter email and verification answers
              are hidden. Use <strong>Submit Claim</strong> or{" "}
              <strong>Safe Contact</strong> to connect securely.
            </span>
          </div>
        </div>

        {/* Details Column */}
        <div className="lg:col-span-7">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="lavender">{item.category}</Badge>
              <Badge tone="blue">{item.color}</Badge>
              <StatusBadge status={item.status} />
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold text-[#1E293B]">
              {item.item_name}
            </h1>

            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
              {item.description}
            </p>

            {item.extra_notes && (
              <div className="mt-4 rounded-2xl border border-slate-100 bg-[#FAFAFC] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Additional Notes
                </p>
                <p className="mt-1 text-sm text-slate-700">{item.extra_notes}</p>
              </div>
            )}

            <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    {item.type === "lost" ? "Last Seen Location" : "Found Location"}
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#1E293B]">
                    {item.location}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    {item.type === "lost" ? "Date Lost" : "Date Found"}
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#1E293B]">
                    {formatDate(item.date)}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Palette className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
                <div>
                  <dt className="text-xs font-medium text-slate-500">Color</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#1E293B]">
                    {item.color}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
                <div>
                  <dt className="text-xs font-medium text-slate-500">Reported By</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#1E293B]">
                    {item.reporter_name || "Campus Member"}
                    {item.reporter_affiliation ? ` (${item.reporter_affiliation})` : ""}
                  </dd>
                </div>
              </div>
            </dl>

            {/* Primary Action Buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-6">
              <Button
                variant="secondary"
                onClick={() => setShowMatches((v) => !v)}
              >
                <Sparkles className="h-4 w-4" />
                {showMatches ? "Hide Matches" : "View Matches"} ({matches.length})
              </Button>

              {canClaimThisItem && (
                <Button
                  variant="primary"
                  onClick={() => {
                    if (!user) {
                      toast({
                        title: "Sign in to submit a claim",
                        description: "Please sign in so we can track your verification status.",
                        variant: "info",
                      });
                      router.push("/login");
                      return;
                    }
                    setClaimTarget({
                      type: item.type,
                      id: item.id,
                      name: item.item_name,
                    });
                    setClaimOpen(true);
                  }}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Submit Claim
                </Button>
              )}

              {(!user || user.id !== item.user_id) && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (!user) {
                      toast({
                        title: "Sign in required",
                        description: "Sign in to send a safe inquiry without sharing personal contact info.",
                        variant: "info",
                      });
                      router.push("/login");
                      return;
                    }
                    setContactOpen(true);
                  }}
                >
                  <MessageSquareHeart className="h-4 w-4" />
                  Safe Contact Option
                </Button>
              )}

              {isOwnerOrAdmin && (
                <>
                  {item.status !== "recovered" && (
                    <Button
                      variant="secondary"
                      onClick={handleMarkRecovered}
                      isLoading={updatingStatus}
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Mark Recovered
                    </Button>
                  )}
                  <Button
                    variant="danger"
                    onClick={() => setDeleteOpen(true)}
                    disabled={updatingStatus}
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Report
                  </Button>
                </>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Potential AI Matches */}
      {showMatches && (
        <section className="mt-12">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-[#8B5CF6]" />
              <h2 className="font-display text-2xl font-bold text-[#1E293B]">
                Potential Matches ({matches.length})
              </h2>
            </div>
            <Badge tone="lavender">{engineUsed}</Badge>
          </div>

          {matches.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-sm font-medium text-[#1E293B]">
                No matching items found yet. We&apos;ll help you keep looking.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Mirevanta AI automatically scans new {item.type === "lost" ? "found" : "lost"}{" "}
                reports as they arrive.
              </p>
            </Card>
          ) : (
            <div className="space-y-4">
              {matches.map((match) => (
                <MatchCard
                  key={match.candidate.id}
                  match={match}
                  canClaim={!user || user.id !== match.candidate.user_id}
                  onSubmitClaim={(m) => {
                    if (!user) {
                      router.push("/login");
                      return;
                    }
                    setClaimTarget({
                      type: m.candidate.type,
                      id: m.candidate.id,
                      name: m.candidate.item_name,
                    });
                    setClaimOpen(true);
                  }}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Claim Modal */}
      <ClaimModal
        open={claimOpen}
        onClose={() => setClaimOpen(false)}
        itemType={claimTarget.type}
        itemId={claimTarget.id}
        itemName={claimTarget.name}
      />

      {/* Safe Contact Modal */}
      <Modal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title="Safe Contact Relay"
        description={`Send a protected message regarding "${item.item_name}". Your email stays private.`}
      >
        <form onSubmit={handleSendInquiry} className="space-y-4">
          <textarea
            required
            rows={4}
            value={contactMsg}
            onChange={(e) => setContactMsg(e.target.value)}
            placeholder="Share a helpful detail or ask about campus desk drop-off without revealing personal phone numbers..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setContactOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={sendingMsg}>
              Send Safe Message
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Remove this report?"
        description="This action permanently deletes the item report from the database."
      >
        <div className="flex justify-end gap-2.5">
          <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
            Keep Report
          </Button>
          <Button variant="danger" onClick={handleDelete} isLoading={updatingStatus}>
            Yes, Delete Report
          </Button>
        </div>
      </Modal>
    </div>
  );
}
