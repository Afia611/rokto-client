import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  tone = "crimson",
}: {
  className?: string;
  tone?: "crimson" | "cream";
}) {
  const tile = tone === "crimson" ? "#8E1B2C" : "#FFF9F4";
  const glyph = tone === "crimson" ? "#FFF9F4" : "#8E1B2C";

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn("size-9 shrink-0", className)}
    >
      <rect width="40" height="40" rx="12" fill={tile} />
      <path
        d="M20 8.2c4.7 5.2 7.8 9.2 7.8 13.5a7.8 7.8 0 1 1-15.6 0c0-4.3 3.1-8.3 7.8-13.5Z"
        fill={glyph}
      />
      <path
        d="M20 15.4v9.2M15.4 20h9.2"
        stroke={tile}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandLockup({
  tone = "crimson",
  subtitle = true,
  className,
}: {
  tone?: "crimson" | "cream";
  subtitle?: boolean;
  className?: string;
}) {
  const light = tone === "cream";

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <BrandMark tone={tone} />
      <div className="leading-none">
        <span
          className={cn(
            "font-display text-[1.65rem] font-semibold tracking-tight",
            light ? "text-cream" : "text-ink",
          )}
        >
          Rokto
        </span>
        {subtitle ? (
          <span
            className={cn(
              "mt-1.5 block text-[0.6rem] font-bold uppercase tracking-[0.24em]",
              light ? "text-cream/60" : "text-muted-foreground",
            )}
          >
            Blood donation network
          </span>
        ) : null}
      </div>
    </div>
  );
}
