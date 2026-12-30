"use client";

import { useMemo, useRef, useState } from "react";
import { PAPER_CATEGORIES, type AcademicPaper, type PaperCategory } from "@/lib/types";
import s from "./Papers.module.css";

/**
 * Editorial Essay & KTI showcase displaying strictly Page 1 covers (no full manuscripts exposed).
 */
export function Papers({ items }: { items: AcademicPaper[] }) {
  const [filter, setFilter] = useState<"Semua" | PaperCategory>("Semua");
  const [active, setActive] = useState<AcademicPaper | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const counts = useMemo(() => {
    const map: Record<PaperCategory, number> = { Essay: 0, KTI: 0, Resume: 0 };
    for (const item of items) {
      map[item.category] = (map[item.category] ?? 0) + 1;
    }
    return map;
  }, [items]);

  const visible = useMemo(
    () => (filter === "Semua" ? items : items.filter((item) => item.category === filter)),
    [filter, items],
  );

  if (items.length === 0) return null;

  const openCover = (paper: AcademicPaper) => {
    setActive(paper);
    dialogRef.current?.showModal();
  };

  return (
    <section id="papers" className={`wrap ${s.papers}`} data-tone="paper" aria-labelledby="papers-title">
      <div className={s.header}>
        <div className={s.intro}>
          <p className={s.kicker}>Publikasi &amp; Karya Tulis</p>
          <h2 id="papers-title">Essay &amp; KTI</h2>
          <p className={s.lead}>
            Koleksi esai kompetisi nasional, karya tulis ilmiah, dan resume akademik. Hanya menampilkan pratinjau halaman
            sampul (cover) untuk menjaga orisinalitas naskah.
          </p>
        </div>

        <div className={s.filters} role="tablist" aria-label="Filter kategori Essay dan KTI">
          <button
            type="button"
            role="tab"
            aria-selected={filter === "Semua"}
            className={`${s.pill} ${filter === "Semua" ? s.pillActive : ""}`}
            onClick={() => setFilter("Semua")}
          >
            Semua ({items.length})
          </button>
          {PAPER_CATEGORIES.filter((cat) => counts[cat] > 0).map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={filter === cat}
              className={`${s.pill} ${filter === cat ? s.pillActive : ""}`}
              onClick={() => setFilter(cat)}
            >
              {cat} ({counts[cat]})
            </button>
          ))}
        </div>
      </div>

      <ul className={s.grid}>
        {visible.map((paper) => (
          <li key={paper.id} className={s.card}>
            <button
              type="button"
              className={s.coverBtn}
              aria-label={`Lihat cover ${paper.title}`}
              onClick={() => openCover(paper)}
            >
              <div className={s.stage}>
                <span className={s.catBadge}>{paper.category}</span>
                {/* eslint-disable-next-line @next/next/no-img-element -- supports both static /papers and uploaded /api/media covers */}
                <img
                  src={paper.cover.src}
                  width={paper.cover.width}
                  height={paper.cover.height}
                  alt={`Sampul ${paper.title}`}
                  loading="lazy"
                  className={s.coverImg}
                />
                <span className={s.coverHint}>Lihat cover</span>
              </div>
            </button>

            <div className={s.meta}>
              <div className={s.metaRow}>
                {paper.badge && <span className={s.highlight}>{paper.badge}</span>}
                <span className={s.year}>{paper.year}</span>
              </div>
              <h3 className={s.title}>{paper.title}</h3>
              <p className={s.event}>{paper.event}</p>
            </div>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className={s.modal}
        aria-label={active?.title || "Pratinjau Cover Essay & KTI"}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialogRef.current?.close();
        }}
        onClose={() => setActive(null)}
      >
        {active && (
          <div className={s.modalBody}>
            <div className={s.modalCoverWrap}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={active.cover.src}
                width={active.cover.width}
                height={active.cover.height}
                alt={`Halaman sampul ${active.title}`}
                className={s.modalCover}
              />
            </div>

            <div className={s.modalInfo}>
              <div className={s.modalBadges}>
                <span className={s.catBadgeInline}>{active.category}</span>
                {active.badge && <span className={s.highlight}>{active.badge}</span>}
              </div>
              <h3 className={s.modalTitle}>{active.title}</h3>
              <p className={s.modalEvent}>{active.event}</p>
              <dl className={s.modalFacts}>
                <div>
                  <dt>Penulis</dt>
                  <dd>{active.authors}</dd>
                </div>
                <div>
                  <dt>Tahun</dt>
                  <dd>{active.year}</dd>
                </div>
              </dl>
              {active.summary && <p className={s.modalSummary}>{active.summary}</p>}
              <p className={s.modalNote}>
                Hanya menampilkan halaman sampul (cover). Ringkasan lengkap atau diskusi naskah tersedia atas permintaan.
              </p>
              <form method="dialog" className={s.modalActions}>
                <button className="btn">Tutup pratinjau</button>
              </form>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
