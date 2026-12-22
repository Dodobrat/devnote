// The logo of the splash in index.html, which flies to the one marked `data-splash-target`: change both together.
export function Logo(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden {...props}>
      <rect width="48" height="48" rx="12" fill="currentColor" />
      <g
        className="stroke-background stroke-3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m16 29 6-6-6-6" />
        <path className="logo-cursor" d="M24 31h8" />
      </g>
    </svg>
  );
}
