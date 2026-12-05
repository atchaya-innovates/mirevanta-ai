import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getItemById, listItems } from "@/lib/db";
import { findSmartMatches } from "@/lib/matching/engine";
import type { ItemType, MatchResult, UnifiedItem } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const itemType = searchParams.get("type") as ItemType | null;
  const itemId = searchParams.get("itemId");

  if (itemType && itemId) {
    if (itemType !== "lost" && itemType !== "found") {
      return NextResponse.json({ error: "Invalid item type." }, { status: 400 });
    }
    const source = await getItemById(itemType, itemId);
    if (!source) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }
    const opposite: ItemType = itemType === "lost" ? "found" : "lost";
    const candidates = await listItems({ type: opposite });
    const { matches, engineUsed } = await findSmartMatches(source, candidates, {
      minScore: 25,
      limit: 8,
    });
    return NextResponse.json({ source, matches, engineUsed });
  }

  // Otherwise return AI suggested matches for the signed-in user's active lost items
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to view personalized matches." }, { status: 401 });
  }

  const [myLost, allFound] = await Promise.all([
    listItems({ type: "lost", userId: user.id }),
    listItems({ type: "found" }),
  ]);

  const activeLost = myLost.filter((i) => i.status === "active" || i.status === "matched");
  const groups: Array<{
    lostItem: UnifiedItem;
    matches: MatchResult[];
    engineUsed: MatchResult["method"];
  }> = [];

  for (const lostItem of activeLost) {
    const { matches, engineUsed } = await findSmartMatches(lostItem, allFound, {
      minScore: 30,
      limit: 4,
    });
    groups.push({ lostItem, matches, engineUsed });
  }

  return NextResponse.json({ groups });
}
