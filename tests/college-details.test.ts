import { test } from "node:test";
import assert from "node:assert/strict";
import {
  contentSchema,
  collegeDetailsSchema,
  emptyCollegeDetails,
} from "../src/lib/schema";
import { seedContent } from "../src/lib/seed";
import { normalizeContent } from "../src/lib/normalize-content";
import { programmeEnquiry } from "../src/lib/programme-enquiry";
import { subjectStreams } from "../src/lib/subject-streams";

test("subject streams attach named CSE and ECE variants while keeping standalone AI separate", () => {
  const names = [
    "Computer Science and Engineering",
    "CSE in AI-ML",
    "Electronics and Communication Engineering",
    "ECE with AI",
    "Artificial Intelligence and Machine Learning",
  ];
  const result = subjectStreams([
    {
      name: "B.Tech",
      level: "Undergraduate",
      duration: "",
      description: "",
      substreams: names.map((name) => ({ name, description: "" })),
    },
  ]);
  assert.deepEqual(
    result.map((s) => [s.name, s.level, s.substreams.map((b) => b.name)]),
    [
      ["Computer Science and Engineering (CSE)", "B.Tech", ["CSE in AI-ML"]],
      [
        "Electronics and Communication Engineering (ECE)",
        "B.Tech",
        ["ECE with AI"],
      ],
      ["Artificial Intelligence and Machine Learning", "B.Tech", []],
    ],
  );
  assert.deepEqual(subjectStreams(result), result);
});

test("legacy content gains safe defaults without losing its text or images", () => {
  const legacy = JSON.parse(JSON.stringify(seedContent));
  delete legacy.collegeDetailPage;
  for (const college of legacy.colleges) {
    delete college.details;
    college.images = ["/api/images/507f1f77bcf86cd799439011"];
  }
  legacy.colleges[0].description = "Owner-edited overview";
  const original = JSON.stringify(legacy),
    upgraded = normalizeContent(legacy);
  assert.equal(upgraded.colleges[0].description, "Owner-edited overview");
  assert.deepEqual(upgraded.colleges[0].images, [
    "/api/images/507f1f77bcf86cd799439011",
  ]);
  assert.ok(upgraded.colleges[0].details.streams.length > 0);
  assert.ok(upgraded.collegeDetailPage.streams);
  assert.equal(JSON.stringify(legacy), original);
  assert.equal(contentSchema.safeParse(legacy).success, true);
});
test("custom or intentionally empty programme details are never replaced", () => {
  const legacy = JSON.parse(JSON.stringify(seedContent));
  legacy.colleges[0].details = structuredClone(emptyCollegeDetails);
  delete legacy.colleges[1].details;
  legacy.colleges[1].courses = ["Owner-defined course"];
  delete legacy.colleges[2].details;
  legacy.colleges[2].name = "Custom institution";
  const upgraded = normalizeContent(legacy);
  for (const college of upgraded.colleges.slice(0, 3))
    assert.equal(college.details.streams.length, 0);
});
test("programme validation rejects duplicate names and unsafe source links", () => {
  const valid = {
    streams: [{ name: "B.Tech", substreams: [{ name: "Computer Science" }] }],
  };
  assert.equal(collegeDetailsSchema.safeParse(valid).success, true);
  assert.equal(
    collegeDetailsSchema.safeParse({
      ...valid,
      streams: [...valid.streams, ...valid.streams],
    }).success,
    false,
  );
  assert.equal(
    collegeDetailsSchema.safeParse({
      streams: [
        { name: "B.Tech", substreams: [{ name: "CSE" }, { name: "cse" }] },
      ],
    }).success,
    false,
  );
  assert.equal(
    collegeDetailsSchema.safeParse({
      sources: [{ label: "Official", url: "javascript:alert(1)" }],
    }).success,
    false,
  );
});
test("all starter colleges include programmes and at most ten valid album references", () => {
  for (const college of seedContent.colleges) {
    assert.ok(college.details.streams.length > 0, college.name);
    assert.ok(college.images.length <= 10);
    assert.ok(college.details.sources.length > 0);
  }
});
test("programme enquiries prefill only known catalogue selections", () => {
  const college = seedContent.colleges[0],
    stream = college.details.streams.find(
      (s) => s.name.endsWith("(CSE)") && s.substreams.length,
    )!,
    branch = stream.substreams[0];
  const params = new URLSearchParams({
    college: college.id,
    stream: stream.name,
    specialisation: branch.name,
  });
  const result = programmeEnquiry(seedContent, params);
  assert.equal(result.college, college.id);
  assert.ok(result.message.includes(branch.name));
  params.set("specialisation", "Made up branch");
  assert.ok(
    !programmeEnquiry(seedContent, params).message.includes("Made up branch"),
  );
  params.set("stream", "Made up stream");
  assert.equal(programmeEnquiry(seedContent, params).message, "");
  params.set("college", "does-not-exist");
  assert.deepEqual(programmeEnquiry(seedContent, params), {
    college: "",
    message: "",
  });
});
