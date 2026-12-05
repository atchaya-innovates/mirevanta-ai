"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  PackageSearch,
  SearchCheck,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import type { ClaimRecord, MatchResult, UnifiedItem } from "@/types";
import { useApp } from "@/components/providers/app-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { MatchCard } from "@/components/items/match-card";
import { ClaimModal } from "@/components/items/claim-modal";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatDate, formatRelativeTime } from "@/lib/utils";

type TabId =
  | "overview"
  | "lost"
  | "found"
  | "matches"
  | "claims"
  | "notifications"
  | "profile";

interface MatchGroup {
  lostItem: UnifiedItem;
  matches: MatchResult[];
  engineUsed: string;
}

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as TabId) || "overview";

  const {
    user,
    refreshUser,
    logout,
    notifications,
    unreadCount,
    markNotificationRead,
    refreshNotifications,
    toast,
  } = useApp();

  const [tab, setTab] = React.useState<TabId>(initialTab);
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  const [myLost, setMyLost] = React.useState<UnifiedItem[]>([]);
  const [myFound, setMyFound] = React.useState<UnifiedItem[]>([]);
  const [matchGroups, setMatchGroups] = React.useState<MatchGroup[]>([]);
  const [claims, setClaims] = React.useState<ClaimRecord[]>([]);
  const [claimTarget, setClaimTarget] = React.useState<MatchResult | null>(null);

  // Profile form state
  const [fullName, setFullName] = React.useState(user?.full_name || "");
  const [affiliation, setAffiliation] = React.useState(user?.campus_affiliation || "student");
  const [department, setDepartment] = React.useState(user?.department || "");
  const [bio, setBio] = React.useState(user?.bio || "");
  const [hideContact, setHideContact] = React.useState(user?.hide_contact_publicly ?? true);
  const [savingProfile, setSavingProfile] = React.useState(false);

  React.useEffect(() => {
    const paramTab = searchParams.get("tab") as TabId | null;
    if (paramTab) setTab(paramTab);
  }, [searchParams]);

  React.useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setAffiliation(user.campus_affiliation);
      setDepartment(user.department);
      setBio(user.bio);
      setHideContact(user.hide_contact_publicly);
    }
  }, [user]);

  const loadDashboardData = React.useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [lostRes, foundRes, matchesRes, claimsRes] = await Promise.all([
        fetch(`/api/items?type=lost&userId=${encodeURIComponent(user.id)}`, { cache: "no-store" }),
        fetch(`/api/items?type=found&userId=${encodeURIComponent(user.id)}`, { cache: "no-store" }),
        fetch("/api/matches", { cache: "no-store" }),
        fetch("/api/claims", { cache: "no-store" }),
      ]);

      if (lostRes.ok) {
        const d = (await lostRes.json()) as { items: UnifiedItem[] };
        setMyLost(d.items ?? []);
      }
      if (foundRes.ok) {
        const d = (await foundRes.json()) as { items: UnifiedItem[] };
        setMyFound(d.items ?? []);
      }
      if (matchesRes.ok) {
        const d = (await matchesRes.json()) as { groups: MatchGroup[] };
        setMatchGroups(d.groups ?? []);
      }
      if (claimsRes.ok) {
        const d = (await claimsRes.json()) as { claims: ClaimRecord[] };
        setClaims(d.claims ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  React.useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  const handleMarkRecovered = async (item: UnifiedItem) => {
    const res = await fetch(`/api/items/${item.type}/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "recovered" }),
    });
    if (res.ok) {
      toast({ title: "Item marked as recovered!", variant: "success" });
      await loadDashboardData();
    }
  };

  const handleDeleteItem = async (item: UnifiedItem) => {
    const res = await fetch(`/api/items/${item.type}/${item.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast({ title: "Report deleted.", variant: "info" });
      await loadDashboardData();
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
            ? "Ownership details verified by reporter."
            : "Verification details did not match item record.",
      }),
    });
    const data = (await res.json()) as { message?: string; error?: string };
    if (res.ok) {
      toast({
        title: status === "approved" ? "Claim approved!" : "Claim rejected",
        description: data.message,
        variant: status === "approved" ? "success" : "info",
      });
      await Promise.all([loadDashboardData(), refreshNotifications()]);
    } else {
      toast({ title: "Action failed", description: data.error, variant: "error" });
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          campus_affiliation: affiliation,
          department,
          bio,
          hide_contact_publicly: hideContact,
        }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        toast({ title: "Update failed", description: data.error, variant: "error" });
        return;
      }
      await refreshUser();
      toast({ title: "Profile updated!", description: data.message, variant: "success" });
    } finally {
      setSavingProfile(false);
    }
  };

  if (!user) {
    return (
      <div className="bg-pastel-mesh px-4 py-16">
        <Card className="mx-auto max-w-lg p-8 text-center">
          <Badge tone="lavender">Personal Workspace</Badge>
          <h1 className="mt-3 font-display text-2xl font-bold text-[#1E293B]">
            Sign in to View Your Dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Access your lost and found reports, AI match suggestions, claims, and profile settings.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login">
              <Button variant="primary">Sign In</Button>
            </Link>
            <Link href="/signup">
              <Button variant="secondary">Sign Up</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const activeReportsCount =
    myLost.filter((i) => i.status === "active" || i.status === "matched").length +
    myFound.filter((i) => i.status === "active" || i.status === "matched").length;
  const potentialMatchesCount = matchGroups.reduce((acc, g) => acc + g.matches.length, 0);
  const itemsRecoveredCount =
    myLost.filter((i) => i.status === "recovered").length +
    myFound.filter((i) => i.status === "recovered").length;
  const pendingClaimsCount = claims.filter((c) => c.status === "pending").length;

  const MENU: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "lost", label: "My Lost Items", icon: PackageSearch, badge: myLost.length },
    { id: "found", label: "My Found Items", icon: SearchCheck, badge: myFound.length },
    { id: "matches", label: "AI Suggested Matches", icon: Sparkles, badge: potentialMatchesCount },
    { id: "claims", label: "My Claims", icon: ClipboardList, badge: pendingClaimsCount },
    { id: "notifications", label: "Notifications", icon: Bell, badge: unreadCount },
    { id: "profile", label: "Profile Settings", icon: Settings },
  ];

  const recentActivity = [
    ...myLost.map((i) => ({
      id: `l-${i.id}`,
      title: `Reported lost: ${i.item_name}`,
      time: i.created_at,
      link: `/items/lost/${i.id}`,
    })),
    ...myFound.map((i) => ({
      id: `f-${i.id}`,
      title: `Reported found: ${i.item_name}`,
      time: i.created_at,
      link: `/items/found/${i.id}`,
    })),
    ...claims.map((c) => ({
      id: `c-${c.id}`,
      title: `Claim (${c.status}) on ${c.item_name || "item"}`,
      time: c.updated_at,
      link: "/dashboard?tab=claims",
    })),
  ]
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Mobile Sidebar Trigger */}
      <div className="mb-4 flex items-center justify-between lg:hidden">
        <div>
          <h1 className="font-display text-xl font-bold text-[#1E293B]">
            User Dashboard
          </h1>
          <p className="text-xs text-slate-500">Welcome, {user.full_name}</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setSidebarOpen((v) => !v)}
        >
          {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          Menu
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside
          className={cn(
            "lg:col-span-3",
            sidebarOpen ? "block" : "hidden lg:block"
          )}
        >
          <Card className="sticky top-24 p-4">
            <div className="border-b border-slate-100 pb-4">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate font-display text-base font-bold text-[#1E293B]">
                  {user.full_name}
                </p>
                {user.role === "admin" && <Badge tone="lavender">Admin</Badge>}
              </div>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>

            <nav className="mt-4 space-y-1" aria-label="Dashboard navigation">
              {MENU.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-[#EDE9FE] text-[#6D28D9]"
                        : "text-slate-600 hover:bg-[#FAFAFC] hover:text-[#1E293B]"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                          active
                            ? "bg-[#8B5CF6] text-white"
                            : "bg-slate-100 text-slate-600"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#7C3AED] hover:bg-[#EDE9FE]/50"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin Dashboard
                </Link>
              )}

              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.push("/");
                  router.refresh();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </nav>
          </Card>
        </aside>

        {/* Main Content */}
        <div className="space-y-6 lg:col-span-9">
          {tab === "overview" && (
            <div className="space-y-6 animate-fade-up">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#1E293B]">
                    Dashboard Overview
                  </h1>
                  <p className="text-sm text-slate-600">
                    Your live reports, AI match counts, and claim updates.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link href="/report/lost">
                    <Button variant="primary" size="sm">
                      Report Lost
                    </Button>
                  </Link>
                  <Link href="/report/found">
                    <Button variant="secondary" size="sm">
                      Report Found
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Stat Cards */}
              {loading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-28 w-full rounded-2xl" />
                  ))}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Card className="bg-gradient-to-br from-[#EDE9FE]/70 to-white p-5">
                    <p className="text-xs font-medium text-slate-600">Active Reports</p>
                    <p className="mt-2 font-display text-3xl font-bold text-[#1E293B]">
                      {activeReportsCount}
                    </p>
                  </Card>
                  <Card className="bg-gradient-to-br from-[#E0F2FE]/70 to-white p-5">
                    <p className="text-xs font-medium text-slate-600">Potential Matches</p>
                    <p className="mt-2 font-display text-3xl font-bold text-[#0369A1]">
                      {potentialMatchesCount}
                    </p>
                  </Card>
                  <Card className="bg-gradient-to-br from-[#DCFCE7]/70 to-white p-5">
                    <p className="text-xs font-medium text-slate-600">Items Recovered</p>
                    <p className="mt-2 font-display text-3xl font-bold text-[#15803D]">
                      {itemsRecoveredCount}
                    </p>
                  </Card>
                  <Card className="bg-gradient-to-br from-[#FFEDD5]/70 to-white p-5">
                    <p className="text-xs font-medium text-slate-600">Pending Claims</p>
                    <p className="mt-2 font-display text-3xl font-bold text-[#C2410C]">
                      {pendingClaimsCount}
                    </p>
                  </Card>
                </div>
              )}

              {/* Recent Activity */}
              <Card className="p-6">
                <h2 className="font-display text-lg font-bold text-[#1E293B]">
                  Recent Activity
                </h2>
                {recentActivity.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">
                    No activity yet. Submit a lost or found item report to get started.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-slate-100">
                    {recentActivity.map((act) => (
                      <li key={act.id} className="flex items-center justify-between py-3 text-sm">
                        <Link href={act.link} className="font-medium text-[#1E293B] hover:text-[#7C3AED]">
                          {act.title}
                        </Link>
                        <span className="text-xs text-slate-400">
                          {formatRelativeTime(act.time)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )}

          {(tab === "lost" || tab === "found") && (
            <div className="space-y-4 animate-fade-up">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-[#1E293B]">
                  {tab === "lost" ? "My Lost Items" : "My Found Items"}
                </h2>
                <Link href={tab === "lost" ? "/report/lost" : "/report/found"}>
                  <Button variant="primary" size="sm">
                    + New {tab === "lost" ? "Lost" : "Found"} Report
                  </Button>
                </Link>
              </div>

              {(tab === "lost" ? myLost : myFound).length === 0 ? (
                <Card className="p-10 text-center text-sm text-slate-600">
                  You haven&apos;t reported any {tab} items yet.
                </Card>
              ) : (
                <div className="space-y-3">
                  {(tab === "lost" ? myLost : myFound).map((item) => (
                    <Card key={item.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={item.status} />
                          <Badge tone="lavender">{item.category}</Badge>
                        </div>
                        <h3 className="mt-2 font-display text-base font-bold text-[#1E293B]">
                          {item.item_name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.location} · {formatDate(item.date)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Link href={`/items/${item.type}/${item.id}`}>
                          <Button variant="secondary" size="sm">
                            View Details &amp; Matches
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
                          onClick={() => void handleDeleteItem(item)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "matches" && (
            <div className="space-y-6 animate-fade-up">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#1E293B]">
                  AI Suggested Matches
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Found items ranked against your active lost-item reports.
                </p>
              </div>

              {matchGroups.length === 0 ? (
                <Card className="p-10 text-center text-sm text-slate-600">
                  Report an active lost item to see AI suggested matches here.
                </Card>
              ) : (
                matchGroups.map((group) => (
                  <div key={group.lostItem.id} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-[#1E293B]">
                        For: {group.lostItem.item_name}
                      </h3>
                      <Badge tone="lavender">{group.engineUsed}</Badge>
                    </div>
                    {group.matches.length === 0 ? (
                      <Card className="p-6 text-sm text-slate-500">
                        No matching items found yet. We&apos;ll help you keep looking.
                      </Card>
                    ) : (
                      group.matches.map((match) => (
                        <MatchCard
                          key={match.candidate.id}
                          match={match}
                          onSubmitClaim={(m) => setClaimTarget(m)}
                        />
                      ))
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "claims" && (
            <div className="space-y-4 animate-fade-up">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#1E293B]">
                  My Claims &amp; Verification Reviews
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Track claims you submitted and review ownership verification answers on items you reported.
                </p>
              </div>

              {claims.length === 0 ? (
                <Card className="p-10 text-center text-sm text-slate-600">
                  No claims submitted or received yet.
                </Card>
              ) : (
                <div className="space-y-4">
                  {claims.map((claim) => {
                    const isReviewer = claim.target_owner_id === user.id;
                    return (
                      <Card key={claim.id} className="p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={claim.status} />
                            <Badge tone={isReviewer ? "peach" : "blue"}>
                              {isReviewer ? "Incoming Claim to Review" : "Claim Submitted by You"}
                            </Badge>
                          </div>
                          <span className="text-xs text-slate-400">
                            {formatRelativeTime(claim.created_at)}
                          </span>
                        </div>

                        <h3 className="mt-3 font-display text-base font-bold text-[#1E293B]">
                          {claim.item_name || "Reported Item"}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Claimant: {claim.claimant_name || "Campus Member"}
                        </p>

                        {/* Private Verification Details (visible only to participant/admin) */}
                        <div className="mt-4 space-y-2 rounded-2xl border border-slate-100 bg-[#FAFAFC] p-4 text-xs">
                          <p className="font-semibold text-[#1E293B]">
                            Private Verification Answers
                          </p>
                          <p>
                            <span className="text-slate-500">Identifying Mark:</span>{" "}
                            {claim.verification_answers?.identifying_mark}
                          </p>
                          <p>
                            <span className="text-slate-500">Inner/Private Detail:</span>{" "}
                            {claim.verification_answers?.contents_or_detail}
                          </p>
                          <p>
                            <span className="text-slate-500">Time/Context:</span>{" "}
                            {claim.verification_answers?.exact_time_or_context}
                          </p>
                          <p>
                            <span className="text-slate-500">Proof Summary:</span>{" "}
                            {claim.proof_description}
                          </p>
                          {claim.contact_note && (
                            <p>
                              <span className="text-slate-500">Handoff Note:</span>{" "}
                              {claim.contact_note}
                            </p>
                          )}
                          {claim.reviewer_note && (
                            <p className="border-t border-slate-200 pt-2 text-[#6D28D9]">
                              <strong>Reviewer Note:</strong> {claim.reviewer_note}
                            </p>
                          )}
                        </div>

                        {isReviewer && claim.status === "pending" && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => void handleReviewClaim(claim.id, "approved")}
                            >
                              <PackageCheck className="h-4 w-4" />
                              Approve Claim &amp; Mark Recovered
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
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === "notifications" && (
            <div className="space-y-4 animate-fade-up">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-[#1E293B]">
                  Notifications ({unreadCount} unread)
                </h2>
                {unreadCount > 0 && (
                  <Button variant="secondary" size="sm" onClick={() => void markNotificationRead()}>
                    <CheckCheck className="h-4 w-4" />
                    Mark All Read
                  </Button>
                )}
              </div>

              {notifications.length === 0 ? (
                <Card className="p-10 text-center text-sm text-slate-600">
                  No notifications yet.
                </Card>
              ) : (
                <div className="space-y-2.5">
                  {notifications.map((n) => (
                    <Card
                      key={n.id}
                      className={cn(
                        "flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center",
                        !n.is_read && "border-[#DDD6FE] bg-[#EDE9FE]/30"
                      )}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#8B5CF6]" />}
                          <p className="text-sm font-semibold text-[#1E293B]">{n.title}</p>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {formatRelativeTime(n.created_at)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {n.link && (
                          <Link href={n.link}>
                            <Button variant="secondary" size="sm">
                              Open
                            </Button>
                          </Link>
                        )}
                        {!n.is_read && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void markNotificationRead(n.id)}
                          >
                            Mark Read
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "profile" && (
            <Card className="p-6 sm:p-8 animate-fade-up">
              <h2 className="font-display text-2xl font-bold text-[#1E293B]">
                Profile Settings
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Keep your campus details up to date and control public visibility.
              </p>

              <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                      Campus Role
                    </label>
                    <select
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

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                    Department / Program
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g., Computer Science"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
                    Short Bio
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Preferred campus meetup locations or hours..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>

                <label className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-[#FAFAFC] p-3.5 text-sm">
                  <input
                    type="checkbox"
                    checked={hideContact}
                    onChange={(e) => setHideContact(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#8B5CF6]"
                  />
                  <span>Keep my email and contact information hidden on public listings</span>
                </label>

                <Button type="submit" variant="primary" isLoading={savingProfile}>
                  Save Profile Changes
                </Button>
              </form>
            </Card>
          )}
        </div>
      </div>

      {claimTarget && (
        <ClaimModal
          open={Boolean(claimTarget)}
          onClose={() => setClaimTarget(null)}
          itemType={claimTarget.candidate.type}
          itemId={claimTarget.candidate.id}
          itemName={claimTarget.candidate.item_name}
          onSubmitted={() => void loadDashboardData()}
        />
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <React.Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10"><Skeleton className="h-64 w-full rounded-2xl" /></div>}>
      <DashboardContent />
    </React.Suspense>
  );
}
