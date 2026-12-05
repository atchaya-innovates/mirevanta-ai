import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { updateUserRole } from "@/lib/db";
import type { UserRole } from "@/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (currentUser.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await request.json()) as { role?: UserRole };
  if (body.role !== "user" && body.role !== "admin") {
    return NextResponse.json({ error: "Role must be 'user' or 'admin'." }, { status: 400 });
  }

  if (id === currentUser.id && body.role !== "admin") {
    return NextResponse.json(
      { error: "You cannot remove your own administrator role." },
      { status: 400 }
    );
  }

  const updated = await updateUserRole(id, body.role);
  if (!updated) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  return NextResponse.json({
    user: updated,
    message: `Updated ${updated.full_name} to ${body.role}.`,
  });
}
