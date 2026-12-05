import { notFound } from "next/navigation";
import { getItemById, listItems } from "@/lib/db";
import { findSmartMatches } from "@/lib/matching/engine";
import { ItemDetailClient } from "@/components/items/item-detail-client";
import type { ItemType } from "@/types";

export const dynamic = "force-dynamic";

export default async function ItemDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string; id: string }>;
  searchParams: Promise<{ claim?: string }>;
}) {
  const { type, id } = await params;
  const resolvedSearch = await searchParams;
  if (type !== "lost" && type !== "found") {
    notFound();
  }

  const item = await getItemById(type, id);
  if (!item) {
    notFound();
  }

  const oppositeType: ItemType = type === "lost" ? "found" : "lost";
  const candidates = await listItems({ type: oppositeType });
  const { matches, engineUsed } = await findSmartMatches(item, candidates, {
    minScore: 25,
    limit: 6,
  });

  return (
    <ItemDetailClient
      initialItem={item}
      initialMatches={matches}
      engineUsed={engineUsed}
      autoOpenClaim={resolvedSearch.claim === "1"}
    />
  );
}
