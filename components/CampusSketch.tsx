// A drawn sketch of the map style for the home screen.
// It is an illustration, not real campus data: the real map will be drawn
// from verified buildings and paths. The octagonal courtyard buildings echo
// the hostel blocks that make Agbani recognisable from above.

type Point = [number, number];

// Points of a regular octagon around a centre, as an SVG path segment.
function octagon(cx: number, cy: number, r: number): string {
  const pts: Point[] = Array.from({ length: 8 }, (_, i) => {
    const angle = (Math.PI / 4) * i + Math.PI / 8;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  });
  return `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
}

// A courtyard building: outer octagon with an open middle.
function Courtyard({ cx, cy, r, inner }: { cx: number; cy: number; r: number; inner: number }) {
  return (
    <g>
      <path d={`${octagon(cx, cy + 6, r)}${octagon(cx, cy + 6, inner)}`} fillRule="evenodd" fill="var(--page)" />
      <path
        d={`${octagon(cx, cy, r)}${octagon(cx, cy, inner)}`}
        fillRule="evenodd"
        fill="var(--surface-raised)"
        stroke="var(--line)"
        strokeWidth="1.5"
      />
    </g>
  );
}

// A rectangular block with a darker "wall" underneath to suggest height.
function Block({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <rect x={x} y={y + 6} width={w} height={h} rx="5" fill="var(--page)" />
      <rect x={x} y={y} width={w} height={h} rx="5" fill="var(--surface-raised)" stroke="var(--line)" strokeWidth="1.5" />
    </g>
  );
}

const trees: Point[] = [
  [30, 140], [140, 220], [128, 245], [330, 105], [318, 300], [205, 330],
  [118, 40], [225, 130], [345, 250], [60, 300],
];

export function CampusSketch() {
  return (
    <svg
      viewBox="0 0 360 400"
      role="img"
      aria-label="Sketch of the campus map style: rooftops seen from above, with an orange walking route from where you are to your destination"
      className="h-auto w-full"
    >
      <rect width="360" height="400" rx="28" fill="var(--surface)" />

      <g fill="none" stroke="var(--line)" strokeLinecap="round" strokeLinejoin="round">
        <path d="M0 340L150 300L210 210L340 150" strokeWidth="12" />
        <path d="M210 210L180 40" strokeWidth="10" />
        <path d="M150 300L260 340L360 330" strokeWidth="10" />
        <path d="M210 210L270 95" strokeWidth="4" strokeDasharray="2 7" />
      </g>

      <g fill="var(--line)">
        {trees.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="4" />
        ))}
      </g>

      <Courtyard cx={75} cy={200} r={42} inner={19} />
      <Courtyard cx={80} cy={92} r={34} inner={15} />
      <Block x={126} y={128} w={44} h={58} />
      <Block x={250} y={250} w={80} h={46} />
      <Block x={20} y={262} w={50} h={28} />
      <Block x={282} y={52} w={62} h={34} />
      <Block x={248} y={138} w={40} h={22} />

      <path
        className="route-draw"
        d="M40 335L150 300L210 210L270 95"
        pathLength={1}
        fill="none"
        stroke="var(--sunrise)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <circle cx="40" cy="335" r="15" fill="var(--sky)" opacity="0.25" />
      <circle cx="40" cy="335" r="7" fill="var(--sky)" stroke="var(--page)" strokeWidth="2.5" />

      <g className="route-arrive">
        <path
          d="M270 95c-9-12-15-20-15-28a15 15 0 0 1 30 0c0 8-6 16-15 28Z"
          fill="var(--sunrise)"
          stroke="var(--page)"
          strokeWidth="2.5"
        />
        <circle cx="270" cy="67" r="5.5" fill="var(--page)" />
      </g>
    </svg>
  );
}
