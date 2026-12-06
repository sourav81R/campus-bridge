/**
 * Responsive sizes for photographs stored in GridFS (`/api/images/<id>`).
 *
 * The image route serves a resized WebP for `?w=` in IMAGE_WIDTHS, so a card
 * on a phone downloads a 640 px image instead of the 1800 px original. Other
 * sources (admin-entered HTTPS URLs, bundled starter photos) are left alone.
 * Shared by the browser components and the image route, so it must stay free
 * of server-only imports.
 */
export const IMAGE_WIDTHS = [320, 640, 960, 1280] as const;
export type ImageWidth = (typeof IMAGE_WIDTHS)[number];

const STORED = /^\/api\/images\/[a-f0-9]{24}$/;

/** Common `sizes` values, matching the site's layouts. */
export const SIZES = {
  /** Cards and gallery tiles: 1 column on phones, 2 on tablets, 3+ on desktop. */
  card: "(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 33vw",
  /** Large feature photo beside other content. */
  feature: "(max-width: 760px) 100vw, 60vw",
  /** Half-width photo (about page, compare columns). */
  half: "(max-width: 760px) 100vw, 50vw",
  /** Full-screen viewers and hero backgrounds. */
  full: "100vw",
  /** Small thumbnails. */
  thumb: "120px",
} as const;

export function isStoredImage(src: string) {
  return STORED.test(src);
}

/**
 * `srcSet`/`sizes` attributes for an <img>, or nothing for images we cannot
 * resize. `src` stays the original, which old browsers use.
 */
export function responsiveImage(
  src: string | undefined,
  sizes: string,
): { srcSet?: string; sizes?: string } {
  if (!src || !isStoredImage(src)) return {};
  return {
    srcSet: [
      ...IMAGE_WIDTHS.map((width) => `${src}?w=${width} ${width}w`),
      `${src} 1800w`,
    ].join(", "),
    sizes,
  };
}
