import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  createFoundItem,
  createLostItem,
  createNotification,
  listItems,
} from "@/lib/db";
import { findSmartMatches } from "@/lib/matching/engine";
import { foundItemSchema, lostItemSchema } from "@/lib/validation";
import type { ItemStatus, ItemType } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = (searchParams.get("type") || "all") as "all" | ItemType;
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "all";
  const location = searchParams.get("location") || "";
  const dateFrom = searchParams.get("dateFrom") || "";
  const dateTo = searchParams.get("dateTo") || "";
  const status = (searchParams.get("status") || "all") as "all" | ItemStatus;
  const sort = (searchParams.get("sort") || "latest") as "latest" | "oldest";
  const userId = searchParams.get("userId") || "";
  const limitParam = searchParams.get("limit");
  const limit = limitParam ? Number.parseInt(limitParam, 10) : undefined;

  const items = await listItems({
    type,
    q,
    category,
    location,
    dateFrom,
    dateTo,
    status,
    sort,
    userId,
    limit: Number.isFinite(limit) ? limit : undefined,
  });

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in before submitting a report." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const reportType = body?.report_type === "found" ? "found" : "lost";

    if (reportType === "lost") {
      const parsed = lostItemSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Please check your lost item form fields." },
          { status: 400 }
        );
      }

      const created = await createLostItem(user.id, parsed.data);
      const foundCandidates = await listItems({ type: "found" });
      const { matches, engineUsed } = await findSmartMatches(created, foundCandidates, {
        minScore: 30,
        limit: 6,
      });

      const strongMatches = matches.filter((m) => m.score >= 55);
      if (strongMatches.length > 0) {
        const top = strongMatches[0];
        await createNotification({
          user_id: user.id,
          type: "match",
          title: `${strongMatches.length} potential match${strongMatches.length > 1 ? "es" : ""} found!`,
          message: `"${top.candidate.item_name}" (${top.score}% match) was reported found near ${top.candidate.location}.`,
          link: `/items/lost/${created.id}`,
          metadata: { lost_item_id: created.id, top_match_id: top.candidate.id, score: top.score },
        });
      }

      return NextResponse.json(
        {
          item: created,
          matches,
          engineUsed,
          message: "Your report has been submitted successfully!",
        },
        { status: 201 }
      );
    }

    const parsed = foundItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please check your found item form fields." },
        { status: 400 }
      );
    }

    const created = await createFoundItem(user.id, parsed.data);
    const lostCandidates = await listItems({ type: "lost" });
    const { matches, engineUsed } = await findSmartMatches(created, lostCandidates, {
      minScore: 30,
      limit: 6,
    });

    // Notify owners of strongly matching lost items (skip self)
    const strongMatches = matches.filter((m) => m.score >= 55 && m.candidate.user_id !== user.id);
    await Promise.all(
      strongMatches.slice(0, 3).map((m) =>
        createNotification({
          user_id: m.candidate.user_id,
          type: "match",
          title: "Potential match for your lost item!",
          message: `A found "${created.item_name}" (${m.score}% match) was just reported near ${created.location}.`,
          link: `/items/found/${created.id}`,
          metadata: { lost_item_id: m.candidate.id, found_item_id: created.id, score: m.score },
        })
      )
    );

    return NextResponse.json(
      {
        item: created,
        matches,
        engineUsed,
        message: "Thank you! Your found item report has been submitted successfully!",
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to submit report.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
