/**
 * Serialise structured data for a `<script type="application/ld+json">` tag.
 *
 * `JSON.stringify` leaves `<`, `>` and `&` untouched, so admin-edited text such
 * as `</script>` could end the tag early and inject markup. Escaping them (and
 * the U+2028/U+2029 line separators) as JSON Unicode escapes keeps the data
 * identical for parsers and safe inside HTML.
 */
const unsafeCodes = [0x3c, 0x3e, 0x26, 0x2028, 0x2029]; // < > & LS PS
const unsafe = new RegExp(
  `[${unsafeCodes.map((code) => String.fromCharCode(code)).join("")}]`,
  "g",
);
const backslash = String.fromCharCode(0x5c);
export function jsonLd(data: unknown) {
  return JSON.stringify(data).replace(
    unsafe,
    (char) =>
      `${backslash}u${char.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}
