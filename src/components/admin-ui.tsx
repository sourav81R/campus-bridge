"use client";
/*
 * Building blocks for the admin content studio: plain-English labels and
 * hints for every content field, collapsible section cards, list editors with
 * reorder/remove controls, and readable validation messages.
 */
import { useId, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Link2,
  Plus,
  Trash2,
} from "lucide-react";

export type Json =
  | string
  | number
  | boolean
  | null
  | Json[]
  | { [key: string]: Json };

type Meta = { label: string; hint?: string };
const LINK_HINT =
  "A page on this site such as /contact, or a full web address starting with https://";

/* ---------- Section cards (top-level content groups) ---------------------- */
export const sectionMeta: Record<string, Meta & { where?: string }> = {
  hero: {
    label: "Hero banner",
    hint: "The large introduction at the very top of the home page: headline, buttons and main photo.",
    where: "/",
  },
  home: {
    label: "Featured colleges & admission steps",
    hint: "Headings for the featured-colleges strip and the three-step “From possibility to a plan” section.",
    where: "/",
  },
  discover: {
    label: "Statistics & study areas",
    hint: "Labels for the “at a glance” numbers and the Engineering / Pharmacy / Hospitality cards.",
    where: "/",
  },
  affordability: {
    label: "Affordability & budget planner",
    hint: "The affordability checklist and every label in the budget planner, including its cost rows.",
    where: "/#budget",
  },
  faq: {
    label: "Frequently asked questions",
    hint: "Questions and answers shown on the home page. Leave a question empty to hide it.",
    where: "/",
  },
  cta: {
    label: "Call-to-action banner",
    hint: "The dark “A brighter future…” banner near the bottom of most pages.",
  },
  about: {
    label: "About us page",
    hint: "Everything on the About us page: introduction, highlights, photo, mission, services, steps, values and the colleges list.",
    where: "/about",
  },
  contact: {
    label: "Contact page & enquiry form",
    hint: "Headings, form title, submit button and the optional budget question. Phone and email live in Contact & socials.",
    where: "/contact",
  },
  gallery: {
    label: "Gallery page heading",
    hint: "The heading above the photo gallery. Photos come from each college’s album.",
    where: "/gallery",
  },
  collegesPage: {
    label: "Colleges page heading",
    hint: "The heading above the searchable list of colleges.",
    where: "/colleges",
  },
  brand: { label: "Brand name", hint: "Used in page titles, the logo’s alt text and the footer." },
  tagline: { label: "Tagline", hint: "A short line that accompanies the brand name." },
  announcement: {
    label: "Announcement text",
    hint: "The message in the dark bar at the very top of every page. Leave empty to hide it.",
  },
  nav: {
    label: "Navigation menu",
    hint: "The words used for each link in the header and footer menus.",
  },
  footer: {
    label: "Footer",
    hint: "Footer description, legal disclaimer and copyright line.",
  },
  ui: {
    label: "Buttons, search & form labels",
    hint: "Small interface words used across the site, such as button text, form labels and empty-state messages.",
  },
  labels: {
    label: "Decorative & helper text",
    hint: "Badges, captions, placeholders and other supporting text around the site.",
  },
  collegeDetailPage: {
    label: "College page labels",
    hint: "Headings and labels shared by every individual college page.",
    where: "/colleges/narula",
  },
  shortlist: {
    label: "Shortlist & compare",
    hint: "Text for the ♥ shortlist button, the floating tray and the Compare page.",
    where: "/compare",
  },
  "Site text": {
    label: "Accessibility labels",
    hint: "Text read aloud by screen readers, plus the About photo description.",
  },
  "Search metadata": {
    label: "Search engine listing",
    hint: "The title and description Google and social apps show for your site.",
  },
  Visibility: {
    label: "Show or hide parts of the site",
    hint: "Turn header, footer and page elements on or off without deleting their content.",
  },
};

