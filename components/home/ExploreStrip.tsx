import Link from "next/link";
import type { ActivityPost, CreativeWork } from "@/lib/types";
import s from "./ExploreStrip.module.css";

export function ExploreStrip({
  gallery,
  activities,
}: {
  gallery: CreativeWork[];
  activities: ActivityPost[];
}) {
  const topGallery = gallery.slice(0, 4);
  const topActivities = activities.slice(0, 3);

  return (
    <section className={`wrap ${s.strip}`} data-tone="paper" aria-label="Karya visual dan postingan kegiatan">
      {topGallery.length > 0 && (
        <div>
          <div className={s.blockHeader}>
            <div>
              <h2>Karya &amp; Visual</h2>
              <p>Design grafis, motion bumper, fotografi, technical CAD, dan pemodelan 3D.</p>
            </div>
            <Link href="/gallery" className="btn line">
              Lihat semua karya ({gallery.length})
            </Link>
          </div>
          <div className={s.galleryRow}>
            {topGallery.map((item) => (
              <Link key={item.id} href="/gallery" className={s.galleryCard}>
                <div className={s.galleryThumb}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.thumbnail} width={item.width} height={item.height} alt={item.title} loading="lazy" />
                </div>
                <div className={s.galleryMeta}>
                  <span className={s.galleryCat}>{item.category}</span>
                  <span className={s.galleryTitle}>{item.title}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {topActivities.length > 0 && (
        <div>
          <div className={s.blockHeader}>
            <div>
              <h2>Kegiatan &amp; Jurnal</h2>
              <p>Pengabdian masyarakat, kepanitiaan, organisasi kampus, kompetisi, dan pengalaman lapangan.</p>
            </div>
            <Link href="/activities" className="btn line">
              Lihat semua kegiatan ({activities.length})
            </Link>
          </div>
          <div className={s.activityRow}>
            {topActivities.map((post) => (
              <Link key={post.id} href={`/activities/${post.slug}`} className={s.activityCard}>
                <div className={s.activityTop}>
                  <span className={s.galleryCat}>{post.category}</span>
                  <span>{post.date}</span>
                </div>
                <h3 className={s.activityTitle}>{post.title}</h3>
                <p className={s.activityExcerpt}>{post.excerpt}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
