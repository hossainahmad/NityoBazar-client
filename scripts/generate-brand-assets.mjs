/**
 * Generates every NityoBazar brand asset from the single approved logo source.
 *
 *   brand/source/nityobazar-logo-original.png
 *     -> client/public/brand/nityobazar-logo.png        (trimmed full logo, light surfaces)
 *     -> client/public/brand/nityobazar-logo-light.png  (reversed lockup, dark surfaces)
 *     -> client/public/brand/nityobazar-mark.png        (shopping-bag + leaf mark only)
 *     -> client/public/brand/icon-192.png / icon-512.png / icon-maskable-512.png
 *     -> client/public/brand/og-default.png
 *     -> client/src/app/icon.png / apple-icon.png
 *
 * Run from the repository root:  npm run brand:assets
 * Never redesigns the logo — it only trims, crops, recolours for dark surfaces
 * and composes platform icons from the provided artwork.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(clientRoot, "..");
const source = path.join(repoRoot, "brand", "source", "nityobazar-logo-original.png");
const publicBrandDir = path.join(clientRoot, "public", "brand");
const appDir = path.join(clientRoot, "src", "app");

const BRAND = {
  cream: "#F4F5EB",
  forest: "#174B32",
  forestDeep: "#0B261A",
  leaf: "#69A96B",
  lightLeaf: "#8FD096",
  gold: "#F2B84B",
  lightCream: "#F4F5EB",
};

/** Finds the tight bounding box of pixels with meaningful alpha. */
function alphaBounds(data, width, height) {
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  return { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/**
 * The provided artwork has a clean empty gap between the cart/leaf mark and
 * the "NityoBazar" wordmark. We locate that gap instead of hardcoding pixels.
 */
function findMarkBoundary(data, width, bounds) {
  const occupied = new Array(bounds.width).fill(false);
  const endX = bounds.left + bounds.width;

  for (let y = bounds.top; y < bounds.top + bounds.height; y += 1) {
    for (let x = bounds.left; x < endX; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        occupied[x - bounds.left] = true;
      }
    }
  }

  const searchStart = Math.floor(bounds.width * 0.18);
  const searchEnd = Math.floor(bounds.width * 0.45);
  let runStart = -1;
  let best = { start: 0, length: 0 };

  for (let i = searchStart; i <= searchEnd; i += 1) {
    if (!occupied[i]) {
      if (runStart === -1) runStart = i;
    } else if (runStart !== -1) {
      const length = i - runStart;
      if (length > best.length) best = { start: runStart, length };
      runStart = -1;
    }
  }

  if (best.length < 8) {
    throw new Error("Could not locate the gap between the brand mark and wordmark.");
  }

  return best.start;
}

/**
 * Recolours the artwork for dark surfaces:
 *  - near-black greens (the "Nityo" wordmark and tagline) become soft cream
 *  - saturated bright greens (leaves / "Bazar") become a lighter fresh green
 *  - orange/gold swooshes become the brand Warm Gold
 * Alpha (anti-aliasing) is preserved untouched.
 */
function recolourForDarkSurface(data) {
  const output = Buffer.from(data);

  for (let i = 0; i < output.length; i += 4) {
    if (output[i + 3] === 0) continue;

    const r = output[i];
    const g = output[i + 1];
    const b = output[i + 2];
    let hex;

    if (r > 170 && g > 70 && g < 190 && b < 90) {
      hex = BRAND.gold;
    } else if (g > 115 && r < 130) {
      hex = BRAND.lightLeaf;
    } else {
      hex = BRAND.lightCream;
    }

    output[i] = Number.parseInt(hex.slice(1, 3), 16);
    output[i + 1] = Number.parseInt(hex.slice(3, 5), 16);
    output[i + 2] = Number.parseInt(hex.slice(5, 7), 16);
  }

  return output;
}

async function build() {
  await Promise.all([
    mkdir(publicBrandDir, { recursive: true }),
    mkdir(appDir, { recursive: true }),
  ]);

  const { data, info } = await sharp(source)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const bounds = alphaBounds(data, info.width, info.height);
  const markBoundary = findMarkBoundary(data, info.width, bounds);

  const trimmed = await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .extract(bounds)
    .png()
    .toBuffer();

  const trimmedMeta = await sharp(trimmed).metadata();

  // 1. Full logo for light surfaces
  const logoWidth = 1200;
  const logoBuffer = await sharp(trimmed)
    .resize({ width: logoWidth, withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toBuffer();
  const logoMeta = await sharp(logoBuffer).metadata();
  await writeFile(path.join(publicBrandDir, "nityobazar-logo.png"), logoBuffer);

  // 2. Full logo reversed for dark surfaces
  const lightRaw = recolourForDarkSurface(data);
  const lightFull = await sharp(lightRaw, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .extract(bounds)
    .png()
    .toBuffer();
  const lightBuffer = await sharp(lightFull)
    .resize({ width: logoWidth, withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toBuffer();
  await writeFile(path.join(publicBrandDir, "nityobazar-logo-light.png"), lightBuffer);

  // 3. Mark only (shopping bag + leaves), cropped at the detected gap
  const markWidth = markBoundary;
  const markExtract = { left: 0, top: 0, width: markWidth, height: bounds.height };
  const markBuffer = await sharp(trimmed)
    .extract(markExtract)
    .png({ compressionLevel: 9 })
    .toBuffer();
  const markMeta = await sharp(markBuffer).metadata();
  await writeFile(path.join(publicBrandDir, "nityobazar-mark.png"), markBuffer);

  const lightMarkExtract = {
    left: bounds.left,
    top: bounds.top,
    width: markWidth,
    height: bounds.height,
  };
  const lightMarkBuffer = await sharp(lightRaw, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .extract(lightMarkExtract)
    .png()
    .toBuffer();

  // 4. App icons: cream tile + mark, sized optically for small favicons
  async function renderIcon(size, { markRatio = 0.72, background = BRAND.cream, mark = markBuffer, radius = 0 } = {}) {
    const targetWidth = Math.round(size * markRatio);
    const resizedMark = await sharp(mark)
      .resize({ width: targetWidth, withoutEnlargement: false })
      .toBuffer();
    const resizedMeta = await sharp(resizedMark).metadata();
    const left = Math.round((size - resizedMeta.width) / 2);
    const top = Math.round((size - resizedMeta.height) / 2);

    const backgroundSvg = radius > 0
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect x="0" y="0" width="${size}" height="${size}" rx="${radius}" fill="${background}"/></svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect x="0" y="0" width="${size}" height="${size}" fill="${background}"/></svg>`;

    return sharp(Buffer.from(backgroundSvg))
      .composite([{ input: resizedMark, left, top }])
      .png({ compressionLevel: 9 })
      .toBuffer();
  }

  await Promise.all([
    writeFile(path.join(publicBrandDir, "icon-192.png"), await renderIcon(192)),
    writeFile(path.join(publicBrandDir, "icon-512.png"), await renderIcon(512)),
    writeFile(
      path.join(publicBrandDir, "icon-maskable-512.png"),
      await renderIcon(512, { markRatio: 0.56, background: BRAND.forestDeep, mark: lightMarkBuffer }),
    ),
    writeFile(path.join(appDir, "icon.png"), await renderIcon(96, { markRatio: 0.8, radius: 22 })),
    writeFile(path.join(appDir, "apple-icon.png"), await renderIcon(180)),
  ]);

  // 5. Default Open Graph card (1200x630)
  const ogBackground = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
      <rect width="1200" height="630" fill="${BRAND.cream}"/>
      <circle cx="1090" cy="560" r="280" fill="#E3EDE0"/>
      <circle cx="120" cy="70" r="190" fill="#EAF2E4"/>
      <circle cx="1096" cy="108" r="22" fill="${BRAND.gold}"/>
      <circle cx="1012" cy="160" r="8" fill="${BRAND.leaf}"/>
      <rect x="36" y="36" width="1128" height="558" rx="36" fill="none" stroke="${BRAND.forest}" stroke-opacity="0.14" stroke-width="2"/>
    </svg>
  `);
  const ogLogo = await sharp(trimmed).resize({ width: 780 }).toBuffer();
  const ogMeta = await sharp(ogLogo).metadata();
  const ogBuffer = await sharp(ogBackground)
    .composite([
      {
        input: ogLogo,
        left: Math.round((1200 - ogMeta.width) / 2),
        top: Math.round((630 - ogMeta.height) / 2),
      },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer();
  await writeFile(path.join(publicBrandDir, "og-default.png"), ogBuffer);

  console.log("Brand assets generated:");
  console.table([
    { asset: "nityobazar-logo.png", dimensions: `${logoMeta.width}x${logoMeta.height}` },
    { asset: "nityobazar-logo-light.png", dimensions: `${logoMeta.width}x${logoMeta.height}` },
    { asset: "nityobazar-mark.png", dimensions: `${markMeta.width}x${markMeta.height}` },
    { asset: "icon-192.png / icon-512.png / icon-maskable-512.png", dimensions: "square" },
    { asset: "src/app/icon.png (96) / apple-icon.png (180)", dimensions: "square" },
    { asset: "og-default.png", dimensions: "1200x630" },
  ]);
  console.log(`Source artwork trimmed from ${info.width}x${info.height} to ${trimmedMeta.width}x${trimmedMeta.height}; mark width ${markWidth}px.`);
}

build().catch((error) => {
  console.error(error);
  process.exit(1);
});
