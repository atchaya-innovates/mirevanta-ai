import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { readLocalDb, stripPasswordHash, verifyPassword } from "@/lib/db/local-store";
import { setLocalSessionCookie } from "@/lib/auth/session";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please enter valid credentials." },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        return NextResponse.json(
          { error: error?.message || "Invalid email or password." },
          { status: 401 }
        );
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", data.user.id)
        .single();

      return NextResponse.json({
        user: profile || { id: data.user.id, email: data.user.email },
        message: "Signed in successfully!",
      });
    }

    const db = await readLocalDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json(
        { error: "Invalid email or password. Please check your details and try again." },
        { status: 401 }
      );
    }

    await setLocalSessionCookie(user.id);
    return NextResponse.json({
      user: stripPasswordHash(user),
      message: "Signed in successfully!",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
