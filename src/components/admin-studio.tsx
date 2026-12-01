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
import {
  ArrowLeft,
  CircleAlert,
  CircleCheck,
  DatabaseBackup,
  ExternalLink,
  Eye,
  EyeOff,
  GraduationCap,
  House,
  Images,
  Inbox,
  Info,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  Undo2,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  FieldEditor,
  SectionCard,
  readableIssues,
  type Json,
} from "@/components/admin-ui";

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
/** A specific, actionable message for each Firebase sign-in failure. */
function signInError(cause: unknown) {
  const code =
    cause && typeof cause === "object" && "code" in cause
      ? String((cause as { code: unknown }).code)
      : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password, or this administrator account has not been created yet.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/user-disabled":
      return "This account has been disabled in Firebase Authentication.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a few minutes, or reset your password.";
    case "auth/operation-not-allowed":
      return "Email/Password sign-in is turned off. Enable it in Firebase → Authentication → Sign-in method.";
    case "auth/network-request-failed":
      return "Could not reach Firebase. Check your internet connection.";
    case "auth/unauthorized-domain":
      return "This domain is not authorised. Add it in Firebase → Authentication → Settings → Authorised domains.";
    default:
      return "Unable to sign in. Please try again.";
  }
}

/* ---- Studio navigation ---------------------------------------------------- */
type NavItem = { id: string; icon: LucideIcon; hint: string; path?: string };
const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Dashboard",
    items: [
      {
        id: "Overview",
        icon: LayoutDashboard,
        hint: "Your summary, quick actions and launch checklist.",
      },
    ],
  },
  {
    group: "Website content",
    items: [
      {
        id: "Home",
        icon: House,
        hint: "Everything on the home page: hero banner, statistics, study areas, budget planner and FAQ.",
        path: "/",
      },
      {
        id: "About us",
        icon: Info,
        hint: "The About us page: introduction, photo, mission and values.",
        path: "/about",
      },
      {
        id: "Colleges",
        icon: GraduationCap,
        hint: "Add, edit, feature or remove colleges, their programmes and photo albums.",
        path: "/colleges",
      },
      {
        id: "Gallery",
        icon: Images,
        hint: "The gallery heading. Photos come from each college’s album.",
        path: "/gallery",
      },
      {
        id: "Contact",
        icon: Mail,
        hint: "Contact page headings and the enquiry form.",
        path: "/contact",
      },
    ],
  },
  {
    group: "Structure",
    items: [
      {
        id: "Pages & layout",
        icon: LayoutTemplate,
        hint: "Reorder or hide page sections, add your own sections, and create new pages.",
      },
    ],
  },
  {
    group: "Settings",
    items: [
      {
        id: "Contact & socials",
        icon: Phone,
        hint: "Phone, email, address, social media links and the WhatsApp button.",
        path: "/contact",
      },
      {
        id: "Site settings",
        icon: Settings,
        hint: "Brand, logo, menus, footer, search listing and site-wide labels.",
      },
      {
        id: "Security",
        icon: ShieldCheck,
        hint: "Change your administrator password.",
      },
    ],
  },
  {
    group: "Data",
    items: [
      {
        id: "Enquiries",
        icon: Inbox,
        hint: "Student enquiries: update their status or export them to a spreadsheet.",
      },
      {
        id: "Advanced",
        icon: DatabaseBackup,
        hint: "Back up or restore all site content as JSON.",
      },
    ],
  },
];
const NAV_ITEMS = NAV.flatMap((g) => g.items.map((item) => ({ ...item, group: g.group })));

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
    [json, setJson] = useState(""),
    [showPassword, setShowPassword] = useState(false),
    [history, setHistory] = useState<SiteContent[]>([]),
    [resetKey, setResetKey] = useState(0),
    [collegeQuery, setCollegeQuery] = useState("");
  const editVersion = useRef(0);
  const lastEdit = useRef(0);
  const lastField = useRef<Element | null>(null);
  const saved = useRef<SiteContent | null>(null);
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
    let check = 0;
    return onAuthStateChanged(auth, async (current) => {
      // Ignore a slower, older check if the session changes meanwhile.
      const run = ++check;
      setUser(current);
      setAuthorized(false);
      if (!current) {
        setReady(true);
        return;
      }
      // Keep the loading screen up until the role and content are verified,
      // so an administrator never sees the "not authorised" card in between.
      setReady(false);
      try {
        const claims = await current.getIdTokenResult(true);
        if (run !== check) return;
        if (claims.claims.superAdmin !== true) {
          setError("This account has not been granted the superAdmin role.");
          return;
        }
        const data = await api("/api/admin/content");
        if (run !== check) return;
        setContent(data.content);
        saved.current = data.content;
        setHistory([]);
        setCatalogue(data.catalogue ?? {});
        setRevision(data.revision);
        setMode(data.mode);
        setAuthorized(true);
        setError("");
      } catch (e) {
        if (run === check) setError((e as Error).message);
      } finally {
        if (run === check) setReady(true);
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
    // A burst of typing in one field is one undo step; every other action
    // (add, remove, reorder, toggle, upload) is its own step.
    const now = Date.now();
    const field = document.activeElement;
    const typing =
      field instanceof HTMLTextAreaElement ||
      (field instanceof HTMLInputElement &&
        !["checkbox", "radio", "file"].includes(field.type));
    if (!typing || field !== lastField.current || now - lastEdit.current > 800)
      setHistory((h) => [...h.slice(-49), content]);
    lastEdit.current = typing ? now : 0;
    lastField.current = typing ? field : null;
    editVersion.current += 1;
    setContent(next);
    setDirty(true);
    setNotice("");
  }
  function undo() {
    if (!history.length) return;
    const previous = history[history.length - 1];
    setHistory(history.slice(0, -1));
    lastEdit.current = 0;
    lastField.current = null;
    editVersion.current += 1;
    setContent(previous);
    setDirty(previous !== saved.current);
    setResetKey((k) => k + 1);
    if (editing && !previous.colleges.some((c) => c.id === editing))
      setEditing(null);
    setError("");
    setNotice("Last change undone.");
  }
  async function discard() {
    if (
      dirty &&
      !window.confirm(
        "Discard all unsaved changes and load the published content again?",
      )
    )
      return;
    try {
      const data = await api("/api/admin/content");
      setContent(data.content);
      saved.current = data.content;
      setHistory([]);
      setCatalogue(data.catalogue ?? {});
      setRevision(data.revision);
      setDirty(false);
      setEditing(null);
      setResetKey((k) => k + 1);
      setError("");
      setNotice(dirty ? "Unsaved changes discarded." : "Content reloaded.");
      if (section === "Advanced")
        setJson(JSON.stringify(data.content, null, 2));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const shortcuts = useRef({ save: () => {}, undo: () => {}, canSave: false });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "s") {
        event.preventDefault();
        if (shortcuts.current.canSave) shortcuts.current.save();
      }
      // Leave Ctrl+Z inside text fields to the browser's own text undo.
      const target = event.target as HTMLElement | null;
      const typing =
        target?.closest("input, textarea, select, [contenteditable=true]") !==
        null;
      if (key === "z" && !event.shiftKey && !typing) {
        event.preventDefault();
        shortcuts.current.undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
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
    } catch (cause) {
      setError(signInError(cause));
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
        "Please fix these before saving:\n" +
          readableIssues(validation.error.issues, content.colleges).join("\n"),
      );
      return;
    }
    setBusy(true);
    const savedVersion = editVersion.current;
    const sent = content;
    try {
      const data = await api("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: validation.data, revision }),
      });
      setRevision(data.revision);
      saved.current = sent;
      const editedWhileSaving = editVersion.current !== savedVersion;
      setDirty(editedWhileSaving);
      setNotice(
        editedWhileSaving
          ? "Earlier changes saved. You still have unsaved edits."
          : "Saved. Your changes are now live on the website.",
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
    setCollegeQuery("");
    window.scrollTo({ top: 0 });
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
  const info = NAV_ITEMS.find((item) => item.id === section) ?? NAV_ITEMS[0];
  const viewPath = current ? `/colleges/${current.id}` : info.path;
  shortcuts.current = { save, undo, canSave: dirty && !busy };
  const hasPhone =
    !!content.contact.phone.trim() ||
    content.contactChannels.contacts.some((c) => c.kind === "phone");
  const hasEmail =
    !!content.contact.email.trim() ||
    content.contactChannels.contacts.some((c) => c.kind === "email");
  const missingPhotos = content.colleges.filter((c) => !c.images.length);
  const checklist: [boolean, string, string][] = [
    [hasPhone, "Add an admissions phone number", "Contact & socials"],
    [hasEmail, "Add an admissions email address", "Contact & socials"],
    [
      !!content.contactChannels.whatsappNumber,
      "Set up the WhatsApp chat button",
      "Contact & socials",
    ],
    [
      content.contactChannels.socials.length > 0,
      "Link at least one social media profile",
      "Contact & socials",
    ],
    [
      !missingPhotos.length,
      missingPhotos.length
        ? `Add photos for ${missingPhotos.length} college(s) without any`
        : "Every college has campus photos",
      "Colleges",
    ],
    [
      content.colleges.some((c) => c.featured),
      "Feature at least one college on the home page",
      "Colleges",
    ],
  ];
  const needle = collegeQuery.trim().toLowerCase();
  const listedColleges = content.colleges.filter((c) =>
    `${c.name} ${c.shortName} ${c.location} ${c.category}`
      .toLowerCase()
      .includes(needle),
  );
  return (
    <div className="admin-shell">
      {authorized && (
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
      )}
      {!ready ? (
        <div className="admin-login-page">
          <p className="admin-login-status" role="status">
            <span className="admin-login-spinner" aria-hidden="true" />
            {user ? "Opening your content studio…" : "Checking your session…"}
          </p>
        </div>
      ) : !authorized ? (
        <div className="admin-login-page">
        <div className="admin-login">
          <div className="admin-login-brand">
            {content.brandLogo && (
              <BrandLogo src={content.brandLogo} name={content.brand} />
            )}
            <div>
              <strong>{content.brand}</strong>
              <span>Super admin · Content studio</span>
            </div>
          </div>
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
            <form id="admin-login-form" onSubmit={login}>
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                />
              </label>
              <label htmlFor="admin-password">Password</label>
              <div className="password-field">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-controls="admin-password"
                  aria-pressed={showPassword}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              <button disabled={busy} className="button submit-button">
                {busy ? "Signing in…" : "Sign in"}
              </button>
            </form>
          )}
          {user && (
            <>
              <p className="muted">
                Ask the site owner to configure Firebase Admin credentials and
                grant your UID the superAdmin custom claim.
              </p>
              <button
                type="button"
                className="button button-outline submit-button"
                onClick={() => {
                  if (auth) void signOut(auth);
                }}
              >
                Sign out
              </button>
            </>
          )}
          <div className="admin-login-footer">
            <Link href="/" className="admin-login-back">
              <ArrowLeft size={16} />
              Back to website
            </Link>
            {!user && (
              <button
                type="button"
                form="admin-login-form"
                onClick={reset}
                className="text-link admin-login-forgot"
              >
                Forgot password?
              </button>
            )}
          </div>
        </div>
        </div>
      ) : (
        <div className="admin-layout">
          <aside className="admin-sidebar" aria-label="Content studio sections">
            {NAV.map((group) => (
              <div key={group.group} className="studio-nav-group">
                <p className="studio-nav-label">{group.group}</p>
                {group.items.map(({ id, icon: Icon, hint }) => (
                  <button
                    key={id}
                    type="button"
                    className={section === id ? "active" : ""}
                    aria-current={section === id ? "page" : undefined}
                    title={hint}
                    onClick={() => navigate(id)}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{id === "Advanced" ? "Backup & restore" : id}</span>
                    {id === "Colleges" && (
                      <span className="studio-nav-badge">
                        {content.colleges.length}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            ))}
            <div className="studio-nav-foot">
              <span className={dirty ? "studio-dot is-dirty" : "studio-dot"} />
              {dirty ? "Unsaved changes" : "Everything is saved"}
            </div>
          </aside>
          <div className="admin-main">
            <div className="studio-toolbar">
              <div className="studio-toolbar-row">
                <div className="studio-title">
                  <p className="studio-crumb">{info.group}</p>
                  <h1>
                    {section === "Advanced" ? "Backup & restore" : section}
                  </h1>
                  <p className="studio-toolbar-hint">{info.hint}</p>
                </div>
                <div className="studio-actions">
                  <span
                    className={dirty ? "studio-status is-dirty" : "studio-status"}
                    role="status"
                  >
                    {dirty ? (
                      <>
                        <CircleAlert size={15} /> Unsaved changes
                      </>
                    ) : (
                      <>
                        <CircleCheck size={15} /> Saved · version {revision}
                      </>
                    )}
                  </span>
                  {viewPath && (
                    <Link
                      href={viewPath}
                      target="_blank"
                      className="studio-btn ghost"
                      title="Open the published page in a new tab"
                    >
                      <ExternalLink size={16} />
                      <span>View on site</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    className="studio-btn ghost"
                    disabled={!history.length || busy}
                    onClick={undo}
                    title="Undo your last change (Ctrl+Z)"
                  >
                    <Undo2 size={16} />
                    <span>Undo</span>
                  </button>
                  <button
                    type="button"
                    className="studio-btn ghost"
                    disabled={busy}
                    onClick={discard}
                    title={
                      dirty
                        ? "Throw away unsaved changes"
                        : "Load the latest published content"
                    }
                  >
                    <RotateCcw size={16} />
                    <span>{dirty ? "Discard" : "Reload"}</span>
                  </button>
                  <button
                    type="button"
                    className="studio-btn primary"
                    disabled={busy || !dirty}
                    onClick={save}
                    title="Publish your changes (Ctrl+S)"
                  >
                    <Save size={16} />
                    <span>{busy ? "Saving…" : "Save changes"}</span>
                  </button>
                </div>
              </div>
              {(error || notice) && (
                <div
                  className={error ? "studio-message is-error" : "studio-message"}
                  role={error ? "alert" : "status"}
                >
                  {error ? <CircleAlert size={18} /> : <CircleCheck size={18} />}
                  <p>{error || notice}</p>
                  <button
                    type="button"
                    aria-label="Dismiss message"
                    onClick={() => {
                      setError("");
                      setNotice("");
                    }}
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
            </div>
            {mode === "preview" && (
              <div className="admin-notice">
                Starter preview: configure MongoDB to save content, upload
                images, and receive enquiries.
              </div>
            )}
            {section === "Security" && user && (
              <AdminPasswordForm key={user.uid} user={user} />
            )}
            {section === "Overview" && (
              <div className="studio-overview">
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
                <section className="studio-panel">
                  <h2>What would you like to do?</h2>
                  <div className="studio-quick">
                    {(
                      [
                        ["Home", "Edit the home page", "Headline, budget planner, FAQ"],
                        ["Colleges", "Manage colleges", "Add, edit, photos, programmes"],
                        ["Contact & socials", "Update contact details", "Phone, email, WhatsApp, socials"],
                        ["Enquiries", "Read enquiries", "Follow up with students"],
                        ["Pages & layout", "Arrange pages", "Reorder, hide or add sections"],
                        ["Site settings", "Brand & settings", "Logo, menus, footer, SEO"],
                      ] as const
                    ).map(([id, title, text]) => {
                      const Icon =
                        NAV_ITEMS.find((item) => item.id === id)?.icon ?? Pencil;
                      return (
                        <button
                          key={id}
                          type="button"
                          className="studio-quick-card"
                          onClick={() => navigate(id)}
                        >
                          <span className="studio-quick-icon">
                            <Icon size={20} />
                          </span>
                          <strong>{title}</strong>
                          <span>{text}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
                <div className="studio-overview-grid">
                  <section className="studio-panel">
                    <h2>Launch checklist</h2>
                    <p className="studio-hint">
                      {checklist.filter(([done]) => done).length} of{" "}
                      {checklist.length} done. Complete these before sharing the
                      website with students.
                    </p>
                    <ul className="studio-checklist">
                      {checklist.map(([done, text, target]) => (
                        <li key={text} className={done ? "is-done" : ""}>
                          {done ? (
                            <CircleCheck size={19} />
                          ) : (
                            <CircleAlert size={19} />
                          )}
                          <span>{text}</span>
                          {!done && (
                            <button
                              type="button"
                              className="studio-link-button"
                              onClick={() => navigate(target)}
                            >
                              Fix
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                  <section className="studio-panel">
                    <h2>How editing works</h2>
                    <ol className="studio-steps">
                      <li>
                        <strong>Choose a section</strong> from the menu on the
                        left. Each part of a page is a card. Click a card to
                        open it.
                      </li>
                      <li>
                        <strong>Make your changes.</strong> Nothing is public
                        yet, and <em>Undo</em> (Ctrl+Z) reverses any edit,
                        addition or deletion.
                      </li>
                      <li>
                        <strong>Press Save changes</strong> (Ctrl+S) to publish
                        everything to the website. <em>View on site</em> opens
                        the page so you can check it.
                      </li>
                    </ol>
                    <p className="studio-hint">
                      Enquiry status changes are saved immediately. Always
                      confirm fees, approvals and image permissions with each
                      college before publishing.
                    </p>
                  </section>
                </div>
              </div>
            )}
            {section === "Pages & layout" && (
              <WebsitePagesEditor
                key={resetKey}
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
                <p className="studio-intro">
                  Click a card to open it. Edits stay as a draft until you press{" "}
                  <strong>Save changes</strong>.
                </p>
                {section === "Site settings" && (
                  <>
                    <SectionCard
                      title="Brand & identity"
                      hint="Your brand name, tagline, logo and browser-tab icon."
                      defaultOpen
                    >
                      <div className="studio-fields">
                        {(["brand", "tagline", "announcement"] as const).map(
                          (key) => (
                            <FieldEditor
                              key={key}
                              name={key}
                              parent="Site"
                              value={content[key]}
                              onChange={(value) =>
                                change({ ...content, [key]: value as string })
                              }
                            />
                          ),
                        )}
                      </div>
                      <MediaField
                        label="Site logo"
                        value={content.brandLogo}
                        upload={upload}
                        onChange={(brandLogo) =>
                          change({ ...content, brandLogo })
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
                    </SectionCard>
                    <FieldEditor
                      name="Visibility"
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
                    <FieldEditor
                      name="Search metadata"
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
                  </>
                )}
                {pageKeys[section]
                  .filter(
                    (key) =>
                      !(
                        section === "Site settings" &&
                        ["brand", "tagline", "announcement"].includes(key)
                      ),
                  )
                  .map((key, i) => (
                    <FieldEditor
                      key={key}
                      name={key}
                      defaultOpen={i === 0 && section !== "Site settings"}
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
                      onChange={(value) =>
                        change({
                          ...content,
                          [key]:
                            key === "contact"
                              ? { ...content.contact, ...(value as object) }
                              : value,
                        })
                      }
                      extra={
                        key === "hero" ? (
                          <MediaField
                            label="Hero photo"
                            value={content.hero.image}
                            upload={upload}
                            onChange={(image) =>
                              change({
                                ...content,
                                hero: { ...content.hero, image },
                              })
                            }
                          />
                        ) : key === "about" ? (
                          <MediaField
                            label="About photo"
                            value={content.about.image}
                            upload={upload}
                            onChange={(image) =>
                              change({
                                ...content,
                                about: { ...content.about, image },
                              })
                            }
                          />
                        ) : undefined
                      }
                    />
                  ))}
                {section === "Site settings" && (
                  <FieldEditor
                    name="Site text"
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
                )}
                {section === "Contact" && (
                  <div className="studio-callout">
                    <Phone size={18} />
                    <p>
                      Phone numbers, email, address, social links and WhatsApp
                      are edited in <strong>Contact & socials</strong>.
                    </p>
                    <button
                      type="button"
                      className="studio-btn ghost"
                      onClick={() => navigate("Contact & socials")}
                    >
                      Open Contact & socials
                    </button>
                  </div>
                )}
                {section === "Gallery" && (
                  <div className="studio-callout">
                    <Images size={18} />
                    <p>
                      Gallery photos come from each college’s album. Add or
                      remove them under <strong>Colleges → Edit</strong>.
                    </p>
                    <button
                      type="button"
                      className="studio-btn ghost"
                      onClick={() => navigate("Colleges")}
                    >
                      Open Colleges
                    </button>
                  </div>
                )}
              </div>
            )}
            {section === "Colleges" &&
              (current ? (
                <div className="admin-section" key={current.id}>
                  <div className="studio-editing-head">
                    <button
                      type="button"
                      className="studio-btn ghost"
                      onClick={() => setEditing(null)}
                    >
                      <ArrowLeft size={16} />
                      <span>All colleges</span>
                    </button>
                    <div>
                      <p className="studio-crumb">Editing college</p>
                      <h2>{current.name}</h2>
                    </div>
                  </div>
                  <SectionCard
                    title="Basic information"
                    hint="Name, location, introduction and how this college appears in lists."
                    defaultOpen
                  >
                    <div className="studio-fields">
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
                        name={key}
                        parent="college"
                        value={current[key]}
                        onChange={(v) =>
                          updateCollege(index, { ...current, [key]: v })
                        }
                      />
                    ))}
                    <div className="studio-field">
                    <label htmlFor="college-category">Study area</label>
                    <p className="studio-hint">Used for the study-area filter and cards.</p>
                    <div className="studio-input">
                      <select
                        id="college-category"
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
                    </div>
                    </div>
                    <div className="studio-field">
                    <label htmlFor="college-courses">Short course list</label>
                    <p className="studio-hint">
                      One per line. Shown only when no detailed programmes are listed below.
                    </p>
                    <div className="studio-input">
                      <textarea
                        id="college-courses"
                        rows={4}
                        value={current.courses.join("\n")}
                        onChange={(e) =>
                          updateCollege(index, {
                            ...current,
                            courses: e.target.value.split("\n"),
                          })
                        }
                      />
                    </div>
                    </div>
                    <label className="studio-switch">
                      <input
                        type="checkbox"
                        role="switch"
                        checked={current.featured}
                        onChange={(e) =>
                          updateCollege(index, {
                            ...current,
                            featured: e.target.checked,
                          })
                        }
                      />
                      <span className="studio-switch-track" aria-hidden="true" />
                      <span>
                        Feature on the home page
                        <small>The first three featured colleges are shown on the home page.</small>
                      </span>
                    </label>
                    </div>
                  </SectionCard>
                  <SectionCard
                    title={`Campus photographs (${current.images.length}/10)`}
                    hint="The first photo is the cover on cards. Up to 10 photos, JPEG/PNG/WebP, 5 MB each."
                    defaultOpen
                  >
                    <div className="upload-grid">
                      {current.images.map((url, i) => (
                        <div key={`${url}-${i}`} className="upload-item">
                          <img src={url} alt={`${current.name} ${i + 1}`} />
                          <button
                            type="button"
                            title="Remove photo (you can undo this)"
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
                            <Trash2 size={15} />
                          </button>
                          {i === 0 && <span className="studio-cover-badge">Cover</span>}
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
                    <label className="studio-upload">
                      <Plus size={18} />
                      <span>
                        {current.images.length >= 10
                          ? "Album is full (10 of 10). Remove a photo to add another."
                          : "Upload photos"}
                      </span>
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
                    </label>
                  </SectionCard>
                  <SectionCard
                    title="Programmes, facts & sources"
                    hint="Detailed overview, admissions text, facts, streams and specialisations, fees information and source links."
                  >
                  <CollegeDetailsEditor
                    value={current.details}
                    onChange={(details) =>
                      updateCollege(index, { ...current, details })
                    }
                  />
                  </SectionCard>
                  <SectionCard
                    title="Page sections (advanced)"
                    hint="Reorder or hide sections of this college’s page, or add your own."
                  >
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
                  </SectionCard>

                </div>
              ) : (
                <>
                  <div className="studio-list-toolbar">
                    <label className="studio-search">
                      <Search size={17} />
                      <input
                        type="search"
                        placeholder="Search colleges by name, place or study area"
                        aria-label="Search colleges"
                        value={collegeQuery}
                        onChange={(e) => setCollegeQuery(e.target.value)}
                      />
                    </label>
                  <button
                    type="button"
                    className="studio-btn primary"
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
                    <span>Add college</span>
                  </button>
                  </div>
                  <p className="studio-hint">
                    Showing {listedColleges.length} of {content.colleges.length}{" "}
                    colleges. ★ marks colleges featured on the home page.
                  </p>
                  {!listedColleges.length && (
                    <p className="studio-empty">
                      No colleges match “{collegeQuery}”.
                    </p>
                  )}
                  <div className="admin-college-list">
                    {listedColleges.map((x) => (
                      <div className="admin-college-row" key={x.id}>
                        {x.images[0] ? (
                          <img src={x.images[0]} alt="" />
                        ) : (
                          <span className="studio-no-photo">
                            <Images size={20} />
                          </span>
                        )}
                        <div className="studio-college-info">
                          <h3>
                            {x.featured && (
                              <Star
                                size={15}
                                className="studio-star"
                                aria-label="Featured"
                              />
                            )}
                            {x.name}
                          </h3>
                          <p>
                            <span className="studio-chip">{x.category}</span>
                            {x.location} · {x.images.length}/10 photos ·{" "}
                            {x.details.streams.length} programmes
                          </p>
                        </div>
                        <div className="actions">
                          <button
                            type="button"
                            className="studio-btn ghost"
                            onClick={() => {
                              setEditing(x.id);
                              window.scrollTo({ top: 0 });
                            }}
                          >
                            <Pencil size={15} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="studio-btn danger"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Remove ${x.name} and its photos from the website? You can undo this before saving.`,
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
                            <Trash2 size={15} />
                            <span>Remove</span>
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
