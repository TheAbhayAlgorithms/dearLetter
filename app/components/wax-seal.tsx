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
          r="29"
          fill="url(#wax-inner)"
          stroke="#5c1110"
          strokeWidth="2"
        />
        <circle
          cx="50"
          cy="50"
          r="26"
          fill="none"
          stroke="rgba(255,190,180,0.18)"
          strokeWidth="1"
        />
        {/* Embossed calligraphic monogram */}
        <path
          d="M40,63 C37,63 35,60 36,56 C38,48 44,36 53,33 C59,31 64,34 63,39 C62,43 57,46 51,46 C57,47 61,51 60,57 C58,63 50,66 42,64 C39,63 38,60 40,58"
          fill="none"
          stroke="#550e0d"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M40,62 C37,62 35,59 36,55 C38,47 44,35 53,32 C59,30 64,33 63,38 C62,42 57,45 51,45 C57,46 61,50 60,56 C58,62 50,65 42,63 C39,62 38,59 40,57"
          fill="none"
          stroke="rgba(235,145,135,0.35)"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
