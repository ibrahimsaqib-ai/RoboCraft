/**
 * RoboCraft mark: an "R" routed like a PCB trace (45° chamfers) on an ink
 * tile, terminating in a signal red and a moonlit silver solder pad. Geometry is mirrored in
 * src/app/icon.svg — keep them in sync.
 */
export function BrandMark({
  size = 32,
  className,
  title,
}: {
  size?: number;
  className?: string;
  /** Accessible name. Omit when the mark sits next to a visible wordmark. */
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <rect width="32" height="32" rx="8" className="fill-ink" />
      <path
        d="M10 22.25V7.5h7l4 4v.5l-3.5 3.5H10M15 15.5l6.75 6.75"
        fill="none"
        className="stroke-white"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="22.25" r="2.75" className="fill-brand-600" />
      <circle cx="21.75" cy="22.25" r="2.75" className="fill-silver-300" />
    </svg>
  );
}

export function BrandLogo({
  size = 32,
  className = "",
  wordmarkClassName = "text-base",
}: {
  size?: number;
  className?: string;
  wordmarkClassName?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark size={size} />
      <span className={`font-semibold tracking-tight text-ink ${wordmarkClassName}`}>
        RoboCraft
      </span>
    </span>
  );
}
