"use client";
import Link from "next/link";
import { EditableLayout } from "./editable-layout";
import { arrangedSections } from "@/lib/page-builder";
import { CollegeInformation } from "./college-information";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  MapPin,
  GraduationCap,
  Images,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Building2,
  Clock,
  ChevronDown,
  ArrowLeft,
} from "lucide-react";
import type { College, SiteContent } from "@/lib/schema";
import { Photo, Dialog } from "./public-site";
import { SIZES } from "@/lib/image-sizes";
import { ShortlistToggle } from "./shortlist";

export function CollegeDetail({
  college: c,
  content,
}: {
  college: College;
  content: SiteContent;
}) {
  const t = content.collegeDetailPage;
  const sectionLabels: Record<string, string> = {
    overview: t.overviewTab,
    programmes: t.streamsTab,
    "college-information": t.informationTab,
    "campus-gallery": t.galleryTab,
    admissions: t.admissionsTab,
  };
  const [active, setActive] = useState(0),
    [lightbox, setLightbox] = useState(false),
    [query, setQuery] = useState("");
  const reduced = useReducedMotion();
  const total = c.images.length;
  const needle = query.trim().toLowerCase();
  const streams = c.details.streams.flatMap((stream) => {
    if (
      !needle ||
      `${stream.name} ${stream.level} ${stream.description}`
        .toLowerCase()
        .includes(needle)
    )
      return [stream];
    const substreams = stream.substreams.filter((s) =>
      `${s.name} ${s.description}`.toLowerCase().includes(needle),
    );
    return substreams.length ? [{ ...stream, substreams }] : [];
  });
  const branches = c.details.streams.reduce(
    (sum, s) => sum + s.substreams.length,
    0,
  );
  const enquiry = (stream?: string, branch?: string) =>
    `/contact?${new URLSearchParams({ college: c.id, ...(stream ? { stream } : {}), ...(branch ? { specialisation: branch } : {}) })}`;
  const navigate = (direction: number) =>
    setActive((n) => (n + direction + total) % total);
  useEffect(() => {
    if (!lightbox || total < 2) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setActive((n) => (n - 1 + total) % total);
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setActive((n) => (n + 1) % total);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [lightbox, total]);
  return (
    <div className="college-detail-page">
      <section className="college-intro container">
        <nav
          className="breadcrumbs"
          aria-label={content.editor.copy.breadcrumbNavigation}
        >
          <Link href="/">{content.nav.home}</Link>
          <span>/</span>
          <Link href="/colleges">{content.nav.colleges}</Link>
          <span>/</span>
          <span aria-current="page">{c.shortName}</span>
        </nav>
        <div className="college-title-row">
          <div>
            <p className="eyebrow">{t.eyebrow}</p>
            <h1>{c.name}</h1>
            <div className="college-meta">
              <span>
                <MapPin size={17} />
                {c.location}
              </span>
              <span>
                <BookOpen size={17} />
                {c.category}
              </span>
            </div>
            <Link
              href="/colleges"
              className="button button-lime back-to-colleges"
            >
              <span className="back-to-colleges-icon" aria-hidden="true">
                <ArrowLeft size={16} />
              </span>
              {t.backToAll}
            </Link>
          </div>
          <div className="college-title-actions">
            <ShortlistToggle
              id={c.id}
              name={c.name}
              content={content}
              className="detail-shortlist"
            />
            <Link href={enquiry()} className="button">
              {content.ui.enquire}
            </Link>
          </div>
        </div>
        <div className={`campus-mosaic ${total < 2 ? "single-photo" : ""}`}>
          {total > 0 ? (
            <>
              <button
                className="campus-main-photo"
                aria-label={`${t.openPhoto} 1: ${c.name}`}
                onClick={() => {
                  setActive(0);
                  setLightbox(true);
                }}
              >
                <Photo
                  src={c.images[0]}
                  alt={`${c.name} campus`}
                  eager
                  sizes={SIZES.feature}
                />
                <span className="campus-photo-label">
                  <Images size={18} />
                  {total} {t.photoCount}
                </span>
              </button>
              {total > 1 && (
                <div className="campus-side-photos">
                  {c.images.slice(1, 3).map((src, i) => (
                    <button
                      key={`${src}-${i}`}
                      aria-label={`${t.openPhoto} ${i + 2}: ${c.name}`}
                      onClick={() => {
                        setActive(i + 1);
                        setLightbox(true);
                      }}
                    >
                      <Photo
                        src={src}
                        alt={`${c.name} campus photograph ${i + 2}`}
                      />
                      {i === Math.min(total - 2, 1) && (
                        <span className="campus-photo-label">
                          {content.ui.loadMore}
                          <Plus size={17} />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="campus-empty">
              <Building2 size={48} />
              <p>{t.noPhotos}</p>
            </div>
          )}
        </div>
      </section>
      <nav
        className="college-section-nav"
        aria-label={content.editor.copy.collegeNavigation}
      >
        <div className="container">
          {arrangedSections(c.details.layout, Object.keys(sectionLabels))
            .filter(
              (id) =>
                !c.details.layout.hidden.includes(id) &&
                (id !== "college-information" || c.details.information.length),
            )
            .flatMap((id) =>
              sectionLabels[id] ? [[id, sectionLabels[id]]] : [],
            )
            .map(([id, label]) => (
              <a key={id} href={`#${id}`}>
                {label}
              </a>
            ))}
        </div>
      </nav>
      <div
        className={`container college-content-grid${content.editor.visibility.collegeSidebar ? "" : " cms-no-sidebar"}`}
      >
        <div className="college-main-content">
          <EditableLayout
            layout={c.details.layout}
            builtIns={{
              overview: (
                <section id="overview" className="college-section">
                  <p className="eyebrow">
                    {c.shortName} · {c.location}
                  </p>
                  <h2>{t.overview}</h2>
                  <p className="college-introduction">{c.description}</p>
                  {c.details.overview && (
                    <p className="preserve-lines">{c.details.overview}</p>
                  )}
                  <dl className="college-facts">
                    {[
                      { label: t.affiliation, value: c.affiliation },
                      ...c.details.facts,
                    ].map((f, i) => (
                      <div key={`${f.label}-${i}`}>
                        <dt>{f.label}</dt>
                        <dd>{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ),
              programmes: (
                <section id="programmes" className="college-section">
                  <div className="detail-section-title">
                    <span className="detail-section-icon">
                      <GraduationCap size={25} />
                    </span>
                    <div>
                      <p className="eyebrow">{t.streamsTab}</p>
                      <h2>{t.streams}</h2>
                    </div>
                  </div>
                  <p>{t.streamsDescription}</p>
                  {c.details.streams.length > 0 ? (
                    <>
                      <div className="programme-search">
                        <Search size={20} />
                        <input
                          aria-label={t.searchPlaceholder}
                          placeholder={t.searchPlaceholder}
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                        />
                        {query && (
                          <button onClick={() => setQuery("")}>
                            {t.clearSearch}
                          </button>
                        )}
                      </div>
                      <div className="programme-list">
                        {streams.map((s, i) => (
                          <details
                            className="programme-group"
                            key={`${s.name}-${needle}`}
                            open={needle ? true : i === 0}
                          >
                            <summary>
                              <div>
                                <span className="programme-level">
                                  {s.level || c.category}
                                </span>
                                <h3>{s.name}</h3>
                                {s.duration && (
                                  <span className="programme-duration">
                                    <Clock size={14} />
                                    {s.duration}
                                  </span>
                                )}
                              </div>
                              <ChevronDown size={22} />
                            </summary>
                            <div className="programme-body">
                              {s.description && (
                                <p className="preserve-lines">
                                  {s.description}
                                </p>
                              )}
                              {s.substreams.length > 0 && (
                                <ul className="branch-list">
                                  {s.substreams.map((b) => (
                                    <li key={b.name}>
                                      <div>
                                        <span className="branch-marker">
                                          <BookOpen size={16} />
                                        </span>
                                        <div>
                                          <h4>{b.name}</h4>
                                          {b.description && (
                                            <p>{b.description}</p>
                                          )}
                                        </div>
                                      </div>
                                      <Link
                                        href={enquiry(s.name, b.name)}
                                        aria-label={`${t.programmeEnquiry}: ${b.name}`}
                                      >
                                        {t.programmeEnquiry}
                                        <Plus size={15} />
                                      </Link>
                                    </li>
                                  ))}
                                </ul>
                              )}
                              <Link
                                href={enquiry(s.name)}
                                className="text-link programme-general-link"
                              >
                                {t.programmeEnquiry}: {s.name}
                              </Link>
                            </div>
                          </details>
                        ))}
                      </div>
                      {!streams.length && (
                        <div className="empty-state">
                          <p>{t.noMatches}</p>
                          <button
                            className="button button-outline"
                            onClick={() => setQuery("")}
                          >
                            {t.clearSearch}
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <p>{t.noStreams}</p>
                      <div className="course-tags">
                        {c.courses.map((course) => (
                          <span key={course}>{course}</span>
                        ))}
                      </div>
                    </>
                  )}
                </section>
              ),
              "college-information": (
                <CollegeInformation college={c} content={content} />
              ),
              "campus-gallery": (
                <section id="campus-gallery" className="college-section">
                  <div className="detail-section-title">
                    <span className="detail-section-icon">
                      <Images size={25} />
                    </span>
                    <div>
                      <p className="eyebrow">{t.galleryTab}</p>
                      <h2>{t.gallery}</h2>
                    </div>
                  </div>
                  <p>{t.galleryDescription}</p>
                  {total > 0 ? (
                    <>
                      <div className="campus-gallery-grid">
                        {c.images.map((src, i) => (
                          <button
                            key={`${src}-${i}`}
                            onClick={() => {
                              setActive(i);
                              setLightbox(true);
                            }}
                            aria-label={`${t.openPhoto} ${i + 1}: ${c.name}`}
                          >
                            <Photo
                              src={src}
                              alt={`${c.name} campus photograph ${i + 1}`}
                            />
                            <span>
                              <Plus size={20} />
                            </span>
                          </button>
                        ))}
                      </div>
                      <p className="gallery-credit">{t.galleryNote}</p>
                      {c.details.photoCredits.length > 0 && (
                        <div className="photo-credits">
                          <span>{t.photoCreditsLabel}: </span>
                          {c.details.photoCredits.map((credit, i) => (
                            <span key={`${credit.url}-${i}`}>
                              {credit.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="empty-state">{t.noPhotos}</p>
                  )}
                </section>
              ),
              admissions: (
                <section id="admissions" className="college-section">
                  <p className="eyebrow">{t.admissionsTab}</p>
                  <h2>{t.admissions}</h2>
                  <p className="preserve-lines">
                    {c.details.admissions || t.admissionsDefault}
                  </p>
                  <Link href={enquiry()} className="button">
                    {content.ui.enquire}
                  </Link>
                </section>
              ),
            }}
          />
        </div>
        {content.editor.visibility.collegeSidebar && (
          <aside className="college-sidebar">
            <motion.div
              initial={{ y: 12 }}
              animate={{ y: 0 }}
              transition={{ duration: reduced ? 0 : 0.3 }}
              className="college-advice-card"
            >
              <span className="advice-icon">
                <GraduationCap size={34} />
              </span>
              <h2>{t.quickTitle}</h2>
              <p>{t.quickDescription}</p>
              {content.hero.secondaryLabel && (
                <Link href={enquiry()} className="button button-lime">
                  {content.hero.secondaryLabel}
                </Link>
              )}
            </motion.div>
            <div className="college-summary-card">
              <div>
                <MapPin size={20} />
                <p>
                  <span>{t.location}</span>
                  <strong>{c.location}</strong>
                </p>
              </div>
              <div>
                <BookOpen size={20} />
                <p>
                  <span>{t.studyArea}</span>
                  <strong>{c.category}</strong>
                </p>
              </div>
              {c.details.streams.length > 0 && (
                <div>
                  <GraduationCap size={20} />
                  <p>
                    <strong>
                      {c.details.streams.length} {t.streamCount}
                    </strong>
                    <span>
                      {branches} {t.branchCount}
                    </span>
                  </p>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
      {lightbox && total > 0 && (
        <Dialog
          onClose={() => setLightbox(false)}
          label={`${c.name} — ${t.galleryTab}`}
          closeLabel={content.ui.close}
        >
          <div className="campus-viewer">
            <Photo
              key={c.images[active]}
              src={c.images[active]}
              alt={`${c.name} campus photograph ${active + 1}`}
              className="lightbox-image"
              eager
              sizes={SIZES.full}
            />
            <div className="campus-viewer-controls">
              {total > 1 && (
                <button
                  onClick={() => navigate(-1)}
                  aria-label={content.labels.previousPhoto}
                >
                  <ChevronLeft />
                </button>
              )}
              <p aria-live="polite">
                {c.shortName} · {active + 1} / {total}
              </p>
              {total > 1 && (
                <button
                  onClick={() => navigate(1)}
                  aria-label={content.labels.nextPhoto}
                >
                  <ChevronRight />
                </button>
              )}
            </div>
            {total > 1 && (
              <div className="campus-thumbnails">
                {c.images.map((src, i) => (
                  <button
                    key={`${src}-${i}`}
                    onClick={() => setActive(i)}
                    aria-label={`${t.thumbnail} ${i + 1}`}
                    aria-pressed={active === i}
                  >
                    <Photo src={src} alt="" sizes={SIZES.thumb} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </Dialog>
      )}
    </div>
  );
}
