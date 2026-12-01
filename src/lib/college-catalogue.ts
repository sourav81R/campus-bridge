import research from "../../docs/college-research.json";
import photoManifest from "../../docs/college-photo-manifest.json";
import portalCatalogue from "../../docs/portal-catalogue.json";
import portalPhotoManifest from "../../docs/portal-photo-manifest.json";
import { collegeDetailsSchema, type CollegeDetails } from "./schema";
import { subjectStreams } from "./subject-streams";

const catalogue = research as Record<
  string,
  {
    overview: string;
    streams: { name: string; substreams: string[] }[];
    sourceUrls: string[];
  }
>;
const portalDetails: Record<string, unknown> = portalCatalogue;
export function catalogueDetails(id: string): CollegeDetails {
  const entry = catalogue[id];
  if (!entry) return collegeDetailsSchema.parse({});
  const details = collegeDetailsSchema.parse({
    ...(portalDetails[id] as Partial<CollegeDetails> | undefined),
    overview: entry.overview,
    streams: entry.streams.map((stream) => ({
      name: stream.name,
      duration:
        id === "gmit" && stream.name === "B.Tech"
          ? "4 years"
          : id === "gmit" && stream.name === "Diploma"
            ? "3 years"
            : "",
      level: /^M\.|Postgraduate/.test(stream.name)
        ? "Postgraduate"
        : /^B\.|Undergraduate/.test(stream.name)
          ? "Undergraduate"
          : /Diploma/.test(stream.name)
            ? "Diploma"
            : /Certificate/.test(stream.name)
              ? "Certificate"
              : "Degree programmes",
      description: /Diploma|Certificate/.test(stream.name)
        ? "Confirm the relevant awarding body and approval for this programme. Diploma and certificate routes may have a different affiliation from MAKAUT degree courses."
        : "",
      substreams: stream.substreams.map((name) => ({ name })),
    })),
    sources: entry.sourceUrls.map((url, i) => ({
      label:
        i === 0
          ? "Official programme information"
          : `Institution reference ${i + 1}`,
      url,
    })),
  });
  return { ...details, streams: subjectStreams(details.streams) };
}
// Only photographs reviewed as campus/lab/student-life images are published.
// Posters, recruiter logos and failed downloads are excluded.
export function cataloguePhotos(id: string): string[] {
  return [...photoManifest, ...portalPhotoManifest].flatMap((photo) =>
    photo.id === id && typeof photo.path === "string" ? [photo.path] : [],
  );
}

/** Photographs credited to an education portal (they need a visible credit). */
export function cataloguePortalPhotos(id: string): string[] {
  return portalPhotoManifest.flatMap((photo) =>
    photo.id === id && typeof photo.path === "string" ? [photo.path] : [],
  );
}

export function cataloguePhotoCredits(id: string, images: string[]) {
  return portalPhotoManifest.some(
    (photo) => photo.id === id && images.includes(photo.path),
  )
    ? catalogueDetails(id).photoCredits
    : [];
}
