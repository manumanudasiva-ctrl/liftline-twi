import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const root = new URL("..", import.meta.url).pathname;
const temp = mkdtempSync(join(tmpdir(), "liftline-assets-"));
const icons = join(root, "public", "icons");
const seedAssets = join(root, "scripts", "seed-assets");
mkdirSync(icons, { recursive: true });
mkdirSync(seedAssets, { recursive: true });

function svg(width, height, variant = 0) {
  const accent = ["#a3e635", "#bef264", "#d9f99d"][variant % 3];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#09090b"/><circle cx="${width * 0.78}" cy="${height * 0.2}" r="${width * 0.22}" fill="#18181b"/><path d="M ${width * 0.18} ${height * 0.76} H ${width * 0.82} M ${width * 0.25} ${height * 0.66} V ${height * 0.86} M ${width * 0.75} ${height * 0.66} V ${height * 0.86} M ${width * 0.31} ${height * 0.7} H ${width * 0.69}" stroke="${accent}" stroke-width="${Math.max(8, width * 0.06)}" stroke-linecap="round"/><text x="${width * 0.12}" y="${height * 0.22}" fill="#f4f4f5" font-family="Arial, sans-serif" font-size="${Math.max(12, width * 0.08)}" font-weight="700">LIFTLINE</text><text x="${width * 0.12}" y="${height * 0.34}" fill="#a1a1aa" font-family="Arial, sans-serif" font-size="${Math.max(10, width * 0.045)}">PROGRESS, NOT LIKES</text></svg>`;
}

async function convert(name, width, height, format, variant = 0) {
  const source = join(temp, `${name}.svg`);
  const target = format === "png" ? join(icons, name) : join(seedAssets, name);
  writeFileSync(source, svg(width, height, variant));
  const image = sharp(source);
  if (format === "jpeg") await image.jpeg({ quality: 55 }).toFile(target);
  else await image.png().toFile(target);
}

await convert("icon-192.png", 192, 192, "png");
await convert("icon-512.png", 512, 512, "png", 1);
await convert("apple-touch-icon.png", 180, 180, "png", 2);
copyFileSync(join(icons, "icon-192.png"), join(root, "public", "favicon.ico"));
for (let index = 1; index <= 8; index += 1) await convert(`checkin-${index}.jpg`, 640, 640, "jpeg", index);
rmSync(temp, { recursive: true, force: true });
