import { contentSchema } from "./schema";
import { seedContent } from "./seed";
import { subjectStreams } from "./subject-streams";

// A read-time upgrade, never a database write. Add only the new details field
// for unchanged, recognised college identities. Existing copy and image albums
// are preserved, including deliberate empty arrays and custom course edits.
export function normalizeContent(input: unknown) {
  if (!input || typeof input !== "object") return contentSchema.parse(input);
  const raw = input as Record<string, unknown>;
  if (!Array.isArray(raw.colleges)) return contentSchema.parse(raw);
  const content = contentSchema.parse({
    ...raw,
    colleges: raw.colleges.map((value) => {
      if (!value || typeof value !== "object") return value;
      const college = value as Record<string, unknown>;
      const original = seedContent.colleges.find(
        (c) => c.id === college.id && c.name === college.name,
      );
      if (!original) return college;
      const details = college.details;
      const { information, profiles } = original.details;
      if (
        details === undefined &&
        JSON.stringify(original.courses) === JSON.stringify(college.courses)
      ) {
        return {
          ...college,
          details: { ...structuredClone(original.details), photoCredits: [] },
        };
      }
      if (
        details !== undefined &&
        (!details || typeof details !== "object" || Array.isArray(details))
      )
        return college;
      return { ...college, details: { information, profiles, ...details } };
    }),
  });
  return {
    ...content,
    colleges: content.colleges.map((college) => ({
      ...college,
      details: {
        ...college.details,
        streams: subjectStreams(college.details.streams),
      },
    })),
  };
}
