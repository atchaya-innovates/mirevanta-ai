import Link from "next/link";

export function MirevantaLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none"
      aria-label="Mirevanta AI Home"
    >
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white shadow-purple transition-transform duration-200 group-hover:scale-105">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 3L14.4 8.6L20 11L14.4 13.4L12 19L9.6 13.4L4 11L9.6 8.6L12 3Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
            fill="rgba(255,255,255,0.22)"
          />
          <circle cx="18.5" cy="18.5" r="2.2" fill="#DCFCE7" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-lg font-bold tracking-tight text-[#1E293B]">
            Mirevanta <span className="text-[#8B5CF6]">AI</span>
          </span>
          <span className="text-[10px] font-medium tracking-wide text-slate-500">
            Lost Moments. Found Connections.
          </span>
        </span>
      )}
    </Link>
  );
}
