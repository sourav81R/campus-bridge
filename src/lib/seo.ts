import "server-only";
import type { Metadata } from "next";
import type { College, SiteContent } from "./schema";

/** Collapse whitespace and trim to a search-snippet length at a word boundary. */
export function snippet(text: string, max = 160) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–—-]+$/, "")}…`;
}

/** The image shared on social networks when a page has none of its own. */
export function defaultShareImage(content: SiteContent) {
  return content.hero.image || content.about.image || content.brandLogo || "";
}

/** Resolve a site-relative path against the public origin; leave HTTPS URLs alone. */
export function absoluteUrl(base: string, path: string) {
  return /^https:\/\//.test(path) ? path : `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Consistent per-page metadata: canonical URL, description, Open Graph and
 * Twitter cards. Relative URLs are resolved by the root layout's `metadataBase`.
 * Next.js replaces (rather than merges) `openGraph` and `twitter` objects from
 * parent segments, so every page sets the full set here.
 */
export function pageMetadata(
  content: SiteContent,
  options: {
    /** Page title; the layout template appends the brand. Omit on the home page. */
    title?: string;
    description?: string;
    /** Site-relative canonical path, e.g. "/colleges/narula". */
    path: string;
    image?: string;
    imageAlt?: string;
    noindex?: boolean;
  },
): Metadata {
  const brand = content.brand;
  const homeTitle = content.editor.metadata.title || brand;
  const fullTitle = options.title ? `${options.title} | ${brand}` : homeTitle;
  const description = snippet(
    options.description || content.editor.metadata.description,
  );
  const image = options.image || defaultShareImage(content);
  const images = image
    ? [{ url: image, alt: options.imageAlt || options.title || brand }]
    : undefined;
  return {
    title: options.title ?? { absolute: homeTitle },
    description,
    alternates: { canonical: options.path },
    openGraph: {
      type: "website",
      siteName: brand,
      locale: "en_IN",
      url: options.path,
      title: fullTitle,
      description,
      images,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: fullTitle,
      description,
      images: image ? [image] : undefined,
    },
    ...(options.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** Organization and WebSite structured data for the home page. */
export function siteStructuredData(content: SiteContent, base: string) {
  const email =
    content.contact.email ||
    content.contactChannels.contacts.find((c) => c.kind === "email")?.value;
  const phone =
    content.contact.phone ||
    content.contactChannels.contacts.find((c) => c.kind === "phone")?.value;
  const organization = {
    "@type": "Organization",
    "@id": `${base}/#organization`,
    name: content.brand,
    url: `${base}/`,
    description: snippet(content.editor.metadata.description, 300),
    ...(content.brandLogo
      ? { logo: absoluteUrl(base, content.brandLogo) }
      : {}),
    ...(content.contactChannels.socials.length
      ? { sameAs: content.contactChannels.socials.map((s) => s.url) }
      : {}),
    ...(email || phone
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "admissions guidance",
            areaServed: "IN",
            availableLanguage: ["en"],
            ...(email ? { email } : {}),
            ...(phone ? { telephone: phone } : {}),
          },
        }
      : {}),
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      organization,
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: `${base}/`,
        name: content.brand,
        description: snippet(content.editor.metadata.description, 300),
        inLanguage: "en-IN",
        publisher: { "@id": `${base}/#organization` },
      },
    ],
  };
}

/** A breadcrumb trail as schema.org BreadcrumbList. */
export function breadcrumbs(base: string, items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(base, item.path),
    })),
  };
}

/** The listing of every college on /colleges, as an ItemList. */
export function collegeListStructuredData(content: SiteContent, base: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        name: content.collegesPage.title || content.nav.colleges,
        numberOfItems: content.colleges.length,
        itemListElement: content.colleges.map((college, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: `${base}/colleges/${college.id}`,
          name: college.name,
        })),
      },
      breadcrumbs(base, [
        { name: content.nav.home || "Home", path: "/" },
        { name: content.nav.colleges || "Colleges", path: "/colleges" },
      ]),
    ],
  };
}

/**
 * A college page as a schema.org CollegeOrUniversity plus its breadcrumb.
 * Only facts already shown on the page are used: no ratings, fees or rankings.
 */
export function collegeStructuredData(
  content: SiteContent,
  college: College,
  base: string,
) {
  const pageUrl = `${base}/colleges/${college.id}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollegeOrUniversity",
        "@id": `${pageUrl}#college`,
        name: college.name,
        ...(college.shortName !== college.name
          ? { alternateName: college.shortName }
          : {}),
        description: snippet(college.details.overview || college.description, 500),
        url: college.website,
        mainEntityOfPage: pageUrl,
        sameAs: [
          college.website,
          ...college.details.profiles.map((profile) => profile.url),
        ],
        ...(college.images.length
          ? { image: college.images.map((image) => absoluteUrl(base, image)) }
          : {}),
        address: {
          "@type": "PostalAddress",
          addressLocality: college.location,
          addressRegion: "West Bengal",
          addressCountry: "IN",
        },
        ...(college.details.streams.length
          ? {
              knowsAbout: college.details.streams
                .slice(0, 30)
                .map((stream) => stream.name),
            }
          : {}),
      },
      breadcrumbs(base, [
        { name: content.nav.home || "Home", path: "/" },
        { name: content.nav.colleges || "Colleges", path: "/colleges" },
        { name: college.name, path: `/colleges/${college.id}` },
      ]),
    ],
  };
}
