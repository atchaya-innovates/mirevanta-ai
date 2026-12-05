"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ClipboardList,
  Database,
  PackageCheck,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import type { ClaimRecord, PlatformStats, UnifiedItem, UserProfile } from "@/types";
import { useApp } from "@/components/providers/app-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatRelativeTime } from "@/lib/utils";

export default function AdminDashboardPage() {
  const { user, toast } = useApp();
  const [tab, setTab] = React.useState<"reports" | "claims" | "users">("reports");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const [stats, setStats] = React.useState<PlatformStats | null>(null);
  const [items, setItems] = React.useState<UnifiedItem[]>([]);
  const [claims, setClaims] = React.useState<ClaimRecord[]>([]);
  const [users, setUsers] = React.useState<UserProfile[]>([]);

  const loadOverview = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const data = (await res.json()) as {
        error?: string;
        stats?: PlatformStats;
        items?: UnifiedItem[];
        claims?: ClaimRecord[];
        users?: UserProfile[];
      };
      if (!res.ok) {
        setError(data.error || "Administrator access required.");
        return;
      }
      setStats(data.stats ?? null);
      setItems(data.items ?? []);
      setClaims(data.claims ?? []);
      setUsers(data.users ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (user?.role === "admin") {
      void loadOverview();
    } else {
      setLoading(false);
    }
  }, [user, loadOverview]);

  const handleMarkRecovered = async (item: UnifiedItem) => {
    const res = await fetch(`/api/items/${item.type}/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "recovered" }),
    });
    if (res.ok) {
      toast({ title: "Item marked as recovered", variant: "success" });
      await loadOverview();
    }
  };

  const handleDeleteReport = async (item: UnifiedItem) => {
    const res = await fetch(`/api/items/${item.type}/${item.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast({ title: "Inappropriate or closed report removed", variant: "info" });
      await loadOverview();
    }
  };

  const handleReviewClaim = async (claimId: string, status: "approved" | "rejected") => {
    const res = await fetch(`/api/claims/${claimId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        reviewer_note:
          status === "approved"
            ? "Verified by Mirevanta AI Campus Administrator."
            : "Rejected after administrator review.",
      }),
    });
    if (res.ok) {
      toast({
        title: status === "approved" ? "Claim approved" : "Claim rejected",
        variant: status === "approved" ? "success" : "info",
      });
      await loadOverview();
    }
  };

  const handleToggleRole = async (target: UserProfile) => {
    const nextRole = target.role === "admin" ? "user" : "admin";
    const res = await fetch(`/api/admin/users/${target.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    const data = (await res.json()) as { error?: string; message?: string };
    if (!res.ok) {
      toast({ title: "Unable to update role", description: data.error, variant: "error" });
      return;
    }
    toast({ title: data.message || "User role updated", variant: "success" });
    await loadOverview();
  };

  if (!user || user.role !== "admin") {
    return (
      <div className="bg-pastel-mesh px-4 py-16">
        <Card className="mx-auto max-w-lg p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-[#1E293B]">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {error ||
              "This area is restricted to authorized campus administrators."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/dashboard">
              <Button variant="secondary">Back to Dashboard</Button>
            </Link>
            {!user && (
              <Link href="/login">
                <Button variant="primary">Sign In</Button>
              </Link>
            )}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge tone="lavender">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Control Center
          </Badge>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#1E293B]">
            Platform Administration
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review verification claims, moderate reports, and monitor real platform activity.
          </p>
        </div>

        {stats && (
          <Badge tone={stats.mode === "supabase" ? "mint" : "blue"}>
            <Database className="h-3.5 w-3.5" />
            Storage: {stats.mode === "supabase" ? "Supabase PostgreSQL" : "Local Dev Mode"}
          </Badge>
        )}
      </div>

      {/* Real Platform Statistics */}
      {loading || !stats ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card className="p-4">
            <p className="text-xs text-slate-500">Total Reports</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#1E293B]">
              {stats.totalReports}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Active Lost</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#C2410C]">
              {stats.activeLost}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Active Found</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#0369A1]">
              {stats.activeFound}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Items Recovered</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#15803D]">
              {stats.itemsRecovered}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Registered Users</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#6D28D9]">
              {stats.registeredUsers}
            </p>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <Button
          variant={tab === "reports" ? "primary" : "ghost"}
          size="sm"
          onClick={() => setTab("reports")}
        >
          All Reports ({items.length})
        </Button>
        <Button
          variant={tab === "claims" ? "primary" : "ghost"}
          size="sm"
          onClick={() => setTab("claims")}
        >
          <ClipboardList className="h-4 w-4" />
          Claims Review ({claims.length})
        </Button>
        <Button
          variant={tab === "users" ? "primary" : "ghost"}
          size="sm"
          onClick={() => setTab("users")}
        >
          <Users className="h-4 w-4" />
          Manage Users ({users.length})
        </Button>
      </div>

      {/* Reports Tab */}
      {tab === "reports" && (
        <div className="mt-6 space-y-3">
          {items.length === 0 ? (
            <Card className="p-10 text-center text-sm text-slate-500">
              No reports in the database yet.
            </Card>
          ) : (
            items.map((item) => (
              <Card
                key={`${item.type}-${item.id}`}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={item.type} />
                    <StatusBadge status={item.status} />
                    <Badge tone="lavender">{item.category}</Badge>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-[#1E293B]">
                    {item.item_name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {item.location} · {formatDate(item.date)} · Reporter:{" "}
                    {item.reporter_name || "Campus Member"}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link href={`/items/${item.type}/${item.id}`}>
                    <Button variant="secondary" size="sm">
                      Inspect
                    </Button>
                  </Link>
                  {item.status !== "recovered" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleMarkRecovered(item)}
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Mark Recovered
                    </Button>
                  )}
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => void handleDeleteReport(item)}
                  >
                    <Trash2 className="h-4 w-4" />
                    Remove
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Claims Tab */}
      {tab === "claims" && (
        <div className="mt-6 space-y-4">
          {claims.length === 0 ? (
            <Card className="p-10 text-center text-sm text-slate-500">
              No claims submitted yet.
            </Card>
          ) : (
            claims.map((claim) => (
              <Card key={claim.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={claim.status} />
                    <span className="font-display text-base font-bold text-[#1E293B]">
                      {claim.item_name || "Reported Item"}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {formatRelativeTime(claim.created_at)}
                  </span>
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  Claimant: {claim.claimant_name || "Campus Member"} · Location:{" "}
                  {claim.item_location || "Campus"}
                </p>

                <div className="mt-3 space-y-1.5 rounded-xl border border-slate-100 bg-[#FAFAFC] p-3.5 text-xs">
                  <p>
                    <strong>Identifying Mark:</strong>{" "}
                    {claim.verification_answers?.identifying_mark}
                  </p>
                  <p>
                    <strong>Private Detail:</strong>{" "}
                    {claim.verification_answers?.contents_or_detail}
                  </p>
                  <p>
                    <strong>Context:</strong>{" "}
                    {claim.verification_answers?.exact_time_or_context}
                  </p>
                  <p>
                    <strong>Proof:</strong> {claim.proof_description}
                  </p>
                </div>

                {claim.status === "pending" && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => void handleReviewClaim(claim.id, "approved")}
                    >
                      <PackageCheck className="h-4 w-4" />
                      Approve &amp; Mark Recovered
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => void handleReviewClaim(claim.id, "rejected")}
                    >
                      <XCircle className="h-4 w-4" />
                      Reject Claim
                    </Button>
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      )}

      {/* Users Tab */}
      {tab === "users" && (
        <div className="mt-6 space-y-3">
          {users.map((member) => (
            <Card
              key={member.id}
              className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-display text-base font-bold text-[#1E293B]">
                    {member.full_name}
                  </p>
                  <Badge tone={member.role === "admin" ? "lavender" : "neutral"}>
                    {member.role}
                  </Badge>
                  <Badge tone="blue">{member.campus_affiliation}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {member.email}
                  {member.department ? ` · ${member.department}` : ""}
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                disabled={member.id === user.id}
                onClick={() => void handleToggleRole(member)}
              >
                {member.role === "admin" ? "Set as User" : "Promote to Admin"}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
