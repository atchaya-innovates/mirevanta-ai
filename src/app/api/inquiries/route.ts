import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { createNotification, createSafeInquiry, getItemById } from "@/lib/db";
import { safeInquirySchema } from "@/lib/validation";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to send a safe message." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = safeInquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please enter a valid message." },
        { status: 400 }
      );
    }

    const item = await getItemById(parsed.data.item_type, parsed.data.item_id);
    if (!item) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }
    if (item.user_id === user.id) {
      return NextResponse.json(
        { error: "You are the reporter of this item." },
        { status: 400 }
      );
    }

    const inquiry = await createSafeInquiry({
      sender_id: user.id,
      recipient_id: item.user_id,
      item_type: parsed.data.item_type,
      item_id: parsed.data.item_id,
      message: parsed.data.message,
    });

    await createNotification({
      user_id: item.user_id,
      type: "inquiry",
      title: `Safe message about "${item.item_name}"`,
      message: `${user.full_name} sent a protected inquiry: "${parsed.data.message.slice(0, 120)}"`,
      link: `/items/${parsed.data.item_type}/${parsed.data.item_id}`,
      metadata: { inquiry_id: inquiry.id },
    });

    return NextResponse.json(
      {
        inquiry,
        message: "Your safe message has been delivered without exposing private contact details.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Unable to send message right now." }, { status: 500 });
  }
}
