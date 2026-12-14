export function WaxSeal({ className = "" }: { className?: string }) {
  return (
    <div
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 100 100"
        className="h-14 w-14 drop-shadow-[0_6px_10px_rgba(32,12,10,0.38)] sm:h-16 sm:w-16"
      >
        <defs>
          <radialGradient id="wax-outer" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#c4453d" />
            <stop offset="52%" stopColor="#9c2623" />
            <stop offset="100%" stopColor="#691413" />
          </radialGradient>
          <radialGradient id="wax-inner" cx="62%" cy="65%" r="65%">
            <stop offset="0%" stopColor="#a82c28" />
            <stop offset="68%" stopColor="#851b19" />
            <stop offset="100%" stopColor="#5e1110" />
          </radialGradient>
        </defs>

        {/* Organic hand-pressed wax rim */}
        <path
          d="M50,6 C58,5 66,9 73,12 C81,15 88,21 91,29 C95,38 94,47 93,55 C93,64 90,74 84,81 C77,88 68,92 59,93 C50,95 40,94 32,90 C23,86 15,80 11,71 C7,62 6,52 8,42 C10,33 13,24 20,17 C27,10 39,7 50,6 Z"
          fill="url(#wax-outer)"
        />
        {/* Subtle wax highlight rim */}
        <path
          d="M24,22 C33,13 48,10 62,14"
          fill="none"
          stroke="rgba(255,215,205,0.28)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Recessed stamp circle */}
        <circle
          cx="50"
          cy="50"
          r="30"
          fill="url(#wax-inner)"
          stroke="#5c1110"
          strokeWidth="2"
        />
        <circle
          cx="50"
          cy="50"
          r="27"
          fill="none"
          stroke="rgba(255,190,180,0.18)"
          strokeWidth="1"
        />

        {/* Embossed "Dear Letter" signature (DL + cursive flourish) */}
        <g
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Shadow pass */}
          <path
            d="M36,36 L34,60 M32,37 C44,33 52,41 49,51 C46,59 37,61 31,59 M56,34 C53,45 50,55 49,60 C55,59 63,56 69,55 C65,58 58,64 43,66"
            stroke="#4e0c0b"
            strokeWidth="3.2"
          />
          {/* Highlight pass */}
          <path
            d="M36,35 L34,59 M32,36 C44,32 52,40 49,50 C46,58 37,60 31,58 M56,33 C53,44 50,54 49,59 C55,58 63,55 69,54 C65,57 58,63 43,65"
            stroke="rgba(245,170,160,0.42)"
            strokeWidth="1.5"
          />
        </g>
      </svg>
    </div>
  );
}
