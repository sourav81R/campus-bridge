"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion";
import {
  ArrowUpRight,
  BadgeIndianRupee,
  BookOpen,
  Building2,
  Calculator,
  ChevronDown,
  CircleCheck,
  FlaskConical,
  Cpu,
  ConciergeBell,
  GraduationCap,
  HeartHandshake,
} from "lucide-react";
import type { SiteContent } from "@/lib/schema";
import { jsonLd } from "@/lib/json-ld";
import { responsiveImage, SIZES } from "@/lib/image-sizes";

const categories = ["Engineering", "Pharmacy", "Hospitality"] as const;
const MAX_AMOUNT = 99_999_999;
const inr = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

export function TrustStrip({ labels }: { labels: SiteContent["labels"] }) {
  const items = (
    <>
      <p>
        {labels.trustTitle}
        <br />
        <strong>{labels.trustAccent}</strong>
      </p>
      <span>
        <Building2 aria-hidden="true" />
        {labels.trustInstitutions}
      </span>
      <span>
        <BookOpen aria-hidden="true" />
        {labels.trustPathways}
      </span>
      <span>
        <HeartHandshake aria-hidden="true" />
        {labels.trustGuidance}
      </span>
    </>
  );

  return (
    <div className="trust-strip">
      <div className="trust-track">
        <div className="container trust-inner">{items}</div>
        <div className="container trust-inner trust-copy" aria-hidden="true">
          {items}
        </div>
      </div>
    </div>
  );
}

export function Appear({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={{ opacity: 1, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: reduced ? 0 : 0.6, delay: reduced ? 0 : delay }}
    >
      {children}
    </motion.div>
  );
}

/** Renders the real number first (no-JS, SEO), then counts up once in view. */
function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const armed = useRef(false);
  useEffect(() => {
    if (reduced || armed.current || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    // Only animate numbers that start below the fold, so nothing visible flickers.
    if (box.top > window.innerHeight) {
      armed.current = true;
      setShown(0);
    }
  }, [reduced]);
  useEffect(() => {
    if (!inView || !armed.current) return;
    const controls = animate(0, value, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setShown(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, value]);
  return <span ref={ref}>{shown}</span>;
}

export function StatsBand({ c }: { c: SiteContent }) {
  const t = c.discover;
  const streams = c.colleges.reduce((n, x) => n + x.details.streams.length, 0);
  const branches = c.colleges.reduce(
    (n, x) =>
      n + x.details.streams.reduce((m, s) => m + s.substreams.length, 0),
    0,
  );
  const photos = c.colleges.reduce((n, x) => n + x.images.length, 0);
  const stats = [
    [c.colleges.length, t.statColleges],
    [streams, t.statProgrammes],
    [branches, t.statBranches],
    [photos, t.statPhotos],
  ] as const;
  return (
    <section className="container stats-band" aria-label={t.statsEyebrow}>
      <p className="eyebrow">{t.statsEyebrow}</p>
      <div className="stats-grid">
        {stats
          .filter(([value]) => value > 0)
          .map(([value, label], i) => (
            <Appear key={label} className="stat-tile" delay={i * 0.06}>
              <strong>
                <CountUp value={value} />
              </strong>
              <span>{label}</span>
            </Appear>
          ))}
      </div>
    </section>
  );
}

const areaIcons = {
  Engineering: Cpu,
  Pharmacy: FlaskConical,
  Hospitality: ConciergeBell,
};

export function StudyAreas({ c }: { c: SiteContent }) {
  const t = c.discover;
  const areas = categories
    .map((category) => {
      const colleges = c.colleges.filter((x) => x.category === category);
      return {
        category,
        colleges,
        streams: colleges.reduce((n, x) => n + x.details.streams.length, 0),
        image: colleges.find((x) => x.images[0])?.images[0] ?? "",
        description: t[`area${category}`],
      };
    })
    .filter((area) => area.colleges.length);
  if (!areas.length) return null;
  return (
    <section className="section container study-areas">
      <Appear className="section-heading">
        <div>
          <p className="eyebrow">{t.areasEyebrow}</p>
          <h2>{t.areasTitle}</h2>
          <p>{t.areasDescription}</p>
        </div>
      </Appear>
      <div className="area-grid">
        {areas.map((area, i) => {
          const Icon = areaIcons[area.category];
          return (
            <Appear key={area.category} delay={i * 0.08}>
              <Link
                href={`/colleges?category=${area.category}`}
                className="area-card"
              >
                {area.image && (
                  <img
                    src={area.image}
                    {...responsiveImage(area.image, SIZES.card)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <span className="area-shade" />
                <span className="area-icon">
                  <Icon size={24} />
                </span>
                <span className="area-body">
                  <h3>{area.category}</h3>
                  <p>{area.description}</p>
                  <span className="area-meta">
                    <span>
                      <strong>{area.colleges.length}</strong>{" "}
                      {area.colleges.length === 1 ? t.areaCountOne : t.areaCount}
                    </span>
                    {area.streams > 0 && (
                      <span>
                        <strong>{area.streams}</strong> {t.areaProgrammes}
                      </span>
                    )}
                  </span>
                  <span className="area-link">
                    {t.areaLink}
                    <ArrowUpRight size={17} />
                  </span>
                </span>
              </Link>
            </Appear>
          );
        })}
      </div>
    </section>
  );
}

export function BudgetPlanner({ c }: { c: SiteContent }) {
  const t = c.affordability;
  const [values, setValues] = useState<Record<string, string>>({});
  const [scholarship, setScholarship] = useState("");
  const [years, setYears] = useState(4);
  const amount = (raw: string | undefined) =>
    Math.min(MAX_AMOUNT, Math.max(0, Math.floor(Number(raw) || 0)));
  const rows = t.costRows.map((label, i) => ({
    key: `${i}-${label}`,
    label,
    value: amount(values[`${i}-${label}`]),
  }));
  const gross = rows.reduce((sum, row) => sum + row.value, 0);
  const annual = Math.max(0, gross - amount(scholarship));
  const total = annual * years;
  const href =
    annual > 0
      ? `/contact?${new URLSearchParams({ annual: String(Math.round(annual)), years: String(years) })}`
      : "/contact";
  return (
    <div className="planner-card">
      <div className="planner-head">
        <span className="planner-icon">
          <Calculator size={22} />
        </span>
        <div>
          <p className="eyebrow">{t.plannerEyebrow}</p>
          <h3>{t.plannerTitle}</h3>
        </div>
      </div>
      <p className="planner-description">{t.plannerDescription}</p>
      <div className="planner-fields">
        {rows.map((row) => (
          <label key={row.key} className="planner-field">
            <span>{row.label}</span>
            <span className="planner-input">
              <span aria-hidden="true">₹</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_AMOUNT}
                step={1000}
                placeholder="0"
                value={values[row.key] ?? ""}
                onChange={(e) =>
                  setValues({ ...values, [row.key]: e.target.value })
                }
              />
            </span>
          </label>
        ))}
        <label className="planner-field planner-saving">
          <span>− {t.scholarshipLabel}</span>
          <span className="planner-input">
            <span aria-hidden="true">₹</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_AMOUNT}
              step={1000}
              placeholder="0"
              value={scholarship}
              onChange={(e) => setScholarship(e.target.value)}
            />
          </span>
        </label>
        <label className="planner-field">
          <span>{t.yearsLabel}</span>
          <select
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n} {t.yearsUnit}
              </option>
            ))}
          </select>
        </label>
      </div>
      {gross > 0 && (
        <div className="planner-bar" aria-hidden="true">
          {rows
            .filter((row) => row.value > 0)
            .map((row, i) => (
              <span
                key={row.key}
                title={`${row.label}: ${inr(row.value)}`}
                style={{
                  width: `${(row.value / gross) * 100}%`,
                  opacity: 1 - (i % 5) * 0.14,
                }}
              />
            ))}
        </div>
      )}
      <dl className="planner-results" aria-live="polite">
        <div>
          <dt>{t.perYearLabel}</dt>
          <dd>{inr(annual)}</dd>
        </div>
        <div className="planner-total">
          <dt>{t.totalLabel}</dt>
          <dd>{inr(total)}</dd>
        </div>
        <div>
          <dt>{t.monthlyLabel}</dt>
          <dd>{inr(Math.round(annual / 12))}</dd>
        </div>
      </dl>
      <Link href={href} className="button button-lime planner-cta">
        {t.plannerCta}
        <ArrowUpRight size={18} />
      </Link>
      <p className="planner-note">{t.plannerNote}</p>
    </div>
  );
}

