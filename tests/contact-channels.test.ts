import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ContactDetails,
  StickyWhatsApp,
  TopContactBar,
} from "../src/components/contact-channels";
import {
  contactChannelsSchema,
  defaultContactChannels,
  whatsappHref,
  whatsappLink,
} from "../src/lib/contact-channels";
import { normalizeContent } from "../src/lib/normalize-content";
import { seedContent } from "../src/lib/seed";

test("legacy settings preserve real details and direct the unconfigured WhatsApp button to Contact", () => {
  const { contactChannels: _, ...legacy } = seedContent;
  const content = normalizeContent({
    ...legacy,
    contact: {
      ...legacy.contact,
      phone: "+1 202 555 0123",
      email: "test@example.com",
    },
  });
  assert.deepEqual(content.contactChannels, defaultContactChannels);
  assert.match(
    renderToStaticMarkup(createElement(TopContactBar, { content })),
    /tel:\+12025550123.*mailto:test@example.com/,
  );
  assert.match(
    renderToStaticMarkup(
      createElement(StickyWhatsApp, {
        channels: content.contactChannels,
        brand: "CampusBridge",
      }),
    ),
    /(?=.*href="\/contact")(?=.*WhatsApp not listed)/,
  );
});

test("unconfigured public contact areas show labelled placeholders, without external profile links", () => {
  const bar = renderToStaticMarkup(
    createElement(TopContactBar, { content: seedContent }),
  );
  const footer = renderToStaticMarkup(
    createElement(ContactDetails, { content: seedContent, footer: true }),
  );
  assert.match(bar, /Phone not listed.*Email not listed/);
  assert.doesNotMatch(bar + footer, /Social profiles coming soon/);
  assert.match(bar, /Facebook.*Instagram.*YouTube.*LinkedIn/);
  assert.doesNotMatch(bar, /href="https:\/\//);
  const hidden = {
    ...seedContent,
    contactChannels: { ...defaultContactChannels, showUnconfigured: false },
  };
  assert.doesNotMatch(
    renderToStaticMarkup(createElement(TopContactBar, { content: hidden })),
    /Phone not listed/,
  );
  assert.equal(
    renderToStaticMarkup(
      createElement(StickyWhatsApp, {
        channels: hidden.contactChannels,
        brand: "CampusBridge",
      }),
    ),
    "",
  );
});

test("configured contact details appear in the intended placements", () => {
  const channels = contactChannelsSchema.parse({
    contacts: [
      { kind: "email", label: "Admissions", value: "admissions@example.com" },
      { kind: "address", label: "Office", value: "Kolkata, West Bengal" },
    ],
    socials: [
      {
        platform: "Instagram",
        label: "Campus updates",
        url: "https://example.com/campus",
      },
    ],
  });
  const content = {
    ...seedContent,
    contactChannels: channels,
    contact: {
      ...seedContent.contact,
      phone: "+1 202 555 0123",
      email: "hello@example.com",
    },
  };
  const bar = renderToStaticMarkup(createElement(TopContactBar, { content }));
  assert.match(
    bar,
    /tel:\+12025550123.*mailto:hello@example.com.*aria-label="Campus updates"/,
  );
  assert.doesNotMatch(bar, /admissions@example.com/);
  const footer = renderToStaticMarkup(
    createElement(ContactDetails, { content, footer: true }),
  );
  assert.match(
    footer,
    /Admissions.*admissions@example.com.*Kolkata, West Bengal.*Campus updates/,
  );
  assert.equal(
    renderToStaticMarkup(
      createElement(ContactDetails, {
        content: {
          ...content,
          contactChannels: { ...channels, footerContact: false },
        },
        footer: true,
      }),
    ),
    "",
  );
});

test("WhatsApp encodes the optional message and respects disabled and invalid settings", () => {
  const channels = contactChannelsSchema.parse({
    whatsappNumber: "+1 (202) 555-0123",
    whatsappMessage: "Hi! Fees & courses?",
  });
  assert.equal(
    whatsappHref(channels),
    "https://wa.me/12025550123?text=Hi%21+Fees+%26+courses%3F",
  );
  assert.equal(whatsappHref({ ...channels, showWhatsApp: false }), null);
  assert.equal(whatsappHref({ ...channels, whatsappNumber: "invalid" }), null);
  assert.equal(
    contactChannelsSchema.safeParse({
      socials: [{ platform: "Other", label: "", url: "javascript:alert(1)" }],
    }).success,
    false,
  );
});

test("a configured WhatsApp number renders the chat pop-up trigger", () => {
  const channels = contactChannelsSchema.parse({
    whatsappNumber: "+91 98765 43210",
  });
  const html = renderToStaticMarkup(
    createElement(StickyWhatsApp, { channels, brand: "CampusBridge" }),
  );
  assert.match(html, /<button[^>]*class="sticky-whatsapp"/);
  assert.match(html, /aria-haspopup="dialog"/);
  assert.match(html, /aria-expanded="false"/);
});

test("chat messages become safe wa.me links for the configured number", () => {
  const channels = contactChannelsSchema.parse({
    whatsappNumber: "+91 98765 43210",
    whatsappMessage: "Hello",
  });
  assert.equal(
    whatsappLink(channels, "Fees for B.Tech & hostel?"),
    "https://wa.me/919876543210?text=Fees+for+B.Tech+%26+hostel%3F",
  );
  // An empty box falls back to the configured prefilled message.
  assert.equal(
    whatsappLink(channels, "   "),
    "https://wa.me/919876543210?text=Hello",
  );
  assert.equal(
    whatsappLink({ ...channels, showWhatsApp: false }, "Hi"),
    null,
  );
});
