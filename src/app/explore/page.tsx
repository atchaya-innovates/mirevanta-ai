"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Calendar, Filter, MapPin, RotateCcw, Search, Sparkles } from "lucide-react";
import { ITEM_CATEGORIES, type ItemType, type UnifiedItem } from "@/types";
import { CAMPUS_LOCATIONS } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ItemCard } from "@/components/items/item-card";
import { ItemCardSkeleton } from "@/components/ui/skeleton";

const SEARCH_SUGGESTIONS = [
  "MacBook",
  "Student ID",
  "AirPods",
  "Water Bottle",
  "Backpack",
  "Keys",
  "Library",
];

function ExploreContent() {
  const searchParams = useSearchParams();
  const initialType = (searchParams.get("type") as "all" | ItemType) || "all";

  const [q, setQ] = React.useState("");
  const [type, setType] = React.useState<"all" | ItemType>(
    initialType === "lost" || initialType === "found" ? initialType : "all"
  );
  const [category, setCategory] = React.useState("all");
  const [location, setLocation] = React.useState("");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [sort, setSort] = React.useState<"latest" | "oldest">("latest");

  const [items, setItems] = React.useState<UnifiedItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  const fetchItems = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (type !== "all") params.set("type", type);
      if (q.trim()) params.set("q", q.trim());
      if (category !== "all") params.set("category", category);
      if (location.trim()) params.set("location", location.trim());
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);
      params.set("sort", sort);

      const res = await fetch(`/api/items?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { items: UnifiedItem[] };
        setItems(data.items ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [type, q, category, location, dateFrom, dateTo, sort]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      void fetchItems();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchItems]);

  const resetFilters = () => {
    setQ("");
    setType("all");
    setCategory("all");
    setLocation("");
    setDateFrom("");
    setDateTo("");
    setSort("latest");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge tone="blue">Smart Item Discovery</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#1E293B]">
            Explore Lost &amp; Found Items
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search across active campus reports by keyword, category, building, or date.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/report/lost">
            <Button variant="secondary" size="sm">
              Report Lost
            </Button>
          </Link>
          <Link href="/report/found">
            <Button variant="primary" size="sm">
              Report Found
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters Card */}
      <Card className="mt-6 p-5">
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Search Input */}
          <div className="lg:col-span-5">
            <label htmlFor="explore_q" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
              Search Items
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="explore_q"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search item name, color, description..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
          </div>

          {/* Type Filter */}
          <div className="lg:col-span-2">
            <label htmlFor="explore_type" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
              Report Type
            </label>
            <select
              id="explore_type"
              value={type}
              onChange={(e) => setType(e.target.value as "all" | ItemType)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
            >
              <option value="all">All Reports</option>
              <option value="lost">Lost Items</option>
              <option value="found">Found Items</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="lg:col-span-3">
            <label htmlFor="explore_category" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
              Category
            </label>
            <select
              id="explore_category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="lg:col-span-2">
            <label htmlFor="explore_sort" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
              Sort Order
            </label>
            <select
              id="explore_sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as "latest" | "oldest")}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
            >
              <option value="latest">Latest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        {/* Second row: Location & Dates */}
        <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label htmlFor="explore_loc" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
              Location Filter
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="explore_loc"
                type="text"
                list="explore-locations"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Main Library, Dining Hall"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3.5 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
              />
              <datalist id="explore-locations">
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="explore_from" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
              Date From
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="explore_from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="explore_to" className="mb-1.5 block text-xs font-semibold text-[#1E293B]">
              Date To
            </label>
            <input
              id="explore_to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div className="flex items-end lg:col-span-2">
            <Button variant="ghost" className="w-full" onClick={resetFilters}>
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
          </div>
        </div>

        {/* Quick Search Suggestions */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" />
            Quick suggestions:
          </span>
          {SEARCH_SUGGESTIONS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => setQ(term)}
              className="rounded-full border border-slate-200 bg-[#FAFAFC] px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-[#8B5CF6] hover:bg-[#EDE9FE]/60 hover:text-[#6D28D9]"
            >
              {term}
            </button>
          ))}
        </div>
      </Card>

      {/* Results Header */}
      <div className="mt-6 flex items-center justify-between text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Filter className="h-3.5 w-3.5 text-[#8B5CF6]" />
          {loading ? "Searching reports..." : `Showing ${items.length} report${items.length === 1 ? "" : "s"}`}
        </span>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <ItemCardSkeleton key={idx} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="mt-6 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EDE9FE] text-[#7C3AED]">
            <Search className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-[#1E293B]">
            No matching items found yet. We&apos;ll help you keep looking.
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-600">
            Try clearing some filters or submit a report so our AI Smart Matching engine
            notifies you as soon as a match arrives.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="secondary" onClick={resetFilters}>
              Clear All Filters
            </Button>
            <Link href="/report/lost">
              <Button variant="primary">Report Lost Item</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ItemCard key={`${item.type}-${item.id}`} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <ItemCardSkeleton key={i} />
            ))}
          </div>
        </div>
      }
    >
      <ExploreContent />
    </React.Suspense>
  );
}