/* ---------- Field labels --------------------------------------------------- */
const fieldMeta: Record<string, Meta> = {
  eyebrow: { label: "Small heading", hint: "Short line in capitals shown above the main heading." },
  title: { label: "Heading" },
  accent: { label: "Highlighted words", hint: "Shown in gold italics on a new line after the heading." },
  description: { label: "Description" },
  body: { label: "Text" },
  label: { label: "Button text" },
  href: { label: "Button link", hint: LINK_HINT },
  question: { label: "Question" },
  answer: { label: "Answer" },
  primaryLabel: { label: "Main button text" },
  primaryHref: { label: "Main button link", hint: LINK_HINT },
  secondaryLabel: {
    label: "Second button text",
    hint: "Also used for the button in the top-right of the header.",
  },
  secondaryHref: { label: "Second button link", hint: LINK_HINT },
  imageCaption: { label: "Photo caption", hint: "Shown on the hero photo, e.g. the campus name and town." },
  collegesEyebrow: { label: "Featured colleges · small heading" },
  collegesTitle: { label: "Featured colleges · heading" },
  collegesDescription: { label: "Featured colleges · description" },
  collegesLink: { label: "“View all colleges” button text" },
  stepsEyebrow: { label: "Admission steps · small heading" },
  stepsTitle: { label: "Admission steps · heading" },
  steps: { label: "Admission steps", hint: "Shown as numbered cards. Three steps work best." },
  values: { label: "Values", hint: "Shown as cards with a tick icon." },
  items: { label: "Affordability tips", hint: "Shown as a checklist beside the budget planner." },
  questions: { label: "Questions & answers" },
  costRows: {
    label: "Planner cost rows",
    hint: "Each row becomes an input in the budget planner, e.g. Tuition fee or Hostel.",
  },
  budgetOptions: {
    label: "Budget answer options",
    hint: "Choices for the optional budget question on the enquiry form. Remove all to hide the question.",
  },
  budgetLabel: { label: "Budget question" },
  missionTitle: { label: "Mission heading" },
  mission: { label: "Mission text" },
  formTitle: { label: "Form heading" },
  submitLabel: { label: "Submit button text" },
  disclaimer: { label: "Legal disclaimer" },
  copyright: { label: "Copyright line", hint: "The year is added automatically." },
  plannerEyebrow: { label: "Planner · small heading" },
  plannerTitle: { label: "Planner · heading" },
  plannerDescription: { label: "Planner · description" },
  plannerNote: { label: "Planner · small print" },
  plannerCta: { label: "Planner · button text" },
  enquiryPrompt: {
    label: "Prefilled enquiry wording",
    hint: "Starts the message when a student comes from this feature.",
  },
  scholarshipLabel: { label: "Scholarship row label" },
  yearsLabel: { label: "Course duration label" },
  yearsUnit: { label: "Word for “years”" },
  perYearLabel: { label: "“Per year” result label" },
  totalLabel: { label: "“Whole course” result label" },
  monthlyLabel: { label: "“Per month” result label" },
  statsEyebrow: { label: "Statistics · small heading" },
  statColleges: { label: "Statistic label · colleges" },
  statProgrammes: { label: "Statistic label · programme streams" },
  statBranches: { label: "Statistic label · branches" },
  statPhotos: { label: "Statistic label · photographs" },
  areasEyebrow: { label: "Study areas · small heading" },
  areasTitle: { label: "Study areas · heading" },
  areasDescription: { label: "Study areas · description" },
  areaEngineering: { label: "Engineering card text" },
  areaPharmacy: { label: "Pharmacy card text" },
  areaHospitality: { label: "Hospitality card text" },
  areaCount: { label: "Word for “colleges”" },
  areaCountOne: { label: "Word for “college” (one)" },
  areaProgrammes: { label: "Words for “programme streams”" },
  areaLink: { label: "Study area link text" },
  searchPlaceholder: { label: "Search box placeholder" },
  searchLabel: { label: "Search button text" },
  popularLabel: {
    label: "Study-area chips label",
    hint: "Shown before the Engineering / Pharmacy / Hospitality shortcuts under the search box.",
  },
  footerLinks: { label: "Footer · links heading" },
  enquiryError: {
    label: "Enquiry form · general error",
    hint: "Shown when an enquiry cannot be sent (service or network problem).",
  },
  enquiryTooLarge: { label: "Enquiry form · message too long" },
  enquiryTooMany: {
    label: "Enquiry form · too many enquiries",
    hint: "Shown after five enquiries from one email address within an hour.",
  },
  notFoundEyebrow: { label: "Page not found (404) · small heading" },
  notFoundTitle: { label: "Page not found (404) · heading" },
  notFoundBody: { label: "Page not found (404) · text" },
  notFoundButton: { label: "Page not found (404) · button text" },
  sliderLabel: {
    label: "Hero slideshow · name for screen readers",
    hint: "The hero photo rotates through the hero image and each college's cover photo.",
  },
  highlights: {
    label: "Highlights",
    hint: "Short ticked points under the About introduction.",
  },
  visualBadge: { label: "Photo badge text" },
  statAreas: { label: "Words for “study areas”" },
  servicesEyebrow: { label: "How we help · small heading" },
  servicesTitle: { label: "How we help · heading" },
  servicesDescription: { label: "How we help · description" },
  services: { label: "Services", hint: "Shown as cards with icons. Six works best." },
  processEyebrow: { label: "How it works · small heading" },
  processTitle: { label: "How it works · heading" },
  process: { label: "Steps", hint: "Shown as a numbered timeline." },
  valuesEyebrow: { label: "Values · small heading" },
  valuesTitle: { label: "Values · heading" },
  coverageEyebrow: { label: "Colleges we cover · small heading" },
  coverageTitle: { label: "Colleges we cover · heading" },
  coverageDescription: { label: "Colleges we cover · description" },
  coverageCompare: { label: "“Compare colleges” button text" },
  coverageBrowse: { label: "“Browse all colleges” button text" },
  backToAll: {
    label: "“Back to all colleges” button text",
    hint: "The floating button on every college page.",
  },
  collegePlaceholder: {
    label: "College dropdown prompt",
    hint: "Shown in the enquiry form before a college is chosen.",
  },
  requiredNote: {
    label: "Required-fields note",
    hint: "Shown under the enquiry form heading next to a ★.",
  },
  exploringOption: {
    label: "“Still exploring” option (no longer used)",
    hint: "The college choice is now required, so this option is not shown.",
  },
  aboutImageAlt: {
    label: "About photo description",
    hint: "Describes the About page photo for people using screen readers.",
  },
  mainNavigation: { label: "Main menu name (screen readers)" },
  collegeNavigation: { label: "College section menu name (screen readers)" },
  breadcrumbNavigation: { label: "Breadcrumb name (screen readers)" },
  announcement: { label: "Show the announcement bar" },
  logo: { label: "Show the logo in the header" },
  navigation: { label: "Show the navigation menu" },
  headerButton: { label: "Show the header button" },
  footerLogo: { label: "Show the logo in the footer" },
  footerNavigation: { label: "Show footer links" },
  enquiryForm: { label: "Show the enquiry form on the Contact page" },
  collegeSidebar: { label: "Show the advice sidebar on college pages" },
};
const contextual: Record<string, Meta> = {
  "nav.home": { label: "Home link" },
  "nav.about": { label: "About us link" },
  "nav.colleges": { label: "Colleges link" },
  "nav.gallery": { label: "Gallery link" },
  "nav.contact": { label: "Contact link" },
  "footer.description": { label: "Footer description" },
  "Visibility.footer": { label: "Show the footer" },
  "college.name": { label: "College name" },
  "about.primaryLabel": { label: "Main button text" },
  "about.primaryHref": { label: "Main button link", hint: LINK_HINT },
  "about.secondaryLabel": { label: "Second button text" },
  "about.secondaryHref": { label: "Second button link", hint: LINK_HINT },
  "about.statColleges": { label: "Words for “JIS Group colleges” on the photo card" },
  "college.shortName": {
    label: "Short name",
    hint: "Abbreviation shown on cards, e.g. NIT or GNIT.",
  },
  "college.location": {
    label: "Location",
    hint: "Town and district, e.g. Agarpara, Kolkata.",
  },
  "college.description": {
    label: "Introduction",
    hint: "Shown at the top of the college page and used for search results.",
  },
  "college.affiliation": {
    label: "Affiliation",
    hint: "The text before “•” is shown on cards; the full text appears on the college page.",
  },
  "college.website": {
    label: "Official website",
    hint: "Must start with https://",
  },
  "Site.brand": { label: "Brand name", hint: "Used in page titles, the logo description and the footer." },
  "Site.tagline": { label: "Tagline", hint: "A short line that accompanies the brand name." },
  "Site.announcement": {
    label: "Announcement bar text",
    hint: "The message in the dark bar at the very top of every page. Leave empty to hide it.",
  },
};

