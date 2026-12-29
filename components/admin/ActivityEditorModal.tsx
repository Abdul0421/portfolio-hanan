"use client";

import { useEffect, useState } from "react";
import { Trash2, Upload, X } from "lucide-react";
import { ACTIVITY_CATEGORIES, type ActivityCategory, type ActivityPost, type Shot } from "@/lib/types";
import { compressImageForUpload } from "./imageCompress";
import s from "./Admin.module.css";

type Props = {
  post: ActivityPost | null;
  onClose: () => void;
  onSaved: (post: ActivityPost, isNew: boolean) => void;
};

export function ActivityEditorModal({ post, onClose, onSaved }: Props) {
  const isNew = !post;
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [category, setCategory] = useState<ActivityCategory>(post?.category ?? "Pengabdian Masyarakat");
  const [role, setRole] = useState(post?.role ?? "");
  const [organization, setOrganization] = useState(post?.organization ?? "");
  const [location, setLocation] = useState(post?.location ?? "");
  const [date, setDate] = useState(post?.date ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [tagsText, setTagsText] = useState(post?.tags.join(", ") ?? "");
  const [coverImage, setCoverImage] = useState(post?.coverImage ?? "");
  const [gallery, setGallery] = useState<Shot[]>(post?.gallery ?? []);
  const [published, setPublished] = useState(post?.published ?? true);

  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const uploadSingleImage = async (raw: File) => {
    const comp = await compressImageForUpload(raw, 1600, 0.85);
    const form = new FormData();
    form.append("file", comp.file);
    const res = await fetch("/api/upload", { method: "POST", body: form });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) throw new Error(data.error || "Image upload failed.");
    return { src: data.url, width: comp.width, height: comp.height };
  };

  const handleCoverUpload = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setUploadingCover(true);
    try {
      const up = await uploadSingleImage(file);
      setCoverImage(up.src);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload cover photo.");
    } finally {
      setUploadingCover(false);
    }
  };

  const handleGalleryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError("");
    setUploadingGallery(true);
    try {
      const added: Shot[] = [];
      for (const file of Array.from(files)) {
        const up = await uploadSingleImage(file);
        added.push({ ...up, alt: `${title || "Activity"} documentation` });
      }
      setGallery((prev) => [...prev, ...added]);
      if (!coverImage && added[0]) {
        setCoverImage(added[0].src);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload gallery photos.");
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please enter a post title.");
      return;
    }
    setError("");
    setSaving(true);

    const payload = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      category,
      role: role.trim(),
      organization: organization.trim(),
      location: location.trim(),
      date: date.trim(),
      excerpt: excerpt.trim(),
      content: content.trim(),
      coverImage: coverImage.trim(),
      gallery,
      tags: tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      published,
    };

    try {
      const endpoint = isNew ? "/api/activities" : `/api/activities/${post.id}`;
      const res = await fetch(endpoint, {
        method: isNew ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { post?: ActivityPost; error?: string };
      if (!res.ok || !data.post) {
        setError(data.error || "Could not save activity post.");
        setSaving(false);
        return;
      }
      onSaved(data.post, isNew);
    } catch {
      setError("Network error while saving post.");
      setSaving(false);
    }
  };

  return (
    <div
      className={s.modalOverlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-editor-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className={s.modalPanel} onSubmit={handleSubmit}>
        <div className={s.modalHeader}>
          <h2 id="activity-editor-title" style={{ fontSize: 22 }}>
            {isNew ? "New activity post" : `Edit post`}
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
              <label htmlFor="act-title" className={s.label}>
                Post title
              </label>
              <input
                id="act-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Pengabdian Masyarakat Desa Kebocoran"
                className={s.input}
              />
            </div>

            <div className={s.field}>
              <label htmlFor="act-cat" className={s.label}>
                Category
              </label>
              <select
                id="act-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ActivityCategory)}
                className={s.select}
              >
                {ACTIVITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className={s.field}>
              <label htmlFor="act-date" className={s.label}>
                Date / Period
              </label>
              <input
                id="act-date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="e.g. Agustus 2026"
                className={s.input}
              />
            </div>

            <div className={s.field}>
              <label htmlFor="act-role" className={s.label}>
                Your role
              </label>
              <input
                id="act-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Koordinator Media / Ketua Divisi"
                className={s.input}
              />
            </div>

            <div className={s.field}>
              <label htmlFor="act-org" className={s.label}>
                Organization / Event
              </label>
              <input
                id="act-org"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="e.g. HMTI Telkom University Purwokerto"
                className={s.input}
              />
            </div>

            <div className={s.field}>
              <label htmlFor="act-loc" className={s.label}>
                Location
              </label>
              <input
                id="act-loc"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Purwokerto, Jawa Tengah"
                className={s.input}
              />
            </div>

            <div className={s.field}>
              <label htmlFor="act-slug" className={s.label}>
                URL slug (optional)
              </label>
              <input
                id="act-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated from title"
                className={s.input}
              />
            </div>

            <div className={`${s.field} ${s.fieldFull}`}>
              <label htmlFor="act-excerpt" className={s.label}>
                Short summary (shown on activity card)
              </label>
              <textarea
                id="act-excerpt"
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="One or two concise sentences summarizing the activity and impact."
                className={s.textarea}
              />
            </div>

            <div className={`${s.field} ${s.fieldFull}`}>
              <label htmlFor="act-content" className={s.label}>
                Full story / documentation notes (separate paragraphs with blank line)
              </label>
              <textarea
                id="act-content"
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write the full story of your contribution, teamwork, and outcomes..."
                className={s.textarea}
              />
            </div>

            <div className={`${s.field} ${s.fieldFull}`}>
              <label htmlFor="act-tags" className={s.label}>
                Tags (comma separated)
              </label>
              <input
                id="act-tags"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Pengabdian, HMTI, Kepanitiaan, Dokumentasi"
                className={s.input}
              />
            </div>
          </div>

          {/* Cover Photo */}
          <div className={s.field}>
            <span className={s.label}>Cover photo</span>
            <div className={s.dropZone}>
              <div>
                <p style={{ fontSize: 14, fontWeight: 500 }}>
                  {uploadingCover ? "Uploading cover..." : coverImage ? coverImage : "Upload cover photo (auto-WebP)"}
                </p>
                <p className={s.hint}>Featured at the top of the card and article page.</p>
              </div>
              <label className={s.btnSecondary} style={{ cursor: uploadingCover ? "wait" : "pointer" }}>
                <Upload size={15} />
                {uploadingCover ? "Uploading..." : coverImage ? "Replace cover" : "Upload cover"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploadingCover}
                  style={{ display: "none" }}
                  onChange={(e) => {
                    void handleCoverUpload(e.target.files?.[0]);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
            </div>
          </div>

          {/* Multi-photo Documentation Gallery */}
          <div className={s.field}>
            <span className={s.label}>Event documentation photos</span>
            <div className={s.dropZone}>
              <div>
                <p style={{ fontSize: 14, fontWeight: 500 }}>
                  {uploadingGallery ? "Uploading photos..." : "Add multiple event photos"}
                </p>
                <p className={s.hint}>Displayed in the documentation gallery inside the post.</p>
              </div>
              <label className={s.btnSecondary} style={{ cursor: uploadingGallery ? "wait" : "pointer" }}>
                <Upload size={15} />
                {uploadingGallery ? "Uploading..." : "Add photos"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  disabled={uploadingGallery}
                  style={{ display: "none" }}
                  onChange={(e) => {
                    void handleGalleryUpload(e.target.files);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
            </div>

            {gallery.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 10 }}>
                {gallery.map((shot, idx) => (
                  <div key={`${shot.src}-${idx}`} className={s.shotRow}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={shot.src} alt={shot.alt} className={s.shotThumb} />
                    <input
                      value={shot.caption ?? ""}
                      onChange={(e) =>
                        setGallery((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, caption: e.target.value } : item)),
                        )
                      }
                      placeholder="Photo caption (optional)"
                      className={s.input}
                    />
                    <button
                      type="button"
                      className={s.iconBtn}
                      aria-label="Remove photo"
                      onClick={() => setGallery((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <label className={s.checkboxLabel}>
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            Published on /activities
          </label>
        </div>

        <div className={s.modalFooter}>
          <button type="button" className={s.btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={s.btnPrimary} disabled={saving || uploadingCover || uploadingGallery}>
            {saving ? "Saving..." : isNew ? "Publish post" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
