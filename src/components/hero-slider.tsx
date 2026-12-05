"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowRight, Pause, Play } from "lucide-react";

export type HeroSlide = {
  /** Background photograph for this slide. */
  image: string;
  /** Alt text for the photograph. */
  imageAlt: string;
  /** Small pill above the heading. */
  badge: string;
  /** Heading, first line (white). */
  title: string;
  /** Heading, second line (italic gold). */
  accent: string;
  description: string;
  /** Optional link under the description, e.g. to a college's page. */
  link?: { label: string; href: string };
};

/** Time each slide stays on screen. Matches the CSS progress and zoom. */
const INTERVAL = 5000;
const SWIPE_DISTANCE = 50;
/** Longest stagger, so even a very long heading settles well inside 5 s. */
const MAX_STAGGERED_WORDS = 11;

/**
 * The home hero as a full-width slideshow.
 *
 * Every slide is mounted once and stays mounted. Changing slide only flips
 * classes, and CSS does the animating: the photo layers and the slide text
 * crossfade together (850 ms), the visible photo zooms slowly (1 → 1.12 over
 * 5.85 s), and the heading's words glide in one by one. Nothing waits on an
 * exit animation, so the rotation can never stall.
 *
 * Everything that is the same on every slide (search, study-area shortcuts,
 * buttons, trust chips) is passed as `children` and stays still.
 *
 * Accessibility: inactive slides are `inert` and hidden from assistive tech;
 * only the first slide's heading is the page's <h1>. Autoplay pauses while
 * keyboard focus (or typing) is inside the hero, in a background tab and with the
 * pause button (WCAG 2.2.2). With reduced motion there is no autoplay, zoom or
 * word animation.
 */
