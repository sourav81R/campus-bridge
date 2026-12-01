"use client";
import { useEffect, useRef, useState } from "react";
import {
  arrangedSections,
  type ContentSection,
  type PageLayout,
} from "@/lib/page-builder";

type Upload = (file: File) => Promise<string>;

export function MediaField({
  label,
  value,
  onChange,
  upload,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  upload: Upload;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const apply = useRef(onChange);
  const mounted = useRef(false);
  useEffect(() => {
    apply.current = onChange;
  }, [onChange]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return (
    <div className="cms-media-field">
      <label>
        {label}
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={busy}
        />
      </label>
      {value && <img src={value} alt="" loading="lazy" />}
      <label>
        Upload {label.toLowerCase()}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={async (event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!file) return;
            setBusy(true);
            setError("");
            try {
              const url = await upload(file);
              if (mounted.current) apply.current(url);
            } catch (cause) {
              setError(
                cause instanceof Error ? cause.message : "Upload failed.",
              );
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      {value && (
        <button
          type="button"
          className="small-button"
          onClick={() => onChange("")}
          disabled={busy}
        >
          Remove image
        </button>
      )}
      {busy && <p role="status">Uploading image…</p>}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function PageLayoutEditor({
  layout,
  builtIns,
  onChange,
  upload,
}: {
  layout: PageLayout;
  builtIns: readonly (readonly [string, string])[];
  onChange: (layout: PageLayout) => void;
  upload: Upload;
}) {
  const order = arrangedSections(
    layout,
    builtIns.map(([key]) => key),
  );
  const updateSection = (id: string, update: Partial<ContentSection>) =>
    onChange({
      ...layout,
      sections: layout.sections.map((section) =>
        section.id === id ? { ...section, ...update } : section,
      ),
    });
  function move(index: number, direction: number) {
    const next = [...order];
    [next[index], next[index + direction]] = [
      next[index + direction],
      next[index],
    ];
    onChange({ ...layout, order: next });
  }
  return (
    <fieldset className="admin-fieldset">
      <legend>Page sections</legend>
      <p>
        Reorder sections, hide built-in sections, or add your own. Changes go
        live when you save.
      </p>
      {order.map((key, index) => {
        const custom = layout.sections.find((section) => section.id === key);
        const title =
          custom?.title ||
          builtIns.find(([id]) => id === key)?.[1] ||
          "Untitled section";
        return (
          <details key={key} className="cms-editor-item">
            <summary>
              {title}
              {(custom ? !custom.visible : layout.hidden.includes(key)) &&
                " · Hidden"}
            </summary>
            <div className="cms-editor-actions">
              <button
                className="small-button"
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                Move up
              </button>
              <button
                className="small-button"
                disabled={index === order.length - 1}
                onClick={() => move(index, 1)}
              >
                Move down
              </button>
              {custom && (
                <button
                  className="small-button danger"
                  onClick={() =>
                    onChange({
                      ...layout,
                      order: order.filter((id) => id !== key),
                      sections: layout.sections.filter(
                        (item) => item.id !== key,
                      ),
                    })
                  }
                >
                  Delete section
                </button>
              )}
            </div>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={custom ? custom.visible : !layout.hidden.includes(key)}
                onChange={(event) => {
                  const visible = event.target.checked;
                  if (custom) updateSection(key, { visible });
                  else
                    onChange({
                      ...layout,
                      hidden: visible
                        ? layout.hidden.filter((id) => id !== key)
                        : [...layout.hidden, key],
                    });
                }}
              />
              Show section
            </label>
            {custom && (
              <>
                <label>
                  Heading
                  <input
                    value={custom.title}
                    maxLength={160}
                    onChange={(event) =>
                      updateSection(key, { title: event.target.value })
                    }
                  />
                </label>
                <label>
                  Text
                  <textarea
                    value={custom.body}
                    rows={4}
                    maxLength={8000}
                    onChange={(event) =>
                      updateSection(key, { body: event.target.value })
                    }
                  />
                </label>
                <MediaField
                  label="Section image"
                  value={custom.image}
                  upload={upload}
                  onChange={(image) => updateSection(key, { image })}
                />
                <label>
                  Image description
                  <input
                    value={custom.alt}
                    maxLength={220}
                    onChange={(event) =>
                      updateSection(key, { alt: event.target.value })
                    }
                  />
                </label>
                <label>
                  Button label
                  <input
                    value={custom.buttonLabel}
                    maxLength={120}
                    onChange={(event) =>
                      updateSection(key, { buttonLabel: event.target.value })
                    }
                  />
                </label>
                <label>
                  Button destination
                  <input
                    value={custom.buttonHref}
                    placeholder="/contact"
                    onChange={(event) =>
                      updateSection(key, { buttonHref: event.target.value })
                    }
                  />
                </label>
                <label>
                  Layout
                  <select
                    value={custom.style}
                    onChange={(event) =>
                      updateSection(key, {
                        style: event.target.value as ContentSection["style"],
                      })
                    }
                  >
                    <option value="plain">Stacked</option>
                    <option value="panel">Panel</option>
                    <option value="split">Side by side</option>
                  </select>
                </label>
              </>
            )}
          </details>
        );
      })}
      <button
        className="small-button"
        disabled={layout.sections.length >= 24}
        onClick={() =>
          onChange({
            ...layout,
            sections: [
              ...layout.sections,
              {
                id: crypto.randomUUID(),
                title: "New section",
                body: "",
                image: "",
                alt: "",
                buttonLabel: "",
                buttonHref: "",
                style: "plain",
                visible: true,
              },
            ],
          })
        }
      >
        Add section
      </button>
    </fieldset>
  );
}
