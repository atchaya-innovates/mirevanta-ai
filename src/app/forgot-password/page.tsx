"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Mail, Send } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [devResetUrl, setDevResetUrl] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setDevResetUrl("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        devResetUrl?: string;
      };
      if (!res.ok) {
        setError(data.error || "Unable to send reset link.");
        return;
      }
      setMessage(data.message || "Reset instructions sent.");
      if (data.devResetUrl) setDevResetUrl(data.devResetUrl);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-pastel-mesh flex min-h-[calc(100vh-10rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md p-8">
        <Badge tone="blue">Account Recovery</Badge>
        <h1 className="mt-3 font-display text-2xl font-bold text-[#1E293B]">
          Forgot Your Password?
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Enter your email address and we&apos;ll prepare a password reset link.
        </p>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-5 rounded-xl border border-[#BBF7D0] bg-[#DCFCE7] px-4 py-3 text-xs font-medium text-[#15803D]">
            <p>{message}</p>
            {devResetUrl && (
              <div className="mt-2 border-t border-emerald-200 pt-2">
                <p className="text-[11px] text-emerald-800">
                  Local Development Mode: click below to continue resetting your password:
                </p>
                <Link
                  href={devResetUrl}
                  className="mt-1 inline-block font-semibold text-[#6D28D9] underline"
                >
                  Open Password Reset Page
                </Link>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="reset_email" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reset_email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
          </div>

          <Button type="submit" variant="primary" className="w-full" isLoading={loading}>
            <Send className="h-4 w-4" />
            Send Reset Link
          </Button>
        </form>

        <Link
          href="/login"
          className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#7C3AED]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>
      </Card>
    </div>
  );
}
