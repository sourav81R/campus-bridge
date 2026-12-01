import type { CollegeDetails } from "./schema";

type Stream = CollegeDetails["streams"][number];
const legacyGroups =
  /^(?:B\.Tech|M\.Tech|B\.Sc|M\.Sc|M\.Pharm|Diploma|Certificate|Computer Applications|Business Administration|Pharmacy - (?:Undergraduate|Diploma)|Hospitality(?: and Tourism)? - (?:Undergraduate|Postgraduate))$/i;
const subjects: Record<string, string> = {
  "computer science and engineering": "Computer Science and Engineering (CSE)",
  "electronics and communication engineering":
    "Electronics and Communication Engineering (ECE)",
};
const subjectName = (name: string) => subjects[name.toLowerCase()] ?? name;

/** Convert older qualification buckets into subject streams. Only explicitly
 * named variants are attached to a subject, including variants without a base intake. */
export function subjectStreams(streams: Stream[]): Stream[] {
  const reserved = new Set(
    streams
      .filter(
        (stream) =>
          !stream.substreams.length || !legacyGroups.test(stream.name),
      )
      .map((stream) => stream.name.toLowerCase()),
  );
  const result = streams.flatMap((group) => {
    if (!group.substreams.length || !legacyGroups.test(group.name))
      return [group];
    const bySubject = new Map<string, Stream>();
    for (const entry of group.substreams) {
      const variant = /^(.+?)\s+[-–—]\s+(.+)$/.exec(entry.name);
      const hospitalityDegree = /^Hospitality/i.test(group.name)
        ? variant
        : null;
      const explicit =
        hospitalityDegree || variant?.[2].toLowerCase() === "lateral entry"
          ? null
          : variant;
      const namedVariant =
        /^(Computer Science and Engineering|Electronics and Communication Engineering|CSE|ECE)\s+(?:with|in)\s+.+$/i.exec(
          entry.name,
        );
      const parent =
        hospitalityDegree?.[2] ??
        explicit?.[1] ??
        namedVariant?.[1] ??
        entry.name;
      const base = parent
        .replace(/^CSE$/i, "Computer Science and Engineering")
        .replace(/^ECE$/i, "Electronics and Communication Engineering");
      const key = base.toLowerCase();
      let subject = bySubject.get(key);
      if (!subject) {
        let name = subjectName(base);
        if (reserved.has(name.toLowerCase())) name = `${name} (${group.name})`;
        let distinct = name;
        for (let i = 2; reserved.has(distinct.toLowerCase()); i++)
          distinct = `${name} ${i}`;
        reserved.add(distinct.toLowerCase());
        const qualification =
          hospitalityDegree?.[1] ??
          (/^(Computer Applications|Business Administration|Pharmacy -)/i.test(
            group.name,
          )
            ? base.split(" - ")[0]
            : group.name);
        subject = {
          ...group,
          name: distinct,
          level: qualification,
          substreams: [],
        };
        bySubject.set(key, subject);
      }
      if (explicit || namedVariant) subject.substreams.push(entry);
      else if (entry.description)
        subject.description = [group.description, entry.description]
          .filter(Boolean)
          .join("\n\n");
    }
    return [...bySubject.values()];
  });
  // Preserve large custom catalogues within the existing storage limit.
  return result.length <= 30 ? result : streams;
}
