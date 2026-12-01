"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { MapPin, Plus, Scale, Trash2, X } from "lucide-react";
import type { College, SiteContent } from "@/lib/schema";
import { Photo } from "./public-site";
import { SHORTLIST_LIMIT, useShortlist } from "./shortlist";

const PROGRAMME_PREVIEW = 6;
const noop = () => () => {};

export function CompareColleges({ content }: { content: SiteContent }) {
  const t = content.shortlist;
  const shortlist = useShortlist(content.colleges.map((c) => c.id));
  // The shortlist lives in this browser, so render the comparison after hydration.
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const chosen = shortlist.ids
    .map((id) => content.colleges.find((c) => c.id === id))
    .filter((c): c is College => c !== undefined);
  const available = content.colleges.filter((c) => !shortlist.has(c.id));
  const enquiry = (college: College) =>
    `/contact?${new URLSearchParams({ college: college.id })}`;
  const branches = (college: College) =>
    college.details.streams.reduce((sum, s) => sum + s.substreams.length, 0);
  const rows: [string, (college: College) => React.ReactNode][] = [
    [
      t.rowLocation,
      (c) => (
        <span className="compare-location">
          <MapPin size={14} />
          {c.location}
        </span>
      ),
    ],
    [t.rowArea, (c) => c.category],
    [t.rowAffiliation, (c) => c.affiliation.split(" • ")[0]],
    [t.rowStreams, (c) => c.details.streams.length || "—"],
    [t.rowBranches, (c) => branches(c) || "—"],
    [
      t.rowProgrammes,
      (c) => {
        const names = c.details.streams.length
          ? c.details.streams.map((s) => s.name)
          : c.courses;
        return (
          <ul className="compare-programmes">
            {names.slice(0, PROGRAMME_PREVIEW).map((name) => (
              <li key={name}>{name}</li>
            ))}
            {names.length > PROGRAMME_PREVIEW && (
              <li className="compare-more">
                +{names.length - PROGRAMME_PREVIEW} {t.more}
              </li>
            )}
          </ul>
        );
      },
    ],
  ];
  return (
    <section className="container section compare-page">
      <div className="page-heading">
        <p className="eyebrow">{t.pageEyebrow}</p>
        <h1>{t.pageTitle}</h1>
        <p className="lead">{t.pageDescription}</p>
      </div>
      <div className="compare-toolbar">
        <label className="filter-select compare-add">
          <Plus size={18} />
          <select
            aria-label={t.addCollege}
            value=""
            disabled={!hydrated || shortlist.full || !available.length}
            onChange={(event) => {
              if (event.target.value) shortlist.add(event.target.value);
            }}
          >
            <option value="">
              {shortlist.full ? t.limit : t.addCollege}
            </option>
            {available.map((college) => (
              <option key={college.id} value={college.id}>
                {college.name}
              </option>
            ))}
          </select>
        </label>
        <span className="result-count">
          {hydrated ? chosen.length : 0} / {SHORTLIST_LIMIT}
        </span>
        {hydrated && chosen.length > 0 && (
          <button
            type="button"
            className="small-button"
            onClick={() => shortlist.clear()}
          >
            <Trash2 size={15} />
            {t.clear}
          </button>
        )}
      </div>
      {!hydrated || !chosen.length ? (
        <div className="compare-empty">
          <span className="step-icon">
            <Scale />
          </span>
          <p>{t.empty}</p>
          <Link href="/colleges" className="button">
            {content.home.collegesLink}
          </Link>
        </div>
      ) : (
        <div className="compare-scroll" role="region" aria-label={t.pageTitle} tabIndex={0}>
          <table className="compare-table">
            <thead>
              <tr>
                <td />
                {chosen.map((college) => (
                  <th key={college.id} scope="col">
                    <div className="compare-head">
                      <div className="compare-photo">
                        <Photo src={college.images[0] || ""} alt={college.name} />
                        <button
                          type="button"
                          className="compare-remove"
                          aria-label={`${t.remove}: ${college.name}`}
                          title={t.remove}
                          onClick={() => shortlist.remove(college.id)}
                        >
                          <X size={16} />
                        </button>
                      </div>
                      <span className="compare-short">{college.shortName}</span>
                      <strong>{college.name}</strong>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, cell]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {chosen.map((college) => (
                    <td key={college.id}>{cell(college)}</td>
                  ))}
                </tr>
              ))}
              <tr className="compare-actions">
                <td />
                {chosen.map((college) => (
                  <td key={college.id} className="compare-action-cell">
                    <Link href={`/colleges/${college.id}`} className="button button-outline">
                      {t.viewCollege}
                    </Link>
                    <Link href={enquiry(college)} className="text-link">
                      {content.ui.enquire}
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
