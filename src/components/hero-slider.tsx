"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { responsiveImage, SIZES } from "@/lib/image-sizes";

/** The animated dot-and-line background, in its own chunk and client-only. */
const HeroNetwork = dynamic(
  () => import("./hero-network").then((module) => module.HeroNetwork),
  { ssr: false },
);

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

/** Time each slide stays on screen. Matches the CSS zoom. */
const INTERVAL = 5000;
const SWIPE_DISTANCE = 50;
/** Longest stagger, so even a very long heading settles well inside 5 s. */
const MAX_STAGGERED_WORDS = 11;

/**
 * Whether to download and run the background network. Mirrors the guard inside
 * HeroNetwork; kept here so devices that would not animate it never fetch it.
 */
function networkWanted() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return false;
  return (navigator.hardwareConcurrency ?? 8) > 4;
}

/**
 * The home hero as a full-width slideshow.
 *
 * Every slide is mounted once and stays mounted. Changing slide only flips
 * classes, and CSS does the animating: the photo layers and the slide text
 * crossfade together (850 ms), the visible photo zooms slowly (1 → 1.12 over
 * 5.85 s), and the heading's words glide in one by one. Nothing waits on an
 * exit animation, so the rotation can never stall. Behind everything, a
 * canvas of drifting gold dots joined by fine lines (HeroNetwork).
 *
 * Everything that is the same on every slide (search, study-area shortcuts,
 * buttons) is passed as `children` and stays still.
 *
 * There are no on-screen slide controls. Visitors can swipe on touch screens;
 * autoplay pauses while keyboard focus (or typing) is inside the hero and in
 * background tabs. With reduced motion there is no autoplay, zoom, word
 * animation or background network: the welcome slide simply stays.
 *
 * Accessibility: inactive slides are `inert` and hidden from assistive tech;
 * only the first slide's heading is the page's <h1>.
 */
export function HeroSlider({
  slides,
  label,
  children,
}: {
  slides: HeroSlide[];
  label: string;
  children?: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [network, setNetwork] = useState(false);
  const [failed, setFailed] = useState<Set<number>>(() => new Set());
  const [requested, setRequested] = useState<Set<number>>(
    () => new Set([0, 1]),
  );
  const touchStart = useRef<number | null>(null);

  const current = count ? Math.min(index, count - 1) : 0;
  const playing = count > 1 && !reduced && !focused && !hidden;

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

  // Decided after mount: matchMedia during render would break hydration.
  useEffect(() => {
    setNetwork(networkWanted());
  }, []);

  // Request the photo on screen and the next one; later ones wait their turn.
  useEffect(() => {
    setRequested((loaded) => {
      const want = [current, (current + 1) % Math.max(count, 1)];
      if (want.every((i) => loaded.has(i))) return loaded;
      return new Set([...loaded, ...want]);
    });
  }, [current, count]);

  // A timeout per slide (not one interval), so a swiped-to slide always gets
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

  return (
    <section
      className={`hero-stage${playing ? " is-playing" : ""}${reduced ? " is-reduced" : ""}`}
      aria-roledescription="carousel"
      aria-label={label}
      // Pause for keyboard focus (and typing in the search box), but not for
      // a mouse click on a button, or autoplay would stop for good.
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
                  {...responsiveImage(slide.image, SIZES.full)}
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
      {network && !reduced && <HeroNetwork />}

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
                aria-label={`${i + 1} / ${count}: ${slide.imageAlt}`}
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
    </section>
  );
}