function humanize(key: string) {
  const words = key
    .replace(/Href$/, "Link")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
export function labelFor(key: string, parent?: string): Meta {
  return (
    (parent && contextual[`${parent}.${key}`]) ||
    fieldMeta[key] || {
      label: humanize(key),
      hint: /Href$/.test(key) ? LINK_HINT : undefined,
    }
  );
}

const itemNouns: Record<string, string> = {
  steps: "Step",
  values: "Value",
  items: "Tip",
  questions: "Question",
  costRows: "Cost row",
  services: "Service",
  process: "Step",
  highlights: "Highlight",
  budgetOptions: "Option",
};
// Lists the editor can extend, with a template for new entries.
const addable: Record<string, { max: number; template: Json }> = {
  steps: { max: 12, template: { title: "New step", body: "" } },
  values: { max: 12, template: { title: "New value", body: "" } },
  items: { max: 12, template: { title: "New tip", body: "" } },
  questions: { max: 20, template: { question: "New question", answer: "" } },
  costRows: { max: 10, template: "New cost" },
  services: { max: 12, template: { title: "New service", body: "" } },
  process: { max: 8, template: { title: "New step", body: "" } },
  highlights: { max: 6, template: "New highlight" },
  budgetOptions: { max: 10, template: "New option" },
};
const longText =
  /^(description|body|answer|mission|disclaimer|consentLabel|successMessage|admissionsDefault|plannerNote|plannerDescription)$|Description$/;

/* ---------- Collapsible card ---------------------------------------------- */
export function SectionCard({
  title,
  hint,
  children,
  defaultOpen = false,
  aside,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
  defaultOpen?: boolean;
  aside?: ReactNode;
}) {
  return (
    <details className="studio-card" open={defaultOpen || undefined}>
      <summary>
        <span className="studio-card-heading">
          <strong>{title}</strong>
          {hint && <span>{hint}</span>}
        </span>
        {aside}
        <span className="studio-card-toggle" aria-hidden="true">
          <ChevronDown size={18} />
        </span>
      </summary>
      <div className="studio-card-body">{children}</div>
    </details>
  );
}

function move<T>(list: T[], from: number, to: number) {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function preview(value: Json) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const first = value.title ?? value.question;
    return typeof first === "string" ? first : "";
  }
  return "";
}

