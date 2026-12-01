"use client";
import type { CollegeDetails } from "@/lib/schema";
import { CollegeInformationEditor } from "./college-information-editor";
import { Plus, Trash2 } from "lucide-react";
export function CollegeDetailsEditor({
  value,
  onChange,
}: {
  value: CollegeDetails;
  onChange: (value: CollegeDetails) => void;
}) {
  const updateStream = (
    index: number,
    update: Partial<CollegeDetails["streams"][number]>,
  ) =>
    onChange({
      ...value,
      streams: value.streams.map((s, i) =>
        i === index ? { ...s, ...update } : s,
      ),
    });
  return (
    <div className="college-details-editor">
      <fieldset className="admin-fieldset">
        <legend>Detailed overview & admissions</legend>
        <p className="muted">
          These details appear on this college’s dedicated page. Use verified
          information from the institution; leave unknown details blank.
        </p>
        <label>
          Detailed overview
          <textarea
            rows={6}
            maxLength={8000}
            value={value.overview}
            onChange={(e) => onChange({ ...value, overview: e.target.value })}
          />
        </label>
        <label>
          Admission guidance
          <textarea
            rows={5}
            maxLength={8000}
            value={value.admissions}
            onChange={(e) => onChange({ ...value, admissions: e.target.value })}
          />
        </label>
      </fieldset>
      <fieldset className="admin-fieldset">
        <legend>College facts</legend>
        <p className="muted">
          Optional facts such as campus address, institution status, or approved
          qualifications.
        </p>
        {value.facts.map((f, i) => (
          <div className="detail-editor-row" key={i}>
            <label>
              Fact label
              <input
                value={f.label}
                onChange={(e) =>
                  onChange({
                    ...value,
                    facts: value.facts.map((x, j) =>
                      j === i ? { ...x, label: e.target.value } : x,
                    ),
                  })
                }
              />
            </label>
            <label>
              Fact value
              <input
                value={f.value}
                onChange={(e) =>
                  onChange({
                    ...value,
                    facts: value.facts.map((x, j) =>
                      j === i ? { ...x, value: e.target.value } : x,
                    ),
                  })
                }
              />
            </label>
            <button
              className="small-button danger"
              aria-label={`Remove fact ${i + 1}`}
              onClick={() =>
                onChange({
                  ...value,
                  facts: value.facts.filter((_, j) => j !== i),
                })
              }
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button
          className="small-button"
          disabled={value.facts.length >= 12}
          onClick={() =>
            onChange({
              ...value,
              facts: [...value.facts, { label: "", value: "" }],
            })
          }
        >
          Add fact
        </button>
      </fieldset>
      <fieldset className="admin-fieldset">
        <legend>Streams & sub-streams</legend>
        <p className="muted">
          Add the main subject (for example CSE) as a stream, enter B.Tech as
          the qualification, then add its listed specialisations (for example
          CSE with AI & ML). Names must be unique. All entries are saved with
          the main Save changes button.
        </p>
        {value.streams.map((stream, i) => (
          <div className="stream-editor-card" key={i}>
            <div className="stream-editor-toolbar">
              <strong>{stream.name || "New programme stream"}</strong>
              <div>
                {i > 0 && (
                  <button
                    className="small-button"
                    onClick={() => {
                      const next = [...value.streams];
                      [next[i - 1], next[i]] = [next[i], next[i - 1]];
                      onChange({ ...value, streams: next });
                    }}
                  >
                    Move up
                  </button>
                )}
                <button
                  className="small-button danger"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Remove ${stream.name || "this stream"} and its branches from the editor?`,
                      )
                    )
                      onChange({
                        ...value,
                        streams: value.streams.filter((_, j) => j !== i),
                      });
                  }}
                >
                  Remove stream
                </button>
              </div>
            </div>
            <label>
              Main stream / subject
              <input
                value={stream.name}
                placeholder="e.g. B.Tech — Engineering"
                onChange={(e) => updateStream(i, { name: e.target.value })}
              />
            </label>
            <div className="form-row">
              <label>
                Qualification
                <input
                  value={stream.level}
                  placeholder="e.g. B.Tech"
                  maxLength={120}
                  onChange={(e) => updateStream(i, { level: e.target.value })}
                />
              </label>
              <label>
                Duration / entry route
                <input
                  value={stream.duration}
                  placeholder="Enter only verified details"
                  maxLength={120}
                  onChange={(e) =>
                    updateStream(i, { duration: e.target.value })
                  }
                />
              </label>
            </div>
            <label>
              Programme description
              <textarea
                rows={3}
                value={stream.description}
                maxLength={8000}
                onChange={(e) =>
                  updateStream(i, { description: e.target.value })
                }
              />
            </label>
            <h4>Branches / specialisations</h4>
            {stream.substreams.map((branch, j) => (
              <div className="substream-editor" key={j}>
                <div className="detail-editor-row">
                  <label>
                    Sub-stream name
                    <input
                      value={branch.name}
                      placeholder="e.g. Computer Science & Engineering"
                      onChange={(e) =>
                        updateStream(i, {
                          substreams: stream.substreams.map((b, k) =>
                            k === j ? { ...b, name: e.target.value } : b,
                          ),
                        })
                      }
                    />
                  </label>
                  <button
                    className="small-button danger"
                    aria-label={`Remove sub-stream ${j + 1} from ${stream.name}`}
                    onClick={() =>
                      updateStream(i, {
                        substreams: stream.substreams.filter((_, k) => k !== j),
                      })
                    }
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <label>
                  Sub-stream details (optional)
                  <textarea
                    rows={2}
                    value={branch.description}
                    maxLength={8000}
                    onChange={(e) =>
                      updateStream(i, {
                        substreams: stream.substreams.map((b, k) =>
                          k === j ? { ...b, description: e.target.value } : b,
                        ),
                      })
                    }
                  />
                </label>
              </div>
            ))}
            <button
              className="small-button"
              disabled={stream.substreams.length >= 50}
              onClick={() =>
                updateStream(i, {
                  substreams: [
                    ...stream.substreams,
                    { name: "", description: "" },
                  ],
                })
              }
            >
              Add sub-stream
            </button>
          </div>
        ))}
        <button
          className="button"
          disabled={value.streams.length >= 30}
          onClick={() =>
            onChange({
              ...value,
              streams: [
                ...value.streams,
                {
                  name: "",
                  level: "",
                  duration: "",
                  description: "",
                  substreams: [],
                },
              ],
            })
          }
        >
          <Plus size={17} />
          Add programme stream
        </button>
      </fieldset>
      <CollegeInformationEditor value={value} onChange={onChange} />
      <fieldset className="admin-fieldset">
        <legend>Official information sources</legend>
        <p className="muted">
          Link to the college’s official programme pages so students can check
          current details.
        </p>
        {value.sources.map((source, i) => (
          <div className="detail-editor-row" key={i}>
            <label>
              Source label
              <input
                value={source.label}
                onChange={(e) =>
                  onChange({
                    ...value,
                    sources: value.sources.map((s, j) =>
                      i === j ? { ...s, label: e.target.value } : s,
                    ),
                  })
                }
              />
            </label>
            <label>
              HTTPS URL
              <input
                type="url"
                value={source.url}
                onChange={(e) =>
                  onChange({
                    ...value,
                    sources: value.sources.map((s, j) =>
                      i === j ? { ...s, url: e.target.value } : s,
                    ),
                  })
                }
              />
            </label>
            <button
              className="small-button danger"
              aria-label={`Remove source ${i + 1}`}
              onClick={() =>
                onChange({
                  ...value,
                  sources: value.sources.filter((_, j) => j !== i),
                })
              }
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button
          className="small-button"
          disabled={value.sources.length >= 20}
          onClick={() =>
            onChange({
              ...value,
              sources: [...value.sources, { label: "", url: "" }],
            })
          }
        >
          Add source
        </button>
      </fieldset>
    </div>
  );
}
