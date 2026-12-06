"use client";
import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Heart, Scale, X } from "lucide-react";
import type { SiteContent } from "@/lib/schema";
import { responsiveImage } from "@/lib/image-sizes";

/*
 * The shortlist is a per-device convenience kept in localStorage. Storage can
 * be unavailable (private mode, blocked site data), so every access is
 * guarded and the site works without it.
 */
const KEY = "campusbridge-shortlist";
const EVENT = "campusbridge-shortlist";
export const SHORTLIST_LIMIT = 4;
const EMPTY: string[] = [];
let cache: { raw: string | null; ids: string[] } = { raw: null, ids: EMPTY };

function read(): string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return cache.ids;
  }
  if (raw === cache.raw) return cache.ids;
  let ids: string[] = EMPTY;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed))
      ids = parsed
        .filter((id): id is string => typeof id === "string" && /^[a-z0-9-]{1,100}$/.test(id))
        .slice(0, SHORTLIST_LIMIT);
  } catch {
    ids = EMPTY;
  }
  cache = { raw, ids };
  return ids;
}
function write(ids: string[]) {
  const raw = JSON.stringify(ids);
  try {
    window.localStorage.setItem(KEY, raw);
    cache = { raw, ids };
  } catch {
    // Storage blocked: keep the shortlist for this page view only.
    cache = { raw: cache.raw, ids };
  }
  window.dispatchEvent(new Event(EVENT));
}
function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useShortlist(validIds?: string[]) {
  const stored = useSyncExternalStore(subscribe, read, () => EMPTY);
  const ids = validIds
    ? stored.filter((id) => validIds.includes(id))
    : stored;
  return {
    ids,
    has: (id: string) => ids.includes(id),
    full: ids.length >= SHORTLIST_LIMIT,
    toggle(id: string) {
      const current = read();
      if (current.includes(id)) write(current.filter((x) => x !== id));
      else if (current.length < SHORTLIST_LIMIT) write([...current, id]);
    },
    add(id: string) {
      const current = read();
      if (!current.includes(id) && current.length < SHORTLIST_LIMIT)
        write([...current, id]);
    },
    remove(id: string) {
      write(read().filter((x) => x !== id));
    },
    clear() {
      write([]);
    },
  };
}

export function ShortlistToggle({
  id,
  name,
  content,
  className = "",
}: {
  id: string;
  name: string;
  content: SiteContent;
  className?: string;
}) {
  const shortlist = useShortlist();
  const active = shortlist.has(id);
  const t = content.shortlist;
  const disabled = !active && shortlist.full;
  return (
    <button
      type="button"
      className={`shortlist-toggle${active ? " is-active" : ""} ${className}`}
      aria-pressed={active}
      aria-label={`${active ? t.remove : t.add}: ${name}`}
      title={disabled ? t.limit : active ? t.remove : t.add}
      disabled={disabled}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        shortlist.toggle(id);
      }}
    >
      <Heart size={17} fill={active ? "currentColor" : "none"} />
    </button>
  );
}

/** Header link showing how many colleges are shortlisted. */
export function ShortlistLink({ content }: { content: SiteContent }) {
  const { ids } = useShortlist(content.colleges.map((c) => c.id));
  return (
    <Link
      href="/compare"
      className="shortlist-link"
      aria-label={`${content.shortlist.label}: ${ids.length}`}
      title={content.shortlist.label}
    >
      <Heart size={18} fill={ids.length ? "currentColor" : "none"} />
      {ids.length > 0 && <span className="shortlist-count">{ids.length}</span>}
    </Link>
  );
}

/** Floating tray shown while colleges are shortlisted (hidden on /compare). */
export function ShortlistBar({ content }: { content: SiteContent }) {
  const shortlist = useShortlist(content.colleges.map((c) => c.id));
  if (!shortlist.ids.length) return null;
  const t = content.shortlist;
  const chosen = shortlist.ids
    .map((id) => content.colleges.find((c) => c.id === id))
    .filter((c) => c !== undefined);
  return (
    <aside className="shortlist-bar" aria-label={t.label}>
      <div className="shortlist-bar-faces">
        {chosen.map((college) => (
          <span key={college.id} className="shortlist-face" title={college.name}>
            {college.images[0] ? (
              <img
                src={college.images[0]}
                {...responsiveImage(college.images[0], "48px")}
                alt=""
                decoding="async"
              />
            ) : (
              college.shortName.slice(0, 2)
            )}
          </span>
        ))}
      </div>
      <p>
        <strong>{chosen.length}</strong> {t.barTitle}
      </p>
      <Link href="/compare" className="button button-lime shortlist-bar-cta">
        <Scale size={17} />
        {t.compare}
      </Link>
      <button
        type="button"
        className="shortlist-bar-clear"
        onClick={() => shortlist.clear()}
        aria-label={t.clear}
        title={t.clear}
      >
        <X size={17} />
      </button>
    </aside>
  );
}
