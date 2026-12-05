import crypto from "crypto";
import { NextResponse } from "next/server";
import { signupSchema } from "@/lib/validation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  hashPassword,
  readLocalDb,
  stripPasswordHash,
  updateLocalDb,
} from "@/lib/db/local-store";
import { setLocalSessionCookie } from "@/lib/auth/session";
import type { LocalUserRecord } from "@/lib/db/local-store";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid signup information." },
        { status: 400 }
      );
    }

    const { full_name, email, password, campus_affiliation, department } = parsed.data;
    const bootstrapAdmin = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name,
            campus_affiliation,
            department,
          },
        },
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      if (data.user && bootstrapAdmin && email === bootstrapAdmin) {
        const admin = createSupabaseAdminClient();
        if (admin) {
          await admin.from("profiles").update({ role: "admin" }).eq("id", data.user.id);
        }
      }

      const needsEmailConfirm = Boolean(data.user && !data.session);
      return NextResponse.json({
        user: data.user
          ? {
              id: data.user.id,
              email: data.user.email,
              full_name,
              campus_affiliation,
              department,
            }
          : null,
        needsEmailConfirmation: needsEmailConfirm,
        message: needsEmailConfirm
          ? "Account created! Please check your email to confirm your account before signing in."
          : "Welcome to Mirevanta AI! Your account is ready.",
      });
    }

    // Local Development Mode
    const existing = await readLocalDb();
    if (existing.users.some((u) => u.email.toLowerCase() === email)) {
      return NextResponse.json(
        { error: "An account with this email already exists. Try signing in instead." },
        { status: 409 }
      );
    }

    const hasAdmin = existing.users.some((u) => u.role === "admin");
    const role =
      (bootstrapAdmin && email === bootstrapAdmin) || (!bootstrapAdmin && !hasAdmin)
        ? "admin"
        : "user";

    const now = new Date().toISOString();
    const newUser: LocalUserRecord = {
      id: crypto.randomUUID(),
      email,
      full_name,
      role,
      campus_affiliation,
      department,
      bio: "",
      avatar_url: "",
      hide_contact_publicly: true,
      created_at: now,
      updated_at: now,
      password_hash: hashPassword(password),
    };

    await updateLocalDb((db) => {
      db.users.push(newUser);
    });

    await setLocalSessionCookie(newUser.id);

    return NextResponse.json({
      user: stripPasswordHash(newUser),
      needsEmailConfirmation: false,
      message:
        role === "admin"
          ? "Account created! As the first local workspace account, you have Administrator access."
          : "Welcome to Mirevanta AI! Your account is ready.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again." },
      { status: 500 }
    );
  }
}
