import React from "react";

export type HouseTone = "sage" | "forest" | "ochre" | "slate";

const TONE_MAP: Record<HouseTone, { roof: string; wall: string }> = {
  sage: { roof: "#4F6B61", wall: "#9CB2A8" },
  forest: { roof: "#143028", wall: "#1D3F35" },
  ochre: { roof: "#7D5E29", wall: "#A88D5B" },
  slate: { roof: "#557183", wall: "#9EB4C2" },
};

export function HeroSkylineIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 460 440"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Warm architectural backdrop */}
      <rect width="460" height="440" rx="22" fill="#DDD7CA" />

      {/* Sun */}
      <circle cx="358" cy="84" r="34" fill="#E3C483" />

      {/* Ground strip */}
      <rect x="0" y="372" width="460" height="68" fill="#CDC6B8" />
      {/* Subtle street lane dashes */}
      <rect x="54" y="403" width="42" height="5" rx="2.5" fill="#F2EDE3" opacity="0.7" />
      <rect x="134" y="403" width="42" height="5" rx="2.5" fill="#F2EDE3" opacity="0.7" />
      <rect x="214" y="403" width="42" height="5" rx="2.5" fill="#F2EDE3" opacity="0.7" />
      <rect x="294" y="403" width="42" height="5" rx="2.5" fill="#F2EDE3" opacity="0.7" />
      <rect x="374" y="403" width="42" height="5" rx="2.5" fill="#F2EDE3" opacity="0.7" />

      {/* Left sage house */}
      <polygon points="32,208 92,158 152,208" fill="#5A776C" />
      <rect x="42" y="208" width="100" height="164" fill="#9BB0A6" />
      <rect x="58" y="232" width="24" height="24" rx="2" fill="#EFEBE2" />
      <rect x="102" y="232" width="24" height="24" rx="2" fill="#EFEBE2" />
      <rect x="58" y="274" width="24" height="24" rx="2" fill="#EFEBE2" />
      <rect x="102" y="274" width="24" height="24" rx="2" fill="#EFEBE2" />
      <path d="M77 372V334C77 325.716 83.7157 319 92 319C100.284 319 107 325.716 107 334V372H77Z" fill="#2A423A" />

      {/* Right ochre house */}
      <polygon points="304,220 364,172 424,220" fill="#7D5E29" />
      <rect x="314" y="220" width="100" height="152" fill="#AA8F5D" />
      <rect x="330" y="242" width="24" height="24" rx="2" fill="#EFEBE2" />
      <rect x="374" y="242" width="24" height="24" rx="2" fill="#EFEBE2" />
      <rect x="330" y="284" width="24" height="24" rx="2" fill="#EFEBE2" />
      <rect x="374" y="284" width="24" height="24" rx="2" fill="#EFEBE2" />
      <path d="M349 372V336C349 327.716 355.716 321 364 321C372.284 321 379 327.716 379 336V372H349Z" fill="#58411B" />

      {/* Center tall forest house */}
      <polygon points="148,144 230,78 312,144" fill="#132D26" />
      <rect x="160" y="144" width="140" height="228" fill="#193B32" />
      {/* 6 windows (2x3) */}
      <rect x="180" y="168" width="32" height="30" rx="2" fill="#EFEBE2" />
      <rect x="248" y="168" width="32" height="30" rx="2" fill="#EFEBE2" />
      <rect x="180" y="218" width="32" height="30" rx="2" fill="#EFEBE2" />
      <rect x="248" y="218" width="32" height="30" rx="2" fill="#EFEBE2" />
      <rect x="180" y="268" width="32" height="30" rx="2" fill="#EFEBE2" />
      <rect x="248" y="268" width="32" height="30" rx="2" fill="#EFEBE2" />
      {/* Center arched door */}
      <path
        d="M206 372V328C206 314.745 216.745 304 230 304C243.255 304 254 314.745 254 328V372H206Z"
        fill="#EFEBE2"
      />
      <circle cx="244" cy="342" r="2.5" fill="#B09050" />
    </svg>
  );
}

export function HouseCardIllustration({
  tone = "sage",
  className = "",
}: {
  tone?: HouseTone;
  className?: string;
}) {
  const palette = TONE_MAP[tone];
  return (
    <svg
      viewBox="0 0 320 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="320" height="200" fill="#DCD6CA" />
      <rect x="0" y="168" width="320" height="32" fill="#CEC7B9" />
      <polygon points="74,90 160,36 246,90" fill={palette.roof} />
      <rect x="92" y="90" width="136" height="78" fill={palette.wall} />
      <rect x="108" y="108" width="26" height="24" rx="2" fill="#F2EDE3" />
      <rect x="186" y="108" width="26" height="24" rx="2" fill="#F2EDE3" />
      <path
        d="M144 168V130C144 121.163 151.163 114 160 114C168.837 114 176 121.163 176 130V168H144Z"
        fill={tone === "forest" ? "#EFEBE2" : "#223A33"}
      />
    </svg>
  );
}
