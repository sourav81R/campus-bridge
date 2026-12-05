import { z } from "zod";

export const pageSections = {
  home: [
    ["hero", "Hero"],
    ["trust", "Highlights"],
    ["stats", "Group at a glance"],
    ["featured", "Featured colleges"],
    ["areas", "Study areas"],
    ["affordability", "Affordability & budget planner"],
    ["steps", "Admission steps"],
    ["faq", "Frequently asked questions"],
    ["cta", "Call to action"],
  ],
  about: [
    ["intro", "Introduction"],
    ["mission", "Mission"],
    ["services", "How we help"],
    ["process", "How it works"],
    ["values", "Values"],
    ["coverage", "Colleges we cover"],
    ["cta", "Call to action"],
  ],
  colleges: [
    ["directory", "College directory"],
    ["cta", "Call to action"],
  ],
  gallery: [
    ["gallery", "Campus gallery"],
    ["cta", "Call to action"],
  ],
  contact: [["contact", "Contact and enquiry form"]],
  college: [
    ["overview", "Overview"],
    ["programmes", "Streams"],
    ["college-information", "Fees and campus life"],
    ["campus-gallery", "Campus photos"],
    ["admissions", "Admissions"],
  ],
} as const;

export const defaultVisibility = {
  announcement: true,
  logo: true,
  navigation: true,
  headerButton: true,
  footer: true,
  footerLogo: true,
  footerNavigation: true,
  enquiryForm: true,
  collegeSidebar: true,
};
const visibilitySchema = z.object({
  announcement: z.boolean().default(true),
  logo: z.boolean().default(true),
  navigation: z.boolean().default(true),
  headerButton: z.boolean().default(true),
  footer: z.boolean().default(true),
  footerLogo: z.boolean().default(true),
  footerNavigation: z.boolean().default(true),
  enquiryForm: z.boolean().default(true),
  collegeSidebar: z.boolean().default(true),
});
const target = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]{0,79}$/)
  .refine((value) => value !== "constructor" && value !== "prototype");
const description = z.string().max(8000);
const url = z
  .string()
  .max(1000)
  .refine(
    (value) =>
      value === "" ||
      (/^\/(?![/\\])/.test(value) && !value.includes("\\")) ||
      /^https:\/\/[^\s]+$/.test(value),
    "Use a site path or HTTPS URL",
  );
const sectionSchema = z
  .object({
    id: z.string().uuid(),
    title: z.string().max(160),
    body: description,
    image: url,
    alt: z.string().max(220),
    buttonLabel: z.string().max(120),
    buttonHref: url,
    style: z.enum(["plain", "panel", "split"]),
    visible: z.boolean(),
  })
  .refine(
    (section) =>
      !section.visible ||
      !!(
        section.title.trim() ||
        section.body.trim() ||
        section.image ||
        (section.buttonLabel && section.buttonHref)
      ),
    "Add some content or hide the section",
  );
export const collegeLayoutSchema = z
  .object({
    order: z.array(z.string().max(80)).max(50),
    hidden: z.array(z.string().max(80)).max(25),
    sections: z.array(sectionSchema).max(24),
  })
  .refine(
    (layout) =>
      new Set(layout.sections.map((section) => section.id)).size ===
      layout.sections.length,
    "Section IDs must be unique",
  );
export const emptyLayout = {
  order: [],
  hidden: [],
  sections: [],
} satisfies z.infer<typeof collegeLayoutSchema>;
export type PageLayout = z.infer<typeof collegeLayoutSchema>;
export type ContentSection = z.infer<typeof sectionSchema>;

export const websiteEditorSchema = z
  .object({
    layouts: z.record(target, collegeLayoutSchema),
    pages: z
      .array(
        z.object({
          slug: target,
          title: z.string().trim().min(1).max(120),
          description: z.string().max(300),
          navigation: z.boolean(),
          published: z.boolean(),
        }),
      )
      .max(20),
    visibility: visibilitySchema,
    copy: z
      .object({
        aboutImageAlt: z.string().max(220),
        mainNavigation: z.string().min(1).max(120),
        collegeNavigation: z.string().min(1).max(120),
        breadcrumbNavigation: z.string().min(1).max(120),
      })
      .default({
        aboutImageAlt: "JIS Group campus",
        mainNavigation: "Main navigation",
        collegeNavigation: "College sections",
        breadcrumbNavigation: "Breadcrumb",
      }),
    metadata: z
      .object({
        title: z.string().max(160),
        description: z.string().max(300),
        favicon: url,
      })
      .default({
        title: "CampusBridge | Your next chapter starts here",
        description:
          "Explore JIS Group colleges, discover campuses, and get independent admission guidance with a focus on affordability.",
        favicon: "/favicon.ico",
      }),
  })
  .superRefine(({ pages }, context) => {
    const used = new Set([
      "home",
      "about",
      "colleges",
      "gallery",
      "contact",
      "college",
      "compare",
      "admin",
      "api",
    ]);
    pages.forEach((page, index) => {
      if (used.has(page.slug))
        context.addIssue({
          code: "custom",
          path: ["pages", index, "slug"],
          message: "Choose an unused page address",
        });
      used.add(page.slug);
    });
  });
export const defaultWebsiteEditor = websiteEditorSchema.parse({
  layouts: {},
  pages: [],
  visibility: defaultVisibility,
});

export function arrangedSections(
  layout: PageLayout | undefined,
  builtIns: readonly string[],
) {
  const keys = [
    ...builtIns,
    ...(layout?.sections.map((section) => section.id) ?? []),
  ];
  const known = new Set(keys);
  return [
    ...new Set([
      ...(layout?.order ?? []).filter((key) => known.has(key)),
      ...keys,
    ]),
  ];
}
