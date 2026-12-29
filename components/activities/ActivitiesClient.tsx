"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ACTIVITY_CATEGORIES, type ActivityCategory, type ActivityPost } from "@/lib/types";
import s from "./Activities.module.css";

export function ActivitiesClient({ posts }: { posts: ActivityPost[] }) {
  const [category, setCategory] = useState<"Semua" | ActivityCategory>("Semua");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const map: Record<string, number> = { Semua: posts.length };
    for (const c of ACTIVITY_CATEGORIES) {
      map[c] = posts.filter((p) => p.category === c).length;
    }
    return map;
  }, [posts]);

  const visibleCats = useMemo(
    () => ACTIVITY_CATEGORIES.filter((c) => counts[c] > 0),
    [counts],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (category !== "Semua" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.organization.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [posts, category, query]);

  return (
    <>
      <div className={s.controls}>
        <div className={s.filters} role="group" aria-label="Filter kategori kegiatan">
          <button
            type="button"
            className={`${s.chip} ${category === "Semua" ? s.chipActive : ""}`}
            onClick={() => setCategory("Semua")}
          >
            Semua ({counts.Semua})
          </button>
          {visibleCats.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`${s.chip} ${category === cat ? s.chipActive : ""}`}
              onClick={() => setCategory(cat)}
            >
              {cat} ({counts[cat]})
            </button>
          ))}
        </div>

        <input
          type="search"
          aria-label="Cari kegiatan"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari kegiatan, organisasi, peran..."
          className={s.searchInput}
        />
      </div>

      {filtered.length === 0 ? (
        <div style={{ padding: "56px 24px", textAlign: "center", border: "1px dashed var(--line)", borderRadius: 20 }}>
          <p className={s.title}>Belum ada postingan yang cocok</p>
          <p className="quiet" style={{ marginTop: 8 }}>
            Coba ganti kata kunci atau tambahkan dokumentasi kegiatan baru lewat dashboard Admin.
          </p>
        </div>
      ) : (
        <div className={s.list}>
          {filtered.map((post) => (
            <Link key={post.id} href={`/activities/${post.slug}`} className={s.postCard}>
              {post.coverImage ? (
                <div className={s.cover}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={post.coverImage} alt={post.title} loading="lazy" />
                </div>
              ) : (
                <div className={s.coverFallback}>{post.organization || post.category}</div>
              )}
              <div className={s.cardBody}>
                <div className={s.meta}>
                  <span className={s.cat}>{post.category}</span>
                  <span>·</span>
                  <span>{post.date}</span>
                  {post.location && (
                    <>
                      <span>·</span>
                      <span>{post.location}</span>
                    </>
                  )}
                </div>
                <h2 className={s.title}>{post.title}</h2>
                {(post.role || post.organization) && (
                  <p className={s.roleLine}>
                    {[post.role, post.organization].filter(Boolean).join(" | ")}
                  </p>
                )}
                <p className={s.excerpt}>{post.excerpt}</p>
                <span className={s.readMore}>Baca dokumentasi lengkap</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
