// Draws the app icon once and saves it in every size phones need.
// Run again after changing the design:  npm run icons
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";

const page = "#101B33";
const sunrise = "#F28C28";
const sky = "#8FB8DE";

// The mark: a walking route from a "you are here" dot to a destination pin.
// `inset` shrinks the drawing so maskable icons stay inside the safe zone.
function iconSvg({ inset = 0, rounded = true } = {}) {
  const s = 512;
  const k = (s - inset * 2) / s;
  const t = (v) => inset + v * k;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <rect width="${s}" height="${s}" rx="${rounded ? 112 : 0}" fill="${page}"/>
  <path d="M${t(132)} ${t(392)} L${t(212)} ${t(300)} L${t(300)} ${t(318)} L${t(372)} ${t(196)}"
        fill="none" stroke="${sunrise}" stroke-width="${36 * k}" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${t(132)}" cy="${t(392)}" r="${34 * k}" fill="${sky}" stroke="${page}" stroke-width="${12 * k}"/>
  <path d="M${t(372)} ${t(196)} c${-30 * k} ${-38 * k} ${-50 * k} ${-64 * k} ${-50 * k} ${-90 * k}
           a${50 * k} ${50 * k} 0 0 1 ${100 * k} 0 c0 ${26 * k} ${-20 * k} ${52 * k} ${-50 * k} ${90 * k}Z"
        fill="${sunrise}"/>
  <circle cx="${t(372)}" cy="${t(106)}" r="${18 * k}" fill="${page}"/>
</svg>`;
}

await mkdir("public/icons", { recursive: true });

const standard = Buffer.from(iconSvg());
const maskable = Buffer.from(iconSvg({ inset: 72, rounded: false }));
const square = Buffer.from(iconSvg({ rounded: false }));

await sharp(standard).resize(192).png().toFile("public/icons/icon-192.png");
await sharp(standard).resize(512).png().toFile("public/icons/icon-512.png");
await sharp(maskable).resize(512).png().toFile("public/icons/maskable-512.png");
await sharp(square).resize(180).png().toFile("app/apple-icon.png");
await writeFile("app/icon.svg", iconSvg());

console.log("Icons written to public/icons and app/");
