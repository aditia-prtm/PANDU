interface LoadingScreenProps {
  variant?: "full" | "inline";
  label?: string;
  description?: string;
}

export function LoadingScreen({
  variant = "full",
  label = "Memuat halaman...",
  description = "Mohon tunggu sebentar.",
}: LoadingScreenProps) {
  const wrapperClass =
    variant === "full"
      ? "pandu-canvas flex min-h-screen flex-col items-center justify-center px-4 py-12 text-[#EEF1F6]"
      : "flex min-h-[55vh] flex-col items-center justify-center px-4 py-12 text-[#EEF1F6]";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={wrapperClass}
    >
      <div className="flex flex-col items-center text-center">
        <div className="relative flex size-16 items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-2xl border-2 border-[#8FB4E3]/15"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-2xl border-2 border-transparent border-t-[#8FB4E3] motion-safe:animate-spin"
          />
          <span
            aria-hidden="true"
            className="flex size-10 items-center justify-center rounded-xl bg-[#16294A] text-base font-extrabold tracking-tight text-[#8FB4E3] shadow-[0_8px_24px_rgba(2,6,14,0.4)]"
          >
            P
          </span>
        </div>

        <p className="mt-5 text-base font-bold tracking-tight text-[#EEF1F6]">
          {label}
        </p>
        <p className="mt-1 text-sm text-[#A8B4C6]">{description}</p>
      </div>
    </div>
  );
}
