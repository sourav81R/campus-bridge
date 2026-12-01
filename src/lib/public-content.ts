import { emptyCollegeDetails, type SiteContent } from "./schema";

/**
 * The content a public page sends to the browser.
 *
 * `PublicSite` is a client component, so everything it receives is serialised
 * into the page. Most pages only need each college's card data and programme
 * names (for directory search, the comparison view and enquiry prefilling).
 * Long-form details such as overviews, sources, portal profiles and custom
 * layouts are stripped here; a college detail page passes its own college in
 * full separately.
 */
export function publicContent(content: SiteContent): SiteContent {
  return {
    ...content,
    colleges: content.colleges.map((college) => ({
      ...college,
      details: {
        ...emptyCollegeDetails,
        streams: college.details.streams.map((stream) => ({
          name: stream.name,
          level: stream.level,
          duration: stream.duration,
          description: "",
          substreams: stream.substreams.map((branch) => ({
            name: branch.name,
            description: "",
          })),
        })),
      },
    })),
  };
}
