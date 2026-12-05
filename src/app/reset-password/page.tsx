"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/components/providers/app-provider";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useApp();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [done, setDone] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || "Unable to update password.");
        return;
      }
      setDone(true);
      toast({
        title: "Password updated!",
        description: "You can sign in with your new password.",
        variant: "success",
      });
      setTimeout(() => router.push("/login"), 1600);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md p-8">
      <Badge tone="lavender">Password Reset</Badge>
      <h1 className="mt-3 font-display text-2xl font-bold text-[#1E293B]">
        Choose a New Password
      </h1>
      <p className="mt-1.5 text-sm text-slate-600">
        Enter a strong new password (minimum 8 characters).
      </p>

      {error && (
        <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {done ? (
        <div className="mt-6 rounded-2xl border border-[#BBF7D0] bg-[#DCFCE7] p-5 text-center text-sm text-[#15803D]">
          <CheckCircle2 className="mx-auto h-8 w-8" />
          <p className="mt-2 font-semibold">Password updated successfully!</p>
          <Link href="/login" className="mt-3 inline-block text-xs font-semibold underline">
            Go to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="new_password" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
              New Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="new_password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="confirm_new_password" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
              Confirm New Password
            </label>
            <input
              id="confirm_new_password"
              type="password"
              required
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <Button type="submit" variant="primary" className="w-full" isLoading={loading}>
            Update Password
          </Button>
        </form>
      )}
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="bg-pastel-mesh flex min-h-[calc(100vh-10rem)] items-center justify-center px-4 py-12">
      <React.Suspense fallback={<Card className="w-full max-w-md p-8 text-center text-sm text-slate-500">Loading reset form...</Card>}>
        <ResetPasswordForm />
      </React.Suspense>
    </div>
  );
}
