// The logo: an elephant (Enyioma, the app's mascot) cut out of a map pin.
// The same drawing as app/icon.svg; scripts/logo/ makes the phone icons from it.
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.15} viewBox="-155 -175 310 355" aria-hidden>
      <path d="M0 175 C-40 120 -150 60 -150 -20 A150 150 0 0 1 150 -20 C150 60 40 120 0 175Z" fill="var(--sunrise)" />
      <path d="M-104 -58 C-118 -2 -92 52 -44 60 C-38 30 -34 8 -40 -14 C-50 -50 -78 -74 -104 -58Z" fill="var(--page)" />
      <path
        d="M-20 -78 C30 -96 86 -64 92 -10 C96 26 80 52 66 72 C58 84 58 102 70 110 C82 118 96 110 98 98 L118 104 C112 136 76 146 52 130 C30 114 30 86 42 62 C26 64 6 58 -8 44 C-30 20 -40 -40 -20 -78Z"
        fill="var(--page)"
      />
      <circle cx="44" cy="-20" r="13" fill="var(--sunrise)" />
    </svg>
  );
}
