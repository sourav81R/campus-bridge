import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EditableLayout } from "../src/components/editable-layout";
import {
  websiteEditorSchema,
  defaultWebsiteEditor,
} from "../src/lib/page-builder";
import { normalizeContent } from "../src/lib/normalize-content";
import { seedContent } from "../src/lib/seed";

const id = "347262ca-2b49-4c31-9025-eb01e897f3a5";
const section = {
  id,
  title: "Scholarship guidance",
  body: "Bring your paperwork",
  image: "/images/admissions.webp",
  alt: "Admissions desk",
  buttonLabel: "Talk to admissions",
  buttonHref: "/contact",
  style: "split" as const,
  visible: true,
};

test("older saved records retain built-in pages and gain CMS defaults", () => {
  const { editor: _, ...old } = seedContent;
  const restored = normalizeContent(old);
  assert.deepEqual(restored.editor, defaultWebsiteEditor);
  assert.equal(restored.editor.visibility.enquiryForm, true);
});

test("public layout renders added content and honours order, visibility, and deletions", () => {
  const builtIns = {
    hero: createElement("p", null, "Hero content"),
    steps: createElement("p", null, "Hidden steps"),
  };
  const layout = {
    order: [id, "steps", "hero", "stale-key"],
    hidden: ["steps"],
    sections: [section],
  };
  const render = (sections: typeof layout.sections) =>
    renderToStaticMarkup(
      createElement(EditableLayout, {
        layout: { ...layout, sections },
        builtIns,
      }),
    );
  const html = render([section]);
  assert.ok(
    html.includes(section.title) &&
      html.indexOf(section.title) < html.indexOf("Hero content"),
  );
  assert.match(html, /alt="Admissions desk"/);
  assert.match(html, /href="\/contact"/);
  assert.doesNotMatch(html, /Hidden steps/);
  assert.doesNotMatch(
    render([{ ...section, visible: false }]),
    /Scholarship guidance/,
  );
  assert.doesNotMatch(render([]), /Scholarship guidance/);
});

test("page settings reject reserved routes, duplicate sections and unsafe destinations", () => {
  assert.equal(
    websiteEditorSchema.safeParse({
      ...defaultWebsiteEditor,
      pages: [
        {
          slug: "admin",
          title: "Admin",
          description: "",
          navigation: true,
          published: true,
        },
      ],
    }).success,
    false,
  );
  assert.equal(
    websiteEditorSchema.safeParse({
      ...defaultWebsiteEditor,
      layouts: {
        home: { order: [], hidden: [], sections: [section, section] },
      },
    }).success,
    false,
  );
  assert.equal(
    websiteEditorSchema.safeParse({
      ...defaultWebsiteEditor,
      layouts: {
        home: {
          order: [],
          hidden: [],
          sections: [{ ...section, buttonHref: "javascript:alert(1)" }],
        },
      },
    }).success,
    false,
  );
});
