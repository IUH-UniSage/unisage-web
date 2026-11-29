const DOTS = [
  "top-1/4 left-1/4",
  "top-1/3 right-1/3 [animation-delay:500ms]",
  "right-1/4 bottom-1/4 [animation-delay:1200ms]",
  "top-1/5 right-1/6 [animation-delay:800ms]",
]

// x, y on a 800x160 canvas: weighted to the right, away from the title text.
const NODES = [
  [330, 118],
  [450, 52],
  [545, 104],
  [650, 38],
  [724, 96],
  [790, 54],
] as const

/**
 * Layered background for blue headers: gradient, soft glows, a node network and drifting dots.
 * Pure CSS/SVG, no image. The parent needs `relative isolate overflow-hidden`.
 */
export function BannerBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-linear-to-br from-hero via-hero to-hero-alt"
    >
      <div className="absolute -top-16 -right-10 size-52 animate-pulse rounded-full bg-white/15 blur-3xl motion-reduce:animate-none" />
      <div className="absolute top-1/2 left-1/4 size-24 rounded-full bg-white/8 blur-2xl" />
      <div className="absolute right-1/4 -bottom-8 size-24 rounded-full bg-info/20 blur-2xl" />

      <svg
        className="absolute inset-0 size-full text-white"
        preserveAspectRatio="xMaxYMid slice"
        viewBox="0 0 800 160"
      >
        <polyline
          fill="none"
          points={NODES.map((node) => node.join(",")).join(" ")}
          stroke="currentColor"
          strokeOpacity="0.18"
        />
        <path
          d="M450 52L650 38M545 104L724 96"
          stroke="currentColor"
          strokeOpacity="0.1"
        />
        {NODES.map(([x, y]) => (
          <g fill="currentColor" key={x}>
            <circle cx={x} cy={y} fillOpacity="0.1" r="9" />
            <circle cx={x} cy={y} fillOpacity="0.55" r="3" />
          </g>
        ))}
      </svg>

      {DOTS.map((position) => (
        <span
          className={`absolute size-1.5 animate-dot-drift rounded-full bg-white/50 motion-reduce:animate-none ${position}`}
          key={position}
        />
      ))}
    </div>
  )
}
