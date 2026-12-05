"use client";

import * as React from "react";
import { Lock, ShieldCheck } from "lucide-react";
import type { ItemType } from "@/types";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { useApp } from "@/components/providers/app-provider";

export function ClaimModal({
  open,
  onClose,
  itemType,
  itemId,
  itemName,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  itemType: ItemType;
  itemId: string;
  itemName: string;
  onSubmitted?: () => void;
}) {
  const { user, toast } = useApp();
  const [identifyingMark, setIdentifyingMark] = React.useState("");
  const [contentsOrDetail, setContentsOrDetail] = React.useState("");
  const [exactTimeOrContext, setExactTimeOrContext] = React.useState("");
  const [proofDescription, setProofDescription] = React.useState("");
  const [contactNote, setContactNote] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!user) {
      setError("Please sign in before submitting a claim.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_type: itemType,
          item_id: itemId,
          identifying_mark: identifyingMark,
          contents_or_detail: contentsOrDetail,
          exact_time_or_context: exactTimeOrContext,
          proof_description: proofDescription,
          contact_note: contactNote,
        }),
      });

      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || "Unable to submit claim.");
        return;
      }

      toast({
        title: "Claim submitted for verification!",
        description: "Your verification answers are private and only visible to the reviewer.",
        variant: "success",
      });
      setIdentifyingMark("");
      setContentsOrDetail("");
      setExactTimeOrContext("");
      setProofDescription("");
      setContactNote("");
      onSubmitted?.();
      onClose();
    } catch {
      setError("Network error while submitting your claim.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Verify Ownership — ${itemName}`}
      description="Answer these verification questions so the reporter or an administrator can confirm ownership safely."
    >
      <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#DDD6FE] bg-[#EDE9FE]/45 p-3 text-xs text-[#5B21B6]">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Your answers are strictly private and never shown publicly. Only the item
          reporter and campus administrators can review them.
        </span>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
            1. Describe a unique mark, scratch, sticker, engraving, or serial detail
          </label>
          <input
            type="text"
            required
            value={identifyingMark}
            onChange={(e) => setIdentifyingMark(e.target.value)}
            placeholder="e.g., Small silver scratch near the hinge, blue campus sticker"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-slate-400 focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
            2. What was inside or attached (or a detail not visible in photos)?
          </label>
          <input
            type="text"
            required
            value={contentsOrDetail}
            onChange={(e) => setContentsOrDetail(e.target.value)}
            placeholder="e.g., Lock screen wallpaper, keychain charm, notebook inside"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-slate-400 focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
            3. Approximate time &amp; context when it was lost or found
          </label>
          <input
            type="text"
            required
            value={exactTimeOrContext}
            onChange={(e) => setExactTimeOrContext(e.target.value)}
            placeholder="e.g., Tuesday around 2:30 PM on the 2nd floor quiet tables"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-slate-400 focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
            Additional proof or explanation
          </label>
          <textarea
            required
            rows={3}
            value={proofDescription}
            onChange={(e) => setProofDescription(e.target.value)}
            placeholder="Summarize any purchase receipt, ID match, or distinguishing feature..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-slate-400 focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
            Preferred campus handoff note (optional)
          </label>
          <input
            type="text"
            value={contactNote}
            onChange={(e) => setContactNote(e.target.value)}
            placeholder="e.g., Available at Student Union Help Desk after 4 PM"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-slate-400 focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={submitting}>
            <ShieldCheck className="h-4 w-4" />
            Submit Verification Claim
          </Button>
        </div>
      </form>
    </Modal>
  );
}
