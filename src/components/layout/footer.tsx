import Link from "next/link";
import { MirevantaLogo } from "./logo";
import { ShieldCheck, Sparkles } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <MirevantaLogo />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600">
              An intelligent AI-powered Lost &amp; Found platform built for college
              campuses to help students, faculty, and staff recover misplaced
              belongings safely and quickly.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#EDE9FE]/70 px-3 py-1.5 text-xs font-medium text-[#6D28D9]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Privacy-first claim verification — contact details stay protected
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1E293B]">Platform</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link href="/explore" className="hover:text-[#7C3AED]">
                  Explore Items
                </Link>
              </li>
              <li>
                <Link href="/report/lost" className="hover:text-[#7C3AED]">
                  Report Lost Item
                </Link>
              </li>
              <li>
                <Link href="/report/found" className="hover:text-[#7C3AED]">
                  Report Found Item
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[#7C3AED]">
                  User Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1E293B]">How It Works</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link href="/#how-it-works" className="hover:text-[#7C3AED]">
                  5-Step Recovery Flow
                </Link>
              </li>
              <li>
                <Link href="/#features" className="hover:text-[#7C3AED]">
                  AI Smart Matching
                </Link>
              </li>
              <li>
                <Link href="/#about" className="hover:text-[#7C3AED]">
                  Campus Safety &amp; Privacy
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-[#7C3AED]">
                  Create Campus Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Mirevanta AI. Lost Moments. Found Connections.</p>
          <p className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" />
            Built for campus recovery workflows
          </p>
        </div>
      </div>
    </footer>
  );
}