/* ---------- Field editor --------------------------------------------------- */
export function FieldEditor({
  value,
  onChange,
  name,
  parent,
  extra,
  defaultOpen,
}: {
  value: Json;
  onChange: (value: Json) => void;
  /** The content key this value is stored under. */
  name: string;
  /** The parent key, for context-specific labels. */
  parent?: string;
  /** Extra controls rendered inside a top-level card (e.g. an image field). */
  extra?: ReactNode;
  defaultOpen?: boolean;
}) {
  const meta = labelFor(name, parent);
  const id = useId();

  // Top level (no parent): render as a collapsible card.
  if (parent === undefined) {
    const card = sectionMeta[name] ?? meta;
    const body =
      value && typeof value === "object" && !Array.isArray(value) ? (
        <ObjectFields value={value} onChange={onChange} name={name} />
      ) : (
        <FieldEditor value={value} onChange={onChange} name={name} parent="" />
      );
    return (
      <SectionCard title={card.label} hint={card.hint} defaultOpen={defaultOpen}>
        {body}
        {extra}
      </SectionCard>
    );
  }

  if (typeof value === "string") {
    const isLink = /href$/i.test(name) || name === "favicon";
    const multiline = value.length > 90 || longText.test(name);
    return (
      <div className="studio-field">
        <label htmlFor={id}>{meta.label}</label>
        {meta.hint && <p className="studio-hint">{meta.hint}</p>}
        <div className={isLink ? "studio-input has-icon" : "studio-input"}>
          {isLink && <Link2 size={16} aria-hidden="true" />}
          {multiline ? (
            <textarea
              id={id}
              rows={Math.min(8, Math.max(3, Math.ceil(value.length / 90)))}
              value={value}
              onChange={(e) => onChange(e.target.value)}
            />
          ) : (
            <input
              id={id}
              value={value}
              placeholder={isLink ? "/contact or https://…" : undefined}
              onChange={(e) => onChange(e.target.value)}
            />
          )}
        </div>
      </div>
    );
  }
  if (typeof value === "boolean")
    return (
      <label className="studio-switch">
        <input
          type="checkbox"
          role="switch"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="studio-switch-track" aria-hidden="true" />
        <span>
          {meta.label}
          {meta.hint && <small>{meta.hint}</small>}
        </span>
      </label>
    );
  if (Array.isArray(value))
    return (
      <ListEditor value={value} onChange={onChange} name={name} meta={meta} />
    );
  if (value && typeof value === "object")
    return (
      <fieldset className="studio-group">
        <legend>{meta.label}</legend>
        <ObjectFields value={value} onChange={onChange} name={name} />
      </fieldset>
    );
  return null;
}

/**
 * Fields the public site no longer shows. They stay in the content model so
 * saved content keeps validating, but are hidden here so editors are not
 * offered text that appears nowhere. (The hero's trust chips and slideshow
 * dots/pause button were removed.)
 */
const retired = new Set([
  "hero.campusesLabel",
  "hero.slideLabel",
  "hero.pauseLabel",
  "hero.playLabel",
  "labels.noteTitle",
]);

