import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getPlatformStats, listClaims, listItems, listProfiles } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const [stats, items, claims, users] = await Promise.all([
    getPlatformStats(),
    listItems({ type: "all", status: "all" }),
    listClaims({ isAdmin: true }),
    listProfiles(),
  ]);

  return NextResponse.json({ stats, items, claims, users });
}
