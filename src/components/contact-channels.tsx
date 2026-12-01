import {
  AtSign,
  Facebook,
  Instagram,
  Link2,
  Linkedin,
  Mail,
  MapPin,
  Music2,
  Phone,
  Send,
  Youtube,
} from "lucide-react";
import {
  getContactEntries,
  whatsappHref,
  type ContactChannels,
} from "@/lib/contact-channels";
import type { SiteContent } from "@/lib/schema";
import Link from "next/link";

const placeholderPlatforms = [
  "Facebook",
  "Instagram",
  "X",
  "Google",
  "YouTube",
  "LinkedIn",
] as const;

const contactIcons = { phone: Phone, email: Mail, address: MapPin };
const socialIcons = {
  Facebook,
  Instagram,
  YouTube: Youtube,
  LinkedIn: Linkedin,
  Telegram: Send,
  TikTok: Music2,
  Threads: AtSign,
  Pinterest: Link2,
  Other: Link2,
};

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2a9.82 9.82 0 0 0-8.5 14.73L2 22l5.42-1.42A9.83 9.83 0 1 0 12.04 2Zm0 1.77a8.06 8.06 0 1 1-4.13 14.98l-.32-.19-3.08.8.82-3-.21-.33a8.06 8.06 0 0 1 6.92-12.26Zm-2.83 3.8c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.09s.9 2.42 1.02 2.59c.13.17 1.77 2.83 4.34 3.85 2.13.85 2.57.68 3.03.63.46-.04 1.48-.6 1.69-1.18.21-.58.21-1.08.15-1.18-.06-.1-.23-.17-.48-.29-.25-.13-1.48-.73-1.71-.82-.23-.08-.4-.12-.56.13-.17.25-.65.82-.79.98-.15.17-.29.19-.54.06-.25-.12-1.06-.39-2.01-1.24-.75-.66-1.25-1.48-1.4-1.73-.14-.25-.01-.38.11-.5.11-.11.25-.29.38-.44.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.44l-.78-1.85c-.2-.49-.4-.5-.56-.5h-.57Z" />
    </svg>
  );
}

function SocialIcon({
  platform,
}: {
  platform: ContactChannels["socials"][number]["platform"];
}) {
  if (platform === "WhatsApp") return <WhatsAppIcon />;
  if (platform === "X") return <span aria-hidden="true">𝕏</span>;
  if (platform === "Google") return <span aria-hidden="true">G</span>;
  if (platform === "Pinterest") return <span aria-hidden="true">P</span>;
  const Icon = socialIcons[platform];
  return <Icon aria-hidden="true" size={17} />;
}

function SocialLinks({ channels }: { channels: ContactChannels }) {
  if (!channels.socials.length) {
    if (!channels.showUnconfigured) return null;
    return (
      <ul
        className="site-socials site-socials-pending"
        aria-label={channels.socialsPending}
        title={channels.socialsPending}
      >
        {placeholderPlatforms.map((platform) => (
          <li key={platform}>
            <span
              className="site-social-placeholder"
              title={`${platform} · ${channels.socialsPending}`}
            >
              <SocialIcon platform={platform} />
              <span className="sr-only">{platform}</span>
            </span>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="site-socials" aria-label={channels.socialLabel}>
      {channels.socials.map((social, index) => {
        const name = social.label || social.platform;
        return (
          <li key={`${social.platform}-${index}`}>
            <a
              href={social.url}
              aria-label={name}
              title={name}
              target="_blank"
              rel="noopener noreferrer"
            >
              <SocialIcon platform={social.platform} />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

type Entries = ReturnType<typeof getContactEntries>;
function ContactList({
  entries,
  pending,
}: {
  entries: Entries;
  pending?: ContactChannels;
}) {
  if (!entries.length) return null;
  return (
    <ul className="site-contact-list">
      {entries.map(({ kind, value, label }, index) => {
        const Icon = contactIcons[kind];
        const text = (
          <>
            <Icon aria-hidden="true" size={17} />
            <span>
              {label && (
                <strong className="contact-entry-label">{label}</strong>
              )}
              {value}
            </span>
          </>
        );
        const href =
          kind === "phone"
            ? `tel:${value.replace(/[^+\d]/g, "")}`
            : `mailto:${value}`;
        return (
          <li key={`${kind}-${index}`}>
            {pending && !value ? (
              <Link
                className="contact-entry contact-entry-pending"
                href="/contact"
              >
                <Icon aria-hidden="true" size={17} />
                <span>
                  {kind === "phone"
                    ? pending.phonePending
                    : pending.emailPending}
                </span>
              </Link>
            ) : kind === "address" ? (
              <span className="contact-entry">{text}</span>
            ) : (
              <a className="contact-entry" href={href}>
                {text}
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function TopContactBar({ content }: { content: SiteContent }) {
  const channels = content.contactChannels;
  const entries = getContactEntries(content.contact, channels);
  const primary = (["phone", "email"] as const).flatMap((kind) => {
    const entry = entries.find((item) => item.kind === kind);
    return entry
      ? [{ ...entry, label: "" }]
      : channels.showUnconfigured
        ? [{ kind, label: "", value: "" }]
        : [];
  });
  const announcement = content.editor.visibility.announcement
    ? content.announcement
    : "";
  if (
    !channels.topBar ||
    (!primary.length && !channels.socials.length && !channels.showUnconfigured)
  ) {
    return announcement ? (
      <div className="announcement">
        {announcement}
        <span>{content.labels.region}</span>
      </div>
    ) : null;
  }
  return (
    <div className="site-contact-bar">
      <div className="container site-contact-bar-inner">
        <div>
          <ContactList entries={primary} pending={channels} />
        </div>
        {announcement && (
          <p className="site-contact-announcement">{announcement}</p>
        )}
        <div className="site-contact-bar-socials">
          <SocialLinks channels={channels} />
        </div>
      </div>
    </div>
  );
}

export function ContactDetails({
  content,
  footer = false,
}: {
  content: SiteContent;
  footer?: boolean;
}) {
  if (footer && !content.contactChannels.footerContact) return null;
  const channels = content.contactChannels;
  const entries = getContactEntries(content.contact, channels);
  if (footer && channels.showUnconfigured) {
    for (const kind of ["phone", "email"] as const) {
      if (!entries.some((entry) => entry.kind === kind))
        entries.push({ kind, label: "", value: "" });
    }
  }
  if (!entries.length && !channels.socials.length && !channels.showUnconfigured)
    return null;
  return (
    <div className={footer ? "site-footer-contact" : "page-contact-channels"}>
      {footer && (
        <h2 className="footer-label">{content.labels.footerConnect}</h2>
      )}
      <ContactList entries={entries} pending={channels} />
      <SocialLinks channels={channels} />
      {footer && channels.showUnconfigured && !channels.socials.length && (
        <p className="site-social-status">{channels.socialsPending}</p>
      )}
    </div>
  );
}

export function StickyWhatsApp({ channels }: { channels: ContactChannels }) {
  const href = whatsappHref(channels);
  if (!href) {
    if (!channels.showWhatsApp || !channels.showUnconfigured) return null;
    return (
      <Link
        className="sticky-whatsapp"
        href="/contact"
        aria-label={channels.whatsappPending}
        title={channels.whatsappPending}
      >
        <WhatsAppIcon />
      </Link>
    );
  }
  return (
    <a
      className="sticky-whatsapp"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={channels.whatsappLabel}
      title={channels.whatsappLabel}
    >
      <WhatsAppIcon />
    </a>
  );
}
