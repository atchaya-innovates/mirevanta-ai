import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "lavender" | "blue" | "mint" | "peach" | "neutral" | "danger";

const TONES: Record<BadgeTone, string> = {
  lavender: "bg-[#EDE9FE] text-[#6D28D9] border-[#DDD6FE]",
  blue: "bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]",
  mint: "bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]",
  peach: "bg-[#FFEDD5] text-[#C2410C] border-[#FED7AA]",
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  danger: "bg-rose-50 text-rose-700 border-rose-200",
};

export function Badge({
  tone = "lavender",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight",
        TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "lost":
      return <Badge tone="peach">Lost</Badge>;
    case "found":
      return <Badge tone="mint">Found</Badge>;
    case "active":
      return <Badge tone="blue">Active</Badge>;
    case "matched":
      return <Badge tone="lavender">Match Found</Badge>;
    case "recovered":
      return <Badge tone="mint">Recovered</Badge>;
    case "approved":
      return <Badge tone="mint">Approved</Badge>;
    case "pending":
      return <Badge tone="peach">Pending</Badge>;
    case "rejected":
      return <Badge tone="danger">Rejected</Badge>;
    default:
      return <Badge tone="neutral">{status}</Badge>;
  }
}
