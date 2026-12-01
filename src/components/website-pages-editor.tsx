"use client";
import { useState } from "react";
import Link from "next/link";
import type { SiteContent } from "@/lib/schema";
import { emptyLayout, pageSections } from "@/lib/page-builder";
import { PageLayoutEditor } from "./page-layout-editor";

type Editor = SiteContent["editor"];

export function WebsitePagesEditor({
  editor,
  onChange,
  upload,
}: {
  editor: Editor;
  onChange: (editor: Editor) => void;
  upload: (file: File) => Promise<string>;
}) {
  const [selected, setSelected] = useState("home");
  const [slug, setSlug] = useState("");
  const [error, setError] = useState("");
  const fields = {
    home: "Home",
    about: "About us",
    colleges: "Colleges",
    gallery: "Gallery",
    contact: "Contact",
  };
  const isBuiltIn = Object.hasOwn(fields, selected);
  const custom = editor.pages.find((page) => page.slug === selected);
  const savePage = (patch: Partial<Editor["pages"][number]>) =>
    onChange({
      ...editor,
      pages: editor.pages.map((page) =>
        page.slug === selected ? { ...page, ...patch } : page,
      ),
    });
  return (
    <div className="admin-section">
      <fieldset className="admin-fieldset">
        <legend>Pages</legend>
        <label>
          Page to edit
          <select
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
          >
            {Object.entries(fields).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
            {editor.pages.map((page) => (
              <option key={page.slug} value={page.slug}>
                {page.title} {page.published ? "" : "(draft)"}
              </option>
            ))}
          </select>
        </label>
        <label>
          New page address
          <input
            placeholder="e.g. scholarships"
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
          />
        </label>
        <button
          className="small-button"
          disabled={editor.pages.length >= 20}
          onClick={() => {
            const next = slug.trim().toLowerCase();
            if (
              !/^[a-z0-9][a-z0-9-]{0,79}$/.test(next) ||
              [
                "home",
                "about",
                "colleges",
                "gallery",
                "contact",
                "college",
                "admin",
                "api",
                "compare",
                "constructor",
                "prototype",
              ].includes(next) ||
              editor.pages.some((page) => page.slug === next)
            ) {
              setError(
                "Enter a new address using lowercase letters, numbers and hyphens.",
              );
              return;
            }
            onChange({
              ...editor,
              pages: [
                ...editor.pages,
                {
                  slug: next,
                  title: next.replace(/-/g, " "),
                  description: "",
                  published: false,
                  navigation: true,
                },
              ],
            });
            setSelected(next);
            setSlug("");
            setError("");
          }}
        >
          Add page
        </button>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
      </fieldset>
      {custom && (
        <fieldset className="admin-fieldset">
          <legend>Page settings</legend>
          <p>
            Page address <code>/{custom.slug}</code>
          </p>
          {custom.published && (
            <Link
              className="text-link"
              href={`/${custom.slug}`}
              target="_blank"
            >
              Open published page
            </Link>
          )}
          <label>
            Page title
            <input
              value={custom.title}
              maxLength={120}
              onChange={(event) => savePage({ title: event.target.value })}
            />
          </label>
          <label>
            Search description
            <textarea
              rows={3}
              value={custom.description}
              maxLength={300}
              onChange={(event) =>
                savePage({ description: event.target.value })
              }
            />
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={custom.published}
              onChange={(event) =>
                savePage({ published: event.target.checked })
              }
            />
            Publish page on save
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={custom.navigation}
              onChange={(event) =>
                savePage({ navigation: event.target.checked })
              }
            />
            Show in navigation when published
          </label>
          <button
            className="small-button danger"
            onClick={() => {
              if (
                !window.confirm(
                  `Delete “${custom.title}” and all of its sections on the next save?`,
                )
              )
                return;
              const layouts = { ...editor.layouts };
              delete layouts[custom.slug];
              onChange({
                ...editor,
                layouts,
                pages: editor.pages.filter((page) => page.slug !== custom.slug),
              });
              setSelected("home");
            }}
          >
            Delete page
          </button>
        </fieldset>
      )}
      <PageLayoutEditor
        key={selected}
        layout={editor.layouts[selected] ?? emptyLayout}
        builtIns={
          isBuiltIn ? pageSections[selected as keyof typeof fields] : []
        }
        upload={upload}
        onChange={(layout) =>
          onChange({
            ...editor,
            layouts: { ...editor.layouts, [selected]: layout },
          })
        }
      />
    </div>
  );
}
