import type { SiteContent, College } from "./schema";
import { defaultContactChannels } from "./contact-channels";
import { defaultWebsiteEditor } from "./page-builder";
import { defaultCollegeDetailLabels } from "./schema";
import { catalogueDetails, cataloguePhotos } from "./college-catalogue";
import {
  defaultAboutExtras,
  defaultAffordability,
  defaultHeroExtras,
  defaultBudgetOptions,
  defaultDiscover,
  defaultFaq,
  defaultShortlist,
} from "./site-extras";
const campus = (file: string) => `/images/${file}`;
const college = (
  id: string,
  name: string,
  shortName: string,
  location: string,
  file: string,
  website: string,
  category: College["category"] = "Engineering",
): College => ({
  id,
  name,
  shortName,
  location,
  category,
  website,
  description: `Explore ${name} and take the next step towards your education. Speak with a counsellor about course eligibility, the current admission process, and a complete fee breakdown.`,
  affiliation:
    id === "gnihm"
      ? "Selected programmes affiliated with MAKAUT • Confirm the awarding body for your chosen course"
      : id === "flemming"
        ? "B.Pharm affiliated with MAKAUT • Diploma programmes use a different council"
        : "MAKAUT affiliated • Confirm current course approvals with the institution",
  courses:
    category === "Engineering"
      ? ["Engineering & technology"]
      : category === "Pharmacy"
        ? ["Pharmaceutical sciences"]
        : ["Hospitality & hotel management"],
  images: [campus(file), ...cataloguePhotos(id)].slice(0, 10),
  featured: ["jis-college", "narula", "gnit"].includes(id),
  details: catalogueDetails(id),
});
export const seedContent: SiteContent = {
  contactChannels: defaultContactChannels,
  editor: defaultWebsiteEditor,
  collegeDetailPage: defaultCollegeDetailLabels,
  discover: defaultDiscover,
  affordability: defaultAffordability,
  faq: defaultFaq,
  shortlist: defaultShortlist,
  brand: "CampusBridge",
  brandLogo: "/Campus%20Bridge.png",
  tagline: "YOUR NEXT CHAPTER",
  announcement:
    "Explore JIS Group colleges • Plan your next chapter with clarity",
  labels: {
    region: "WEST BENGAL, INDIA",
    noteTitle: "Ambition meets affordability.",
    noteBody: "Thoughtful choices. A confident beginning.",
    imageBadge: "A PLACE TO",
    imageBadgeAccent: "grow.",
    floatingTitle: "Your journey. Your possibilities.",
    floatingBody: "Find where you belong.",
    trustTitle: "YOUR AMBITIONS,",
    trustAccent: "OUR STARTING POINT.",
    trustInstitutions: "JIS Group institutions",
    trustPathways: "MAKAUT study pathways",
    trustGuidance: "Budget-conscious guidance",
    footerConnect: "LET’S CONNECT",
    collegeCount: "colleges",
    photoCount: "photographs",
    contactArt: "Let your",
    contactArtAccent: "possibilities grow.",
    successTitle: "Thank you for reaching out.",
    namePlaceholder: "Full name",
    phonePlaceholder: "Your contact number",
    emailPlaceholder: "you@example.com",
    messagePlaceholder: "Your preferred course, budget, or questions…",
    exploringOption: "I’m still exploring",
    collegePlaceholder: "Select a college",
    requiredNote: "Required fields",
    sending: "Sending…",
    skipContent: "Skip to content",
    previousPhoto: "Previous photograph",
    nextPhoto: "Next photograph",
    footerLinks: "Useful links",
    enquiryError: "Unable to send your enquiry. Please try again later.",
    enquiryTooLarge: "Your enquiry is too large. Please shorten your message.",
    enquiryTooMany:
      "Too many enquiries from this email. Please try again in an hour.",
    notFoundEyebrow: "404",
    notFoundTitle: "A different path awaits.",
    notFoundBody: "This page could not be found.",
    notFoundButton: "Back to home",
  },
  nav: {
    home: "Home",
    about: "About us",
    colleges: "Colleges",
    gallery: "Gallery",
    contact: "Contact",
  },
  hero: {
    eyebrow: "BIG AMBITIONS. SMARTER CHOICES.",
    title: "Your future deserves",
    accent: "the right campus.",
    description:
      "Discover JIS Group colleges, explore your possibilities, and find an admission path that fits your ambitions and your budget.",
    image: campus("jiscollege.jpg"),
    primaryLabel: "Explore colleges",
    primaryHref: "/colleges",
    secondaryLabel: "Talk to a counsellor",
    secondaryHref: "/contact",
    imageCaption: "JIS College of Engineering · Kalyani",
    ...defaultHeroExtras,
  },
  home: {
    collegesEyebrow: "FIND YOUR FIT",
    collegesTitle: "Great campuses. New possibilities.",
    collegesDescription:
      "A closer look at the places where your next chapter could begin.",
    collegesLink: "View all colleges",
    stepsEyebrow: "A LITTLE GUIDANCE. A BIG DIFFERENCE.",
    stepsTitle: "From possibility to a plan.",
    steps: [
      {
        title: "Discover your college",
        body: "Explore campuses and study areas. Build a shortlist around what matters to you.",
      },
      {
        title: "Understand the details",
        body: "Discuss eligibility, official fees, scholarships, and the admission process.",
      },
      {
        title: "Take your next step",
        body: "Get guidance with your application and confirm every detail with your chosen college.",
      },
    ],
  },
  about: {
    eyebrow: "A BRIDGE TO YOUR NEXT CHAPTER",
    title: "Big dreams deserve clear guidance.",
    description:
      "Choosing a college is a personal decision. CampusBridge is an independent admission guidance platform designed to help you explore JIS Group institutions and ask the right questions before you apply.",
    image: campus("GNIT.jpg"),
    missionTitle: "Clarity first. Your future always.",
    mission:
      "We believe an affordable education begins with a clear picture: tuition, accommodation, transport, eligibility, and the options available to you. Our approach puts that conversation at the centre of your college search.",
    values: [
      {
        title: "Student-first choices",
        body: "Your interests, circumstances, and goals shape the conversation.",
      },
      {
        title: "A clearer cost picture",
        body: "Ask for an official fee breakdown and explore available scholarship routes.",
      },
      {
        title: "Informed decisions",
        body: "Verify admission criteria and programme approvals directly with the college.",
      },
    ],
    ...defaultAboutExtras,
  },
  collegesPage: {
    eyebrow: "EXPLORE YOUR POSSIBILITIES",
    title: "Find a place to become you.",
    description:
      "Explore JIS Group institutions offering MAKAUT-affiliated programmes. Compare study areas, discover campuses, and start a conversation.",
  },
  gallery: {
    eyebrow: "BEYOND THE CLASSROOM",
    title: "Picture your next chapter.",
    description:
      "Explore campus photographs from the JIS Group directory. Select a photograph for a closer look.",
  },
  contact: {
    eyebrow: "LET’S TALK ABOUT YOUR FUTURE",
    title: "Your next chapter starts with a conversation.",
    description:
      "Tell us what you would like to study. We’ll help you explore your college options and the questions to ask about fees and admission.",
    email: "",
    phone: "",
    address: "Serving students exploring colleges across West Bengal",
    formTitle: "Let’s find your way forward",
    submitLabel: "Send my enquiry",
    budgetLabel: "Approximate annual budget (optional)",
    budgetOptions: defaultBudgetOptions,
  },
  cta: {
    title: "A brighter future starts with one conversation.",
    description:
      "Explore your options. Understand the costs. Take the next step with confidence.",
    label: "Let’s talk admissions",
    href: "/contact",
  },
  footer: {
    description:
      "Helping you connect your ambitions with the right campus. Independent guidance for your college journey.",
    disclaimer:
      "Independent admission guidance platform. Not an official JIS Group or MAKAUT website. Admission, fees, affiliation, and scholarships are subject to official institutional rules. No admission guarantee.",
    copyright: "CampusBridge. All rights reserved.",
  },
  ui: {
    searchPlaceholder: "Search a college or location",
    allColleges: "All colleges",
    allCategories: "All study areas",
    viewCollege: "Explore campus",
    enquire: "Enquire about this college",
    officialWebsite: "Visit official website",
    noResults: "No colleges match your search. Try another name or study area.",
    galleryEmpty: "Campus photographs will appear here when added.",
    back: "Back to colleges",
    close: "Close",
    nameLabel: "Your name",
    emailLabel: "Email address",
    phoneLabel: "Phone number",
    collegeLabel: "Interested college",
    messageLabel: "Tell us about your plans",
    consentLabel:
      "I agree to be contacted about my admission enquiry. My details will be used to respond to this request.",
    successMessage:
      "Your enquiry has been received. Our team will contact you using the details provided.",
    menuLabel: "Open menu",
    adminLabel: "Admin login",
    loadMore: "View photographs",
  },
  colleges: [
    college(
      "jis-college",
      "JIS College of Engineering",
      "JISCE",
      "Kalyani, Nadia",
      "jiscollege.jpg",
      "https://www.jiscollege.ac.in/",
    ),
    college(
      "narula",
      "Narula Institute of Technology",
      "NIT",
      "Agarpara, Kolkata",
      "nit.jpg",
      "https://www.nit.ac.in/",
    ),
    college(
      "gnit",
      "Guru Nanak Institute of Technology",
      "GNIT",
      "Sodepur, Kolkata",
      "GNIT.jpg",
      "https://gnit.ac.in/",
    ),
    college(
      "surtech",
      "Dr. Sudhir Chandra Sur Institute of Technology & Sports Complex",
      "SURTECH",
      "Dum Dum, Kolkata",
      "SudhirSur.jpg",
      "https://www.surtech.edu.in/",
    ),
    college(
      "gkcem",
      "Greater Kolkata College of Engineering & Management",
      "GKCEM",
      "Baruipur, South 24 Parganas",
      "gkcem.jpg",
      "https://www.gkcem.ac.in/",
    ),
    college(
      "aec",
      "Asansol Engineering College",
      "AEC",
      "Asansol, Paschim Bardhaman",
      "aec.jpg",
      "https://www.aecwb.edu.in/",
    ),
    college(
      "abacus",
      "Abacus Institute of Engineering & Management",
      "AIEM",
      "Mogra, Hooghly",
      "abacuscom.jpg",
      "https://www.abacusinstitute.org/",
    ),
    college(
      "gmit",
      "Gargi Memorial Institute of Technology",
      "GMIT",
      "Baruipur, South 24 Parganas",
      "gmit.jpg",
      "https://gmitkolkata.edu.in/",
    ),
    college(
      "gnipst",
      "Guru Nanak Institute of Pharmaceutical Science & Technology",
      "GNIPST",
      "Sodepur, Kolkata",
      "GNIPST.jpg",
      "https://www.gnipst.ac.in/",
      "Pharmacy",
    ),
    college(
      "gnihm",
      "Guru Nanak Institute of Hotel Management",
      "GNIHM",
      "Sodepur, Kolkata",
      "GNIHM.jpg",
      "https://www.gnihm.ac.in/",
      "Hospitality",
    ),
    college(
      "flemming",
      "Flemming College of Pharmacy",
      "FCP",
      "Baruipur, South 24 Parganas",
      "fcp.jpg",
      "https://flemmingcollegeofpharmacy.org/",
      "Pharmacy",
    ),
  ],
};
