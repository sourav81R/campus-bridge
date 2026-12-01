// Development-only asset preparation; no runtime network dependency.
import fs from "node:fs/promises";
import sharp from "sharp";
const research = JSON.parse(
  await fs.readFile("docs/college-research.json", "utf8"),
);
const items = Object.entries(research).flatMap(([id, college]) =>
  college.imageUrls.map((url, i) => ({ id, url, index: i + 1 })),
);
const results = await Promise.allSettled(
  items.map(async (item) => {
    const response = await fetch(item.url, {
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw Error(`HTTP ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    const metadata = await sharp(bytes, {
      limitInputPixels: 40000000,
    }).metadata();
    if ((metadata.width || 0) < 200 || (metadata.height || 0) < 120)
      throw Error("Image too small");
    const file = `${item.id}-campus-${item.index}.webp`;
    await sharp(bytes)
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toFile(`public/images/${file}`);
    return {
      ...item,
      path: `/images/${file}`,
      width: metadata.width,
      height: metadata.height,
    };
  }),
);
const manifest = results.map((r, i) =>
  r.status === "fulfilled" ? r.value : { ...items[i], error: r.reason.message },
);
await fs.writeFile(
  "docs/college-photo-manifest.json",
  JSON.stringify(manifest, null, 2) + "\n",
);
const ok = manifest.filter((r) => r.path);
const tiles = await Promise.all(
  ok.map(async (r, i) => {
    const thumb = await sharp(`public${r.path}`)
      .resize(280, 180, { fit: "contain", background: "#e8eedf" })
      .png()
      .toBuffer();
    const title = Buffer.from(
      `<svg width="280" height="30"><rect width="280" height="30" fill="white"/><text x="8" y="20" font-family="Arial" font-size="14">${r.id} / ${r.index}</text></svg>`,
    );
    return [
      { input: thumb, top: Math.floor(i / 4) * 210, left: (i % 4) * 280 },
      { input: title, top: Math.floor(i / 4) * 210 + 180, left: (i % 4) * 280 },
    ];
  }),
);
if (ok.length)
  await sharp({
    create: {
      width: 1120,
      height: Math.ceil(ok.length / 4) * 210,
      channels: 3,
      background: "white",
    },
  })
    .composite(tiles.flat())
    .png()
    .toFile("docs/college-photo-review.png");
console.log(JSON.stringify(manifest));
