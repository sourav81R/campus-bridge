"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

/** Show the button once the visitor is this far down the page. */
const SHOW_AFTER = 480;
const RING = 2 * Math.PI * 22; // circumference of the progress ring (r = 22)

/**
 * Floating "back to top" button, bottom-left (the WhatsApp button holds the
 * bottom-right). It appears after scrolling down, and its gold ring fills
 * with reading progress. Smooth scroll unless the visitor prefers reduced
 * motion. When used from the keyboard, focus moves to the top of the page
 * too, so the next Tab starts from the header.
 */
export function BackToTop({ label }: { label: string }) {
  const [visible, setVisible] = useState(false);
  const ring = useRef<SVGCircleElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      setVisible(y > SHOW_AFTER);
      // Written straight to the DOM: no re-render per scroll frame.
      const progress = max > 0 ? Math.min(1, y / max) : 0;
      ring.current?.style.setProperty(
        "stroke-dashoffset",
        String(RING * (1 - progress)),
      );
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <button
      type="button"
      className={`back-to-top${visible ? " is-visible" : ""}`}
      aria-label={label}
      title={label}
      // Hidden buttons stay out of the tab order and the accessibility tree.
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      onClick={(event) => {
        const reduce = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        // detail 0 = keyboard activation: move focus to the top as well.
        if (event.detail === 0) {
          const target = document.querySelector<HTMLElement>(
            "header a, header button, main",
          );
          target?.focus({ preventScroll: true });
        }
      }}
    >
      <svg className="back-to-top-ring" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="22" />
        <circle
          ref={ring}
          className="back-to-top-progress"
          cx="24"
          cy="24"
          r="22"
          strokeDasharray={RING}
          strokeDashoffset={RING}
        />
      </svg>
      <ArrowUp size={20} aria-hidden="true" />
    </button>
  );
}
