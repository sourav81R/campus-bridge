# CampusBridge

An independent admission-guidance website that helps students explore every **JIS Group** college in West Bengal and plan an **affordable** admission: compare campuses and programmes, estimate the full cost of study, and talk to a counsellor.

Built with Next.js (App Router), React, MongoDB/GridFS and Firebase Authentication. All public copy, colleges, photos and page layouts are editable from the `/admin` content studio, so no code change is needed to update the site.

## What students can do

| Feature | Where |
| --- | --- |
| Browse all 11 JIS Group colleges, filter by study area, and search by college, location **or programme** (e.g. "CSE", "Pharm"). Filters are kept in the URL, so links like `/colleges?category=Pharmacy` can be shared. | `/colleges` |
| Open a dedicated page per college: photo album with lightbox, overview, searchable streams and specialisations, and admission guidance. | `/colleges/<id>` |
| **Shortlist** colleges with the ♥ button and **compare up to four side by side** (location, study area, affiliation, programmes). The shortlist is stored on the student's device. | `/compare` |
| **Budget planner:** enter the fees each college quotes (tuition, hostel, transport, etc.) minus any scholarship, and see the per-year, whole-course and monthly totals. One click carries the estimate into an enquiry. | Home → *Affordability* |
| Affordability checklist, study-area browser, live "at a glance" statistics, and an FAQ (with FAQ structured data for search engines). | Home |
| Send an enquiry with an optional annual-budget range. Enquiry links from a programme or the planner prefill the message. | `/contact` |

CampusBridge never invents fees, scholarship amounts, rankings, placement rates or admission guarantees. The planner uses figures the student enters, and all copy points students to the institution's official fee structure.

## Run locally

Requires **Node.js 22+**.

```powershell
cd 'D:\College Addmission\college-admission'
npm install
npm run dev
```

Open http://localhost:3000. Without a database the public pages show the bundled starter content (preview mode). Submitting an enquiry or saving in the admin then fails visibly; the site never pretends a write succeeded.

If a configured database becomes unreachable, public pages keep working with the starter content. A college or custom page that exists only in the live content shows the error page (HTTP 500) rather than a 404, and `sitemap.xml` returns an error instead of a stand-in list, so search engines do not drop pages during an outage. The admin studio and enquiry form never use stand-in content.

Keep `package-lock.json` when installing: its overrides keep Firebase's app registry consistent across client packages on Node 22 and pin patched gRPC/UUID dependencies. Review them when upgrading Firebase.

## Configuration

Copy `.env.example` to `.env` and fill in the values. **Never commit `.env`** (it is git-ignored) and never put a server secret in a `NEXT_PUBLIC_` variable.

