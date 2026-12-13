import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export type MascotMood = "happy" | "panic" | "approval" | "proud" | "empty";

interface PanduMascotProps {
  mood?: MascotMood;
  title?: string;
  description?: string;
  ctaHref?: string;
  ctaLabel?: string;
  compact?: boolean;
}

const MOOD_BADGE: Record<MascotMood, string> = {
  happy: "Siap Membantu",
  panic: "Tenggat Dekat!",
  approval: "Menunggu Izinmu",
  proud: "Mantap!",
  empty: "Belum Ada Data",
};

function MascotFace({ mood }: { mood: MascotMood }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className="size-16 shrink-0"
      aria-hidden="true"
    >
      <circle cx="40" cy="40" r="36" fill="#FFBE78" />
      <circle cx="40" cy="40" r="30" fill="#FFF7ED" />
      {/* Graduation cap accent */}
      <polygon points="40,6 64,16 40,24 16,16" fill="#18181B" />
      <rect x="30" y="19" width="20" height="5" rx="2" fill="#27272A" />
      <line
        x1="60"
        y1="17"
        x2="60"
        y2="29"
        stroke="#EA580C"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Eyes */}
      {mood === "proud" ? (
        <>
          <path
            d="M27 39 Q31 34 35 39"
            fill="none"
            stroke="#18181B"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M45 39 Q49 34 53 39"
            fill="none"
            stroke="#18181B"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </>
      ) : mood === "panic" ? (
        <>
          <circle cx="31" cy="39" r="4" fill="#18181B" />
          <circle cx="49" cy="39" r="4" fill="#18181B" />
          <circle cx="32" cy="38" r="1.3" fill="#FFFFFF" />
          <circle cx="50" cy="38" r="1.3" fill="#FFFFFF" />
        </>
      ) : (
        <>
          <circle cx="31" cy="39" r="3.2" fill="#18181B" />
          <circle cx="49" cy="39" r="3.2" fill="#18181B" />
          <circle cx="32" cy="38" r="1" fill="#FFFFFF" />
          <circle cx="50" cy="38" r="1" fill="#FFFFFF" />
        </>
      )}

      {/* Cheeks */}
      <circle cx="24" cy="46" r="3.5" fill="#FDBA74" opacity="0.7" />
      <circle cx="56" cy="46" r="3.5" fill="#FDBA74" opacity="0.7" />

      {/* Mouth */}
      {mood === "panic" ? (
        <ellipse cx="40" cy="51" rx="4.5" ry="5.5" fill="#18181B" />
      ) : mood === "approval" ? (
        <path
          d="M34 50 Q40 47 46 50"
          fill="none"
          stroke="#18181B"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M32 48 Q40 56 48 48"
          fill="none"
          stroke="#18181B"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function PanduMascot({
  mood = "happy",
  title,
  description,
  ctaHref,
  ctaLabel,
  compact = false,
}: PanduMascotProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <MascotFace mood={mood} />
        <div className="space-y-0.5">
          <span className="inline-block rounded-full bg-[#8FB4E3]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#8FB4E3]">
            {MOOD_BADGE[mood]}
          </span>
          {title && <p className="text-sm font-bold text-[#EEF1F6]">{title}</p>}
          {description && (
            <p className="text-xs text-[#8793A8]">{description}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#8FB4E3]/20 bg-[#16294A] px-6 py-10 text-center text-[#EEF1F6]">
      <MascotFace mood={mood} />
      <span className="rounded-full bg-[#8FB4E3]/20 px-3 py-0.5 text-[11px] font-semibold text-[#8FB4E3]">
        {MOOD_BADGE[mood]}
      </span>
      {title && <h3 className="text-base font-bold text-[#EEF1F6]">{title}</h3>}
      {description && (
        <p className="max-w-md text-sm text-[#8793A8]">{description}</p>
      )}
      {ctaHref && ctaLabel && (
        <Link
          href={ctaHref}
          className={buttonVariants({
            size: "sm",
            className:
              "mt-1 rounded-xl bg-[#8FB4E3] font-bold text-[#0C1B33] hover:bg-[#A6C5EB]",
          })}
        >
          {ctaLabel}
        </Link>
      )}
    </div>
  );
}
