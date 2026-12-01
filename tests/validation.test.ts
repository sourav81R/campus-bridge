import { test } from "node:test";
import assert from "node:assert/strict";
import { contentSchema, enquirySchema } from "../src/lib/schema";
import { seedContent } from "../src/lib/seed";
test("starter content is valid", () =>
  assert.equal(contentSchema.safeParse(seedContent).success, true));
test("college albums reject more than ten images", () => {
  const data = structuredClone(seedContent);
  data.colleges[0].images = Array(11).fill("/images/campus.webp");
  assert.equal(contentSchema.safeParse(data).success, false);
  data.colleges[0].images.pop();
  assert.equal(contentSchema.safeParse(data).success, true);
});
test("content rejects script links and protocol-relative images", () => {
  const data = structuredClone(seedContent);
  data.hero.primaryHref = "javascript:alert(1)";
  assert.equal(contentSchema.safeParse(data).success, false);
  data.hero.primaryHref = "/colleges";
  data.hero.image = "//malicious.example/a.png";
  assert.equal(contentSchema.safeParse(data).success, false);
});
test("college IDs must be unique", () => {
  const data = structuredClone(seedContent);
  data.colleges.push(data.colleges[0]);
  assert.equal(contentSchema.safeParse(data).success, false);
});
test("enquiry requires consent and rejects honeypot submissions", () => {
  const data = {
    name: "Test Student",
    email: "student@example.com",
    phone: "+919876543210",
    college: "jis-college",
    message: "Please help me explore courses.",
    consent: true,
    website: "",
  };
  assert.equal(enquirySchema.safeParse(data).success, true);
  assert.equal(
    enquirySchema.safeParse({ ...data, consent: false }).success,
    false,
  );
  assert.equal(
    enquirySchema.safeParse({ ...data, website: "spam" }).success,
    false,
  );
});