function ObjectFields({
  value,
  onChange,
  name,
}: {
  value: { [key: string]: Json };
  onChange: (value: Json) => void;
  name: string;
}) {
  return (
    <div className="studio-fields">
      {Object.entries(value)
        .filter(([key]) => key !== "image" && !retired.has(`${name}.${key}`))
        .map(([key, child]) => (
          <FieldEditor
            key={key}
            value={child}
            name={key}
            parent={name}
            onChange={(next) => onChange({ ...value, [key]: next })}
          />
        ))}
    </div>
  );
}

function ListEditor({
  value,
  onChange,
  name,
  meta,
}: {
  value: Json[];
  onChange: (value: Json) => void;
  name: string;
  meta: Meta;
}) {
  const noun = itemNouns[name] ?? "Item";
  const add = addable[name];
  return (
    <div className="studio-list">
      <div className="studio-list-head">
        <strong>{meta.label}</strong>
        <span className="studio-count">{value.length}</span>
      </div>
      {meta.hint && <p className="studio-hint">{meta.hint}</p>}
      {!value.length && (
        <p className="studio-empty">Nothing here yet. Use the button below to add one.</p>
      )}
      <ol className="studio-list-items">
        {value.map((item, i) => {
          const title = preview(item);
          return (
            <li key={i} className="studio-item">
              <div className="studio-item-bar">
                <span className="studio-item-number">{i + 1}</span>
                <span className="studio-item-title">
                  {noun} {i + 1}
                  {title && typeof item !== "string" && <em> · {title}</em>}
                </span>
                <span className="studio-item-actions">
                  <button
                    type="button"
                    className="studio-icon-button"
                    disabled={i === 0}
                    onClick={() => onChange(move(value, i, i - 1))}
                    aria-label={`Move ${noun.toLowerCase()} ${i + 1} up`}
                    title="Move up"
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    type="button"
                    className="studio-icon-button"
                    disabled={i === value.length - 1}
                    onClick={() => onChange(move(value, i, i + 1))}
                    aria-label={`Move ${noun.toLowerCase()} ${i + 1} down`}
                    title="Move down"
                  >
                    <ArrowDown size={16} />
                  </button>
                  <button
                    type="button"
                    className="studio-icon-button danger"
                    onClick={() => onChange(value.filter((_, j) => j !== i))}
                    aria-label={`Remove ${noun.toLowerCase()} ${i + 1}`}
                    title="Remove (you can undo this)"
                  >
                    <Trash2 size={16} />
                  </button>
                </span>
              </div>
              {typeof item === "string" ? (
                <input
                  className="studio-item-input"
                  aria-label={`${noun} ${i + 1}`}
                  value={item}
                  onChange={(e) =>
                    onChange(value.map((x, j) => (i === j ? e.target.value : x)))
                  }
                />
              ) : item && typeof item === "object" && !Array.isArray(item) ? (
                <ObjectFields
                  value={item}
                  name={name}
                  onChange={(next) =>
                    onChange(value.map((x, j) => (i === j ? next : x)))
                  }
                />
              ) : null}
            </li>
          );
        })}
      </ol>
      {add && (
        <button
          type="button"
          className="studio-add"
          disabled={value.length >= add.max}
          onClick={() => onChange([...value, structuredClone(add.template)])}
        >
          <Plus size={16} />
          Add {noun.toLowerCase()}
          {value.length >= add.max && ` (maximum ${add.max})`}
        </button>
      )}
    </div>
  );
}

/* ---------- Readable validation messages --------------------------------- */
export function readableIssues(
  issues: { path: PropertyKey[]; message: string }[],
  colleges: { name: string }[],
) {
  return issues.slice(0, 8).map((issue) => {
    const parts: string[] = [];
    let parent: string | undefined;
    issue.path.forEach((segment, i) => {
      const key = String(segment);
      if (typeof segment === "number") {
        const listKey = String(issue.path[i - 1]);
        parts.push(
          listKey === "colleges"
            ? `“${colleges[segment]?.name ?? `College ${segment + 1}`}”`
            : `${itemNouns[listKey] ?? "Item"} ${segment + 1}`,
        );
        return;
      }
      if (i === 0) parts.push((sectionMeta[key] ?? labelFor(key)).label);
      else if (key === "colleges") parts.push("Colleges");
      else parts.push(labelFor(key, parent).label);
      parent = key;
    });
    const where = parts.join(" › ") || "Content";
    const message = /expected string to have >=1/i.test(issue.message)
      ? "This field can’t be empty."
      : issue.message;
    return `${where}: ${message}`;
  });
}
