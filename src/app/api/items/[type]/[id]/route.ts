import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { deleteItem, getItemById, listItems, updateItemStatus } from "@/lib/db";
import { findSmartMatches } from "@/lib/matching/engine";
import type { ItemStatus, ItemType } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ type: string; id: string }> }
) {
  const { type, id } = await context.params;
  if (type !== "lost" && type !== "found") {
    return NextResponse.json({ error: "Invalid item type." }, { status: 400 });
  }

  const item = await getItemById(type, id);
  if (!item) {
    return NextResponse.json({ error: "Item report not found." }, { status: 404 });
  }

  const oppositeType: ItemType = type === "lost" ? "found" : "lost";
  const candidates = await listItems({ type: oppositeType });
  const { matches, engineUsed } = await findSmartMatches(item, candidates, {
    minScore: 25,
    limit: 6,
  });

  return NextResponse.json({ item, matches, engineUsed });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ type: string; id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { type, id } = await context.params;
  if (type !== "lost" && type !== "found") {
    return NextResponse.json({ error: "Invalid item type." }, { status: 400 });
  }

  const item = await getItemById(type, id);
  if (!item) {
    return NextResponse.json({ error: "Item report not found." }, { status: 404 });
  }

  if (item.user_id !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Not authorized to update this report." }, { status: 403 });
  }

  const body = (await request.json()) as { status?: ItemStatus };
  const allowed: ItemStatus[] = ["active", "matched", "recovered", "closed"];
  if (!body.status || !allowed.includes(body.status)) {
    return NextResponse.json({ error: "Invalid status value." }, { status: 400 });
  }

  const ok = await updateItemStatus(type, id, body.status);
  if (!ok) {
    return NextResponse.json({ error: "Unable to update status." }, { status: 500 });
  }

  return NextResponse.json({ message: `Item status updated to ${body.status}.` });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ type: string; id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { type, id } = await context.params;
  if (type !== "lost" && type !== "found") {
    return NextResponse.json({ error: "Invalid item type." }, { status: 400 });
  }

  const item = await getItemById(type, id);
  if (!item) {
    return NextResponse.json({ error: "Item report not found." }, { status: 404 });
  }

  if (item.user_id !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Not authorized to delete this report." }, { status: 403 });
  }

  const ok = await deleteItem(type, id);
  if (!ok) {
    return NextResponse.json({ error: "Unable to delete report." }, { status: 500 });
  }

  return NextResponse.json({ message: "Report removed successfully." });
}