export function Affordability({ c }: { c: SiteContent }) {
  const t = c.affordability;
  return (
    <section className="affordability" id="budget">
      <div className="container affordability-grid">
        <Appear className="affordability-copy">
          <p className="eyebrow">{t.eyebrow}</p>
          <h2>{t.title}</h2>
          <p className="lead">{t.description}</p>
          <ol className="afford-list">
            {t.items
              .filter((item) => item.title || item.body)
              .map((item, i) => (
                <li key={i}>
                  <span className="afford-icon">
                    {i === 0 ? (
                      <BadgeIndianRupee size={20} />
                    ) : i === t.items.length - 1 ? (
                      <GraduationCap size={20} />
                    ) : (
                      <CircleCheck size={20} />
                    )}
                  </span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.body}</p>
                  </div>
                </li>
              ))}
          </ol>
        </Appear>
        <Appear delay={0.1}>
          <BudgetPlanner c={c} />
        </Appear>
      </div>
    </section>
  );
}

export function Faq({ c }: { c: SiteContent }) {
  const t = c.faq;
  const questions = t.questions.filter((q) => q.question && q.answer);
  const [open, setOpen] = useState(0);
  const faqJsonLd = useMemo(
    () =>
      jsonLd({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: questions.map((q) => ({
          "@type": "Question",
          name: q.question,
          acceptedAnswer: { "@type": "Answer", text: q.answer },
        })),
      }),
    [questions],
  );
  if (!questions.length) return null;
  return (
    <section className="section container faq-section">
      <Appear className="faq-intro">
        <p className="eyebrow">{t.eyebrow}</p>
        <h2>{t.title}</h2>
        <p>{t.description}</p>
      </Appear>
      <div className="faq-list">
        {questions.map((q, i) => (
          <div key={i} className={`faq-item${open === i ? " is-open" : ""}`}>
            <h3>
              <button
                type="button"
                aria-expanded={open === i}
                aria-controls={`faq-answer-${i}`}
                id={`faq-question-${i}`}
                onClick={() => setOpen(open === i ? -1 : i)}
              >
                <span>{q.question}</span>
                <ChevronDown size={20} />
              </button>
            </h3>
            <div
              id={`faq-answer-${i}`}
              role="region"
              aria-labelledby={`faq-question-${i}`}
              className="faq-answer"
              hidden={open !== i}
            >
              <p className="preserve-lines">{q.answer}</p>
            </div>
          </div>
        ))}
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: faqJsonLd }}
      />
    </section>
  );
}
