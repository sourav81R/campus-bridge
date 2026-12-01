import type { College, SiteContent } from "@/lib/schema";
import { Building2 } from "lucide-react";
export function CollegeInformation({
  college,
  content,
}: {
  college: College;
  content: SiteContent;
}) {
  const t = content.collegeDetailPage;
  if (!college.details.information.length) return null;
  return (
    <section id="college-information" className="college-section">
      <div className="detail-section-title">
        <span className="detail-section-icon">
          <Building2 size={25} />
        </span>
        <div>
          <p className="eyebrow">{t.informationTab}</p>
          <h2>{t.informationTitle}</h2>
        </div>
      </div>
      <p>{t.informationDescription}</p>
      <div className="college-information-grid">
        {college.details.information.map((item, i) => (
          <article
            className="college-information-card"
            key={`${item.title}-${i}`}
          >
            <h3>{item.title}</h3>
            <p className="preserve-lines">{item.body}</p>
            <div className="information-source">
              <span>{item.sourceLabel}</span>
              {item.asOf && <span>{item.asOf}</span>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
