"use client";
import Link from "next/link";
import {
  TopContactBar,
  ContactDetails,
  StickyWhatsApp,
} from "./contact-channels";
import { EditableLayout } from "./editable-layout";
import { pageSections } from "@/lib/page-builder";
import { BrandLogo } from "./brand-logo";
import { programmeEnquiry } from "@/lib/programme-enquiry";
import { Affordability, Faq, StatsBand, StudyAreas } from "./home-sections";
import { ShortlistBar, ShortlistLink, ShortlistToggle } from "./shortlist";
import {
  AboutCoverage,
  AboutHero,
  AboutProcess,
  AboutServices,
} from "./about-sections";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  GraduationCap,
  Menu,
  X,
  MapPin,
  Search,
  SlidersHorizontal,
  Check,
  BookOpen,
  Compass,
  HeartHandshake,
  Plus,
  Building2,
} from "lucide-react";
import type { College, SiteContent } from "@/lib/schema";

export function Photo({
  src,
  alt,
  className = "",
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return failed || !src ? (
    <div className={`photo-fallback ${className}`}>
      <Building2 size={42} />
      <span>{alt}</span>
    </div>
  ) : (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={eager ? "eager" : "lazy"}
      onError={() => setFailed(true)}
    />
  );
}
function Reveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={{ opacity: 1, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: reduced ? 0 : 0.55 }}
    >
      {children}
    </motion.div>
  );
}
function CollegeCard({ college, c }: { college: College; c: SiteContent }) {
  const programmes = college.details.streams.length;
  return (
    <div className="college-card-wrap">
    <Link
      className="college-card"
      href={`/colleges/${college.id}`}
      aria-label={`${college.name}: ${c.ui.viewCollege}`}
    >
      <div className="card-photo">
        <Photo src={college.images[0] || ""} alt={college.name} />
        <span className="image-tag">{college.category}</span>
        <span className="photo-open">
          <Plus size={20} />
        </span>
      </div>
      <div className="card-body">
        <p className="location">
          <MapPin size={14} />
          {college.location}
        </p>
        <h3>{college.name}</h3>
        <p className="affiliation">
          {college.affiliation.split(" \u2022 ")[0]}
        </p>
        {programmes > 0 && (
          <p className="card-programmes">
            <GraduationCap size={14} />
            {programmes} {c.discover.areaProgrammes}
          </p>
        )}
        <div className="card-bottom">
          <span>{college.shortName}</span>
          <span className="card-link">
            {c.ui.viewCollege}
            <Plus size={15} />
          </span>
        </div>
      </div>
    </Link>
    <ShortlistToggle
      id={college.id}
      name={college.name}
      content={c}
      className="card-shortlist"
    />
    </div>
  );
}
export function Dialog({
  children,
  onClose,
  label,
  closeLabel,
}: {
  children: React.ReactNode;
  onClose: () => void;
  label: string;
  closeLabel: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialog?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
      dialog?.close();
      queueMicrotask(() => {
        if (trigger?.isConnected) trigger.focus();
      });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={label}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button className="modal-close" onClick={onClose} aria-label={closeLabel}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
export function PublicSite({
  content: c,
  page,
  children,
}: {
  content: SiteContent;
  page: string;
  children?: React.ReactNode;
}) {
  const [menu, setMenu] = useState(false),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState("all"),
    [lightbox, setLightbox] = useState<{ src: string; name: string } | null>(
      null,
    ),
    [galleryCollege, setGalleryCollege] = useState("all"),
    [scrolled, setScrolled] = useState(false);
  const directory = page === "colleges" && !children;
  useEffect(() => {
    setLightbox(null);
    setMenu(false);
  }, [page]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // Shareable directory links: /colleges?category=Pharmacy&q=kolkata
  const urlRead = useRef(false);
  useEffect(() => {
    if (!directory) return;
    if (!urlRead.current) {
      urlRead.current = true;
      const params = new URLSearchParams(window.location.search);
      const requested = params.get("category");
      if (requested && c.colleges.some((x) => x.category === requested))
        setCategory(requested);
      const q = params.get("q");
      if (q) setQuery(q.slice(0, 100));
      return;
    }
    const url = new URL(window.location.href);
    if (category === "all") url.searchParams.delete("category");
    else url.searchParams.set("category", category);
    if (query.trim()) url.searchParams.set("q", query.trim());
    else url.searchParams.delete("q");
    if (url.href !== window.location.href)
      window.history.replaceState(window.history.state, "", url);
  }, [directory, category, query, c.colleges]);
  const areaChips = ["Engineering", "Pharmacy", "Hospitality"].filter((area) =>
    c.colleges.some((x) => x.category === area),
  );
  const previews = c.colleges.filter((x) => x.images[0]).slice(0, 4);
  const needle = query.trim().toLowerCase();
  const colleges = c.colleges.filter(
    (x) =>
      (category === "all" || x.category === category) &&
      (!needle ||
        [
          x.name,
          x.location,
          x.shortName,
          ...x.courses,
          ...x.details.streams.flatMap((s) => [
            s.name,
            s.level,
            ...s.substreams.map((b) => b.name),
          ]),
        ]
          .join(" ")
          .toLowerCase()
          .includes(needle)),
  );
  const photos = c.colleges
    .filter((x) => galleryCollege === "all" || x.id === galleryCollege)
    .flatMap((x) =>
      x.images.map((src) => ({ src, name: x.name, location: x.location })),
    );

  const customPage = c.editor.pages.find((item) => item.slug === page);
  const visibility = c.editor.visibility;
  const nav = [
    ["home", "/"],
    ["about", "/about"],
    ["colleges", "/colleges"],
    ["gallery", "/gallery"],
    ["contact", "/contact"],
  ] as const;
  const links = [
    ...nav.map(([key, href]) => ({ key, href, label: c.nav[key] })),
    ...c.editor.pages
      .filter((item) => item.navigation && item.published)
      .map((item) => ({
        key: item.slug,
        href: `/${item.slug}`,
        label: item.title,
      })),
  ];
  const cta = (
    <section className="container cta-wrap">
      <Reveal className="cta">
        <div className="cta-symbol">✳</div>
        <div>
          <h2>{c.cta.title}</h2>
          <p>{c.cta.description}</p>
        </div>
        {c.cta.label && c.cta.href && (
          <Link href={c.cta.href} className="button button-lime">
            {c.cta.label}
          </Link>
        )}
      </Reveal>
    </section>
  );
  let builtIns: Record<string, React.ReactNode> = children ? { cta } : {};
  if (page === "home")
    builtIns = {
      hero: (
        <section
          className={`hero container${c.hero.image ? "" : " cms-single-column"}`}
        >
          <Reveal className="hero-copy">
            <p className="eyebrow">
              <span className="tiny-line" />
              {c.hero.eyebrow}
            </p>
            <h1>
              {c.hero.title}
              <br />
              <em>{c.hero.accent}</em>
            </h1>
            <p className="hero-description">{c.hero.description}</p>
            {c.hero.searchPlaceholder && (
              <form className="hero-search" action="/colleges" role="search">
                <Search size={20} aria-hidden="true" />
                <input
                  type="search"
                  name="q"
                  maxLength={100}
                  aria-label={c.hero.searchPlaceholder}
                  placeholder={c.hero.searchPlaceholder}
                />
                <button type="submit" className="button">
                  {c.hero.searchLabel}
                </button>
              </form>
            )}
            {areaChips.length > 0 && (
              <p className="hero-chips">
                {c.hero.popularLabel && <span>{c.hero.popularLabel}</span>}
                {areaChips.map((area) => (
                  <Link key={area} href={`/colleges?category=${area}`}>
                    {area}
                  </Link>
                ))}
              </p>
            )}
            <div className="hero-actions">
              {c.hero.primaryLabel && c.hero.primaryHref && (
                <Link className="button" href={c.hero.primaryHref}>
                  {c.hero.primaryLabel}
                  <Compass size={18} />
                </Link>
              )}
              {c.hero.secondaryLabel && c.hero.secondaryHref && (
                <Link className="text-link" href={c.hero.secondaryHref}>
                  {c.hero.secondaryLabel}
                </Link>
              )}
            </div>
            <div className="hero-note">
              <span className="note-icon">
                <HeartHandshake size={23} />
              </span>
              <p>
                <strong>{c.labels.noteTitle}</strong>
                <span>{c.labels.noteBody}</span>
              </p>
            </div>
          </Reveal>
          {c.hero.image && (
            <Reveal className="hero-visual">
              <div className="hero-image">
                <Photo src={c.hero.image} alt={c.hero.imageCaption} eager />
                <div className="image-shade" />
                <div className="campus-caption">
                  <span className="caption-icon">
                    <MapPin size={19} />
                  </span>
                  <span>{c.hero.imageCaption}</span>
                </div>
                <div className="image-corner">
                  {c.labels.imageBadge}
                  <br />
                  <strong>{c.labels.imageBadgeAccent}</strong>
                </div>
              </div>
              {previews.length > 0 && (
                <Link href="/colleges" className="hero-campuses">
                  <span className="hero-campus-faces">
                    {previews.map((college) => (
                      <img
                        key={college.id}
                        src={college.images[0]}
                        alt=""
                        loading="lazy"
                      />
                    ))}
                  </span>
                  <span>
                    <strong>{c.colleges.length}</strong>{" "}
                    {c.hero.campusesLabel}
                  </span>
                </Link>
              )}
              <div className="floating-note">
                <span className="floating-icon">
                  <GraduationCap size={28} />
                </span>
                <div>
                  <strong>{c.labels.floatingTitle}</strong>
                  <span>{c.labels.floatingBody}</span>
                </div>
                <span className="spark">✳</span>
              </div>
              <span className="hero-orbit" />
            </Reveal>
          )}
        </section>
      ),
      trust: (
        <div className="trust-strip">
          <div className="container trust-inner">
            <p>
              {c.labels.trustTitle}
              <br />
              <strong>{c.labels.trustAccent}</strong>
            </p>
            <span>
              <Building2 />
              {c.labels.trustInstitutions}
            </span>
            <span>
              <BookOpen />
              {c.labels.trustPathways}
            </span>
            <span>
              <HeartHandshake />
              {c.labels.trustGuidance}
            </span>
          </div>
        </div>
      ),
      stats: <StatsBand c={c} />,
      areas: <StudyAreas c={c} />,
      affordability: <Affordability c={c} />,
      faq: <Faq c={c} />,
      featured: (
        <section className="section container">
          <Reveal className="section-heading">
            <div>
              <p className="eyebrow">{c.home.collegesEyebrow}</p>
              <h2>{c.home.collegesTitle}</h2>
              <p>{c.home.collegesDescription}</p>
            </div>
            <Link href="/colleges" className="button button-outline">
              {c.home.collegesLink}
              <Plus size={17} />
            </Link>
          </Reveal>
          <div className="college-grid">
            {c.colleges
              .filter((x) => x.featured)
              .slice(0, 3)
              .map((x) => (
                <Reveal key={x.id}>
                  <CollegeCard college={x} c={c} />
                </Reveal>
              ))}
          </div>
        </section>
      ),
      steps: (
        <section className="journey">
          <div className="container">
            <Reveal className="journey-heading">
              <div>
                <p className="eyebrow">{c.home.stepsEyebrow}</p>
                <h2>{c.home.stepsTitle}</h2>
              </div>
              <Compass size={64} strokeWidth={0.8} />
            </Reveal>
            <div className="steps">
              {c.home.steps.map((s, i) => (
                <Reveal key={i}>
                  <div className="step-icon">
                    {i === 0 ? (
                      <Search />
                    ) : i === 1 ? (
                      <BookOpen />
                    ) : (
                      <GraduationCap />
                    )}
                  </div>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ),
      cta,
    };
  if (page === "about")
    builtIns = {
      intro: <AboutHero c={c} />,
      services: <AboutServices c={c} />,
      process: <AboutProcess c={c} />,
      coverage: <AboutCoverage c={c} />,
      mission: (
        <section className="journey">
          <div className="container mission">
            <h2>{c.about.missionTitle}</h2>
            <p className="lead">{c.about.mission}</p>
          </div>
        </section>
      ),
      values: (
        <section className="container section about-values">
          {(c.about.valuesEyebrow || c.about.valuesTitle) && (
            <Reveal className="about-heading">
              <p className="eyebrow">{c.about.valuesEyebrow}</p>
              <h2>{c.about.valuesTitle}</h2>
            </Reveal>
          )}
          <div className="values">
          {c.about.values.map((v, i) => (
            <Reveal key={i}>
              <span className="step-icon">
                <Check />
              </span>
              <h3>{v.title}</h3>
              <p>{v.body}</p>
            </Reveal>
          ))}
          </div>
        </section>
      ),
      cta,
    };
  // Default section order follows the page definition, not object key order.
  if ((page === "home" || page === "about") && !children) {
    const unordered = builtIns;
    builtIns = Object.fromEntries(
      pageSections[page].map(([key]) => [key, unordered[key]]),
    );
  }
  if (directory)
    builtIns = {
      directory: (
        <section className="container section">
          <Reveal className="page-heading">
            <p className="eyebrow">{c.collegesPage.eyebrow}</p>
            <h1>{c.collegesPage.title}</h1>
            <p className="lead">{c.collegesPage.description}</p>
          </Reveal>
          <div className="filter-bar">
            <label className="search-box">
              <Search size={20} />
              <input
                aria-label={c.ui.searchPlaceholder}
                placeholder={c.ui.searchPlaceholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label className="filter-select">
              <SlidersHorizontal size={18} />
              <select
                aria-label={c.ui.allCategories}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="all">{c.ui.allCategories}</option>
                {["Engineering", "Pharmacy", "Hospitality"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <span className="result-count">
              {colleges.length} {c.labels.collegeCount}
            </span>
          </div>
          <div className="college-grid">
            {colleges.map((x) => (
              <Reveal key={x.id}>
                <CollegeCard college={x} c={c} />
              </Reveal>
            ))}
          </div>
          {!colleges.length && <p className="empty-state">{c.ui.noResults}</p>}
        </section>
      ),
      cta,
    };
  if (page === "gallery")
    builtIns = {
      gallery: (
        <section className="container section">
          <Reveal className="page-heading">
            <p className="eyebrow">{c.gallery.eyebrow}</p>
            <h1>{c.gallery.title}</h1>
            <p className="lead">{c.gallery.description}</p>
          </Reveal>
          <div className="filter-bar">
            <select
              aria-label={c.ui.allColleges}
              value={galleryCollege}
              onChange={(e) => setGalleryCollege(e.target.value)}
            >
              <option value="all">{c.ui.allColleges}</option>
              {c.colleges.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
            <span>
              {photos.length} {c.labels.photoCount}
            </span>
          </div>
          <div className="gallery-grid">
            {photos.map((photo, i) => (
              <Reveal key={`${photo.src}-${i}`}>
                <button
                  className="gallery-photo"
                  onClick={() => setLightbox(photo)}
                  aria-label={`${c.ui.loadMore}: ${photo.name}`}
                >
                  <Photo src={photo.src} alt={photo.name} />
                  <span className="gallery-caption">
                    <strong>{photo.name}</strong>
                    <span>{photo.location}</span>
                  </span>
                  <span className="photo-open">
                    <Plus />
                  </span>
                </button>
              </Reveal>
            ))}
          </div>
          {!photos.length && <p className="empty-state">{c.ui.galleryEmpty}</p>}
        </section>
      ),
      cta,
    };
  if (page === "contact")
    builtIns = {
      contact: (
        <section
          className={`container section contact-grid${visibility.enquiryForm ? "" : " cms-single-column"}`}
        >
          <Reveal>
            <p className="eyebrow">{c.contact.eyebrow}</p>
            <h1>{c.contact.title}</h1>
            <p className="lead">{c.contact.description}</p>
            <ContactDetails content={c} />
            <div className="contact-art">
              <GraduationCap size={78} strokeWidth={0.7} />
              <span>
                {c.labels.contactArt}
                <br />
                <em>{c.labels.contactArtAccent}</em>
              </span>
            </div>
          </Reveal>
          {visibility.enquiryForm && <EnquiryForm c={c} />}
        </section>
      ),
    };
  return (
    <>
      <a className="skip-link" href="#main">
        {c.labels.skipContent}
      </a>
      <TopContactBar content={c} />
      <header className={scrolled ? "header is-scrolled" : "header"}>
        <div className="container nav-wrap">
          {visibility.logo && c.brandLogo && (
            <Link href="/" className="brand">
              <BrandLogo
                src={c.brandLogo}
                name={c.brand}
                sizes="(max-width: 760px) 72px, 92px"
              />
            </Link>
          )}
          {visibility.navigation && (
            <nav
              className={menu ? "nav is-open" : "nav"}
              aria-label={c.editor.copy.mainNavigation}
            >
              {links
                .filter((link) => link.label)
                .map(({ key, href, label }) => (
                  <Link
                    href={href}
                    key={key}
                    className={page === key ? "active" : ""}
                    aria-current={page === key ? "page" : undefined}
                    onClick={() => setMenu(false)}
                  >
                    {label}
                  </Link>
                ))}
            </nav>
          )}
          {visibility.headerButton &&
            c.hero.secondaryLabel &&
            c.hero.secondaryHref && (
              <Link className="button nav-cta" href={c.hero.secondaryHref}>
                {c.hero.secondaryLabel}
              </Link>
            )}
          <ShortlistLink content={c} />
          {visibility.navigation && (
            <button
              className="menu-button"
              aria-label={c.ui.menuLabel}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          )}
        </div>
      </header>
      <main id="main">
        {children}
        {customPage?.published && (
          <div className="container cms-page-title">
            <h1>{customPage.title}</h1>
          </div>
        )}
        <EditableLayout
          layout={children ? undefined : c.editor.layouts[page]}
          builtIns={builtIns}
        />
      </main>
      {visibility.footer && (
        <footer className="site-footer">
          <div className="container footer-main">
            <div>
              {visibility.footerLogo && c.brandLogo && (
                <Link href="/" className="brand">
                  <BrandLogo
                    src={c.brandLogo}
                    name={c.brand}
                    sizes="(max-width: 760px) 72px, 84px"
                  />
                </Link>
              )}
              <p>{c.footer.description}</p>
            </div>
            {(visibility.footerNavigation || c.ui.adminLabel) && (
              <nav className="footer-useful" aria-label="Useful links">
                <h2 className="footer-label">Useful Links</h2>
                <ul className="footer-links">
                  {visibility.footerNavigation &&
                    links
                      .filter((link) => link.label)
                      .map(({ key, href, label }) => (
                        <li key={key}>
                          <Link href={href}>{label}</Link>
                        </li>
                      ))}
                  {c.ui.adminLabel && (
                    <li>
                      <Link href="/admin">{c.ui.adminLabel}</Link>
                    </li>
                  )}
                </ul>
              </nav>
            )}
            <ContactDetails content={c} footer />
          </div>
          <div className="container footer-bottom">
            <span>
              © {new Date().getFullYear()} {c.footer.copyright}
            </span>
          </div>
        </footer>
      )}
      {page !== "compare" && <ShortlistBar content={c} />}
      <StickyWhatsApp channels={c.contactChannels} />
      {lightbox && (
        <Dialog
          onClose={() => setLightbox(null)}
          label={lightbox.name}
          closeLabel={c.ui.close}
        >
          <Photo
            src={lightbox.src}
            alt={lightbox.name}
            className="lightbox-image"
          />
          <p className="lightbox-label">{lightbox.name}</p>
        </Dialog>
      )}
    </>
  );
}
declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: Record<string, unknown>) => string;
      reset: (id: string) => void;
      remove: (id: string) => void;
    };
  }
}
function EnquiryForm({ c }: { c: SiteContent }) {
  const [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false),
    [success, setSuccess] = useState(false),
    [college, setCollege] = useState(""),
    [token, setToken] = useState(""),
    [message, setMessage] = useState("");
  const widget = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  useEffect(() => {
    const initial = programmeEnquiry(
      c,
      new URLSearchParams(window.location.search),
    );
    setCollege(initial.college);
    setMessage(initial.message);
    return () => {
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
    };
  }, []);
  function renderCaptcha() {
    if (widget.current && window.turnstile && !widgetId.current)
      widgetId.current = window.turnstile.render(widget.current, {
        sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
        callback: (value: string) => setToken(value),
        "expired-callback": () => setToken(""),
      });
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setStatus("");
    const form = e.currentTarget;
    const data = new FormData(form);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(data),
          consent: data.get("consent") === "on",
          turnstileToken: token,
        }),
      });
      const result = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!res.ok)
        throw Error(
          result.error ||
            (res.status === 413
              ? "Your enquiry is too large. Please shorten your message."
              : "Unable to send your enquiry. Please try again later."),
        );
      setSuccess(true);
      form.reset();
    } catch (e) {
      setStatus(
        e instanceof Error ? e.message : "Unable to send your enquiry.",
      );
      if (widgetId.current) window.turnstile?.reset(widgetId.current);
      setToken("");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="enquiry-panel">
      {success ? (
        <div className="success-panel" role="status">
          <span className="step-icon">
            <Check />
          </span>
          <h2>{c.labels.successTitle}</h2>
          <p>{c.ui.successMessage}</p>
        </div>
      ) : (
        <form onSubmit={submit}>
          <h2>{c.contact.formTitle}</h2>
          <p className="required-note">
            <span className="required-mark" aria-hidden="true">*</span> {c.labels.requiredNote}
          </p>
          <div className="form-row">
            <label>
              {c.ui.nameLabel} <span className="required-mark" aria-hidden="true">*</span>
              <input
                name="name"
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                placeholder={c.labels.namePlaceholder}
              />
            </label>
            <label>
              {c.ui.phoneLabel} <span className="required-mark" aria-hidden="true">*</span>
              <input
                name="phone"
                required
                pattern="\+?[0-9\s()\-]{10,18}"
                maxLength={18}
                type="tel"
                autoComplete="tel"
                placeholder={c.labels.phonePlaceholder}
              />
            </label>
          </div>
          <label>
            {c.ui.emailLabel} <span className="required-mark" aria-hidden="true">*</span>
            <input
              name="email"
              required
              type="email"
              maxLength={200}
              autoComplete="email"
              placeholder={c.labels.emailPlaceholder}
            />
          </label>
          <label>
            {c.ui.collegeLabel} <span className="required-mark" aria-hidden="true">*</span>
            <select
              name="college"
              required
              value={college}
              onChange={(e) => setCollege(e.target.value)}
            >
              <option value="" disabled>
                {c.labels.collegePlaceholder}
              </option>
              {c.colleges.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          {c.contact.budgetOptions.length > 0 && (
            <label>
              {c.contact.budgetLabel}
              <select name="budget" defaultValue="">
                <option value="">—</option>
                {c.contact.budgetOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            {c.ui.messageLabel}
            <textarea
              name="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={2000}
              rows={4}
              placeholder={c.labels.messagePlaceholder}
            />
          </label>
          <label className="honeypot" aria-hidden="true">
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
          <label className="checkbox">
            <input name="consent" type="checkbox" required />
            <span>{c.ui.consentLabel}</span>
          </label>
          {process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && (
            <>
              <Script
                src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
                onReady={renderCaptcha}
              />
              <div ref={widget} />
            </>
          )}
          {status && (
            <p className="form-error" role="alert">
              {status}
            </p>
          )}
          <button className="button submit-button" disabled={busy}>
            {busy ? c.labels.sending : c.contact.submitLabel}
          </button>
        </form>
      )}
    </div>
  );
}
