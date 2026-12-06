"use client";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeIndianRupee,
  Check,
  Compass,
  FileCheck,
  GraduationCap,
  HandCoins,
  MapPin,
  Scale,
  ShieldCheck,
} from "lucide-react";
import type { SiteContent } from "@/lib/schema";
import { Appear } from "./home-sections";
import { responsiveImage, SIZES } from "@/lib/image-sizes";

const categories = ["Engineering", "Pharmacy", "Hospitality"] as const;
const serviceIcons = [
  Compass,
  GraduationCap,
  BadgeIndianRupee,
  HandCoins,
  FileCheck,
  Scale,
];

/** About page hero: copy, highlights, actions and a framed photo with live stats. */
export function AboutHero({ c }: { c: SiteContent }) {
  const a = c.about;
  const areas = new Set(c.colleges.map((x) => x.category)).size;
  return (
    <section
      className={`container section about-intro about-hero${a.image ? "" : " cms-single-column"}`}
    >
      <Appear className="about-hero-copy">
        <p className="eyebrow">
          <span className="tiny-line" />
          {a.eyebrow}
        </p>
        <h1>{a.title}</h1>
        <p className="lead">{a.description}</p>
        {a.highlights.length > 0 && (
          <ul className="about-highlights">
            {a.highlights.map((item) => (
              <li key={item}>
                <span>
                  <Check size={15} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        )}
        <div className="hero-actions">
          {a.primaryLabel && a.primaryHref && (
            <Link className="button" href={a.primaryHref}>
              {a.primaryLabel}
              <Compass size={18} />
            </Link>
          )}
          {a.secondaryLabel && a.secondaryHref && (
            <Link className="button button-lime" href={a.secondaryHref}>
              {a.secondaryLabel}
            </Link>
          )}
        </div>
      </Appear>
      {a.image && (
        <Appear className="about-visual" delay={0.1}>
          <div className="about-photo">
            <img
              src={a.image}
              {...responsiveImage(a.image, SIZES.half)}
              alt={c.editor.copy.aboutImageAlt}
              decoding="async"
            />
          </div>
          {a.visualBadge && (
            <span className="about-badge">
              <ShieldCheck size={18} />
              {a.visualBadge}
            </span>
          )}
          <div className="about-stat-card">
            <div>
              <strong>{c.colleges.length}</strong>
              <span>{a.statColleges}</span>
            </div>
            <span className="about-stat-divider" aria-hidden="true" />
            <div>
              <strong>{areas}</strong>
              <span>{a.statAreas}</span>
            </div>
          </div>
        </Appear>
      )}
    </section>
  );
}

export function AboutServices({ c }: { c: SiteContent }) {
  const a = c.about;
  const items = a.services.filter((s) => s.title || s.body);
  if (!items.length) return null;
  return (
    <section className="container section about-services">
      <Appear className="section-heading about-heading">
        <div>
          <p className="eyebrow">{a.servicesEyebrow}</p>
          <h2>{a.servicesTitle}</h2>
          <p>{a.servicesDescription}</p>
        </div>
      </Appear>
      <div className="service-grid">
        {items.map((item, i) => {
          const Icon = serviceIcons[i % serviceIcons.length];
          return (
            <Appear key={i} className="service-card" delay={(i % 3) * 0.06}>
              <span className="service-icon">
                <Icon size={22} />
              </span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </Appear>
          );
        })}
      </div>
    </section>
  );
}

export function AboutProcess({ c }: { c: SiteContent }) {
  const a = c.about;
  const steps = a.process.filter((s) => s.title || s.body);
  if (!steps.length) return null;
  return (
    <section className="about-process">
      <div className="container">
        <Appear className="about-heading">
          <p className="eyebrow">{a.processEyebrow}</p>
          <h2>{a.processTitle}</h2>
        </Appear>
        <ol className="process-track">
          {steps.map((step, i) => (
            <li key={i}>
              <Appear delay={i * 0.08}>
                <span className="process-number">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </Appear>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function AboutCoverage({ c }: { c: SiteContent }) {
  const a = c.about;
  const groups = categories
    .map((category) => ({
      category,
      colleges: c.colleges.filter((x) => x.category === category),
    }))
    .filter((group) => group.colleges.length);
  if (!groups.length) return null;
  return (
    <section className="container section about-coverage">
      <Appear className="section-heading about-heading">
        <div>
          <p className="eyebrow">{a.coverageEyebrow}</p>
          <h2>{a.coverageTitle}</h2>
          <p>{a.coverageDescription}</p>
        </div>
        <div className="about-coverage-actions">
          <Link href="/compare" className="button button-outline">
            {a.coverageCompare}
          </Link>
          <Link href="/colleges" className="button">
            {a.coverageBrowse}
          </Link>
        </div>
      </Appear>
      <div className="coverage-grid">
        {groups.map((group, i) => (
          <Appear key={group.category} className="coverage-group" delay={i * 0.06}>
            <h3>
              {group.category}
              <span>{group.colleges.length}</span>
            </h3>
            <ul>
              {group.colleges.map((college) => (
                <li key={college.id}>
                  <Link href={`/colleges/${college.id}`}>
                    <span>
                      <strong>{college.name}</strong>
                      <small>
                        <MapPin size={12} />
                        {college.location}
                      </small>
                    </span>
                    <ArrowUpRight size={17} />
                  </Link>
                </li>
              ))}
            </ul>
          </Appear>
        ))}
      </div>
    </section>
  );
}
