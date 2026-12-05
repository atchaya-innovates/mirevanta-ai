import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { listNotifications, markNotificationsRead } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }

  const notifications = await listNotifications(user.id);
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let notificationId: string | undefined;
  try {
    const body = (await request.json()) as { id?: string };
    notificationId = body.id;
  } catch {
    notificationId = undefined;
  }

  await markNotificationsRead(user.id, notificationId);
  return NextResponse.json({ message: "Notifications updated." });
}
