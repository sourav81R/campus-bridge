"use client";
import type { SiteContent } from "@/lib/schema";
import {
  socialPlatforms,
  whatsappHref,
  type ContactChannels,
} from "@/lib/contact-channels";

type PrimaryContact = Pick<
  SiteContent["contact"],
  "phone" | "email" | "address"
>;

export function ContactChannelsEditor({
  channels,
  primary,
  footerHeading,
  onChange,
}: {
  channels: ContactChannels;
  primary: PrimaryContact;
  footerHeading: string;
  onChange: (
    channels: ContactChannels,
    primary: PrimaryContact,
    footerHeading: string,
  ) => void;
}) {
  const update = (patch: Partial<ContactChannels>) =>
    onChange({ ...channels, ...patch }, primary, footerHeading);
  const changeContact = (
    index: number,
    patch: Partial<ContactChannels["contacts"][number]>,
  ) =>
    update({
      contacts: channels.contacts.map((entry, i) =>
        i === index ? { ...entry, ...patch } : entry,
      ),
    });
  const changeSocial = (
    index: number,
    patch: Partial<ContactChannels["socials"][number]>,
  ) =>
    update({
      socials: channels.socials.map((entry, i) =>
        i === index ? { ...entry, ...patch } : entry,
      ),
    });
  const whatsapp = whatsappHref(channels);

  return (
    <div className="admin-section">
      <fieldset className="admin-fieldset">
        <legend>Primary contact details</legend>
        <p>
          The first phone and email appear in the top bar. The footer and
          Contact page can show additional entries. Clear a field to remove it
          from the site.
        </p>
        <label>
          Phone number
          <input
            type="tel"
            value={primary.phone}
            maxLength={40}
            onChange={(event) =>
              onChange(
                channels,
                { ...primary, phone: event.target.value },
                footerHeading,
              )
            }
          />
        </label>
        <label>
          Email address
          <input
            type="email"
            value={primary.email}
            onChange={(event) =>
              onChange(
                channels,
                { ...primary, email: event.target.value },
                footerHeading,
              )
            }
          />
        </label>
        <label>
          Address or service area
          <textarea
            rows={3}
            value={primary.address}
            onChange={(event) =>
              onChange(
                channels,
                { ...primary, address: event.target.value },
                footerHeading,
              )
            }
          />
        </label>
        <label>
          Footer contact heading
          <input
            value={footerHeading}
            onChange={(event) =>
              onChange(channels, primary, event.target.value)
            }
          />
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={channels.topBar}
            onChange={(event) => update({ topBar: event.target.checked })}
          />
          Show contact and social links above the navbar
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={channels.footerContact}
            onChange={(event) =>
              update({ footerContact: event.target.checked })
            }
          />
          Show contact and social links in the footer
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={channels.showUnconfigured}
            onChange={(event) =>
              update({ showUnconfigured: event.target.checked })
            }
          />
          Show contact form links and social placeholders until details are
          added
        </label>
        {channels.showUnconfigured &&
          (
            [
              ["phonePending", "Missing phone label"],
              ["emailPending", "Missing email label"],
              ["whatsappPending", "WhatsApp fallback link label"],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                value={channels[key]}
                maxLength={100}
                onChange={(event) => update({ [key]: event.target.value })}
              />
            </label>
          ))}
      </fieldset>
      <fieldset className="admin-fieldset">
        <legend>Additional contact details</legend>
        {channels.contacts.map((entry, index) => (
          <div key={index} className="cms-editor-item">
            <label>
              Contact type
              <select
                value={entry.kind}
                onChange={(event) =>
                  changeContact(index, {
                    kind: event.target.value as typeof entry.kind,
                  })
                }
              >
                <option value="phone">Phone</option>
                <option value="email">Email</option>
                <option value="address">Address</option>
              </select>
            </label>
            <label>
              Label (optional)
              <input
                value={entry.label}
                maxLength={100}
                onChange={(event) =>
                  changeContact(index, { label: event.target.value })
                }
              />
            </label>
            <label>
              Contact value
              <input
                type={
                  entry.kind === "address"
                    ? "text"
                    : entry.kind === "phone"
                      ? "tel"
                      : "email"
                }
                value={entry.value}
                maxLength={300}
                onChange={(event) =>
                  changeContact(index, { value: event.target.value })
                }
              />
            </label>
            <button
              className="small-button danger"
              onClick={() =>
                update({
                  contacts: channels.contacts.filter((_, i) => i !== index),
                })
              }
            >
              Remove contact {index + 1}
            </button>
          </div>
        ))}
        <button
          className="small-button"
          disabled={channels.contacts.length >= 12}
          onClick={() =>
            update({
              contacts: [
                ...channels.contacts,
                { kind: "phone", label: "", value: "" },
              ],
            })
          }
        >
          Add contact
        </button>
      </fieldset>
      <fieldset className="admin-fieldset">
        <legend>Social media profiles</legend>
        <label>
          Social links accessibility label
          <input
            value={channels.socialLabel}
            maxLength={100}
            onChange={(event) => update({ socialLabel: event.target.value })}
          />
        </label>
        {channels.socials.map((entry, index) => (
          <div key={index} className="cms-editor-item">
            <label>
              Platform
              <select
                value={entry.platform}
                onChange={(event) =>
                  changeSocial(index, {
                    platform: event.target.value as typeof entry.platform,
                  })
                }
              >
                {socialPlatforms.map((platform) => (
                  <option key={platform}>{platform}</option>
                ))}
              </select>
            </label>
            <label>
              Display label (optional)
              <input
                value={entry.label}
                maxLength={100}
                onChange={(event) =>
                  changeSocial(index, { label: event.target.value })
                }
              />
            </label>
            <label>
              Profile URL
              <input
                type="url"
                placeholder="https://…"
                value={entry.url}
                maxLength={1000}
                onChange={(event) =>
                  changeSocial(index, { url: event.target.value })
                }
              />
            </label>
            <button
              className="small-button danger"
              onClick={() =>
                update({
                  socials: channels.socials.filter((_, i) => i !== index),
                })
              }
            >
              Remove profile {index + 1}
            </button>
          </div>
        ))}
        <button
          className="small-button"
          disabled={channels.socials.length >= 16}
          onClick={() =>
            update({
              socials: [
                ...channels.socials,
                { platform: "Facebook", label: "", url: "" },
              ],
            })
          }
        >
          Add social profile
        </button>
      </fieldset>
      <fieldset className="admin-fieldset">
        <legend>Floating WhatsApp button</legend>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={channels.showWhatsApp}
            onChange={(event) => update({ showWhatsApp: event.target.checked })}
          />
          Show WhatsApp button
        </label>
        <label>
          WhatsApp number with country code
          <input
            type="tel"
            placeholder="+91 …"
            value={channels.whatsappNumber}
            maxLength={32}
            onChange={(event) => update({ whatsappNumber: event.target.value })}
          />
        </label>
        <label>
          Prefilled message (optional)
          <textarea
            rows={3}
            value={channels.whatsappMessage}
            maxLength={500}
            onChange={(event) =>
              update({ whatsappMessage: event.target.value })
            }
          />
        </label>
        <label>
          Button accessibility label
          <input
            value={channels.whatsappLabel}
            maxLength={100}
            onChange={(event) => update({ whatsappLabel: event.target.value })}
          />
        </label>
        <p className="studio-hint">
          Hovering (or tapping) the button opens a chat pop-up. Visitors type a
          message and send it on WhatsApp; the prefilled message above is
          shown as the starting text.
        </p>
        {(
          [
            ["whatsappTitle", "Chat pop-up title (blank: “Welcome to” + brand)"],
            ["whatsappGreeting", "Chat pop-up greeting bubble"],
            ["whatsappPlaceholder", "Message box placeholder"],
            ["whatsappSend", "Send button text"],
            ["whatsappClose", "Close button label (screen readers)"],
          ] as const
        ).map(([key, text]) => (
          <label key={key}>
            {text}
            <input
              value={channels[key]}
              maxLength={100}
              onChange={(event) => update({ [key]: event.target.value })}
            />
          </label>
        ))}
        <label>
          “Back to top” button label (screen readers)
          <input
            value={channels.backToTopLabel}
            maxLength={100}
            onChange={(event) =>
              update({ backToTopLabel: event.target.value })
            }
          />
        </label>
        {whatsapp && (
          <a
            className="text-link"
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
          >
            Test WhatsApp link
          </a>
        )}
        {channels.whatsappNumber && (
          <button
            className="small-button danger"
            onClick={() => update({ whatsappNumber: "", whatsappMessage: "" })}
          >
            Remove WhatsApp details
          </button>
        )}
      </fieldset>
    </div>
  );
}
