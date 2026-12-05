export function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      {/* Ambient soft pastel aura */}
      <div
        className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#EDE9FE] via-[#E0F2FE] to-[#DCFCE7] opacity-75 blur-2xl"
        aria-hidden="true"
      />

      <div className="relative overflow-hidden rounded-3xl border border-slate-200/85 bg-white p-6 shadow-soft-lg">
        <svg
          viewBox="0 0 460 360"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto"
          role="img"
          aria-label="Illustration of Mirevanta AI smart matching connecting lost and found items"
        >
          {/* Background soft grid */}
          <rect width="460" height="360" rx="20" fill="#FAFAFC" />
          <circle cx="80" cy="64" r="56" fill="#EDE9FE" fillOpacity="0.65" />
          <circle cx="385" cy="295" r="66" fill="#DCFCE7" fillOpacity="0.55" />
          <circle cx="380" cy="68" r="46" fill="#E0F2FE" fillOpacity="0.7" />

          {/* Connecting neural arc lines */}
          <path
            d="M148 118 C195 118, 200 180, 230 180"
            stroke="#8B5CF6"
            strokeWidth="2.5"
            strokeDasharray="5 5"
          />
          <path
            d="M230 180 C260 180, 268 118, 312 118"
            stroke="#10B981"
            strokeWidth="2.5"
            strokeDasharray="5 5"
          />
          <path
            d="M230 180 C230 232, 230 242, 230 264"
            stroke="#8B5CF6"
            strokeWidth="2"
            strokeOpacity="0.6"
          />

          {/* Left Card: Lost Item */}
          <g>
            <rect
              x="26"
              y="56"
              width="136"
              height="126"
              rx="18"
              fill="#FFFFFF"
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
            <rect x="40" y="70" width="52" height="20" rx="10" fill="#FFEDD5" />
            <text
              x="66"
              y="83"
              textAnchor="middle"
              fill="#C2410C"
              fontSize="10"
              fontWeight="700"
              fontFamily="sans-serif"
            >
              LOST
            </text>
            <rect x="40" y="102" width="108" height="12" rx="6" fill="#1E293B" fillOpacity="0.85" />
            <rect x="40" y="122" width="84" height="8" rx="4" fill="#94A3B8" fillOpacity="0.55" />
            <rect x="40" y="138" width="96" height="8" rx="4" fill="#94A3B8" fillOpacity="0.4" />
            <rect x="40" y="156" width="66" height="14" rx="7" fill="#EDE9FE" />
            <text
              x="73"
              y="166"
              textAnchor="middle"
              fill="#6D28D9"
              fontSize="8.5"
              fontWeight="600"
              fontFamily="sans-serif"
            >
              Library 2F
            </text>
          </g>

          {/* Center Node: Mirevanta AI Engine */}
          <g>
            <circle cx="230" cy="180" r="42" fill="#EDE9FE" />
            <circle cx="230" cy="180" r="32" fill="#8B5CF6" />
            <path
              d="M230 163 L234.8 175.2 L247 180 L234.8 184.8 L230 197 L225.2 184.8 L213 180 L225.2 175.2 Z"
              fill="#FFFFFF"
            />
            <text
              x="230"
              y="236"
              textAnchor="middle"
              fill="#6D28D9"
              fontSize="10"
              fontWeight="700"
              fontFamily="sans-serif"
            >
              AI MATCHING
            </text>
          </g>

          {/* Right Card: Found Item */}
          <g>
            <rect
              x="298"
              y="56"
              width="136"
              height="126"
              rx="18"
              fill="#FFFFFF"
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
            <rect x="312" y="70" width="58" height="20" rx="10" fill="#DCFCE7" />
            <text
              x="341"
              y="83"
              textAnchor="middle"
              fill="#15803D"
              fontSize="10"
              fontWeight="700"
              fontFamily="sans-serif"
            >
              FOUND
            </text>
            <rect x="312" y="102" width="108" height="12" rx="6" fill="#1E293B" fillOpacity="0.85" />
            <rect x="312" y="122" width="90" height="8" rx="4" fill="#94A3B8" fillOpacity="0.55" />
            <rect x="312" y="138" width="76" height="8" rx="4" fill="#94A3B8" fillOpacity="0.4" />
            <rect x="312" y="156" width="74" height="14" rx="7" fill="#E0F2FE" />
            <text
              x="349"
              y="166"
              textAnchor="middle"
              fill="#0369A1"
              fontSize="8.5"
              fontWeight="600"
              fontFamily="sans-serif"
            >
              Study Hall
            </text>
          </g>

          {/* Bottom Verified Connection Card */}
          <g>
            <rect
              x="92"
              y="264"
              width="276"
              height="68"
              rx="18"
              fill="#FFFFFF"
              stroke="#DDD6FE"
              strokeWidth="1.5"
            />
            <circle cx="126" cy="298" r="18" fill="#DCFCE7" />
            <path
              d="M119 298 L124 303 L134 292"
              stroke="#15803D"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text
              x="156"
              y="293"
              fill="#1E293B"
              fontSize="12"
              fontWeight="700"
              fontFamily="sans-serif"
            >
              Attribute Match &amp; Claim Verified
            </text>
            <text
              x="156"
              y="311"
              fill="#64748B"
              fontSize="10"
              fontFamily="sans-serif"
            >
              Category, color, location &amp; date analyzed securely
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
