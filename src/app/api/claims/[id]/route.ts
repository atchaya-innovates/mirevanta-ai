import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { createNotification, getClaimById, getItemById, reviewClaim } from "@/lib/db";
import { claimReviewSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await getClaimById(id);
  if (!existing) {
    return NextResponse.json({ error: "Claim not found." }, { status: 404 });
  }

  if (existing.target_owner_id !== user.id && user.role !== "admin") {
    return NextResponse.json(
      { error: "Only the item reporter or an administrator can review this claim." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = claimReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review decision." },
        { status: 400 }
      );
    }

    const updated = await reviewClaim(id, user.id, parsed.data.status, parsed.data.reviewer_note);
    if (!updated) {
      return NextResponse.json({ error: "Unable to update claim." }, { status: 500 });
    }

    const targetId =
      existing.item_type === "found" ? existing.found_item_id : existing.lost_item_id;
    const targetItem = targetId ? await getItemById(existing.item_type, targetId) : null;
    const itemName = targetItem?.item_name || "Reported Item";

    if (parsed.data.status === "approved") {
      await Promise.all([
        createNotification({
          user_id: existing.claimant_id,
          type: "claim_approved",
          title: `Claim approved for "${itemName}"!`,
          message: parsed.data.reviewer_note
            ? `Your verification was approved: ${parsed.data.reviewer_note}`
            : "Your ownership verification was approved and the item is marked recovered.",
          link: "/dashboard?tab=claims",
          metadata: { claim_id: existing.id },
        }),
        createNotification({
          user_id: existing.target_owner_id,
          type: "item_recovered",
          title: `"${itemName}" marked as recovered`,
          message: "Thank you for helping return a campus belonging with Mirevanta AI!",
          link: "/dashboard",
          metadata: { claim_id: existing.id },
        }),
      ]);
    } else {
      await createNotification({
        user_id: existing.claimant_id,
        type: "claim_rejected",
        title: `Claim update for "${itemName}"`,
        message: parsed.data.reviewer_note
          ? `Your claim was not approved: ${parsed.data.reviewer_note}`
          : "Your verification details did not match the item on record.",
        link: "/dashboard?tab=claims",
        metadata: { claim_id: existing.id },
      });
    }

    return NextResponse.json({
      claim: updated,
      message:
        parsed.data.status === "approved"
          ? "Claim approved and item marked as recovered!"
          : "Claim rejected and claimant notified.",
    });
  } catch {
    return NextResponse.json({ error: "Unable to review claim." }, { status: 500 });
  }
}
