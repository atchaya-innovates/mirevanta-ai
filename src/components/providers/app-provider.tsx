"use client";

import * as React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import type { NotificationRecord, UserProfile } from "@/types";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "error" | "info";
}

interface AppContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  notifications: NotificationRecord[];
  unreadCount: number;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id?: string) => Promise<void>;
  toast: (opts: { title: string; description?: string; variant?: "success" | "error" | "info" }) => void;
}

const AppContext = React.createContext<AppContextValue | undefined>(undefined);

export function AppProvider({
  initialUser,
  children,
}: {
  initialUser: UserProfile | null;
  children: React.ReactNode;
}) {
  const [user, setUser] = React.useState<UserProfile | null>(initialUser);
  const [authLoading, setAuthLoading] = React.useState(false);
  const [notifications, setNotifications] = React.useState<NotificationRecord[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const toast = React.useCallback(
    ({
      title,
      description,
      variant = "info",
    }: {
      title: string;
      description?: string;
      variant?: "success" | "error" | "info";
    }) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4600);
    },
    []
  );

  const refreshNotifications = React.useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications: NotificationRecord[];
        unreadCount: number;
      };
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
    } catch {
      // Ignore network glitches during background refresh
    }
  }, []);

  const refreshUser = React.useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: UserProfile | null };
        setUser(data.user ?? null);
        if (data.user) {
          await refreshNotifications();
        } else {
          setNotifications([]);
          setUnreadCount(0);
        }
      }
    } finally {
      setAuthLoading(false);
    }
  }, [refreshNotifications]);

  React.useEffect(() => {
    if (user) {
      void refreshNotifications();
      const timer = setInterval(() => {
        void refreshNotifications();
      }, 30000);
      return () => clearInterval(timer);
    }
    return undefined;
  }, [user, refreshNotifications]);

  const markNotificationRead = React.useCallback(
    async (id?: string) => {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id } : {}),
      });
      await refreshNotifications();
    },
    [refreshNotifications]
  );

  const logout = React.useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
    toast({ title: "Signed out", description: "See you again soon!", variant: "info" });
  }, [toast]);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        refreshUser,
        logout,
        notifications,
        unreadCount,
        refreshNotifications,
        markNotificationRead,
        toast,
      }}
    >
      {children}

      {/* Toast Container */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-soft-lg animate-fade-up"
          >
            {item.variant === "success" && (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            )}
            {item.variant === "error" && (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            )}
            {item.variant === "info" && (
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#8B5CF6]" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#1E293B]">{item.title}</p>
              {item.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== item.id))}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = React.useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
