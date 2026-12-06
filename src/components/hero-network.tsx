"use client";
import { useEffect, useRef } from "react";

/**
 * Animated "constellation" background for the home hero: drifting dots that
 * join with fine lines when they come near each other, gently pushed away by
 * the cursor, with a small burst of dots on click. Drawn on one canvas in the
 * site's champagne gold so it sits quietly on the navy hero.
 *
 * Load it through `HeroNetworkLazy` (hero-slider.tsx), which skips devices
 * that would not run it. The guards are repeated here as the final word.
 *
 * Cost control:
 * - particle count scales with width, capped lower on phones (the linking
 *   pass is O(n²), so fewer particles saves more than proportionally);
 * - 30 fps on desktop, 20 fps on phones, device pixel ratio 1 on phones;
 * - nothing is drawn while the hero is off screen or the tab is hidden;
 * - no animation at all with prefers-reduced-motion or on 4-core-or-less devices.
 */

type Particle = { x: number; y: number; vx: number; vy: number; r: number };

const COUNT_BASE = 95; // particles at 1280 px wide; scales with width
const DESKTOP_MAX = 90;
const MOBILE_MAX = 22;
const LINK_DIST = 170;
const LINK_DIST_SQ = LINK_DIST * LINK_DIST;
const REPULSE_DIST = 140;
const REPULSE_DIST_SQ = REPULSE_DIST * REPULSE_DIST;
const MAX_PARTICLES = 130;
const DOT_COLOR = "226,199,140"; // champagne gold (--gold-300 family)
const LINE_COLOR = "212,176,106"; // --gold-400
const FRAME_MS = 1000 / 30;
const MOBILE_FRAME_MS = 1000 / 20;

/** Would the network animate on this device? (Mirrored in hero-slider.tsx.) */
function heroNetworkSupported() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return false;
  return (navigator.hardwareConcurrency ?? 8) > 4;
}

export function HeroNetwork() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!heroNetworkSupported()) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: true, desynchronized: true });
    if (!canvas || !ctx) return;

    const isTouch = window.matchMedia("(hover: none)").matches;
    const isSmall = window.matchMedia("(max-width: 768px)").matches;
    const frameBudget = isSmall ? MOBILE_FRAME_MS : FRAME_MS;
    const rand = (min: number, max: number) => Math.random() * (max - min) + min;

    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let raf = 0;
    let lastFrame = 0;
    let onScreen = false;
    let visible = false;
    // Cached box: reading it inside mousemove would force a layout per event.
    let rect = { left: 0, top: 0, width: 0, height: 0 };
    const mouse = { x: -9999, y: -9999, active: false };

    const measureRect = () => {
      const r = canvas.getBoundingClientRect();
      rect = { left: r.left, top: r.top, width: r.width, height: r.height };
    };

    const build = () => {
      const target = Math.round((COUNT_BASE * Math.max(width, 1)) / 1280);
      const max = isSmall ? MOBILE_MAX : DESKTOP_MAX;
      const count = Math.max(isSmall ? 18 : 30, Math.min(target, max));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: rand(-0.45, 0.45),
        vy: rand(-0.45, 0.45),
        r: rand(1.3, 2.9),
      }));
    };

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const sameSize =
        Math.round(box.width) === Math.round(width) &&
        Math.round(box.height) === Math.round(height);
      width = box.width;
      height = box.height;
      const dpr = isSmall ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      measureRect();
      // Keep the existing field on no-op resizes (e.g. mobile URL bar).
      if (!sameSize || !particles.length) build();
    };

    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      if (!visible || now - lastFrame < frameBudget) return;
      lastFrame = now;
      ctx.clearRect(0, 0, width, height);

      // All dots share one colour: one path, one fill.
      ctx.fillStyle = `rgba(${DOT_COLOR},0.85)`;
      ctx.beginPath();
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -20) p.x = width + 20;
        else if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        else if (p.y > height + 20) p.y = -20;
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0 && d2 < REPULSE_DIST_SQ) {
            const dist = Math.sqrt(d2);
            const force = (REPULSE_DIST - dist) / REPULSE_DIST;
            p.x += (dx / dist) * force * 2.2;
            p.y += (dy / dist) * force * 2.2;
          }
        }
        ctx.moveTo(p.x + p.r, p.y);
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      }
      ctx.fill();

      // The "sticks": a line between every pair closer than LINK_DIST, fading
      // with distance. Squared distances skip a sqrt for most pairs.
      ctx.lineWidth = 1.3;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 >= LINK_DIST_SQ) continue;
          const alpha = (1 - Math.sqrt(d2) / LINK_DIST) * 0.5;
          ctx.strokeStyle = `rgba(${LINE_COLOR},${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    };

    const inside = (x: number, y: number) =>
      x >= 0 && x <= rect.width && y >= 0 && y <= rect.height;
    const onMove = (event: MouseEvent) => {
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      mouse.active = inside(x, y);
      if (mouse.active) {
        mouse.x = x;
        mouse.y = y;
      }
    };
    const onLeave = () => {
      mouse.active = false;
    };
    const onClick = (event: MouseEvent) => {
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (!inside(x, y)) return;
      for (let k = 0; k < 4; k++)
        particles.push({
          x,
          y,
          vx: rand(-1.2, 1.2),
          vy: rand(-1.2, 1.2),
          r: rand(1.3, 2.9),
        });
      if (particles.length > MAX_PARTICLES)
        particles.splice(0, particles.length - MAX_PARTICLES);
    };
    let rectQueued = false;
    const onScroll = () => {
      if (!onScreen || rectQueued) return;
      rectQueued = true;
      requestAnimationFrame(() => {
        rectQueued = false;
        measureRect();
      });
    };

    // Start in an idle gap so it never competes with hydration.
    const start = () => {
      resize();
      raf = requestAnimationFrame(step);
    };
    const idle = typeof window.requestIdleCallback === "function";
    const startHandle = idle
      ? window.requestIdleCallback(start, { timeout: 1500 })
      : window.setTimeout(start, 200);

    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(canvas);
    const intersection = new IntersectionObserver(
      (entries) => {
        onScreen = entries[0]?.isIntersecting ?? false;
        visible = onScreen && !document.hidden;
      },
      { rootMargin: "120px" },
    );
    intersection.observe(canvas);
    const onVisibility = () => {
      visible = onScreen && !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);
    if (!isTouch) {
      window.addEventListener("mousemove", onMove, { passive: true });
      window.addEventListener("mouseout", onLeave, { passive: true });
      window.addEventListener("click", onClick, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    return () => {
      if (idle) window.cancelIdleCallback(startHandle);
      else window.clearTimeout(startHandle);
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      if (!isTouch) {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseout", onLeave);
        window.removeEventListener("click", onClick);
        window.removeEventListener("scroll", onScroll);
      }
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-network" aria-hidden="true" />;
}
