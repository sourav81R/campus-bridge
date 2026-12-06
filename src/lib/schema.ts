import { z } from "zod";
import {
  contactChannelsSchema,
  defaultContactChannels,
} from "./contact-channels";
import {
  defaultWebsiteEditor,
  websiteEditorSchema,
  emptyLayout,
  collegeLayoutSchema,
} from "./page-builder";
import {
  aboutExtrasShape,
  affordabilitySchema,
  heroExtrasShape,
  defaultAffordability,
  defaultBudgetOptions,
  defaultDiscover,
  defaultFaq,
  defaultShortlist,
  discoverSchema,
  faqSchema,
  shortlistSchema,
} from "./site-extras";
export const safeLink = z
  .string()
  .max(1000)
  .refine(
    (v) =>
      /^\/(?!\/)/.test(v) ||
      /^https:\/\//.test(v) ||
      /^mailto:[^\s]+$/.test(v) ||
      /^tel:\+?[\d -]+$/.test(v),
    "Use a relative path, HTTPS, email, or telephone link",
  );
export const imageUrl = z
  .string()
  .max(1000)
  .refine(
    (v) => /^\/(?!\/)/.test(v) || /^https:\/\//.test(v),
    "Use a local path or HTTPS image",
  );
const text = z.string().trim().min(1).max(3000);
const copy = z.string().trim().max(3000);
const optionalImage = z.union([imageUrl, z.literal("")]);
const optionalLink = z.union([safeLink, z.literal("")]);
const optionalCopy = z.string().trim().max(8000).default("");
export const streamSchema = z
  .object({
    name: text,
    level: z.string().trim().max(120).default(""),
    duration: z.string().trim().max(120).default(""),
    description: optionalCopy,
    substreams: z
      .array(z.object({ name: text, description: optionalCopy }))
      .max(50)
      .default([]),
  })
  .refine(
    (value) =>
      new Set(value.substreams.map((s) => s.name.toLowerCase())).size ===
      value.substreams.length,
    "Sub-stream names must be unique within a stream",
  );
export const collegeDetailsSchema = z
  .object({
    overview: optionalCopy,
    facts: z
      .array(z.object({ label: text, value: text }))
      .max(12)
      .default([]),
    streams: z.array(streamSchema).max(30).default([]),
    admissions: optionalCopy,
    layout: collegeLayoutSchema.default(emptyLayout),
    information: z
      .array(
        z.object({
          title: text,
          body: text,
          sourceUrl: z.url().startsWith("https://"),
          sourceLabel: text,
          asOf: z.string().max(160).default(""),
        }),
      )
      .max(24)
      .default([]),
    profiles: z
      .array(
        z.object({
          portal: z.enum([
            "Collegedunia",
            "Shiksha",
            "Careers360",
            "CollegeDekho",
          ]),
          url: z.url().startsWith("https://"),
        }),
      )
      .max(4)
      .default([]),
    photoCredits: z
      .array(z.object({ label: text, url: z.url().startsWith("https://") }))
      .max(10)
      .default([]),
    sources: z
      .array(z.object({ label: text, url: z.url().startsWith("https://") }))
      .max(20)
      .default([]),
  })
  .refine(
    (value) =>
      new Set(value.streams.map((s) => s.name.toLowerCase())).size ===
      value.streams.length,
    "Stream names must be unique",
  );
