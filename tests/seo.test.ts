import { test } from "node:test";
import assert from "node:assert/strict";
import { jsonLd } from "../src/lib/json-ld";
import {
  websiteEditorSchema,
  defaultWebsiteEditor,
} from "../src/lib/page-builder";

const lineSeparator = String.fromCharCode(0x2028);

test("structured data cannot close its script tag or inject markup", () => {
  const data = {
    name: "</script><script>alert(1)</script>",
    text: `A & B > C${lineSeparator}next`,
  };
  const html = jsonLd(data);
  for (const char of ["<", ">", "&", lineSeparator])
    assert.equal(html.includes(char), false, `unescaped ${char.charCodeAt(0)}`);
  // Parsers still read exactly the original values.
  assert.deepEqual(JSON.parse(html), data);
});

test("a custom page cannot take the built-in /compare address", () => {
  const page = (slug: string) =>
    websiteEditorSchema.safeParse({
      ...defaultWebsiteEditor,
      pages: [
        {
          slug,
          title: "Page",
          description: "",
          navigation: true,
          published: true,
        },
      ],
    }).success;
  assert.equal(page("compare"), false);
  assert.equal(page("scholarships"), true);
});
