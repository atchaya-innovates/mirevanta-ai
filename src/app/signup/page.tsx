"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/components/providers/app-provider";

export default function SignupPage() {
  const router = useRouter();
  const { refreshUser, toast } = useApp();
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [affiliation, setAffiliation] = React.useState<"student" | "faculty" | "staff" | "visitor">("student");
  const [department, setDepartment] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [infoMessage, setInfoMessage] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter carefully.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          campus_affiliation: affiliation,
          department,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        needsEmailConfirmation?: boolean;
      };
      if (!res.ok) {
        setError(data.error || "Unable to create account.");
        return;
      }

      if (data.needsEmailConfirmation) {
        setInfoMessage(data.message || "Check your email to confirm your account.");
        toast({
          title: "Confirm your email",
          description: "We sent a verification link to your inbox.",
          variant: "info",
        });
        return;
      }

      await refreshUser();
      toast({
        title: "Account created!",
        description: data.message || "Welcome to Mirevanta AI.",
        variant: "success",
      });
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while creating your account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-pastel-mesh flex min-h-[calc(100vh-10rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-lg p-8">
        <div className="text-center">
          <Badge tone="mint">Join Mirevanta AI</Badge>
          <h1 className="mt-3 font-display text-2xl font-bold text-[#1E293B]">
            Create Your Campus Account
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Report lost or found belongings, receive AI match alerts, and verify claims.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        {infoMessage && (
          <div className="mt-5 rounded-xl border border-[#BBF7D0] bg-[#DCFCE7] px-4 py-3 text-xs font-medium text-[#15803D]">
            {infoMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="full_name" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="full_name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Maya Lin"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1E293B] placeholder:text-slate-400 focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="affiliation" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                Campus Role
              </label>
              <select
                id="affiliation"
                value={affiliation}
                onChange={(e) =>
                  setAffiliation(e.target.value as "student" | "faculty" | "staff" | "visitor")
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
              >
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
                <option value="staff">Staff</option>
                <option value="visitor">Visitor</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="signup_email" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="signup_email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maya@university.edu"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1E293B] placeholder:text-slate-400 focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="department" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                Department (Optional)
              </label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="department"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Computer Science"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1E293B] placeholder:text-slate-400 focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="signup_password" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="signup_password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-[#1E293B] placeholder:text-slate-400 focus:border-[#8B5CF6] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirm_password" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                Confirm Password
              </label>
              <input
                id="confirm_password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-slate-400 focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
          </div>

          <Button type="submit" variant="primary" className="w-full" isLoading={loading}>
            Create Account
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-600">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#7C3AED] hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
