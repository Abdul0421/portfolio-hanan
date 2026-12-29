"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Upload, X, ArrowUp } from "lucide-react";
import type { Project, ProjectLook, Shot } from "@/lib/types";
import { compressImageForUpload } from "./imageCompress";
import s from "./Admin.module.css";

const LOOK_PRESETS: Array<{ name: string; look: ProjectLook }> = [
  { name: "Emerald Telemetry", look: { bg: "#062c22", fg: "#f2fbf8", glow: "#10b981", dark: true } },
  { name: "Cobalt Vision", look: { bg: "#10214a", fg: "#f3f6ff", glow: "#3b82f6", dark: true } },
  { name: "Deep Amethyst", look: { bg: "#201338", fg: "#f6f2ff", glow: "#a855f7", dark: true } },
  { name: "Obsidian Steel", look: { bg: "#151822", fg: "#f1f3f8", glow: "#8b98b8", dark: true } },
  { name: "Warm Limestone", look: { bg: "#e8e2d5", fg: "#1b1814", glow: "#d97706", dark: false } },
  { name: "Crisp Mist", look: { bg: "#e2e8f5", fg: "#131929", glow: "#4f46e5", dark: false } },
];

type Props = {
  project: Project | null;
  onClose: () => void;
  onSaved: (project: Project, isNew: boolean) => void;
};

