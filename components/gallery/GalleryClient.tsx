"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Play, X, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { CREATIVE_CATEGORIES, type CreativeCategory, type CreativeWork } from "@/lib/types";
import s from "./Gallery.module.css";

export function GalleryClient({ items }: { items: CreativeWork[] }) {
  const [category, setCategory] = useState<"Semua" | CreativeCategory>("Semua");
  const [activeId, setActiveId] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const counts = useMemo(() => {
    const map: Record<string, number> = { Semua: items.length };
    for (const c of CREATIVE_CATEGORIES) {
      map[c] = items.filter((item) => item.category === c).length;
    }
    return map;
  }, [items]);

  const visibleCategories = useMemo(
    () => CREATIVE_CATEGORIES.filter((c) => counts[c] > 0),
    [counts],
  );

  const filtered = useMemo(
    () => (category === "Semua" ? items : items.filter((item) => item.category === category)),
    [items, category],
  );

  const activeIndex = useMemo(
    () => (activeId ? filtered.findIndex((i) => i.id === activeId) : -1),
    [filtered, activeId],
  );
  const active = activeIndex >= 0 ? filtered[activeIndex] : null;

  const openItem = (id: string) => {
    setActiveId(id);
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  };

  const closeDialog = () => {
    dialogRef.current?.close();
    setActiveId(null);
  };

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" && filtered.length > 1) {
        setActiveId(filtered[(activeIndex + 1) % filtered.length].id);
      } else if (e.key === "ArrowLeft" && filtered.length > 1) {
        setActiveId(filtered[(activeIndex - 1 + filtered.length) % filtered.length].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, activeIndex, filtered]);

  return (
    <>
      <div className={s.filters} role="group" aria-label="Filter kategori karya">
        <button
          type="button"
          className={`${s.chip} ${category === "Semua" ? s.chipActive : ""}`}
          onClick={() => setCategory("Semua")}
        >
          Semua <span className={s.count}>{counts.Semua}</span>
        </button>
        {visibleCategories.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`${s.chip} ${category === cat ? s.chipActive : ""}`}
            onClick={() => setCategory(cat)}
          >
            {cat} <span className={s.count}>{counts[cat]}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className={s.empty}>
          <p className={s.cardTitle}>Belum ada karya pada kategori ini</p>
          <p className="quiet" style={{ marginTop: 8 }}>
            Upload desain grafis, motion bumper, fotografi, CAD, atau model 3D langsung dari dashboard Admin.
          </p>
        </div>
      ) : (
        <div className={s.grid}>
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              className={s.card}
              onClick={() => openItem(item.id)}
              aria-label={`Lihat karya ${item.title}`}
            >
              <div className={s.mediaBox}>
                {/* eslint-disable-next-line @next/next/no-img-element -- supports static and dynamic CMS uploads */}
                <img
                  src={item.thumbnail}
                  width={item.width}
                  height={item.height}
                  alt={item.title}
                  loading="lazy"
                />
                {item.mediaType === "video" && (
                  <span className={s.videoTag}>
                    <Play size={12} fill="currentColor" />
                    Motion / Video
                  </span>
                )}
              </div>
              <div className={s.cardBody}>
                <div className={s.metaRow}>
                  <span className={s.catLabel}>{item.category}</span>
                  <span>{item.year}</span>
                </div>
                <h2 className={s.cardTitle}>{item.title}</h2>
                <p className={s.cardDesc}>{item.description}</p>
                {item.tools.length > 0 && <p className={s.tools}>{item.tools.slice(0, 3).join(" · ")}</p>}
              </div>
            </button>
          ))}
        </div>
      )}

      <dialog
        ref={dialogRef}
        className={s.dialog}
        aria-label={active?.title || "Detail karya"}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeDialog();
        }}
        onClose={() => setActiveId(null)}
      >
        {active && (
          <div className={s.dialogInner}>
            <div className={s.stage}>
              {active.mediaType === "video" ? (
                <video
                  key={active.mediaUrl}
                  src={active.mediaUrl}
                  poster={active.thumbnail}
                  controls
                  autoPlay
                  loop
                  playsInline
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={active.mediaUrl} alt={active.title} width={active.width} height={active.height} />
              )}
            </div>
            <div className={s.aside}>
              <div className={s.asideTop}>
                <span className={s.catLabel}>
                  {active.category} · {active.year}
                </span>
                <button type="button" className={s.navBtn} onClick={closeDialog} aria-label="Tutup pratinjau">
                  <X size={16} />
                </button>
              </div>
              <h2 className={s.asideTitle}>{active.title}</h2>
              <p className={s.asideDesc}>{active.description}</p>
              {active.tools.length > 0 && (
                <div className={s.asideTools}>
                  {active.tools.map((t) => (
                    <span key={t} className={s.toolTag}>
                      {t}
                    </span>
                  ))}
                </div>
              )}
              {active.externalUrl && (
                <a
                  href={active.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn"
                  style={{ alignSelf: "flex-start", marginTop: 6 }}
                >
                  <ExternalLink size={16} />
                  Buka file / tautan asli
                </a>
              )}
              <div className={s.dialogNav}>
                <button
                  type="button"
                  className={s.navBtn}
                  onClick={() =>
                    setActiveId(filtered[(activeIndex - 1 + filtered.length) % filtered.length].id)
                  }
                  disabled={filtered.length < 2}
                >
                  <ChevronLeft size={16} style={{ display: "inline", verticalAlign: "middle" }} /> Sebelumnya
                </button>
                <span style={{ fontSize: 13, color: "#9c94b8" }}>
                  {activeIndex + 1} / {filtered.length}
                </span>
                <button
                  type="button"
                  className={s.navBtn}
                  onClick={() => setActiveId(filtered[(activeIndex + 1) % filtered.length].id)}
                  disabled={filtered.length < 2}
                >
                  Berikutnya <ChevronRight size={16} style={{ display: "inline", verticalAlign: "middle" }} />
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
