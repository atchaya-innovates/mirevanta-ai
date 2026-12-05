import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ClipboardPlus,
  Compass,
  FileSearch,
  LockKeyhole,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { getPlatformStats, listItems } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ItemCard } from "@/components/items/item-card";
import { HeroIllustration } from "@/components/landing/hero-illustration";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    title: "AI Smart Matching",
    description:
      "Automatically compares item names, categories, colors, campus locations, and dates to rank likely matches with transparent explanations.",
    icon: Sparkles,
    tone: "bg-[#EDE9FE] text-[#6D28D9]",
  },
  {
    title: "Easy Item Reporting",
    description:
      "Guided 3-step lost item reporting and quick found-item submission with drag-and-drop photo uploads and campus location suggestions.",
    icon: ClipboardPlus,
    tone: "bg-[#E0F2FE] text-[#0369A1]",
  },
  {
    title: "Secure Claim Verification",
    description:
      "Ownership verification questions remain completely private so only the reporter or campus admin can confirm the true owner.",
    icon: LockKeyhole,
    tone: "bg-[#DCFCE7] text-[#15803D]",
  },
  {
    title: "Real-Time Notifications",
    description:
      "Instant alerts when a matching found item is posted, a claim is submitted, or your item is approved for pickup.",
    icon: BellRing,
    tone: "bg-[#FFEDD5] text-[#C2410C]",
  },
  {
    title: "Smart Item Discovery",
    description:
      "Search and filter across categories, campus buildings, dates, and Lost/Found statuses in seconds.",
    icon: Compass,
    tone: "bg-[#EDE9FE] text-[#6D28D9]",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Report Lost or Found",
    description:
      "Submit item details, campus location, date, and an optional photo in under two minutes.",
    bg: "bg-[#EDE9FE]/60",
  },
  {
    step: "02",
    title: "AI Analyzes Attributes",
    description:
      "Our matching engine evaluates category, keywords, color families, location overlap, and date proximity.",
    bg: "bg-[#E0F2FE]/60",
  },
  {
    step: "03",
    title: "Review Ranked Matches",
    description:
      "View transparent match scores and exact reasons why two reports might be the same item.",
    bg: "bg-[#DCFCE7]/60",
  },
  {
    step: "04",
    title: "Verify Ownership Privately",
    description:
      "Submit private verification answers—like unique stickers, contents, or serial details—for safe review.",
    bg: "bg-[#FFEDD5]/60",
  },
  {
    step: "05",
    title: "Recover & Mark Returned",
    description:
      "Once approved, arrange a safe campus handoff and mark the belonging as recovered.",
    bg: "bg-[#EDE9FE]/60",
  },
];

