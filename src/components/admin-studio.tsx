"use client";
import Link from "next/link";
import { AdminPasswordForm } from "@/components/admin-password-form";
import { ContactChannelsEditor } from "@/components/contact-channels-editor";
import { WebsitePagesEditor } from "@/components/website-pages-editor";
import { MediaField, PageLayoutEditor } from "@/components/page-layout-editor";
import { pageSections } from "@/lib/page-builder";
import { BrandLogo } from "@/components/brand-logo";
import { CollegeDetailsEditor } from "@/components/college-details-editor";
import { emptyCollegeDetails } from "@/lib/schema";
import type { CatalogueEntry } from "@/lib/admin-catalogue";
import { useEffect, useRef, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { contentSchema, type SiteContent, type College } from "@/lib/schema";
import { Plus, X } from "lucide-react";

type Enquiry = {
  _id: string;
  name: string;
  email: string;
  phone: string;
  college: string;
  message: string;
  budget?: string;
  status: string;
  createdAt: string;
};
type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
// Repeatable lists the editor can extend, keyed by their content field name.
const addable: Record<string, { noun: string; max: number; template: Json }> = {
  steps: { noun: "step", max: 12, template: { title: "New item", body: "" } },
  values: { noun: "value", max: 12, template: { title: "New item", body: "" } },
  items: { noun: "item", max: 12, template: { title: "New item", body: "" } },
  questions: {
    noun: "question",
    max: 20,
    template: { question: "New question", answer: "" },
  },
  costRows: { noun: "cost", max: 10, template: "New cost" },
  budgetOptions: { noun: "option", max: 10, template: "New option" },
};
function FieldEditor({
  value,
  onChange,
  label,
}: {
  value: Json;
  onChange: (value: Json) => void;
  label: string;
}) {
  if (typeof value === "string")
    return (
      <label>
        {label.replace(/([A-Z])/g, " $1")}
        {value.length > 100 ? (
          <textarea
            rows={3}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <input value={value} onChange={(e) => onChange(e.target.value)} />
        )}
      </label>
    );
  if (typeof value === "boolean")
    return (
      <label className="checkbox">
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
        />
        {label}
      </label>
    );
  if (Array.isArray(value))
    return (
      <fieldset className="admin-fieldset">
        <legend>{label}</legend>
        {value.map((v, i) => (
          <div key={i} className="cms-editor-item">
            <FieldEditor
              key={i}
              value={v}
              label={`${label} ${i + 1}`}
              onChange={(next) =>
                onChange(value.map((x, j) => (i === j ? next : x)))
              }
            />
            <button
              className="small-button danger"
              onClick={() => onChange(value.filter((_, index) => index !== i))}
            >
              Remove {label} item {i + 1}
            </button>
          </div>
        ))}
        {addable[label] && (
          <button
            className="small-button"
            disabled={value.length >= addable[label].max}
            onClick={() =>
              onChange([...value, structuredClone(addable[label].template)])
            }
          >
            Add {addable[label].noun}
          </button>
        )}
      </fieldset>
    );
  if (value && typeof value === "object")
    return (
      <fieldset className="admin-fieldset">
        <legend>{label}</legend>
        {Object.entries(value)
          .filter(([key]) => key !== "image")
          .map(([k, v]) => (
            <FieldEditor
              key={k}
              value={v}
              label={k}
              onChange={(next) => onChange({ ...value, [k]: next })}
            />
          ))}
      </fieldset>
    );
  return null;
}
export function AdminStudio({
  initialContent,
}: {
  initialContent: SiteContent;
}) {
  const [user, setUser] = useState<User | null>(null),
    [ready, setReady] = useState(false),
    [authorized, setAuthorized] = useState(false),
    [content, setContent] = useState<SiteContent>(initialContent),
    [catalogue, setCatalogue] = useState<Record<string, CatalogueEntry>>({}),
    [revision, setRevision] = useState(0),
    [section, setSection] = useState("Overview"),
    [mode, setMode] = useState("preview"),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false),
    [editing, setEditing] = useState<string | null>(null),
    [enquiries, setEnquiries] = useState<Enquiry[]>([]),
    [json, setJson] = useState("");
  const editVersion = useRef(0);
  async function api(path: string, options: RequestInit = {}) {
    const token = await auth?.currentUser?.getIdToken();
    const res = await fetch(path, {
      ...options,
      headers: { ...options.headers, Authorization: `Bearer ${token}` },
    });
    // Hosts can answer with an HTML error page (e.g. a 413 from a proxy).
    const data = await res.json().catch(() => ({}));
    if (!res.ok)
      throw Error(
        data.error ||
          (res.status === 413
            ? "The upload or content is too large for the server."
            : "Request failed (" + res.status + ")."),
      );
    return data;
  }
  useEffect(() => {
    if (!auth) {
      setError("Configure the Firebase Web SDK variables in .env to sign in.");
      setReady(true);
      return;
    }
    return onAuthStateChanged(auth, async (current) => {
      setUser(current);
      setReady(true);
      setAuthorized(false);
      if (current) {
        try {
          const claims = await current.getIdTokenResult(true);
          if (claims.claims.superAdmin !== true) {
            setError("This account has not been granted the superAdmin role.");
            return;
          }
          const data = await api("/api/admin/content");
          setContent(data.content);
          setCatalogue(data.catalogue ?? {});
          setRevision(data.revision);
          setMode(data.mode);
          setAuthorized(true);
          setError("");
        } catch (e) {
          setError((e as Error).message);
        }
      }
    });
  }, []);
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
  function change(next: SiteContent) {
    editVersion.current += 1;
    setContent(next);
    setDirty(true);
    setNotice("");
  }
  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!auth) return;
    setBusy(true);
    setError("");
    const data = new FormData(e.currentTarget);
    try {
      await signInWithEmailAndPassword(
        auth,
        String(data.get("email")),
        String(data.get("password")),
      );
    } catch {
      setError(
        "Unable to sign in. Check your credentials and that Email/Password sign-in is enabled in Firebase.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function reset(e: React.MouseEvent<HTMLButtonElement>) {
    if (!auth) return;
    const email = (
      e.currentTarget.form?.elements.namedItem("email") as HTMLInputElement
    )?.value;
    if (!email) {
      setError("Enter your email address first.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      setNotice(
        "If this account exists, a password reset email has been sent.",
      );
    } catch {
      setError(
        "Unable to request a password reset. Check your email and Firebase configuration.",
      );
    }
  }
  async function save() {
    setError("");
    setNotice("");
    const validation = contentSchema.safeParse(content);
    if (!validation.success) {
      setError(
        validation.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("\n"),
      );
      return;
    }
    setBusy(true);
    const savedVersion = editVersion.current;
    try {
      const data = await api("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: validation.data, revision }),
      });
      setRevision(data.revision);
      const editedWhileSaving = editVersion.current !== savedVersion;
      setDirty(editedWhileSaving);
      setNotice(
        editedWhileSaving
          ? "Earlier changes saved. You still have unsaved edits."
          : "Changes saved. Your public pages now use this content.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function navigate(next: string) {
    setSection(next);
    setError("");
    setNotice("");
    setEditing(null);
    if (next === "Advanced") setJson(JSON.stringify(content, null, 2));
    if (next === "Enquiries") {
      setBusy(true);
      try {
        setEnquiries(await api("/api/admin/enquiries"));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    }
  }
  async function upload(file: File) {
    const form = new FormData();
    form.append("file", file);
    const result = await api("/api/admin/images", {
      method: "POST",
      body: form,
    });
    return result.url as string;
  }
  async function uploadCollege(files: FileList | null, college: College) {
    if (!files) return;
    if (files.length + college.images.length > 10) {
      setError("Each college can have at most 10 images.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) urls.push(await upload(file));
      change({
        ...content,
        colleges: content.colleges.map((x) =>
          x.id === college.id ? { ...x, images: [...x.images, ...urls] } : x,
        ),
      });
      setNotice(
        "Images uploaded. Save changes to publish them on the college.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function updateCollege(index: number, value: College) {
    change({
      ...content,
      colleges: content.colleges.map((x, i) => (i === index ? value : x)),
    });
  }
  async function updateStatus(id: string, status: string) {
    setError("");
    try {
      await api("/api/admin/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      setEnquiries(enquiries.map((x) => (x._id === id ? { ...x, status } : x)));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  function exportEnquiries() {
    const escape = (value: string) =>
      `"${String(value)
        .replace(/^[=+@-]/, "'$&")
        .replaceAll('"', '""')}"`;
    const rows = [
      [
        "Name",
        "Email",
        "Phone",
        "College",
        "Budget",
        "Message",
        "Status",
        "Date",
      ],
      ...enquiries.map((e) => [
        e.name,
        e.email,
        e.phone,
        e.college,
        e.budget ?? "",
        e.message,
        e.status,
        e.createdAt,
      ]),
    ];
    const blob = new Blob(
      ["\uFEFF" + rows.map((row) => row.map(escape).join(",")).join("\r\n")],
      { type: "text/csv;charset=utf-8;" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "admission-enquiries.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  const pageKeys: Record<string, (keyof SiteContent)[]> = {
    Home: ["hero", "home", "discover", "affordability", "faq", "cta"],
    "About us": ["about"],
    Contact: ["contact"],
    Gallery: ["gallery"],
    "Site settings": [
      "brand",
      "tagline",
      "announcement",
      "nav",
      "footer",
      "ui",
      "labels",
      "collegesPage",
      "collegeDetailPage",
      "shortlist",
    ],
  };
  const current = content.colleges.find((x) => x.id === editing);
  const index = content.colleges.findIndex((x) => x.id === editing);
  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div>
          <Link href="/" className="brand">
            {content.brandLogo && (
              <BrandLogo src={content.brandLogo} name={content.brand} />
            )}
            {content.brand}
          </Link>
          <p>SUPER ADMIN · CONTENT STUDIO</p>
        </div>
        <div className="hero-actions" style={{ margin: 0 }}>
          <Link href="/" target="_blank" className="button">
            View website
          </Link>
          {user && (
            <button
              className="button"
              onClick={() => {
                if (
                  !dirty ||
                  window.confirm("You have unsaved changes. Sign out anyway?")
                ) {
                  if (auth) void signOut(auth);
                  setDirty(false);
                }
              }}
            >
              Sign out
            </button>
          )}
        </div>
      </header>
      {!ready ? (
        <p className="container section">Checking your session…</p>
      ) : !authorized ? (
        <div className="admin-login">
          <p className="eyebrow">WELCOME BACK</p>
          <h1>Your content, in your hands.</h1>
          <p>Sign in with your authorised Firebase administrator account.</p>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {notice && <p role="status">{notice}</p>}
          {!user && (
            <form onSubmit={login}>
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                />
              </label>
              <button disabled={busy} className="button submit-button">
                {busy ? "Signing in…" : "Sign in"}
              </button>
              <button
                type="button"
                onClick={reset}
                className="text-link"
                style={{ background: "none", marginTop: 15 }}
              >
                Forgot password?
              </button>
            </form>
          )}
          {user && (
            <p className="muted">
              Ask the site owner to configure Firebase Admin credentials and
              grant your UID the superAdmin custom claim.
            </p>
          )}
        </div>
      ) : (
        <div className="admin-layout">
          <aside className="admin-sidebar">
            {[
              "Overview",
              "Pages & layout",
              "Home",
              "About us",
              "Colleges",
              "Gallery",
              "Contact",
              "Contact & socials",
              "Site settings",
              "Security",
              "Enquiries",
              "Advanced",
            ].map((x) => (
              <button
                key={x}
                className={section === x ? "active" : ""}
                onClick={() => navigate(x)}
              >
                {x}
              </button>
            ))}
          </aside>
          <div className="admin-main">
            <div className="admin-toolbar">
              <div>
                <h1>{section}</h1>
                <span className="muted">
                  {dirty
                    ? "Unsaved changes"
                    : `Saved content · revision ${revision}`}
                </span>
              </div>
              <div className="actions">
                <button
                  className="button button-outline"
                  disabled={busy}
                  onClick={async () => {
                    if (
                      dirty &&
                      !window.confirm("Discard your unsaved edits and reload?")
                    )
                      return;
                    try {
                      const data = await api("/api/admin/content");
                      setContent(data.content);
                      setCatalogue(data.catalogue ?? {});
                      setRevision(data.revision);
                      setDirty(false);
                      setEditing(null);
                      if (section === "Advanced")
                        setJson(JSON.stringify(data.content, null, 2));
                    } catch (e) {
                      setError((e as Error).message);
                    }
                  }}
                >
                  Reload
                </button>
                <button
                  className="button"
                  disabled={busy || !dirty}
                  onClick={save}
                >
                  {busy ? "Working…" : "Save changes"}
                </button>
              </div>
            </div>
            {mode === "preview" && (
              <div className="admin-notice">
                Starter preview: configure MongoDB to save content, upload
                images, and receive enquiries.
              </div>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <div className="admin-notice" role="status">
                {notice}
              </div>
            )}
            {section === "Security" && user && (
              <AdminPasswordForm key={user.uid} user={user} />
            )}
            {section === "Overview" && (
              <>
                <div className="admin-summary">
                  <div>
                    <span>Colleges</span>
                    <strong>{content.colleges.length}</strong>
                  </div>
                  <div>
                    <span>Campus photographs</span>
                    <strong>
                      {content.colleges.reduce(
                        (sum, x) => sum + x.images.length,
                        0,
                      )}
                    </strong>
                  </div>
                  <div>
                    <span>Public pages</span>
                    <strong>
                      {/* Home, About, Colleges, Gallery, Contact and Compare,
                          plus published custom pages. */}
                      {6 +
                        content.editor.pages.filter((page) => page.published)
                          .length}
                    </strong>
                  </div>
                </div>
                <div className="admin-fieldset" style={{ marginTop: 25 }}>
                  <h2>Make it yours.</h2>
                  <p>
                    Edit each page’s copy, buttons, links, and image paths.
                    Manage colleges and upload up to 10 photos for each. Use
                    Site settings for navigation, branding, and interface
                    labels.
                  </p>
                  <p>
                    Changes remain in this session until you choose Save
                    changes. Enquiry status changes are saved immediately.
                  </p>
                  <p className="muted">
                    Content is published directly to the public website when
                    saved. Always verify current college approvals, fees,
                    contact information, and image permissions before launch.
                  </p>
                </div>
              </>
            )}
            {section === "Pages & layout" && (
              <WebsitePagesEditor
                editor={content.editor}
                onChange={(editor) => change({ ...content, editor })}
                upload={upload}
              />
            )}
            {section === "Contact & socials" && (
              <ContactChannelsEditor
                key={revision}
                channels={content.contactChannels}
                primary={content.contact}
                footerHeading={content.labels.footerConnect}
                onChange={(contactChannels, primary, footerHeading) =>
                  change({
                    ...content,
                    contactChannels,
                    contact: {
                      ...content.contact,
                      phone: primary.phone,
                      email: primary.email,
                      address: primary.address,
                    },
                    labels: { ...content.labels, footerConnect: footerHeading },
                  })
                }
              />
            )}
            {pageKeys[section] && (
              <div className="admin-section">
                {pageKeys[section].map((key) => (
                  <FieldEditor
                    key={key}
                    value={
                      (key === "contact"
                        ? Object.fromEntries(
                            Object.entries(content.contact).filter(
                              ([field]) =>
                                !["phone", "email", "address"].includes(field),
                            ),
                          )
                        : content[key]) as unknown as Json
                    }
                    label={key}
                    onChange={(value) =>
                      change({
                        ...content,
                        [key]:
                          key === "contact"
                            ? { ...content.contact, ...(value as object) }
                            : value,
                      })
                    }
                  />
                ))}
                {section === "Home" && (
                  <MediaField
                    label="Hero image"
                    value={content.hero.image}
                    upload={upload}
                    onChange={(image) =>
                      change({ ...content, hero: { ...content.hero, image } })
                    }
                  />
                )}
                {section === "About us" && (
                  <MediaField
                    label="About image"
                    value={content.about.image}
                    upload={upload}
                    onChange={(image) =>
                      change({ ...content, about: { ...content.about, image } })
                    }
                  />
                )}
                {section === "Site settings" && (
                  <>
                    <FieldEditor
                      label="Site text"
                      value={content.editor.copy}
                      onChange={(value) =>
                        change({
                          ...content,
                          editor: {
                            ...content.editor,
                            copy: value as SiteContent["editor"]["copy"],
                          },
                        })
                      }
                    />
                    <FieldEditor
                      label="Search metadata"
                      value={{
                        title: content.editor.metadata.title,
                        description: content.editor.metadata.description,
                      }}
                      onChange={(value) =>
                        change({
                          ...content,
                          editor: {
                            ...content.editor,
                            metadata: {
                              ...content.editor.metadata,
                              ...(value as Pick<
                                SiteContent["editor"]["metadata"],
                                "title" | "description"
                              >),
                            },
                          },
                        })
                      }
                    />
                    <MediaField
                      label="Favicon"
                      value={content.editor.metadata.favicon}
                      upload={upload}
                      onChange={(favicon) =>
                        change({
                          ...content,
                          editor: {
                            ...content.editor,
                            metadata: { ...content.editor.metadata, favicon },
                          },
                        })
                      }
                    />
                    <MediaField
                      label="Site logo"
                      value={content.brandLogo}
                      upload={upload}
                      onChange={(brandLogo) =>
                        change({ ...content, brandLogo })
                      }
                    />
                    <FieldEditor
                      label="Visibility"
                      value={content.editor.visibility}
                      onChange={(visibility) =>
                        change({
                          ...content,
                          editor: {
                            ...content.editor,
                            visibility:
                              visibility as SiteContent["editor"]["visibility"],
                          },
                        })
                      }
                    />
                  </>
                )}
                {section === "Contact" && (
                  <button
                    className="small-button"
                    onClick={() => navigate("Contact & socials")}
                  >
                    Manage contact details and social profiles
                  </button>
                )}
                {section === "Gallery" && (
                  <p className="muted">
                    Gallery photographs come from college albums. Manage them in
                    Colleges.
                  </p>
                )}
              </div>
            )}
            {section === "Colleges" &&
              (current ? (
                <div className="admin-section">
                  <button
                    className="small-button"
                    onClick={() => setEditing(null)}
                  >
                    Back to colleges
                  </button>
                  <h2 style={{ marginTop: 25 }}>{current.name}</h2>
                  <Link
                    className="text-link"
                    href={`/colleges/${current.id}`}
                    target="_blank"
                  >
                    View saved college page
                  </Link>
                  <fieldset className="admin-fieldset">
                    <legend>College details</legend>
                    {(
                      [
                        "name",
                        "shortName",
                        "location",
                        "description",
                        "affiliation",
                        "website",
                      ] as const
                    ).map((key) => (
                      <FieldEditor
                        key={key}
                        label={key}
                        value={current[key]}
                        onChange={(v) =>
                          updateCollege(index, { ...current, [key]: v })
                        }
                      />
                    ))}
                    <label>
                      Study area
                      <select
                        value={current.category}
                        onChange={(e) =>
                          updateCollege(index, {
                            ...current,
                            category: e.target.value as College["category"],
                          })
                        }
                      >
                        {["Engineering", "Pharmacy", "Hospitality"].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Course summary / legacy fallback (one per line)
                      <textarea
                        rows={4}
                        value={current.courses.join("\n")}
                        onChange={(e) =>
                          updateCollege(index, {
                            ...current,
                            courses: e.target.value.split("\n"),
                          })
                        }
                      />
                    </label>
                    <label className="checkbox">
                      <input
                        type="checkbox"
                        checked={current.featured}
                        onChange={(e) =>
                          updateCollege(index, {
                            ...current,
                            featured: e.target.checked,
                          })
                        }
                      />
                      Feature on the home page (first three featured colleges
                      are displayed)
                    </label>
                  </fieldset>
                  <PageLayoutEditor
                    layout={current.details.layout}
                    builtIns={pageSections.college}
                    upload={upload}
                    onChange={(layout) =>
                      updateCollege(index, {
                        ...current,
                        details: { ...current.details, layout },
                      })
                    }
                  />
                  <CollegeDetailsEditor
                    value={current.details}
                    onChange={(details) =>
                      updateCollege(index, { ...current, details })
                    }
                  />
                  <fieldset className="admin-fieldset">
                    <legend>
                      Campus photographs ({current.images.length}/10)
                    </legend>
                    <div className="upload-grid">
                      {current.images.map((url, i) => (
                        <div key={`${url}-${i}`} className="upload-item">
                          <img src={url} alt={`${current.name} ${i + 1}`} />
                          <button
                            aria-label={`Remove photograph ${i + 1}`}
                            onClick={() =>
                              updateCollege(index, {
                                ...current,
                                images: current.images.filter(
                                  (_, j) => i !== j,
                                ),
                              })
                            }
                          >
                            <X size={16} />
                          </button>
                          {i > 0 && (
                            <button
                              className="reorder"
                              onClick={() =>
                                updateCollege(index, {
                                  ...current,
                                  images: [
                                    url,
                                    ...current.images.filter((_, j) => i !== j),
                                  ],
                                })
                              }
                            >
                              Make cover
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    {(catalogue[current.id]?.photos ?? []).some(
                      (url) => !current.images.includes(url),
                    ) &&
                      current.images.length < 10 && (
                        <button
                          className="small-button"
                          onClick={() => {
                            const entry = catalogue[current.id];
                            const images = [
                              ...new Set([...current.images, ...entry.photos]),
                            ].slice(0, 10);
                            const photoCredits = [
                              ...current.details.photoCredits,
                            ];
                            const credited = entry.portalPhotos.some((url) =>
                              images.includes(url),
                            );
                            for (const credit of credited
                              ? entry.credits
                              : []) {
                              if (
                                !photoCredits.some(
                                  (item) => item.url === credit.url,
                                )
                              )
                                photoCredits.unshift(credit);
                            }
                            updateCollege(index, {
                              ...current,
                              images,
                              details: {
                                ...current.details,
                                photoCredits: photoCredits.slice(0, 10),
                              },
                            });
                          }}
                        >
                          Add available campus photos from starter catalogue
                        </button>
                      )}
                    <p className="muted">
                      The first photo is the cover. Upload up to 10 images, each
                      at most 5 MB.
                    </p>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      disabled={busy || current.images.length >= 10}
                      aria-label="Upload campus photos"
                      onChange={(e) => {
                        void uploadCollege(e.target.files, current);
                        e.target.value = "";
                      }}
                    />
                  </fieldset>
                </div>
              ) : (
                <>
                  <button
                    className="button"
                    style={{ marginBottom: 25 }}
                    onClick={() => {
                      const id = `college-${Date.now()}`;
                      change({
                        ...content,
                        colleges: [
                          ...content.colleges,
                          {
                            id,
                            name: "New college",
                            shortName: "NEW",
                            location: "West Bengal",
                            category: "Engineering",
                            description:
                              "Add a verified description of this institution.",
                            affiliation: "Add verified affiliation details",
                            website: "https://example.com",
                            courses: ["Add programme"],
                            images: [],
                            featured: false,
                            details: structuredClone(emptyCollegeDetails),
                          },
                        ],
                      });
                      setEditing(id);
                    }}
                  >
                    <Plus size={18} />
                    Add college
                  </button>
                  <div className="admin-college-list">
                    {content.colleges.map((x) => (
                      <div className="admin-college-row" key={x.id}>
                        {x.images[0] && <img src={x.images[0]} alt="" />}
                        <div>
                          <h3>{x.name}</h3>
                          <p>
                            {x.location} · {x.images.length}/10 photos
                          </p>
                        </div>
                        <div className="actions">
                          <button
                            className="small-button"
                            onClick={() => setEditing(x.id)}
                          >
                            Edit
                          </button>
                          <button
                            className="small-button danger"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Remove ${x.name}? Save changes to publish this removal.`,
                                )
                              )
                                change({
                                  ...content,
                                  colleges: content.colleges.filter(
                                    (y) => y.id !== x.id,
                                  ),
                                });
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ))}
            {section === "Enquiries" && (
              <>
                <div className="admin-notice">
                  Showing the latest 500 enquiries. Personal data is visible
                  only to authorised super administrators. Export only when
                  needed and store exports securely.
                </div>
                <button
                  className="small-button"
                  onClick={exportEnquiries}
                  disabled={!enquiries.length}
                  style={{ marginBottom: 20 }}
                >
                  Export CSV
                </button>
                {!busy && !enquiries.length && <p>No enquiries yet.</p>}
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Contact</th>
                        <th>Enquiry</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {enquiries.map((e) => (
                        <tr key={e._id}>
                          <td>
                            <strong>{e.name}</strong>
                            <p>
                              {new Date(e.createdAt).toLocaleDateString(
                                "en-IN",
                              )}
                            </p>
                          </td>
                          <td>
                            <a href={`mailto:${e.email}`}>{e.email}</a>
                            <a href={`tel:${e.phone}`}>{e.phone}</a>
                          </td>
                          <td>
                            <p>
                              {content.colleges.find((c) => c.id === e.college)
                                ?.name ||
                                e.college ||
                                "Exploring options"}
                            </p>
                            {e.budget && (
                              <p className="muted">Budget: {e.budget}</p>
                            )}
                            <details>
                              <summary>Read message</summary>
                              {e.message}
                            </details>
                          </td>
                          <td>
                            <select
                              value={e.status}
                              aria-label={`Status for ${e.name}`}
                              onChange={(event) =>
                                updateStatus(e._id, event.target.value)
                              }
                            >
                              {["new", "contacted", "closed"].map((x) => (
                                <option key={x}>{x}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            {section === "Advanced" && (
              <>
                <p>
                  Full content JSON for bulk editing, backups, and restoring a
                  previous export. Apply to the editor, then Save changes to
                  publish.
                </p>
                <textarea
                  className="json-editor"
                  aria-label="Full site content JSON"
                  value={json}
                  onChange={(e) => setJson(e.target.value)}
                />
                <button
                  className="button"
                  onClick={() => {
                    try {
                      const next = contentSchema.parse(JSON.parse(json));
                      change(next);
                      setNotice(
                        "JSON applied to the editor. Save changes to publish.",
                      );
                      setError("");
                    } catch {
                      setError(
                        "Invalid content JSON. Check required fields, valid links, unique college IDs, and the 10-image limit.",
                      );
                    }
                  }}
                >
                  Apply JSON to editor
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
