import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import {
  arrangedSections,
  type ContentSection,
  type PageLayout,
} from "@/lib/page-builder";

export function EditableLayout({
  layout,
  builtIns,
}: {
  layout?: PageLayout;
  builtIns: Record<string, ReactNode>;
}) {
  const sections = new Map(
    layout?.sections.map((section) => [section.id, section]),
  );
  return arrangedSections(layout, Object.keys(builtIns)).map((key) => {
    if (layout?.hidden.includes(key)) return null;
    const section = sections.get(key);
    if (section)
      return section.visible ? (
        <CustomSection key={key} section={section} />
      ) : null;
    return <Fragment key={key}>{builtIns[key]}</Fragment>;
  });
}

function CustomSection({ section }: { section: ContentSection }) {
  return (
    <section className={`container section cms-section cms-${section.style}`}>
      <div className="cms-section-inner">
        <div className="cms-section-copy">
          {section.title && <h2>{section.title}</h2>}
          {section.body && <p className="preserve-lines">{section.body}</p>}
          {section.buttonLabel && section.buttonHref && (
            <Link className="button" href={section.buttonHref}>
              {section.buttonLabel}
            </Link>
          )}
        </div>
        {section.image && (
          <img src={section.image} alt={section.alt} loading="lazy" />
        )}
      </div>
    </section>
  );
}
