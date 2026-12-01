# CampusBridge

An independent admission-guidance website that helps students explore every **JIS Group** college in West Bengal and plan an **affordable** admission: compare campuses and programmes, estimate the full cost of study, and talk to a counsellor.

Built with Next.js (App Router), React, MongoDB/GridFS and Firebase Authentication. All public copy, colleges, photos and page layouts are editable from the `/admin` content studio, so no code change is needed to update the site.

![Home page](docs/home-desktop.png)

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

| Compare | Budget planner | College page (mobile) |
| --- | --- | --- |
| ![Compare](docs/compare-desktop.png) | ![Budget planner](docs/budget-planner.png) | ![College page](docs/college-detail-mobile.png) |

## Run locally

Requires **Node.js 22+**.

```powershell
cd 'D:\College Addmission\college-admission'
npm install
npm run dev
```

Open http://localhost:3000. Without a database the public pages show the bundled starter content (preview mode). Submitting an enquiry or saving in the admin then fails visibly; the site never pretends a write succeeded.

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
| `SITE_URL` | No | No | Public origin for `sitemap.xml`/`robots.txt`, e.g. `https://example.com`. Defaults to the request host. |
| `TURNSTILE_SECRET_KEY` | No | No | Cloudflare Turnstile server verification for enquiries |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | No | Yes | Turnstile widget key (set before building) |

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
- **Pages & layout:** reorder or hide any section (including the new stats, study areas, affordability and FAQ sections), add custom sections (heading, text, image, button), or create standalone pages as drafts or published, optionally in the navigation.
- **Colleges:** add, edit, feature (the first three featured appear on Home) or remove colleges. Each college has a section editor, detail editor (overview, facts, streams and specialisations, sources) and an album of up to 10 photos (JPEG/PNG/WebP, max 5 MB; resized, stripped of metadata and stored as WebP). **Make cover** sets the card image. **Add available campus photos from starter catalogue** adds only photos that are not already in the album.
- **Contact & socials:** primary phone and email for the top bar, extra contacts for the footer and Contact page, social profile links, and the WhatsApp button (number with country code, optional prefilled message).
- **Contact:** form labels, plus the optional *budget* question and its answer options.
- **Site settings:** brand, logo, favicon, search metadata, navigation, footer, interface labels, college-page labels and shortlist/compare labels, and visibility switches for header and footer elements.
- **Enquiries:** the latest 500 enquiries with status tracking and CSV export (including the budget range). No email/SMS notification is configured, so staff must check the inbox.
- **Advanced:** full content JSON for backup, restore and bulk edits.

Removing a photo detaches it but keeps the original in GridFS, so other pages that reference it keep working. Storage clean-up is left to the operator.

## Enquiries, privacy and abuse protection

Public enquiries require explicit consent, are validated on the server, include a honeypot field, and are limited to five per email address per hour. Set both Turnstile variables for stronger bot protection. For a public launch, also deploy behind a host-level request-size limit and IP rate limiter, because the email-based limit cannot stop distributed spam.

Contact phone and email are blank until the owner enters real details. Add the business identity, support contacts and your privacy/retention wording before accepting real student enquiries.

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
  components/       public-site (layout, directory, gallery, enquiry form),
                    home-sections (stats, study areas, affordability planner, FAQ),
                    shortlist + compare-colleges, college-detail, admin-studio and editors
  lib/              schema.ts (Zod content model), site-extras.ts (new editable copy + defaults),
                    seed.ts (starter content), public-content.ts (data trimmed for the browser),
                    programme-enquiry.ts (safe enquiry prefill), db.ts, auth.ts, admin-catalogue.ts
scripts/            seed.ts, admin.ts, prepare-college-photos.mjs
tests/              Unit tests (*.test.ts) and Playwright browser tests (browser/*.spec.ts)
docs/               Research data, photo manifests and screenshots
```

Content saved before a feature existed keeps working: every new field has a default, and older records are upgraded when read, never by a destructive migration.

## Testing

```powershell
npm test            # 24 unit tests: validation, content upgrades, page builder, contact channels,
                    # college details, budget prefill, trimmed public data
npm run typecheck
npm run build
```

The Playwright suite (12 browser tests) runs against a **running production server**:

```powershell
npm run build
npm start                 # in one terminal
npx playwright test       # in another
```

It covers navigation (desktop and mobile), search and filters, the gallery and album lightbox, college pages, programme and budget enquiry prefill, shortlist and compare, the FAQ, the sitemap, honest failure when the enquiry service is unavailable, and anonymous admin denial. Set `PLAYWRIGHT_BASE_URL` to test another address, and `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to use a locally installed Chromium.

Authentication, live MongoDB writes, uploads and admin edits need real credentials to verify end to end.

## Deployment

Deploy to a Node.js host that supports Next.js server routes and outbound TCP connections to MongoDB: `npm ci`, `npm run build`, `npm start` (or the host's Next.js adapter). Set the server secrets in the host's environment settings, and set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` before building. Make sure the platform accepts 5 MB uploads (some serverless hosts have lower request limits).

This app is not a static export, and it cannot run on edge/Worker runtimes such as Cloudflare Workers, which do not provide the raw TCP connections the MongoDB Node driver needs.
