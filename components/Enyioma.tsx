// Enyioma, the app's mascot, in one of the six poses from the Illustrator brief.
// Until the founder's final drawing of a pose exists, a soft circle with the app's logo stands in.
//
// When a drawing is ready: save it as public/enyioma/<pose>.svg and add the pose to READY below.
import { LogoMark } from "@/components/LogoMark";

export type Pose = "hello" | "pointing" | "lost" | "celebrating" | "asleep" | "thinking";

const READY: Pose[] = [];

export function Enyioma({ pose, size = 160 }: { pose: Pose; size?: number }) {
  if (READY.includes(pose)) {
    // eslint-disable-next-line @next/next/no-img-element -- a small SVG, nothing for next/image to shrink
    return <img src={`/enyioma/${pose}.svg`} alt="" width={size} height={size} className="mx-auto" />;
  }
  return (
    <div
      aria-hidden
      data-pose={pose}
      className="mx-auto grid place-items-center rounded-full bg-surface ring-1 ring-line"
      style={{ width: size, height: size }}
    >
      <LogoMark size={size * 0.42} />
    </div>
  );
}