export function ProjectEditorModal({ project, onClose, onSaved }: Props) {
  const isNew = !project;
  const [title, setTitle] = useState(project?.title ?? "");
  const [slug, setSlug] = useState(project?.slug ?? "");
  const [kind, setKind] = useState(project?.kind ?? "Web App");
  const [summary, setSummary] = useState(project?.summary ?? "");
  const [intro, setIntro] = useState(project?.intro ?? "");
  const [stackText, setStackText] = useState(project?.stack.join(", ") ?? "");
  const [live, setLive] = useState(project?.live ?? "");
  const [code, setCode] = useState(project?.code ?? "");
  const [published, setPublished] = useState(project?.published ?? true);
  const [featured, setFeatured] = useState(project?.featured ?? true);
  const [interactive, setInteractive] = useState<"prodsens" | "none">(
    project?.interactive === "prodsens" ? "prodsens" : "none",
  );
  const [look, setLook] = useState<ProjectLook>(project?.look ?? LOOK_PRESETS[1].look);
  const [shots, setShots] = useState<Shot[]>(project?.shots ?? []);
  const [did, setDid] = useState<string[]>(project?.did.length ? project.did : [""]);

  const [externalUrl, setExternalUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleImageFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError("");
    setUploading(true);
    try {
      const added: Shot[] = [];
      for (const rawFile of Array.from(files)) {
        const { file, width, height } = await compressImageForUpload(rawFile);
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: form });
        const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
        if (!res.ok || !data.url) {
          throw new Error(data.error || "Image upload failed.");
        }
        added.push({
          src: data.url,
          width,
          height,
          alt: `${title || "Project"} screenshot`,
        });
      }
      setShots((prev) => [...prev, ...added]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload image.");
    } finally {
      setUploading(false);
    }
  };

  const addExternalShot = () => {
    const url = externalUrl.trim();
    if (!url) return;
    setShots((prev) => [
      ...prev,
      { src: url, width: 1440, height: 900, alt: `${title || "Project"} preview` },
    ]);
    setExternalUrl("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please enter a project title.");
      return;
    }
    setError("");
    setSaving(true);

    const payload = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      kind: kind.trim() || "Web App",
      summary: summary.trim(),
      intro: intro.trim(),
      stack: stackText
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      live: live.trim(),
      code: code.trim(),
      published,
      featured,
      interactive: interactive === "prodsens" ? "prodsens" : null,
      look,
      shots,
      did: did.map((item) => item.trim()).filter(Boolean),
    };

    try {
      const endpoint = isNew ? "/api/projects" : `/api/projects/${project.id}`;
      const method = isNew ? "POST" : "PUT";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { project?: Project; error?: string };
      if (!res.ok || !data.project) {
        setError(data.error || "Could not save project.");
        setSaving(false);
        return;
      }
      onSaved(data.project, isNew);
    } catch {
      setError("Network error while saving project.");
      setSaving(false);
    }
  };

  return (
    <div
      className={s.modalOverlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-editor-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className={s.modalPanel} onSubmit={handleSubmit}>
        <div className={s.modalHeader}>
          <h2 id="project-editor-title" style={{ fontSize: 22 }}>
            {isNew ? "New project" : `Edit ${project.title}`}
          </h2>
          <button type="button" className={s.iconBtn} onClick={onClose} aria-label="Close editor">
            <X size={18} />
          </button>
        </div>

        <div className={s.modalBody}>
          {error && (
            <div className={`${s.banner} ${s.bannerError}`} role="alert" style={{ marginBottom: 0 }}>
              {error}
            </div>
          )}

          <div className={s.formGrid}>
            <div className={s.field}>
              <label htmlFor="proj-title" className={s.label}>
                Project title
              </label>
              <input
                id="proj-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. SafetyWatch AI"
                className={s.input}
              />
            </div>

            <div className={s.field}>
              <label htmlFor="proj-kind" className={s.label}>
                Category / Kind
              </label>
              <input
                id="proj-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
                placeholder="e.g. AI & HSE Monitoring"
                className={s.input}
              />
            </div>

            <div className={s.field}>
              <label htmlFor="proj-slug" className={s.label}>
                URL slug (optional)
              </label>
              <input
                id="proj-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated from title"
                className={s.input}
              />
            </div>

            <div className={s.field}>
              <label htmlFor="proj-stack" className={s.label}>
                Tech stack (comma separated)
              </label>
              <input
                id="proj-stack"
                value={stackText}
                onChange={(e) => setStackText(e.target.value)}
                placeholder="Next.js, YOLOv8, Python, ESP32"
                className={s.input}
              />
            </div>

            <div className={`${s.field} ${s.fieldFull}`}>
              <label htmlFor="proj-summary" className={s.label}>
                Card summary (shown on the stacked project card)
              </label>
              <textarea
                id="proj-summary"
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="One crisp sentence summarizing what this project solves and delivers."
                className={s.textarea}
              />
            </div>

            <div className={`${s.field} ${s.fieldFull}`}>
              <label htmlFor="proj-intro" className={s.label}>
                Case study intro (shown at top of /work/slug)
              </label>
              <textarea
                id="proj-intro"
                rows={3}
                value={intro}
                onChange={(e) => setIntro(e.target.value)}
                placeholder="Explain the background, context, and key outcome."
                className={s.textarea}
              />
            </div>

            <div className={s.field}>
              <label htmlFor="proj-live" className={s.label}>
                Live demo URL
              </label>
              <input
                id="proj-live"
                type="url"
                value={live}
                onChange={(e) => setLive(e.target.value)}
                placeholder="https://example.netlify.app"
                className={s.input}
              />
            </div>

            <div className={s.field}>
              <label htmlFor="proj-code" className={s.label}>
                GitHub repository URL
              </label>
              <input
                id="proj-code"
                type="url"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="https://github.com/Abdul0421/repo"
                className={s.input}
              />
            </div>
          </div>

          <div className={s.toggleRow}>
            <label className={s.checkboxLabel}>
              <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
              Published on live portfolio
            </label>
            <label className={s.checkboxLabel}>
              <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
              Featured work
            </label>
          </div>

          {/* Screenshots */}
          <div className={s.field}>
            <span className={s.label}>Project screenshots (auto-compressed to WebP)</span>
            <div className={s.dropZone}>
              <div>
                <p style={{ fontSize: 14, fontWeight: 500 }}>
                  {uploading ? "Compressing and uploading..." : "Upload screenshots from your device"}
                </p>
                <p className={s.hint}>PNG, JPG, or WebP. First image is the card cover.</p>
              </div>
              <label className={s.btnSecondary} style={{ cursor: uploading ? "wait" : "pointer" }}>
                <Upload size={16} />
                {uploading ? "Uploading..." : "Choose images"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  multiple
                  disabled={uploading}
                  style={{ display: "none" }}
                  onChange={(e) => {
                    void handleImageFiles(e.target.files);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <input
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="Or paste an image URL (/work/... or https://...)"
                className={s.input}
              />
              <button type="button" className={s.btnSecondary} onClick={addExternalShot}>
                Add URL
              </button>
            </div>

            {shots.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 10 }}>
                {shots.map((shot, idx) => (
                  <div key={`${shot.src}-${idx}`} className={s.shotRow}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={shot.src} alt={shot.alt} className={s.shotThumb} />
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <input
                        value={shot.alt}
                        onChange={(e) =>
                          setShots((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, alt: e.target.value } : item)),
                          )
                        }
                        placeholder="Image description (alt text)"
                        className={s.input}
                      />
                      <input
                        value={shot.caption ?? ""}
                        onChange={(e) =>
                          setShots((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, caption: e.target.value } : item)),
                          )
                        }
                        placeholder="Optional caption"
                        className={s.input}
                      />
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {idx > 0 && (
                        <button
                          type="button"
                          className={s.iconBtn}
                          title="Set as cover image"
                          aria-label="Move image to cover"
                          onClick={() =>
                            setShots((prev) => {
                              const next = [...prev];
                              const [moved] = next.splice(idx, 1);
                              next.unshift(moved);
                              return next;
                            })
                          }
                        >
                          <ArrowUp size={16} />
                        </button>
                      )}
                      <button
                        type="button"
                        className={s.iconBtn}
                        aria-label="Remove screenshot"
                        onClick={() => setShots((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card color theme */}
          <div className={s.field}>
            <span className={s.label}>Card color theme (tints the WebGL background while scrolling)</span>
            <div className={s.presetGrid}>
              {LOOK_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  className={s.presetBtn}
                  onClick={() => setLook(preset.look)}
                >
                  <span className={s.swatch} style={{ background: preset.look.bg, boxShadow: `inset 0 0 0 3px ${preset.look.glow}` }} />
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>

            <div className={s.colorRow} style={{ marginTop: 10 }}>
              <div className={s.field}>
                <label htmlFor="look-bg" className={s.hint}>
                  Card background
                </label>
                <div className={s.colorInputWrap}>
                  <input
                    id="look-bg"
                    type="color"
                    value={look.bg}
                    onChange={(e) => setLook((prev) => ({ ...prev, bg: e.target.value }))}
                    className={s.colorPicker}
                  />
                  <input
                    value={look.bg}
                    onChange={(e) => setLook((prev) => ({ ...prev, bg: e.target.value }))}
                    className={s.input}
                  />
                </div>
              </div>
              <div className={s.field}>
                <label htmlFor="look-fg" className={s.hint}>
                  Card text
                </label>
                <div className={s.colorInputWrap}>
                  <input
                    id="look-fg"
                    type="color"
                    value={look.fg}
                    onChange={(e) => setLook((prev) => ({ ...prev, fg: e.target.value }))}
                    className={s.colorPicker}
                  />
                  <input
                    value={look.fg}
                    onChange={(e) => setLook((prev) => ({ ...prev, fg: e.target.value }))}
                    className={s.input}
                  />
                </div>
              </div>
              <div className={s.field}>
                <label htmlFor="look-glow" className={s.hint}>
                  Ground accent glow
                </label>
                <div className={s.colorInputWrap}>
                  <input
                    id="look-glow"
                    type="color"
                    value={look.glow}
                    onChange={(e) => setLook((prev) => ({ ...prev, glow: e.target.value }))}
                    className={s.colorPicker}
                  />
                  <input
                    value={look.glow}
                    onChange={(e) => setLook((prev) => ({ ...prev, glow: e.target.value }))}
                    className={s.input}
                  />
                </div>
              </div>
            </div>

            <div className={s.miniCardPreview} style={{ background: look.bg, color: look.fg, marginTop: 10 }}>
              <span style={{ fontSize: 12, opacity: 0.78 }}>{kind || "Category"}</span>
              <strong style={{ fontFamily: "var(--display)", fontSize: 22 }}>{title || "Project preview"}</strong>
              <span style={{ fontSize: 14, opacity: 0.86 }}>
                {summary || "Live color preview for the stacked work card."}
              </span>
            </div>
          </div>

          {/* How it was built bullets */}
          <div className={s.field}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span className={s.label}>How it was built (key engineering bullets)</span>
              <button
                type="button"
                className={s.btnSecondary}
                onClick={() => setDid((prev) => [...prev, ""])}
              >
                <Plus size={15} />
                Add point
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {did.map((point, idx) => (
                <div key={idx} className={s.bulletRow}>
                  <input
                    value={point}
                    onChange={(e) =>
                      setDid((prev) => prev.map((item, i) => (i === idx ? e.target.value : item)))
                    }
                    placeholder={`Engineering detail ${idx + 1}`}
                    className={s.input}
                  />
                  {did.length > 1 && (
                    <button
                      type="button"
                      className={s.iconBtn}
                      aria-label={`Remove point ${idx + 1}`}
                      onClick={() => setDid((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Interactive widget binding */}
          <div className={s.field}>
            <label htmlFor="proj-interactive" className={s.label}>
              Interactive simulator module
            </label>
            <select
              id="proj-interactive"
              value={interactive}
              onChange={(e) => setInteractive(e.target.value === "prodsens" ? "prodsens" : "none")}
              className={s.select}
            >
              <option value="none">Standard image gallery</option>
              <option value="prodsens">ProdSens live OEE shift simulator</option>
            </select>
          </div>
        </div>

        <div className={s.modalFooter}>
          <button type="button" className={s.btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={s.btnPrimary} disabled={saving || uploading}>
            {saving ? "Saving..." : isNew ? "Publish project" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
