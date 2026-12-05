import crypto from "crypto";
import { NextResponse } from "next/server";
import { forgotPasswordSchema } from "@/lib/validation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { readLocalDb, updateLocalDb } from "@/lib/db/local-store";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please enter a valid email." },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
      }
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${appUrl}/reset-password`,
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({
        message: "If an account exists for that email, a password reset link has been sent.",
      });
    }

    const db = await readLocalDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    let devResetUrl: string | undefined;

    if (user) {
      const token = crypto.randomBytes(24).toString("hex");
      const expiresAt = new Date(Date.now() + 1000 * 60 * 30).toISOString();
      await updateLocalDb((draft) => {
        draft.reset_tokens = draft.reset_tokens.filter((t) => t.user_id !== user.id);
        draft.reset_tokens.push({ token, user_id: user.id, expires_at: expiresAt });
      });
      devResetUrl = `/reset-password?token=${token}`;
    }

    return NextResponse.json({
      message: "If an account exists for that email, password reset instructions are ready.",
      devResetUrl,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process password reset request." },
      { status: 500 }
    );
  }
}