export const emptyCollegeDetails = {
  overview: "",
  facts: [],
  streams: [],
  admissions: "",
  layout: emptyLayout,
  information: [],
  profiles: [],
  photoCredits: [],
  sources: [],
};
export const defaultCollegeDetailLabels = {
  eyebrow: "FIND YOUR PLACE. SHAPE YOUR FUTURE.",
  overview: "The campus, at a glance",
  gallery: "Life on campus",
  streams: "Find your field of study",
  admissions: "Your admission journey",
  overviewTab: "Overview",
  galleryTab: "Campus photos",
  streamsTab: "Streams & sub-streams",
  admissionsTab: "Admissions",
  informationTab: "Fees & campus life",
  informationTitle: "A closer look at your options",
  informationDescription:
    "Compare admission routes, campus facilities and published fee information. Check the intake year and what each fee includes.",
  profilesTitle: "Explore independent college profiles",
  profilesDescription:
    "Read the original listings and student perspectives on these education portals. Portal information may differ from the institution's latest notices.",
  photoCreditsLabel: "Photo sources",
  galleryDescription:
    "Take a closer look at the spaces that could become part of your everyday life.",
  streamsDescription:
    "Choose a main stream to see its qualification and any listed specialisations.",
  searchPlaceholder: "Search a stream or specialisation",
  noStreams:
    "Detailed programme information will be added here. Contact the college to confirm available branches.",
  noMatches:
    "No programmes match your search. Try another course or specialisation.",
  programmeEnquiry: "Ask about this programme",
  clearSearch: "Clear search",
  quickTitle: "Make your next step count.",
  quickDescription:
    "Discuss course choices, eligibility and the complete cost of your education.",
  affiliation: "Affiliation",
  location: "Location",
  studyArea: "Study area",
  streamCount: "programme streams",
  branchCount: "branches & specialisations",
  photoCount: "campus photographs",
  sourceTitle: "Check with the institution",
  sourceDescription:
    "Programme information is based on the sources below. Availability, approvals, entry routes and fees can change.",
  admissionsDefault:
    "Ask the institution for the current eligibility criteria, admission route, required documents and a written fee breakdown for your chosen programme. Admission is subject to official rules and availability.",
  noPhotos: "Campus photographs will appear here when added.",
  openPhoto: "Open campus photograph",
  thumbnail: "Show campus photograph",
  galleryNote: "Campus photographs · campus and student life",
  enquiryPrompt: "I would like to know more about",
  backToAll: "Back to all colleges",
};
const collegeDetailLabelsSchema = z.object(
  Object.fromEntries(
    Object.entries(defaultCollegeDetailLabels).map(([key, value]) => [
      key,
      text.default(value),
    ]),
  ) as Record<
    keyof typeof defaultCollegeDetailLabels,
    z.ZodDefault<typeof text>
  >,
);
export type CollegeDetails = z.infer<typeof collegeDetailsSchema>;
export const collegeSchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(100),
  name: text,
  shortName: text,
  location: text,
  category: z.enum(["Engineering", "Pharmacy", "Hospitality"]),
  description: text,
  affiliation: text,
  website: z.url().startsWith("https://"),
  courses: z.array(text).min(1).max(30),
  images: z.array(imageUrl).max(10),
  featured: z.boolean(),
  details: collegeDetailsSchema.default(emptyCollegeDetails),
});
export const contentSchema = z
  .object({
    brand: text,
    contactChannels: contactChannelsSchema.default(defaultContactChannels),
    editor: websiteEditorSchema.default(defaultWebsiteEditor),
    brandLogo: optionalImage.default("/Campus%20Bridge.png"),
    tagline: copy,
    announcement: copy,
    nav: z.object({
      home: copy,
      about: copy,
      colleges: copy,
      gallery: copy,
      contact: copy,
    }),
    labels: z.object({
      region: text,
      noteTitle: text,
      noteBody: text,
      imageBadge: text,
      imageBadgeAccent: text,
      floatingTitle: text,
      floatingBody: text,
      trustTitle: text,
      trustAccent: text,
      trustInstitutions: text,
      trustPathways: text,
      trustGuidance: text,
      footerConnect: text,
      collegeCount: text,
      photoCount: text,
      contactArt: text,
      contactArtAccent: text,
      successTitle: text,
      namePlaceholder: text,
      phonePlaceholder: text,
      emailPlaceholder: text,
      messagePlaceholder: text,
      exploringOption: text,
      collegePlaceholder: text.default("Select a college"),
      requiredNote: text.default("Required fields"),
      sending: text,
      skipContent: text,
      previousPhoto: text,
      nextPhoto: text,
      footerLinks: text.default("Useful links"),
      enquiryError: text.default(
        "Unable to send your enquiry. Please try again later.",
      ),
      enquiryTooLarge: text.default(
        "Your enquiry is too large. Please shorten your message.",
      ),
      enquiryTooMany: text.default(
        "Too many enquiries from this email. Please try again in an hour.",
      ),
      notFoundEyebrow: text.default("404"),
      notFoundTitle: text.default("A different path awaits."),
      notFoundBody: text.default("This page could not be found."),
      notFoundButton: text.default("Back to home"),
    }),
    hero: z.object({
      eyebrow: copy,
      title: copy,
      accent: copy,
      description: copy,
      image: optionalImage,
      primaryLabel: copy,
      primaryHref: optionalLink,
      secondaryLabel: copy,
      secondaryHref: optionalLink,
      imageCaption: copy,
      ...heroExtrasShape,
    }),
    home: z.object({
      collegesEyebrow: copy,
      collegesTitle: copy,
      collegesDescription: copy,
      collegesLink: copy,
      stepsEyebrow: copy,
      stepsTitle: copy,
      steps: z.array(z.object({ title: copy, body: copy })).max(12),
    }),
    about: z.object({
      eyebrow: copy,
      title: copy,
      description: copy,
      image: optionalImage,
      missionTitle: copy,
      mission: copy,
      values: z.array(z.object({ title: copy, body: copy })).max(12),
      ...aboutExtrasShape,
    }),
    collegesPage: z.object({ eyebrow: copy, title: copy, description: copy }),
    collegeDetailPage: collegeDetailLabelsSchema.default(
      defaultCollegeDetailLabels,
    ),
    gallery: z.object({ eyebrow: copy, title: copy, description: copy }),
    contact: z.object({
      eyebrow: copy,
      title: copy,
      description: copy,
      email: z.union([z.email(), z.literal("")]),
      phone: z.string().max(40),
      address: copy,
      formTitle: text,
      submitLabel: text,
      budgetLabel: text.default("Approximate annual budget (optional)"),
      budgetOptions: z
        .array(z.string().trim().min(1).max(80))
        .max(10)
        .default(defaultBudgetOptions),
    }),
    discover: discoverSchema.default(defaultDiscover),
    affordability: affordabilitySchema.default(defaultAffordability),
    faq: faqSchema.default(defaultFaq),
    shortlist: shortlistSchema.default(defaultShortlist),
    cta: z.object({
      title: copy,
      description: copy,
      label: copy,
      href: optionalLink,
    }),
    footer: z.object({ description: copy, disclaimer: copy, copyright: copy }),
    ui: z.object({
      searchPlaceholder: text,
      allColleges: text,
      allCategories: text,
      viewCollege: text,
      enquire: text,
      officialWebsite: text,
      noResults: text,
      galleryEmpty: text,
      back: text,
      close: text,
      nameLabel: text,
      emailLabel: text,
      phoneLabel: text,
      collegeLabel: text,
      messageLabel: text,
      consentLabel: text,
      successMessage: text,
      menuLabel: text,
      adminLabel: copy,
      loadMore: text,
    }),
    colleges: z.array(collegeSchema).max(100),
  })
  .refine(
    (v) => new Set(v.colleges.map((c) => c.id)).size === v.colleges.length,
    "College IDs must be unique",
  );
export type SiteContent = z.infer<typeof contentSchema>;
export type College = z.infer<typeof collegeSchema>;
export const enquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  phone: z
    .string()
    .regex(/^\+?[\d\s()-]{10,18}$/, "Enter a valid phone number"),
  college: z.string().trim().min(1, "Choose a college").max(200),
  message: z.string().trim().max(2000).default(""),
  budget: z.string().trim().max(80).optional(),
  consent: z.literal(true),
  website: z.string().max(0),
  turnstileToken: z.string().max(2048).optional(),
});
