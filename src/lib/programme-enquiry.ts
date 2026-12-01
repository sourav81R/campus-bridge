import type { SiteContent } from "./schema";

const rupees = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

/**
 * A budget sentence from the planner's `annual` and `years` parameters.
 * Only bounded whole numbers are accepted, so a shared link can never inject
 * arbitrary text into the student's message.
 */
function budgetMessage(content: SiteContent, params: URLSearchParams) {
  const annual = params.get("annual") ?? "";
  const years = params.get("years") ?? "";
  if (!/^\d{1,8}$/.test(annual) || !/^[1-6]$/.test(years)) return "";
  const perYear = Number(annual);
  if (perYear <= 0) return "";
  const total = perYear * Number(years);
  return `${content.affordability.enquiryPrompt} about ${rupees(perYear)} per year (${rupees(total)} over ${years} ${content.affordability.yearsUnit}).`;
}

// Use only catalogue values for the prefilled enquiry. Query strings never
// introduce unverified programme names or replace the student's contact data.
export function programmeEnquiry(
  content: SiteContent,
  params: URLSearchParams,
) {
  const budget = budgetMessage(content, params);
  const college = content.colleges.find((c) => c.id === params.get("college"));
  if (!college) return { college: "", message: budget };
  const direct = college.details.streams.find(
    (s) => s.name === params.get("stream"),
  );
  const requestedBranch = params.get("specialisation");
  // Accept previously shared qualification/branch links when the option is still listed.
  const stream =
    direct ??
    (requestedBranch
      ? college.details.streams.find(
          (s) =>
            s.level === params.get("stream") &&
            (s.name === requestedBranch ||
              s.name.startsWith(`${requestedBranch} (`) ||
              s.substreams.some((branch) => branch.name === requestedBranch)),
        )
      : undefined);
  const branch = stream?.substreams.find(
    (b) => b.name === params.get("specialisation"),
  );
  const programme = stream
    ? `${content.collegeDetailPage.enquiryPrompt} ${stream.level ? `${stream.level} · ` : ""}${stream.name}${branch ? ` — ${branch.name}` : ""} at ${college.name}.`
    : "";
  return {
    college: college.id,
    message: [programme, budget].filter(Boolean).join(" "),
  };
}