export function HeroSlider({
  slides,
  label,
  slideLabel,
  pauseLabel,
  playLabel,
  children,
}: {
  slides: HeroSlide[];
  label: string;
  slideLabel: string;
  pauseLabel: string;
  playLabel: string;
  children?: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [stopped, setStopped] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [failed, setFailed] = useState<Set<number>>(() => new Set());
  const [requested, setRequested] = useState<Set<number>>(
    () => new Set([0, 1]),
  );
  const dots = useRef<(HTMLButtonElement | null)[]>([]);
  const touchStart = useRef<number | null>(null);

  const current = count ? Math.min(index, count - 1) : 0;
  const playing = count > 1 && !reduced && !stopped && !focused && !hidden;

  const go = useCallback(
    (next: number) => {
      if (count < 2) return;
      const target = ((next % count) + count) % count;
      if (target === current) return;
      setPrevious(current);
      setIndex(target);
    },
    [count, current],
  );

  // Request the photo on screen and the next one; later ones wait their turn.
  useEffect(() => {
    setRequested((loaded) => {
      const want = [current, (current + 1) % Math.max(count, 1)];
      if (want.every((i) => loaded.has(i))) return loaded;
      return new Set([...loaded, ...want]);
    });
  }, [current, count]);

  // A timeout per slide (not one interval), so a manual choice always gets
  // its full five seconds on screen.
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => go(current + 1), INTERVAL);
    return () => window.clearTimeout(timer);
  }, [playing, current, go]);

  useEffect(() => {
    const update = () => setHidden(document.visibilityState === "hidden");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  // The outgoing photo stays opaque underneath until the new one is in.
  useEffect(() => {
    if (previous === null) return;
    const timer = window.setTimeout(() => setPrevious(null), 900);
    return () => window.clearTimeout(timer);
  }, [previous]);

  if (!count) return null;

  const onDotKey = (event: React.KeyboardEvent) => {
    const keys: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowLeft: current - 1,
      Home: 0,
      End: count - 1,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const target = ((keys[event.key] % count) + count) % count;
    go(target);
    dots.current[target]?.focus();
  };

  return (
    <section
      className={`hero-stage${playing ? " is-playing" : ""}${reduced ? " is-reduced" : ""}`}
      aria-roledescription="carousel"
      aria-label={label}
      // Pause for keyboard focus (and typing in the search box), but not when
      // a dot is clicked with the mouse, or autoplay would stop for good.
      onFocus={(event) => {
        if ((event.target as HTMLElement).matches(":focus-visible"))
          setFocused(true);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setFocused(false);
      }}
      onTouchStart={(event) => {
        touchStart.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        touchStart.current = null;
        const end = event.changedTouches[0]?.clientX;
        if (start === null || end === undefined) return;
        if (Math.abs(end - start) < SWIPE_DISTANCE) return;
        go(end < start ? current + 1 : current - 1);
      }}
    >
      {/* Photo wash: one layer per slide, crossfading and slowly zooming. */}
      <div className="hero-stage-wash" aria-hidden="true">
        {slides.map((slide, i) => {
          const state =
            i === current ? " is-active" : i === previous ? " is-leaving" : "";
          return (
            <div key={i} className={`hero-stage-photo${state}`}>
              {requested.has(i) && slide.image && !failed.has(i) && (
                // Plain <img>: photos come from /api/images or admin-entered
                // HTTPS URLs, like every other photo on the site.
                <img
                  src={slide.image}
                  alt=""
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "low"}
                  decoding="async"
                  draggable={false}
                  onError={() => setFailed((set) => new Set(set).add(i))}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="hero-stage-glow hero-stage-glow-a" aria-hidden="true" />
      <div className="hero-stage-glow hero-stage-glow-b" aria-hidden="true" />
      <div className="hero-stage-grid" aria-hidden="true" />

      <div className="container hero-stage-inner">
        {/* Every slide shares one grid cell, so the block is always as tall as
            the tallest slide and nothing below it moves when slides change. */}
        <div className="hero-stage-slides">
          {slides.map((slide, i) => {
            const active = i === current;
            const Heading = i === 0 ? "h1" : "h2";
            const titleWords = slide.title.split(/\s+/).filter(Boolean);
            const accentWords = slide.accent.split(/\s+/).filter(Boolean);
            let word = 0;
            const words = (list: string[], accent: boolean) =>
              list.map((text, j) => {
                const n = Math.min(word++, MAX_STAGGERED_WORDS);
                return (
                  <span key={`${accent ? "a" : "t"}${j}`}>
                    <span
                      className={`hero-word${accent ? " is-accent" : ""}`}
                      style={{ "--w": n } as React.CSSProperties}
                    >
                      {text}
                    </span>
                    {j < list.length - 1 && " "}
                  </span>
                );
              });
            return (
              <div
                key={i}
                className={`hero-stage-slide${active ? " is-active" : ""}`}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} / ${count}`}
                aria-hidden={!active}
                inert={!active}
              >
                {slide.badge && (
                  <p className="hero-stage-badge">
                    <span className="hero-stage-badge-dot" />
                    {slide.badge}
                  </p>
                )}
                {/* The key flips on activation, remounting the words so the
                    reveal replays each time this slide comes round. */}
                <Heading
                  key={active ? "on" : "off"}
                  className={`hero-stage-title${i === 0 ? "" : " is-compact"}`}
                  aria-label={[slide.title, slide.accent]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <span aria-hidden="true">
                    {words(titleWords, false)}
                    {accentWords.length > 0 && <br />}
                    {words(accentWords, true)}
                  </span>
                </Heading>
                {slide.description && (
                  <p className="hero-stage-description">{slide.description}</p>
                )}
                {slide.link && (
                  <Link className="hero-stage-link" href={slide.link.href}>
                    {slide.link.label}
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
        {children}
      </div>

      {count > 1 && (
        <div className="hero-stage-controls">
          {!reduced && (
            <button
              type="button"
              className="hero-stage-toggle"
              aria-label={stopped ? playLabel : pauseLabel}
              title={stopped ? playLabel : pauseLabel}
              onClick={() => setStopped((value) => !value)}
            >
              {stopped ? <Play size={13} /> : <Pause size={13} />}
            </button>
          )}
          <div className="hero-stage-dots" role="tablist" aria-label={label}>
            {slides.map((slide, i) => (
              <button
                key={i}
                ref={(element) => {
                  dots.current[i] = element;
                }}
                type="button"
                role="tab"
                aria-selected={i === current}
                aria-label={`${slideLabel} ${i + 1} / ${count}: ${slide.imageAlt}`}
                tabIndex={i === current ? 0 : -1}
                className={`hero-stage-dot${i === current ? " is-active" : ""}`}
                onClick={() => go(i)}
                onKeyDown={onDotKey}
              >
                <span>
                  {/* Remounted per slide and on resume, so the fill restarts
                      in step with the autoplay timer. */}
                  <i
                    key={
                      i === current
                        ? `${current}-${playing ? "run" : "hold"}`
                        : "idle"
                    }
                  />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
