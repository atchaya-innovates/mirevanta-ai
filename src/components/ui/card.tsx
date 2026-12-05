import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  interactive = false,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200/80 bg-white shadow-soft",
        interactive &&
          "transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8B5CF6]/40 hover:shadow-soft-lg",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
