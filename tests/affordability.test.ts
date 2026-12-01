import { test } from "node:test";
import assert from "node:assert/strict";
import { seedContent } from "../src/lib/seed";
import { contentSchema, enquirySchema } from "../src/lib/schema";
import { programmeEnquiry } from "../src/lib/programme-enquiry";
import { publicContent } from "../src/lib/public-content";
import { normalizeContent } from "../src/lib/normalize-content";
import { pageSections } from "../src/lib/page-builder";

test("content saved before the affordability features still validates with defaults", () => {
  const legacy: Record<string, unknown> = structuredClone(seedContent);
  delete legacy.discover;
  delete legacy.affordability;
  delete legacy.faq;
  delete legacy.shortlist;
  const contact = { ...(legacy.contact as Record<string, unknown>) };
  delete contact.budgetLabel;
  delete contact.budgetOptions;
  legacy.contact = contact;
  const parsed = normalizeContent(legacy);
  assert.ok(parsed.affordability.costRows.length > 0);
  assert.ok(parsed.faq.questions.length > 0);
  assert.ok(parsed.contact.budgetOptions.length > 0);
  assert.equal(parsed.shortlist.label, "Shortlist");
  assert.equal(parsed.colleges.length, seedContent.colleges.length);
});

test("affordability copy never states fees or guarantees", () => {
  const text = JSON.stringify([
    seedContent.affordability,
    seedContent.faq,
    seedContent.discover,
  ]).toLowerCase();
  assert.ok(!/guarantee(d)? (admission|seat|placement)/.test(text));
  assert.ok(!/₹\s?\d/.test(JSON.stringify(seedContent.affordability)));
});

test("budget planner links prefill only bounded whole numbers", () => {
  const ok = programmeEnquiry(
    seedContent,
    new URLSearchParams({ annual: "120000", years: "4" }),
  );
  assert.equal(ok.college, "");
  assert.match(ok.message, /1,20,000 per year/);
  assert.match(ok.message, /4,80,000 over 4 years/);
  for (const [annual, years] of [
    ["<script>", "4"],
    ["12e5", "4"],
    ["-5000", "4"],
    ["0", "4"],
    ["120000", "9"],
    ["120000", "two"],
    ["123456789", "4"],
  ]) {
    assert.equal(
      programmeEnquiry(seedContent, new URLSearchParams({ annual, years }))
        .message,
      "",
      `${annual}/${years}`,
    );
  }
  const college = seedContent.colleges[0];
  const both = programmeEnquiry(
    seedContent,
    new URLSearchParams({
      college: college.id,
      stream: college.details.streams[0].name,
      annual: "90000",
      years: "4",
    }),
  );
  assert.equal(both.college, college.id);
  assert.ok(both.message.includes(college.name));
  assert.ok(both.message.includes("90,000"));
});

test("public pages receive programme names but not long-form college details", () => {
  const site = publicContent(seedContent);
  const before = JSON.stringify(seedContent).length;
  const after = JSON.stringify(site).length;
  assert.ok(after < before, `${after} < ${before}`);
  for (const [i, college] of site.colleges.entries()) {
    const original = seedContent.colleges[i];
    assert.equal(college.details.overview, "");
    assert.deepEqual(college.details.sources, []);
    assert.deepEqual(college.details.information, []);
    assert.deepEqual(college.images, original.images);
    assert.deepEqual(
      college.details.streams.map((s) => s.name),
      original.details.streams.map((s) => s.name),
    );
  }
  assert.ok(contentSchema.safeParse(site).success);
  // Programme prefilling still works from trimmed content.
  const college = site.colleges[0];
  const stream = college.details.streams.find((s) => s.substreams.length)!;
  const result = programmeEnquiry(
    site,
    new URLSearchParams({
      college: college.id,
      stream: stream.name,
      specialisation: stream.substreams[0].name,
    }),
  );
  assert.ok(result.message.includes(stream.substreams[0].name));
});

test("enquiries accept an optional, bounded budget", () => {
  const base = {
    name: "Test Student",
    email: "student@example.com",
    phone: "9876543210",
    college: "jis-college",
    message: "I would like to plan my admission budget.",
    consent: true,
    website: "",
  };
  assert.ok(enquirySchema.safeParse(base).success);
  assert.ok(
    enquirySchema.safeParse({ ...base, budget: "Up to ₹1 lakh per year" })
      .success,
  );
  assert.ok(!enquirySchema.safeParse({ ...base, budget: "x".repeat(81) }).success);
  // The interested college is required.
  assert.ok(!enquirySchema.safeParse({ ...base, college: "" }).success);
  assert.ok(!enquirySchema.safeParse({ ...base, college: "   " }).success);
});

test("home page offers the new sections in a sensible default order", () => {
  const keys: string[] = pageSections.home.map(([key]) => key);
  for (const key of ["stats", "areas", "affordability", "faq"])
    assert.ok(keys.includes(key), key);
  assert.equal(keys[0], "hero");
  assert.equal(keys.at(-1), "cta");
  assert.ok(keys.indexOf("featured") < keys.indexOf("faq"));
});

test("the enquiry message is optional but still bounded", () => {
  const base = {
    name: "Test Student",
    email: "student@example.com",
    phone: "9876543210",
    college: "jis-college",
    consent: true,
    website: "",
  };
  const withoutMessage = enquirySchema.safeParse(base);
  assert.ok(withoutMessage.success);
  assert.equal(withoutMessage.data?.message, "");
  assert.ok(enquirySchema.safeParse({ ...base, message: "" }).success);
  assert.ok(!enquirySchema.safeParse({ ...base, message: "x".repeat(2001) }).success);
});

test("about page content has editable defaults for its new sections", () => {
  const about = seedContent.about;
  assert.ok(about.services.length >= 3);
  assert.ok(about.process.length >= 3);
  assert.ok(about.highlights.length > 0);
  const keys: string[] = pageSections.about.map(([key]) => key);
  for (const key of ["intro", "services", "process", "values", "coverage", "cta"])
    assert.ok(keys.includes(key), key);
  // Content saved before these sections existed still validates.
  const legacy = structuredClone(seedContent) as unknown as {
    about: Record<string, unknown>;
  };
  for (const key of ["services", "process", "highlights", "coverageTitle"])
    delete legacy.about[key];
  assert.ok(contentSchema.safeParse(legacy).success);
});
