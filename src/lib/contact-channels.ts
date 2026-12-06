import { z } from "zod";

export const socialPlatforms = [
  "Facebook",
  "Instagram",
  "X",
  "Google",
  "YouTube",
  "LinkedIn",
  "WhatsApp",
  "Telegram",
  "TikTok",
  "Threads",
  "Pinterest",
  "Other",
] as const;
const label = z.string().trim().max(100);
function whatsappDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  return /^\+?[1-9][\d ()-]*$/.test(value) && /^\d{8,15}$/.test(digits)
    ? digits
    : null;
}
export const contactChannelsSchema = z.object({
  topBar: z.boolean().default(true),
  footerContact: z.boolean().default(true),
  showWhatsApp: z.boolean().default(true),
  showUnconfigured: z.boolean().default(true),
  phonePending: label.min(1).default("Phone not listed"),
  emailPending: label.min(1).default("Email not listed"),
  whatsappPending: label
    .min(1)
    .default("WhatsApp not listed. Contact admissions"),
  whatsappNumber: z
    .string()
    .trim()
    .max(32)
    .refine(
      (value) => !value || whatsappDigits(value) !== null,
      "Enter a WhatsApp number with its country code",
    )
    .default(""),
  whatsappMessage: z.string().trim().max(500).default(""),
  whatsappLabel: label.min(1).default("Chat on WhatsApp"),
  /** Chat pop-up title; blank means "Welcome to <brand>". */
  whatsappTitle: label.default(""),
  whatsappGreeting: label.min(1).default("Hi, how can I help you?"),
  whatsappPlaceholder: label.min(1).default("Type your message…"),
  whatsappSend: label.min(1).default("Send on WhatsApp"),
  whatsappClose: label.min(1).default("Close chat"),
  backToTopLabel: label.min(1).default("Back to top"),
  socialLabel: label.min(1).default("Social media"),
  contacts: z
    .array(
      z
        .object({
          kind: z.enum(["phone", "email", "address"]),
          label,
          value: z.string().trim().min(1).max(300),
        })
        .superRefine((entry, ctx) => {
          if (
            entry.kind === "email" &&
            !z.email().safeParse(entry.value).success
          )
            ctx.addIssue({
              code: "custom",
              path: ["value"],
              message: "Enter an email address",
            });
          if (
            entry.kind === "phone" &&
            (!/^\+?[0-9 ()-]{3,40}$/.test(entry.value) ||
              !/\d{3}/.test(entry.value.replace(/\D/g, "")))
          )
            ctx.addIssue({
              code: "custom",
              path: ["value"],
              message: "Enter a phone number",
            });
        }),
    )
    .max(12)
    .default([]),
  socials: z
    .array(
      z.object({
        platform: z.enum(socialPlatforms),
        label,
        url: z.url({ protocol: /^https$/ }).max(1000),
      }),
    )
    .max(16)
    .default([]),
});
export type ContactChannels = z.infer<typeof contactChannelsSchema>;
export const defaultContactChannels = contactChannelsSchema.parse({});

export function getContactEntries(
  primary: { phone: string; email: string; address: string },
  channels: ContactChannels,
) {
  const entries: ContactChannels["contacts"] = [
    { kind: "phone", value: primary.phone.trim(), label: "" },
    { kind: "email", value: primary.email.trim(), label: "" },
    { kind: "address", value: primary.address.trim(), label: "" },
    ...channels.contacts,
  ];
  return entries.filter((entry) => entry.value);
}

/**
 * wa.me link for a message the visitor typed in the chat pop-up (falls back
 * to the configured prefilled message). Null when WhatsApp is off or unset.
 */
export function whatsappLink(channels: ContactChannels, text: string) {
  if (!channels.showWhatsApp) return null;
  const digits = whatsappDigits(channels.whatsappNumber.trim());
  if (!digits) return null;
  const message = text.trim().slice(0, 1000) || channels.whatsappMessage;
  return `https://wa.me/${digits}${
    message ? `?${new URLSearchParams({ text: message })}` : ""
  }`;
}

export function whatsappHref(channels: ContactChannels) {
  if (!channels.showWhatsApp) return null;
  const digits = whatsappDigits(channels.whatsappNumber.trim());
  if (!digits) return null;
  const query = channels.whatsappMessage
    ? `?${new URLSearchParams({ text: channels.whatsappMessage })}`
    : "";
  return `https://wa.me/${digits}${query}`;
}
