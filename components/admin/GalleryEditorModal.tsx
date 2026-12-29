"use client";

import { useEffect, useState } from "react";
import { Upload, X } from "lucide-react";
import { CREATIVE_CATEGORIES, type CreativeCategory, type CreativeWork } from "@/lib/types";
import { compressImageForUpload } from "./imageCompress";
import s from "./Admin.module.css";

type Props = {
  item: CreativeWork | null;
  onClose: () => void;
  onSaved: (item: CreativeWork, isNew: boolean) => void;
};

export function GalleryEditorModal({ item, onClose, onSaved }: Props) {
  const isNew = !item;
  const [title, setTitle] = useState(item?.title ?? "");
  const [category, setCategory] = useState<CreativeCategory>(item?.category ?? "Design Grafis");
  const [year, setYear] = useState(item?.year ?? String(new Date().getFullYear()));
  const [toolsText, setToolsText] = useState(item?.tools.join(", ") ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [mediaType, setMediaType] = useState<"image" | "video">(item?.mediaType ?? "image");
  const [mediaUrl, setMediaUrl] = useState(item?.mediaUrl ?? "");
  const [thumbnail, setThumbnail] = useState(item?.thumbnail ?? "");
  const [width, setWidth] = useState(item?.width ?? 1280);
  const [height, setHeight] = useState(item?.height ?? 720);
  const [externalUrl, setExternalUrl] = useState(item?.externalUrl ?? "");
  const [published, setPublished] = useState(item?.published ?? true);

  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleUploadPrimary = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setUploadingMedia(true);
    try {
      const isVideo = file.type.startsWith("video/");
      let uploadFile = file;
      let nextW = width;
      let nextH = height;

      if (!isVideo && file.type.startsWith("image/")) {
        const comp = await compressImageForUpload(file, 1600, 0.86);
        uploadFile = comp.file;
        nextW = comp.width;
        nextH = comp.height;
      }

      const form = new FormData();
      form.append("file", uploadFile);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed.");

      setMediaType(isVideo ? "video" : "image");
      setMediaUrl(data.url);
      setWidth(nextW);
      setHeight(nextH);
      if (!isVideo) {
        setThumbnail(data.url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload media.");
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleUploadThumb = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setUploadingThumb(true);
    try {
      const comp = await compressImageForUpload(file, 1280, 0.85);
      const form = new FormData();
      form.append("file", comp.file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Thumbnail upload failed.");
      setThumbnail(data.url);
      setWidth(comp.width);
      setHeight(comp.height);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload thumbnail.");
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !mediaUrl.trim()) {
      setError("Title and media image/video are required.");
      return;
    }
    setError("");
    setSaving(true);

    const payload = {
      title: title.trim(),
      category,
      year: year.trim() || String(new Date().getFullYear()),
      tools: toolsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      description: description.trim(),
      mediaType,
      mediaUrl: mediaUrl.trim(),
      thumbnail: thumbnail.trim() || mediaUrl.trim(),
      width,
      height,
      externalUrl: externalUrl.trim(),
      published,
    };

    try {
      const endpoint = isNew ? "/api/gallery" : `/api/gallery/${item.id}`;
      const res = await fetch(endpoint, {
        method: isNew ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { item?: CreativeWork; error?: string };
      if (!res.ok || !data.item) {
        setError(data.error || "Could not save creative work.");
        setSaving(false);
        return;
      }
      onSaved(data.item, isNew);
    } catch {
      setError("Network error while saving work.");
      setSaving(false);
    }
  };

  return (
    <div
      className={s.modalOverlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gallery-editor-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className={s.modalPanel} onSubmit={handleSubmit}>
        <div className={s.modalHeader}>
          <h2 id="gallery-editor-title" style={{ fontSize: 22 }}>
            {isNew ? "Add creative work" : `Edit ${item.title}`}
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
            <div className={`${s.field} ${s.fieldFull}`}>
              <label htmlFor="gw-title" className={s.label}>
                Work title
              </label>
              <input
                id="gw-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. CENTIVE Official Motion Bumper"
                className={s.input}
              />
            </div>

            <div className={s.field}>
              <label htmlFor="gw-cat" className={s.label}>
                Category
              </label>
              <select
                id="gw-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as CreativeCategory)}
                className={s.select}
              >
                {CREATIVE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className={s.field}>
              <label htmlFor="gw-year" className={s.label}>
                Year
              </label>
              <input
                id="gw-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2026"
                className={s.input}
              />
            </div>

            <div className={`${s.field} ${s.fieldFull}`}>
              <label htmlFor="gw-tools" className={s.label}>
                Tools / Software (comma separated)
              </label>
              <input
                id="gw-tools"
                value={toolsText}
                onChange={(e) => setToolsText(e.target.value)}
                placeholder="Blender, Autodesk Inventor, Remotion, Canva, Figma, Fujifilm"
                className={s.input}
              />
            </div>

            <div className={`${s.field} ${s.fieldFull}`}>
              <label htmlFor="gw-desc" className={s.label}>
                Description
              </label>
              <textarea
                id="gw-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the concept, process, or engineering/design details."
                className={s.textarea}
              />
            </div>
          </div>

          {/* Media Uploader */}
          <div className={s.field}>
            <span className={s.label}>Artwork image or motion video (MP4 / WebM up to 15 MB)</span>
            <div className={s.dropZone}>
              <div>
                <p style={{ fontSize: 14, fontWeight: 500 }}>
                  {uploadingMedia ? "Uploading file..." : mediaUrl ? `Attached: ${mediaUrl}` : "Upload image or video clip"}
                </p>
                <p className={s.hint}>Images auto-compress to WebP. Motion bumpers support MP4 &amp; WebM.</p>
              </div>
              <label className={s.btnSecondary} style={{ cursor: uploadingMedia ? "wait" : "pointer" }}>
                <Upload size={15} />
                {uploadingMedia ? "Uploading..." : "Upload file"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm"
                  disabled={uploadingMedia}
                  style={{ display: "none" }}
                  onChange={(e) => {
                    void handleUploadPrimary(e.target.files?.[0]);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
            </div>

            <div className={s.formGrid} style={{ marginTop: 10 }}>
              <div className={s.field}>
                <label htmlFor="gw-media-type" className={s.hint}>
                  Media type
                </label>
                <select
                  id="gw-media-type"
                  value={mediaType}
                  onChange={(e) => setMediaType(e.target.value === "video" ? "video" : "image")}
                  className={s.select}
                >
                  <option value="image">Image / Render / Poster / Photo</option>
                  <option value="video">Motion Video (MP4 / WebM)</option>
                </select>
              </div>
              <div className={s.field}>
                <label htmlFor="gw-media-url" className={s.hint}>
                  Or paste direct media URL
                </label>
                <input
                  id="gw-media-url"
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="/gallery/... or https://..."
                  className={s.input}
                />
              </div>
            </div>

            {mediaType === "video" && (
              <div className={s.dropZone} style={{ marginTop: 10 }}>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 500 }}>
                    {uploadingThumb ? "Uploading cover..." : thumbnail ? `Video poster: ${thumbnail}` : "Upload cover poster image"}
                  </p>
                  <p className={s.hint}>Shown on the gallery card before the visitor clicks Play.</p>
                </div>
                <label className={s.btnSecondary} style={{ cursor: uploadingThumb ? "wait" : "pointer" }}>
                  <Upload size={15} />
                  {uploadingThumb ? "Uploading..." : "Upload poster"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploadingThumb}
                    style={{ display: "none" }}
                    onChange={(e) => {
                      void handleUploadThumb(e.target.files?.[0]);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
              </div>
            )}
          </div>

          <div className={s.field}>
            <label htmlFor="gw-ext" className={s.label}>
              External file / YouTube / Drive link (optional)
            </label>
            <input
              id="gw-ext"
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://youtube.com/... or https://drive.google.com/..."
              className={s.input}
            />
          </div>

          <label className={s.checkboxLabel}>
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            Published on /gallery
          </label>
        </div>

        <div className={s.modalFooter}>
          <button type="button" className={s.btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={s.btnPrimary} disabled={saving || uploadingMedia || uploadingThumb}>
            {saving ? "Saving..." : isNew ? "Publish work" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
