import "server-only";

export type EnquiryNotice = {
  id: string;
  name: string;
  email: string;
  phone: string;
  college: string;
  budget?: string;
  message: string;
};

/** Whether new-enquiry email alerts are configured. */
export function enquiryAlertsConfigured() {
  return Boolean(
    process.env.RESEND_API_KEY &&
      process.env.ENQUIRY_NOTIFY_TO &&
      process.env.ENQUIRY_NOTIFY_FROM,
  );
}

/**
 * Email staff about a new enquiry through Resend's HTTP API (no extra
 * dependency). Optional: does nothing unless RESEND_API_KEY,
 * ENQUIRY_NOTIFY_TO and ENQUIRY_NOTIFY_FROM are set. It is sent as plain text,
 * so nothing a student types can become markup. Failures are logged without
 * the enquiry's personal details and never affect the saved enquiry.
 */
export async function sendEnquiryAlert(enquiry: EnquiryNotice) {
  if (!enquiryAlertsConfigured()) return;
  const to = process.env
    .ENQUIRY_NOTIFY_TO!.split(",")
    .map((address) => address.trim())
    .filter(Boolean);
  const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").slice(0, 120);
  const lines = [
    `Name: ${enquiry.name}`,
    `Email: ${enquiry.email}`,
    `Phone: ${enquiry.phone}`,
    `College: ${enquiry.college}`,
    ...(enquiry.budget ? [`Budget: ${enquiry.budget}`] : []),
    "",
    enquiry.message,
    "",
    `Reference: ${enquiry.id}`,
    "Manage enquiries in the admin studio under Enquiries.",
  ];
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.ENQUIRY_NOTIFY_FROM,
        to,
        reply_to: enquiry.email,
        subject: `New enquiry: ${oneLine(enquiry.name)} (${oneLine(enquiry.college)})`,
        text: lines.join("\n"),
      }),
    });
    if (!response.ok)
      console.error(`Enquiry alert email failed with status ${response.status}.`);
  } catch (e) {
    console.error(
      `Enquiry alert email failed: ${e instanceof Error ? e.name : "Error"}.`,
    );
  }
}
