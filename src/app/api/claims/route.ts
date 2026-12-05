import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { createClaim, createNotification, getItemById, listClaims } from "@/lib/db";
import { claimCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to view your claims." }, { status: 401 });
  }

  const claims = await listClaims({
    userId: user.id,
    isAdmin: user.role === "admin",
  });
  return NextResponse.json({ claims });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to submit an ownership claim." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = claimCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please complete all verification fields." },
        { status: 400 }
      );
    }

    const {
      item_type,
      item_id,
      identifying_mark,
      contents_or_detail,
      exact_time_or_context,
      proof_description,
      contact_note,
    } = parsed.data;

    const targetItem = await getItemById(item_type, item_id);
    if (!targetItem) {
      return NextResponse.json({ error: "Target item not found." }, { status: 404 });
    }
    if (targetItem.user_id === user.id) {
      return NextResponse.json(
        { error: "You cannot submit a claim on your own report." },
        { status: 400 }
      );
    }
    if (targetItem.status === "recovered" || targetItem.status === "closed") {
      return NextResponse.json(
        { error: "This item has already been recovered or closed." },
        { status: 400 }
      );
    }

    const claim = await createClaim({
      claimant_id: user.id,
      item_type,
      item_id,
      target_owner_id: targetItem.user_id,
      verification_answers: {
        identifying_mark,
        contents_or_detail,
        exact_time_or_context,
      },
      proof_description,
      contact_note,
    });

    await createNotification({
      user_id: targetItem.user_id,
      type: "claim_new",
      title: `New claim submitted for "${targetItem.item_name}"`,
      message: `${user.full_name} submitted ownership verification details. Review the claim privately in your dashboard.`,
      link: "/dashboard?tab=claims",
      metadata: { claim_id: claim.id, item_id, item_type },
    });

    return NextResponse.json(
      {
        claim,
        message: "Claim submitted! Your verification answers are kept private for review.",
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to submit claim.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
