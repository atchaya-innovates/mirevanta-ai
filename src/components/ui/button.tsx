"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "icon" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    const base =
      "inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-2 disabled:opacity-55 disabled:pointer-events-none active:scale-[0.98]";

    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-[#8B5CF6] text-white hover:bg-[#7C3AED] shadow-purple hover:shadow-lg rounded-xl",
      secondary:
        "bg-white text-[#7C3AED] border border-[#8B5CF6]/55 hover:border-[#8B5CF6] hover:bg-[#EDE9FE]/55 shadow-sm rounded-xl",
      ghost:
        "bg-transparent text-[#1E293B] hover:bg-[#EDE9FE]/60 hover:text-[#6D28D9] rounded-xl",
      icon:
        "bg-white text-[#1E293B] border border-slate-200/90 hover:border-[#8B5CF6]/50 hover:bg-[#EDE9FE]/50 hover:text-[#7C3AED] shadow-sm rounded-full",
      danger:
        "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 hover:border-rose-300 rounded-xl",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-9 px-3.5 text-xs",
      md: "h-10.5 px-5 py-2.5 text-sm",
      lg: "h-12 px-6 text-base",
      icon: "h-10 w-10 p-0",
    };

    const effectiveSize = variant === "icon" ? "icon" : size;

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        aria-busy={isLoading}
        className={cn(base, variants[variant], sizes[effectiveSize], className)}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
