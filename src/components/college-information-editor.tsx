"use client";
import type { CollegeDetails } from "@/lib/schema";
export function CollegeInformationEditor({
  value,
  onChange,
}: {
  value: CollegeDetails;
  onChange: (v: CollegeDetails) => void;
}) {
  return (
    <>
      <fieldset className="admin-fieldset">
        <legend>Fees, eligibility & campus information</legend>
        <p className="muted">
          Every information card includes a source link. Keep fee basis and year
          in the text; do not present historical portal figures as current
          quotations.
        </p>
        {value.information.map((item, i) => (
          <div className="stream-editor-card" key={i}>
            <div className="stream-editor-toolbar">
              <strong>{item.title || "New information card"}</strong>
              <button
                className="small-button danger"
                onClick={() =>
                  onChange({
                    ...value,
                    information: value.information.filter((_, j) => i !== j),
                  })
                }
              >
                Remove card
              </button>
            </div>
            {(
              ["title", "body", "sourceLabel", "sourceUrl", "asOf"] as const
            ).map((key) => (
              <label key={key}>
                {
                  {
                    title: "Heading",
                    body: "Information",
                    sourceLabel: "Source name",
                    sourceUrl: "HTTPS source URL",
                    asOf: "Year / date context (optional)",
                  }[key]
                }
                {key === "body" ? (
                  <textarea
                    rows={5}
                    value={item[key]}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        information: value.information.map((x, j) =>
                          i === j ? { ...x, [key]: e.target.value } : x,
                        ),
                      })
                    }
                  />
                ) : (
                  <input
                    value={item[key]}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        information: value.information.map((x, j) =>
                          i === j ? { ...x, [key]: e.target.value } : x,
                        ),
                      })
                    }
                  />
                )}
              </label>
            ))}
          </div>
        ))}
        <button
          className="small-button"
          disabled={value.information.length >= 24}
          onClick={() =>
            onChange({
              ...value,
              information: [
                ...value.information,
                {
                  title: "",
                  body: "",
                  sourceLabel: "",
                  sourceUrl: "",
                  asOf: "",
                },
              ],
            })
          }
        >
          Add information card
        </button>
      </fieldset>
      <fieldset className="admin-fieldset">
        <legend>Education portal profiles</legend>
        {value.profiles.map((profile, i) => (
          <div key={i} className="detail-editor-row">
            <label>
              Portal
              <select
                value={profile.portal}
                onChange={(e) =>
                  onChange({
                    ...value,
                    profiles: value.profiles.map((p, j) =>
                      i === j
                        ? {
                            ...p,
                            portal: e.target.value as typeof profile.portal,
                          }
                        : p,
                    ),
                  })
                }
              >
                {["Collegedunia", "Shiksha", "Careers360", "CollegeDekho"].map(
                  (p) => (
                    <option key={p}>{p}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              College profile URL
              <input
                type="url"
                value={profile.url}
                onChange={(e) =>
                  onChange({
                    ...value,
                    profiles: value.profiles.map((p, j) =>
                      i === j ? { ...p, url: e.target.value } : p,
                    ),
                  })
                }
              />
            </label>
            <button
              className="small-button danger"
              onClick={() =>
                onChange({
                  ...value,
                  profiles: value.profiles.filter((_, j) => i !== j),
                })
              }
            >
              Remove
            </button>
          </div>
        ))}
        <button
          className="small-button"
          disabled={value.profiles.length >= 4}
          onClick={() =>
            onChange({
              ...value,
              profiles: [
                ...value.profiles,
                {
                  portal:
                    (
                      [
                        "Collegedunia",
                        "Shiksha",
                        "Careers360",
                        "CollegeDekho",
                      ] as const
                    ).find(
                      (p) => !value.profiles.some((x) => x.portal === p),
                    ) || "Collegedunia",
                  url: "",
                },
              ],
            })
          }
        >
          Add profile link
        </button>
      </fieldset>
      <fieldset className="admin-fieldset">
        <legend>Photograph credits</legend>
        {value.photoCredits.map((credit, i) => (
          <div className="detail-editor-row" key={i}>
            <label>
              Credit label
              <input
                value={credit.label}
                onChange={(e) =>
                  onChange({
                    ...value,
                    photoCredits: value.photoCredits.map((c, j) =>
                      i === j ? { ...c, label: e.target.value } : c,
                    ),
                  })
                }
              />
            </label>
            <label>
              Source page URL
              <input
                type="url"
                value={credit.url}
                onChange={(e) =>
                  onChange({
                    ...value,
                    photoCredits: value.photoCredits.map((c, j) =>
                      i === j ? { ...c, url: e.target.value } : c,
                    ),
                  })
                }
              />
            </label>
            <button
              className="small-button danger"
              onClick={() =>
                onChange({
                  ...value,
                  photoCredits: value.photoCredits.filter((_, j) => i !== j),
                })
              }
            >
              Remove
            </button>
          </div>
        ))}
        <button
          className="small-button"
          disabled={value.photoCredits.length >= 10}
          onClick={() =>
            onChange({
              ...value,
              photoCredits: [...value.photoCredits, { label: "", url: "" }],
            })
          }
        >
          Add photo credit
        </button>
      </fieldset>
    </>
  );
}
