import { z } from "zod";

/*
 * Editable copy for the affordability, discovery, FAQ and shortlist features.
 * Every field has a default so content saved before these features existed
 * still validates and renders unchanged.
 * Copy is deliberately non-committal: CampusBridge never publishes fees,
 * scholarship amounts, or admission guarantees that the institutions have not confirmed.
 */
const text = z.string().trim().min(1).max(3000);
const copy = z.string().trim().max(3000);

export const defaultDiscover = {
  statsEyebrow: "THE JIS GROUP, AT A GLANCE",
  statColleges: "Partner campuses to explore",
  statProgrammes: "Programme streams listed",
  statBranches: "Branches & specialisations",
  statPhotos: "Campus photographs",
  areasEyebrow: "BROWSE BY STUDY AREA",
  areasTitle: "Start with what you love to learn.",
  areasDescription:
    "Pick a study area to see every JIS Group campus that offers it, then compare programmes side by side.",
  areaEngineering:
    "B.Tech, M.Tech, diploma, computer applications and management pathways across the group.",
  areaPharmacy:
    "B.Pharm, M.Pharm and diploma pharmacy routes. Confirm the awarding body for each course.",
  areaHospitality:
    "Hotel management, hospitality and tourism programmes with practical training.",
  areaCount: "colleges",
  areaCountOne: "college",
  areaProgrammes: "programme streams",
  areaLink: "Explore campuses",
};
export const discoverSchema = z.object(
  Object.fromEntries(
    Object.entries(defaultDiscover).map(([key, value]) => [
      key,
      text.default(value),
    ]),
  ) as Record<keyof typeof defaultDiscover, z.ZodDefault<typeof text>>,
);

const item = z.object({ title: copy, body: copy });
export const defaultAffordability = {
  eyebrow: "AMBITION MEETS AFFORDABILITY",
  title: "A great education, planned around your budget.",
  description:
    "The right college is one you can complete with confidence. Understand the full cost before you apply, not just the tuition.",
  items: [
    {
      title: "Ask for the written fee structure",
      body: "Request the official, year-by-year breakdown for your programme and intake year, including what each fee covers.",
    },
    {
      title: "Count the full cost of study",
      body: "Add hostel or accommodation, transport, books, lab, examination and registration costs to see your real annual figure.",
    },
    {
      title: "Explore scholarships and concessions",
      body: "Ask which state, central and institutional scholarships you may qualify for, and their deadlines and documents.",
    },
    {
      title: "Compare before you commit",
      body: "Shortlist campuses, compare programmes side by side, and choose the option that fits your goals and your budget.",
    },
  ],
  plannerEyebrow: "BUDGET PLANNER",
  plannerTitle: "Estimate your education budget",
  plannerDescription:
    "Enter the figures each college gives you. Nothing is saved or sent until you choose to talk to a counsellor.",
  costRows: [
    "Tuition fee",
    "Admission & registration",
    "Hostel or accommodation",
    "Transport",
    "Books, lab & examination",
  ],
  scholarshipLabel: "Scholarship or concession",
  yearsLabel: "Course duration",
  yearsUnit: "years",
  perYearLabel: "Per year",
  totalLabel: "Whole course",
  monthlyLabel: "Approx. per month",
  plannerNote:
    "Estimates only. Use the official fee structure from the institution for your final decision.",
  plannerCta: "Discuss this budget with a counsellor",
  enquiryPrompt: "My estimated education budget is",
};
export const affordabilitySchema = z.object({
  eyebrow: copy.default(defaultAffordability.eyebrow),
  title: copy.default(defaultAffordability.title),
  description: copy.default(defaultAffordability.description),
  items: z.array(item).max(12).default(defaultAffordability.items),
  plannerEyebrow: copy.default(defaultAffordability.plannerEyebrow),
  plannerTitle: text.default(defaultAffordability.plannerTitle),
  plannerDescription: copy.default(defaultAffordability.plannerDescription),
  costRows: z
    .array(z.string().trim().min(1).max(80))
    .min(1)
    .max(10)
    .default(defaultAffordability.costRows),
  scholarshipLabel: text.default(defaultAffordability.scholarshipLabel),
  yearsLabel: text.default(defaultAffordability.yearsLabel),
  yearsUnit: text.default(defaultAffordability.yearsUnit),
  perYearLabel: text.default(defaultAffordability.perYearLabel),
  totalLabel: text.default(defaultAffordability.totalLabel),
  monthlyLabel: text.default(defaultAffordability.monthlyLabel),
  plannerNote: copy.default(defaultAffordability.plannerNote),
  plannerCta: text.default(defaultAffordability.plannerCta),
  enquiryPrompt: text.default(defaultAffordability.enquiryPrompt),
});