| Variable | Required | Exposed to browser | Purpose |
| --- | --- | --- | --- |
| `MONGODB_URI` | For live mode | No | MongoDB connection string |
| `MONGODB_DB` | No (default `college_admission`) | No | Database name |
| `FIREBASE_PROJECT_ID` | For admin | No | Firebase Admin SDK project |
| `FIREBASE_CLIENT_EMAIL` | For admin | No | Firebase Admin service-account email |
| `FIREBASE_PRIVATE_KEY` | For admin | No | Service-account private key (escaped `\n` allowed) |
| `NEXT_PUBLIC_FIREBASE_*` | For admin sign-in | Yes | Firebase Web SDK config (public by design) |
| `SITE_URL` | **Yes in production** | No | Public origin, e.g. `https://example.com`, used for canonical URLs, Open Graph links, structured data, `sitemap.xml` and `robots.txt`. Without it the site falls back to the request host (fine locally). In production it then logs a warning, because a client controls that header; only well-formed host names are accepted. |
| `GOOGLE_SITE_VERIFICATION` | No | Yes (meta tag) | Google Search Console HTML-tag verification code |
| `BING_SITE_VERIFICATION` | No | Yes (meta tag) | Bing Webmaster Tools `msvalidate.01` code |
| `TURNSTILE_SECRET_KEY` | No | No | Cloudflare Turnstile server verification for enquiries |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | No | Yes | Turnstile widget key (set before building) |
| `RESEND_API_KEY` | No | No | [Resend](https://resend.com) API key for new-enquiry email alerts |
| `ENQUIRY_NOTIFY_FROM` | With `RESEND_API_KEY` | No | Sender address on a domain verified in Resend, e.g. `CampusBridge <alerts@example.com>` |
| `ENQUIRY_NOTIFY_TO` | With `RESEND_API_KEY` | No | Staff inbox(es) to alert, comma-separated |

### MongoDB

1. Put your connection string in `MONGODB_URI`, replacing `<db-user>`, `<cluster-host>` and the password. Percent-encode special characters in the password.
   If you see `querySrv ECONNREFUSED`, your DNS cannot resolve SRV records (common with IPv6 router DNS on Windows). Use the standard `mongodb://host1:27017,host2:27017,host3:27017/?ssl=true&replicaSet=...&authSource=admin` form instead.
2. Give the database user read/write access to the database, and allow your development and production server IPs in Atlas → Network Access.
3. Run `npm run seed`. It creates the indexes and, if no content exists yet, the starter content, and copies the bundled campus photos into GridFS. It never overwrites existing content and is safe to re-run. On failure it prints the driver's error message.

### Firebase and the super admin

1. In the Firebase console (project `college-admission-c0629`), enable **Authentication → Sign-in method → Email/Password** and add your domains to the authorised domains.
2. In **Project settings → Service accounts**, generate an Admin SDK key. Keep the JSON outside the repository and copy its values into the three `FIREBASE_*` server variables.
3. Create the administrator in an interactive terminal (you will be prompted for a hidden password):

   ```powershell
   npm run admin -- --create you@example.com
   ```

   Or grant the role to an existing Firebase user without changing their password:

   ```powershell
   npm run admin -- FIREBASE_USER_UID
   ```

4. Restart the app and sign in at `/admin`. Every admin API verifies the Firebase token, checks revocation and requires the `superAdmin: true` custom claim; a signed-in account alone has no access. Change the password under **Security**, or use **Forgot password?** on the sign-in form. To revoke access, remove the claim and revoke the user's refresh tokens with the Admin SDK.

## Managing the website (`/admin`)

Changes stay in your session until you choose **Save changes**, which publishes them to every public page. Optimistic revision checks stop two administrators from silently overwriting each other.

- **Home / About us / Gallery / Contact:** headings, text, buttons, links and hero/about images. The Home tab also holds the *discover* (statistics and study areas), *affordability* (checklist and budget-planner labels and cost rows) and *faq* (questions and answers) content, and the CTA.
  - **Hero slideshow:** the Home hero is a full-width navy stage that rotates every 5 seconds. The first slide is the welcome message (hero eyebrow, title, accent, description and hero image; its heading is the page's only `<h1>`). It is followed by one slide per college with a cover photo, featured colleges first, up to six slides. Each slide's photo is washed in behind the text and slowly zooms. Photo and text crossfade together, the heading's words glide in one by one, and college slides link to their college page. Behind everything, a canvas of drifting gold dots joined by fine lines reacts to the cursor (`src/components/hero-network.tsx`, loaded only on devices with more than four CPU cores and without reduced motion). The search box, study-area shortcuts and both buttons stay fixed; on phones the two buttons share one row. There are no on-screen slide controls: visitors can swipe on touch screens, and autoplay pauses while keyboard focus or typing is inside the hero and in background tabs. Visitors who prefer reduced motion get no autoplay or animation. To change the photos, change the hero image or a college's cover (**Make cover**). The slideshow's screen-reader name is editable on the Home tab. The code is in `src/components/hero-slider.tsx`, with styles under *Home hero stage* in `src/app/premium.css`.
- **Pages & layout:** reorder or hide any section (including the new stats, study areas, affordability and FAQ sections), add custom sections (heading, text, image, button), or create standalone pages as drafts or published, optionally in the navigation. Built-in addresses (`about`, `colleges`, `gallery`, `contact`, `compare`, `admin`, `api`, …) are reserved and cannot be used as a custom page's address.
- **Colleges:** add, edit, feature (the first three featured appear on Home) or remove colleges. Each college has a section editor, detail editor (overview, facts, streams and specialisations, sources) and an album of up to 10 photos (JPEG/PNG/WebP, max 5 MB; resized, stripped of metadata and stored as WebP). **Make cover** sets the card image. **Add available campus photos from starter catalogue** adds only photos that are not already in the album.
- **Contact & socials:** primary phone and email for the top bar, extra contacts for the footer and Contact page, social profile links, and the WhatsApp button (number with country code, optional prefilled message). Hovering the WhatsApp button (or tapping it on a phone) opens a chat pop-up where visitors type a message and send it on WhatsApp; its title, greeting, placeholder and button text are editable here, as is the label of the bottom-left “Back to top” button.
- **Contact:** form labels, plus the optional *budget* question and its answer options.
- **Site settings:** brand, logo, favicon, search metadata, navigation, footer, interface labels, college-page labels and shortlist/compare labels, and visibility switches for header and footer elements.
- **Enquiries:** the latest 500 enquiries with status tracking and CSV export (including the budget range). Set the three Resend variables to also email staff about each new enquiry (plain text, sent after the student's submission completes, so a mail failure never affects it). Without them, staff must check this inbox.
- **Advanced:** full content JSON for backup, restore and bulk edits.

Removing a photo detaches it but keeps the original in GridFS, so other pages that reference it keep working. Storage clean-up is left to the operator.

## Enquiries, privacy and abuse protection

Public enquiries require explicit consent, are validated on the server, include a honeypot field, and are limited to five per email address per hour (simultaneous submissions are counted correctly). Admin image uploads are read with a hard 6 MB cap, even when the request does not declare its size. Set both Turnstile variables for stronger bot protection. For a public launch, also deploy behind a host-level request-size limit and IP rate limiter, because the email-based limit cannot stop distributed spam.

Contact phone and email are blank until the owner enters real details. Add the business identity, support contacts and your privacy/retention wording before accepting real student enquiries.

## Search engine optimisation (SEO)

Everything below is generated from the live content, so edits in `/admin` (new colleges, page text, published pages, photos) reach search engines without a code change. The helpers live in `src/lib/seo.ts`.

| What | Where it comes from |
| --- | --- |
| **Title and description** for every page. The home page uses *Site settings → Search metadata*; other pages use their own heading text (About, Colleges, Gallery, Contact, custom pages). College pages are titled “*College name*: Courses & Admission” and described by their overview. Descriptions are trimmed to about 160 characters at a word boundary. | `src/app/**/page.tsx`, `pageMetadata()` |
| **Canonical URL** on every page, so filtered links such as `/colleges?category=Pharmacy` count as `/colleges`. | `alternates.canonical` |
| **Open Graph and Twitter cards** (title, description, large image) for link previews on WhatsApp, Facebook, LinkedIn and X. College pages use their cover photo; other pages use the hero image. | `pageMetadata()` |
| **Structured data (JSON-LD)**: `Organization` + `WebSite` on Home, `FAQPage` for the FAQ, `CollegeOrUniversity` + `BreadcrumbList` on each college page, `ItemList` of colleges on `/colleges`, and breadcrumbs on the other pages. Only facts shown on the page are used: no ratings, fees or rankings. | `src/lib/seo.ts`, `src/components/json-ld-script.tsx` |
| **`/sitemap.xml`**: Home, Colleges, every college page, About, Gallery, Contact and published custom pages, with image entries for campus photos (for Google Images) and `<lastmod>` set to the time content was last saved. | `src/app/sitemap.ts` |
| **`/robots.txt`**: allows the site and the campus photos under `/api/images/`, blocks `/admin` and the other `/api/` routes, and links the sitemap. | `src/app/robots.ts` |
| **Indexing rules**: public pages allow large image previews and full snippets. `/compare` is `noindex, follow` and is left out of the sitemap, because it is built from each visitor's on-device shortlist and is empty for crawlers. `/admin` is `noindex, nofollow`. Unknown addresses return a real 404. | `layout.tsx`, `compare/page.tsx`, `admin/page.tsx` |

All structured data is escaped before it is written into the page (`src/lib/json-ld.ts`), so admin-entered text such as `</script>` cannot break out of the script tag.

### Getting indexed by Google (launch checklist)

1. Set `SITE_URL` to the final HTTPS domain (no trailing slash), then rebuild and restart. Redirect the `www`/non-`www` variant and plain HTTP to that one origin at your host.
2. In [Google Search Console](https://search.google.com/search-console), add a **URL-prefix** property for that origin and choose **HTML tag** verification. Put the `content` value in `GOOGLE_SITE_VERIFICATION`, restart, then click **Verify**. (DNS verification of a domain property also works and needs no variable.)
3. In Search Console → **Sitemaps**, submit `sitemap.xml`. Use **URL inspection → Request indexing** for the home page and a few college pages.
4. Optionally repeat with [Bing Webmaster Tools](https://www.bing.com/webmasters) (`BING_SITE_VERIFICATION`); Bing can also import the Search Console property.
5. Check the structured data with the [Rich Results Test](https://search.google.com/test/rich-results) and link previews with each network's sharing debugger.
6. In `/admin`, give every college a real overview and every photo meaningful content. Unique, helpful text is what ranks: technical SEO only makes sure search engines can find and understand it.

Ranking depends on content quality, competition and links from other websites, which code cannot guarantee. Google normally takes days to weeks to crawl a new site.

## College content and photographs

The 11 institutions were verified against the [official JIS campus directory](https://www.jisgroup.org/jis-campuses) and the [MAKAUT affiliated college directory](https://makautwb.ac.in/page.php?id=363). GNIHM has several awarding bodies (MAKAUT applies to selected courses), and Flemming's diploma affiliation differs from its B.Pharm affiliation. Programme catalogues reflect each institution's published sources and are not a guarantee of current availability. Sources and discrepancies are recorded in `docs/college-research.json`.

Every college has several starter photographs: one from the JIS campus directory plus additional campus, laboratory and student-life photos reviewed by hand (`docs/college-photo-manifest.json`). The Abacus and Flemming additions are credited to their Collegedunia galleries (`docs/portal-photo-manifest.json`, `docs/portal-catalogue.json`). See `ASSET_SOURCES.md` for sources. These are institution-owned images: **confirm reuse permission or replace them with authorised photographs before public launch.**

The site describes itself as independent guidance, not an official JIS Group or MAKAUT website.

## Project structure

```
src/
  app/              Routes: / , /[page] (about, colleges, gallery, contact, custom pages),
                    /colleges/[id], /compare, /admin, /api/*, sitemap.ts, robots.ts
                    Stylesheets: globals.css → college-detail.css → contact-channels.css
                    → theme.css (navy & champagne theme) → experience.css (new features)
                    → premium.css (heroes and homepage polish)
  components/       public-site (layout, directory, gallery, enquiry form),
                    home-sections (stats, study areas, affordability planner, FAQ),
                    shortlist + compare-colleges, college-detail, admin-studio and editors
  lib/              schema.ts (Zod content model), site-extras.ts (new editable copy + defaults),
                    seed.ts (starter content), public-content.ts (data trimmed for the browser),
                    programme-enquiry.ts (safe enquiry prefill), db.ts, auth.ts, admin-catalogue.ts,
                    seo.ts (page metadata + structured data), json-ld.ts (safe JSON-LD escaping),
                    notify.ts (optional new-enquiry email)
scripts/            seed.ts, admin.ts, prepare-college-photos.mjs
tests/              Unit tests (*.test.ts) and Playwright browser tests (browser/*.spec.ts)
docs/               Research data, photo manifests and screenshots
```

Content saved before a feature existed keeps working: every new field has a default, and older records are upgraded when read, never by a destructive migration.

## Testing

```powershell
npm test            # 28 unit tests: validation, content upgrades, page builder, contact channels,
                    # college details, budget prefill, trimmed public data, JSON-LD escaping,
                    # reserved page addresses
npm run typecheck
npm run build
```

The Playwright suite (12 browser tests) runs against a **running production server**:

```powershell
npm run build
npm start                 # in one terminal
npx playwright test       # in another
```

It covers navigation (desktop and mobile), search and filters, the gallery and album lightbox, college pages, programme and budget enquiry prefill, shortlist and compare, the FAQ, the sitemap, honest failure when the enquiry service is unavailable, and anonymous admin denial. Set `PLAYWRIGHT_BASE_URL` to test another address, and `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to use a locally installed Chromium (for example `C:/Program Files/Google/Chrome/Application/chrome.exe`) if `npx playwright install` has not been run.

Authentication, live MongoDB writes, uploads and admin edits need real credentials to verify end to end.

## Performance

- **Cached pages.** With `SITE_URL` set, Home, About, Colleges, Gallery, Contact, Compare and every college page are prerendered at build time and refreshed every 60 seconds (incremental static regeneration). **Save changes** in `/admin` refreshes them immediately. Because the pages are static, links prefetch the next page in the background, so clicking through the site is near-instant. Without `SITE_URL` the pages read the request host and render on each request instead (still correct, just slower).
- **Shared content.** Public pages reuse the site content for up to 30 seconds per server process instead of querying MongoDB on every view. Saving in `/admin` clears it at once. The admin studio and enquiry checks always read the database directly.
- **Responsive photographs.** Photos stored in GridFS are offered in 320, 640, 960 and 1280 px WebP versions (`/api/images/<id>?w=640`) plus the original, so cards, thumbnails and phones download much smaller files. Only those fixed widths are produced. Helpers are in `src/lib/image-sizes.ts`; pass a matching `sizes` to `Photo` when adding a new photo layout.
- **Image cache.** `/api/images` keeps recently served photos (up to about 96 MB) in memory and merges simultaneous requests for the same image, so repeat views skip MongoDB. Responses are marked immutable, so browsers and CDNs cache them for a year; stored images never change because every upload gets a new id.

## Deployment

Deploy to a Node.js host that supports Next.js server routes and outbound TCP connections to MongoDB: `npm ci`, `npm run build`, `npm start` (or the host's Next.js adapter). Set the server secrets and `SITE_URL` in the host's environment settings, and set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` before building. Then follow the [SEO launch checklist](#getting-indexed-by-google-launch-checklist). Make sure the platform accepts 5 MB uploads (some serverless hosts have lower request limits).

This app is not a static export, and it cannot run on edge/Worker runtimes such as Cloudflare Workers, which do not provide the raw TCP connections the MongoDB Node driver needs.
