/* eslint-disable @typescript-eslint/no-require-imports -- a plain Node script, run with node */
// Turns the logo SVGs into the PNG icons phones need. Run: node scripts/logo/render.cjs
// Needs puppeteer-core (npm i -D puppeteer-core) and Chrome installed.
const p = require("puppeteer-core");
const fs = require("fs"), path = require("path");
const out = [["icon-any.svg", "public/icons/icon-192.png", 192], ["icon-any.svg", "public/icons/icon-512.png", 512], ["icon-maskable.svg", "public/icons/maskable-512.png", 512], ["icon-apple.svg", "app/apple-icon.png", 180]];
(async () => {
  const b = await p.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  const g = await b.newPage();
  for (const [src, dest, size] of out) {
    const svg = fs.readFileSync(path.join(__dirname, src), "utf8").replace(/width="512" height="512"/, `width="${size}" height="${size}"`);
    await g.setViewport({ width: size, height: size });
    await g.setContent(`<style>html,body{margin:0;background:transparent}</style>${svg}`);
    await g.screenshot({ path: path.join(__dirname, "../..", dest), omitBackground: true });
  }
  await b.close();
})();