export const defaultFaq = {
  eyebrow: "GOOD QUESTIONS",
  title: "Everything you need to know.",
  description: "Straight answers before you take the next step.",
  questions: [
    {
      question: "Is CampusBridge an official JIS Group website?",
      answer:
        "No. CampusBridge is an independent admission guidance platform. We help you explore JIS Group colleges and prepare the right questions. Admission decisions, fees and approvals always rest with the institution.",
    },
    {
      question: "Which colleges can I explore here?",
      answer:
        "Every JIS Group college on our Colleges page, including engineering, pharmacy and hospitality campuses across West Bengal. Each college page lists its programme streams, specialisations and campus photographs.",
    },
    {
      question: "Why don't you show fees on every college page?",
      answer:
        "Fees change by programme, intake year and category. We don't publish figures the institution hasn't confirmed. Ask the college for its current written fee structure, then use our budget planner to see the full cost.",
    },
    {
      question: "How can I keep my education affordable?",
      answer:
        "Compare the full cost of each option (tuition, accommodation, transport, books and exams), ask about the scholarships and concessions you may qualify for, and look at education-loan options early. Our counsellors can help you plan these questions.",
    },
    {
      question: "What documents are usually needed for admission?",
      answer:
        "Requirements vary by programme. Colleges commonly ask for mark sheets and certificates, an entrance or counselling scorecard where applicable, identity proof and photographs. Confirm the current list with your chosen college.",
    },
    {
      question: "What happens after I send an enquiry?",
      answer:
        "Our team reviews your enquiry and contacts you using the details you provide. Your details are used only to respond to your admission enquiry.",
    },
  ],
};
export const faqSchema = z.object({
  eyebrow: copy.default(defaultFaq.eyebrow),
  title: copy.default(defaultFaq.title),
  description: copy.default(defaultFaq.description),
  questions: z
    .array(
      z.object({
        question: z.string().trim().max(300),
        answer: z.string().trim().max(3000),
      }),
    )
    .max(20)
    .default(defaultFaq.questions),
});

export const defaultShortlist = {
  add: "Add to shortlist",
  remove: "Remove from shortlist",
  label: "Shortlist",
  compare: "Compare",
  clear: "Clear",
  barTitle: "colleges shortlisted",
  pageTitle: "Compare your shortlist.",
  pageEyebrow: "SIDE BY SIDE",
  pageDescription:
    "Compare locations, study areas and programmes across the campuses you are considering. Your shortlist stays on this device.",
  empty:
    "Your shortlist is empty. Add up to four colleges to compare them side by side.",
  addCollege: "Add a college to compare",
  limit: "You can compare up to four colleges at a time.",
  rowLocation: "Location",
  rowArea: "Study area",
  rowAffiliation: "Affiliation",
  rowStreams: "Programme streams",
  rowBranches: "Branches & specialisations",
  rowProgrammes: "Programmes",
  more: "more",
  viewCollege: "View college",
};
export const shortlistSchema = z.object(
  Object.fromEntries(
    Object.entries(defaultShortlist).map(([key, value]) => [
      key,
      text.default(value),
    ]),
  ) as Record<keyof typeof defaultShortlist, z.ZodDefault<typeof text>>,
);

export const defaultBudgetOptions = [
  "Not sure yet",
  "Up to ₹1 lakh per year",
  "₹1–1.5 lakh per year",
  "₹1.5–2 lakh per year",
  "Above ₹2 lakh per year",
];

/* ---------- Home hero search & About page extras ------------------------- */
export const defaultHeroExtras = {
  searchPlaceholder: "Search a college, course or town",
  searchLabel: "Search",
  popularLabel: "Popular:",
  campusesLabel: "JIS Group campuses to explore",
  sliderLabel: "Campus photographs",
  slideLabel: "Show photograph",
  pauseLabel: "Pause slideshow",
  playLabel: "Play slideshow",
};
export const heroExtrasShape = {
  searchPlaceholder: copy.default(defaultHeroExtras.searchPlaceholder),
  searchLabel: copy.default(defaultHeroExtras.searchLabel),
  popularLabel: copy.default(defaultHeroExtras.popularLabel),
  campusesLabel: copy.default(defaultHeroExtras.campusesLabel),
  sliderLabel: copy.default(defaultHeroExtras.sliderLabel),
  slideLabel: copy.default(defaultHeroExtras.slideLabel),
  pauseLabel: copy.default(defaultHeroExtras.pauseLabel),
  playLabel: copy.default(defaultHeroExtras.playLabel),
};