export default async function HomePage() {
  const [stats, recentItems] = await Promise.all([
    getPlatformStats(),
    listItems({ limit: 6, sort: "latest" }),
  ]);

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-pastel-mesh border-b border-slate-200/70">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <Badge tone="lavender" className="mb-5 px-3.5 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              Mirevanta AI · Campus Lost &amp; Found Platform
            </Badge>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#1E293B] sm:text-5xl lg:text-[52px] lg:leading-[1.12]">
              Lost Something?{" "}
              <span className="bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] bg-clip-text text-transparent">
                Let&apos;s Bring It Back.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              An intelligent Lost &amp; Found platform that reconnects misplaced
              belongings with their rightful owners through AI-powered matching.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/report/lost">
                <Button variant="primary" size="lg">
                  Report Lost Item
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/report/found">
                <Button variant="secondary" size="lg">
                  Report Found Item
                </Button>
              </Link>
              <Link href="/explore">
                <Button variant="ghost" size="lg">
                  <Search className="h-4 w-4" />
                  Explore Items
                </Button>
              </Link>
            </div>

            {/* Real-time Platform Statistics (never fabricated) */}
            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-3.5 shadow-soft">
                <p className="text-xs font-medium text-slate-500">Total Reports</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#1E293B]">
                  {stats.totalReports}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-3.5 shadow-soft">
                <p className="text-xs font-medium text-slate-500">Active Lost</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#C2410C]">
                  {stats.activeLost}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-3.5 shadow-soft">
                <p className="text-xs font-medium text-slate-500">Active Found</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#0369A1]">
                  {stats.activeFound}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-3.5 shadow-soft">
                <p className="text-xs font-medium text-slate-500">Recovered</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#15803D]">
                  {stats.itemsRecovered}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* Feature Sections */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge tone="blue">Platform Capabilities</Badge>
          <h2 className="mt-3 font-display text-3xl font-bold text-[#1E293B] sm:text-4xl">
            Designed for Fast, Trustworthy Recovery
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Every workflow is built for students, faculty, and campus staff—combining
            intelligent matching with strict privacy protection.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <Card key={feat.title} interactive className="p-6">
                <div
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${feat.tone}`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-display text-lg font-bold text-[#1E293B]">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feat.description}
                </p>
              </Card>
            );
          })}

          {/* Live Platform Health Card */}
          <Card className="flex flex-col justify-between bg-gradient-to-br from-[#EDE9FE]/70 via-white to-[#E0F2FE]/60 p-6">
            <div>
              <Badge tone="mint">Live Database Status</Badge>
              <h3 className="mt-4 font-display text-lg font-bold text-[#1E293B]">
                Real Campus Activity
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                All numbers displayed on Mirevanta AI come directly from live database
                records—never simulated or inflated.
              </p>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-200/70 pt-4 text-xs">
              <div>
                <span className="text-slate-500">Registered Members</span>
                <p className="mt-0.5 font-display text-xl font-bold text-[#1E293B]">
                  {stats.registeredUsers}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Verified Claims</span>
                <p className="mt-0.5 font-display text-xl font-bold text-[#6D28D9]">
                  {stats.approvedClaims} / {stats.totalClaims}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* How It Works (5 Steps) */}
      <section
        id="how-it-works"
        className="border-y border-slate-200/75 bg-white py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge tone="lavender">How It Works</Badge>
            <h2 className="mt-3 font-display text-3xl font-bold text-[#1E293B] sm:text-4xl">
              Five Simple Steps from Lost to Found
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Whether you misplaced a laptop charger or found a student ID card,
              Mirevanta AI guides you effortlessly.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-5">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <Card key={item.step} className="flex flex-col p-5">
                <div
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl font-display text-sm font-bold text-[#1E293B] ${item.bg}`}
                >
                  {item.step}
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-[#1E293B]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Recently Reported Items (Real Database Data) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge tone="peach">Live Campus Feed</Badge>
            <h2 className="mt-3 font-display text-3xl font-bold text-[#1E293B]">
              Recently Reported Items
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Latest lost and found reports directly from the Mirevanta AI database.
            </p>
          </div>
          <Link href="/explore">
            <Button variant="secondary">
              Browse All Reports
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {recentItems.length === 0 ? (
          <Card className="mt-8 flex flex-col items-center justify-center bg-white px-6 py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EDE9FE] text-[#7C3AED]">
              <FileSearch className="h-7 w-7" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-[#1E293B]">
              No items reported yet
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-slate-600">
              Reports submitted by students, faculty, and staff appear here in real time.
              Be the first to report a lost or found belonging!
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/report/lost">
                <Button variant="primary">Report Lost Item</Button>
              </Link>
              <Link href="/report/found">
                <Button variant="secondary">Report Found Item</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recentItems.map((item) => (
              <ItemCard key={`${item.type}-${item.id}`} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* About Section */}
      <section id="about" className="border-t border-slate-200/75 bg-white py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <Badge tone="mint">About Mirevanta AI</Badge>
            <h2 className="mt-3 font-display text-3xl font-bold text-[#1E293B]">
              Lost Moments. Found Connections.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              Campus lost-and-found desks often rely on scattered bulletin boards and
              spreadsheets. Mirevanta AI brings students, faculty, and campus staff onto
              one intelligent, privacy-first platform where every lost report is
              automatically cross-checked against found belongings.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-[#FAFAFC] p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#8B5CF6]" />
                <div>
                  <h4 className="text-sm font-semibold text-[#1E293B]">
                    Zero Public Contact Leaks
                  </h4>
                  <p className="mt-1 text-xs text-slate-600">
                    Emails and verification answers are never exposed on public listings.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-[#FAFAFC] p-4">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <h4 className="text-sm font-semibold text-[#1E293B]">
                    Transparent Matching
                  </h4>
                  <p className="mt-1 text-xs text-slate-600">
                    Every match displays its score, method, and exact attribute reasons.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card className="bg-gradient-to-br from-[#EDE9FE]/80 via-[#E0F2FE]/50 to-[#DCFCE7]/50 p-8">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#7C3AED] shadow-sm">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6D28D9]">
                    Ready to start?
                  </p>
                  <h3 className="font-display text-xl font-bold text-[#1E293B]">
                    Join Your Campus Network
                  </h3>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-700">
                Create an account to report misplaced belongings, receive automated match
                notifications, and manage claims in your personal dashboard.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/signup">
                  <Button variant="primary">
                    <PackageCheck className="h-4 w-4" />
                    Get Started Free
                  </Button>
                </Link>
                <Link href="/explore">
                  <Button variant="secondary">Explore Items</Button>
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
