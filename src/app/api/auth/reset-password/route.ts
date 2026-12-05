import { NextResponse } from "next/server";
import { resetPasswordSchema } from "@/lib/validation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hashPassword, updateLocalDb } from "@/lib/db/local-store";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid password input." },
        { status: 400 }
      );
    }

    const { token, password } = parsed.data;

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        return NextResponse.json(
          { error: error.message || "Reset session expired. Request a new reset link." },
          { status: 400 }
        );
      }
      return NextResponse.json({ message: "Your password has been updated. You can sign in now." });
    }

    if (!token) {
      return NextResponse.json(
        { error: "Missing reset token. Please request a new password reset link." },
        { status: 400 }
      );
    }

    const result = await updateLocalDb((db) => {
      const found = db.reset_tokens.find((t) => t.token === token);
      if (!found) return { ok: false, reason: "Invalid or already used reset token." };
      if (new Date(found.expires_at).getTime() < Date.now()) {
        db.reset_tokens = db.reset_tokens.filter((t) => t.token !== token);
        return { ok: false, reason: "This reset link has expired. Please request a new one." };
      }
      const user = db.users.find((u) => u.id === found.user_id);
      if (!user) return { ok: false, reason: "Account not found." };
      user.password_hash = hashPassword(password);
      user.updated_at = new Date().toISOString();
      db.reset_tokens = db.reset_tokens.filter((t) => t.token !== token);
      return { ok: true };
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.reason }, { status: 400 });
    }

    return NextResponse.json({
      message: "Your password has been updated! You can now sign in with your new password.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to reset password right now." },
      { status: 500 }
    );
  }
}