export const defaultAboutExtras = {
  highlights: [
    "Independent, student-first guidance",
    "Every JIS Group college in one place",
    "Budget-conscious admission planning",
  ],
  primaryLabel: "Explore colleges",
  primaryHref: "/colleges",
  secondaryLabel: "Talk to a counsellor",
  secondaryHref: "/contact",
  visualBadge: "Independent guidance",
  statColleges: "JIS Group colleges",
  statAreas: "study areas",
  servicesEyebrow: "HOW WE HELP",
  servicesTitle: "Guidance for every step of your admission.",
  servicesDescription:
    "From the first shortlist to the final document check, we help you ask the right questions and make a confident, affordable choice.",
  services: [
    {
      title: "College shortlisting",
      body: "Explore every JIS Group campus and build a shortlist around your interests, location and budget.",
    },
    {
      title: "Programme guidance",
      body: "Understand streams, specialisations and the qualification each programme leads to.",
    },
    {
      title: "Fee & budget planning",
      body: "Work out the full cost of study (tuition, accommodation, transport and exams) before you commit.",
    },
    {
      title: "Scholarships & loans",
      body: "Learn which scholarship, concession and education-loan questions to raise with the college.",
    },
    {
      title: "Application support",
      body: "Prepare for the admission process and the documents colleges usually ask for.",
    },
    {
      title: "Side-by-side comparison",
      body: "Compare locations, study areas and programmes across the campuses you are considering.",
    },
  ],
  processEyebrow: "HOW IT WORKS",
  processTitle: "Four simple steps to the right campus.",
  process: [
    {
      title: "Tell us about you",
      body: "Share what you want to study, where you would like to be and the budget you are planning for.",
    },
    {
      title: "Explore & compare",
      body: "Browse colleges and programmes, shortlist favourites and compare them side by side.",
    },
    {
      title: "Plan the cost",
      body: "Ask each college for its written fee structure and estimate the full cost with our budget planner.",
    },
    {
      title: "Apply with confidence",
      body: "Confirm eligibility, approvals and documents directly with your chosen college, then apply.",
    },
  ],
  valuesEyebrow: "WHAT WE STAND FOR",
  valuesTitle: "Honest guidance you can rely on.",
  coverageEyebrow: "COLLEGES WE COVER",
  coverageTitle: "Every JIS Group college, in one place.",
  coverageDescription:
    "Engineering, pharmacy and hospitality campuses across West Bengal. Select a college to see its programmes and campus photos.",
  coverageCompare: "Compare colleges",
  coverageBrowse: "Browse all colleges",
};
const aboutItem = z.object({ title: copy, body: copy });
// Same rule as schema.ts safeLink (kept local to avoid a circular import).
const link = z
  .string()
  .max(1000)
  .refine(
    (v) =>
      v === "" ||
      /^\/(?!\/)/.test(v) ||
      /^https:\/\//.test(v) ||
      /^mailto:[^\s]+$/.test(v) ||
      /^tel:\+?[\d -]+$/.test(v),
    "Use a relative path, HTTPS, email, or telephone link",
  );
export const aboutExtrasShape = {
  highlights: z
    .array(z.string().trim().min(1).max(120))
    .max(6)
    .default(defaultAboutExtras.highlights),
  primaryLabel: copy.default(defaultAboutExtras.primaryLabel),
  primaryHref: link.default(defaultAboutExtras.primaryHref),
  secondaryLabel: copy.default(defaultAboutExtras.secondaryLabel),
  secondaryHref: link.default(defaultAboutExtras.secondaryHref),
  visualBadge: copy.default(defaultAboutExtras.visualBadge),
  statColleges: copy.default(defaultAboutExtras.statColleges),
  statAreas: copy.default(defaultAboutExtras.statAreas),
  servicesEyebrow: copy.default(defaultAboutExtras.servicesEyebrow),
  servicesTitle: copy.default(defaultAboutExtras.servicesTitle),
  servicesDescription: copy.default(defaultAboutExtras.servicesDescription),
  services: z.array(aboutItem).max(12).default(defaultAboutExtras.services),
  processEyebrow: copy.default(defaultAboutExtras.processEyebrow),
  processTitle: copy.default(defaultAboutExtras.processTitle),
  process: z.array(aboutItem).max(8).default(defaultAboutExtras.process),
  valuesEyebrow: copy.default(defaultAboutExtras.valuesEyebrow),
  valuesTitle: copy.default(defaultAboutExtras.valuesTitle),
  coverageEyebrow: copy.default(defaultAboutExtras.coverageEyebrow),
  coverageTitle: copy.default(defaultAboutExtras.coverageTitle),
  coverageDescription: copy.default(defaultAboutExtras.coverageDescription),
  coverageCompare: copy.default(defaultAboutExtras.coverageCompare),
  coverageBrowse: copy.default(defaultAboutExtras.coverageBrowse),
};
