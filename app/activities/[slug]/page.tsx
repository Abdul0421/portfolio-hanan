import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Contact } from "@/components/home/Contact";
import { getActivityBySlug, getPortfolioState, getPublishedActivities } from "@/lib/store";
import s from "@/components/activities/Activities.module.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = true;
export const revalidate = 60;

export async function generateStaticParams() {
  const posts = await getPublishedActivities();
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getActivityBySlug((await params).slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: `${post.title} | Fadhilah Hanan`,
      description: post.excerpt,
      url: `/activities/${post.slug}`,
      images: post.coverImage ? [post.coverImage] : undefined,
    },
  };
}

export default async function ActivityDetailPage({ params }: Props) {
  const { slug } = await params;
  const [state, posts] = await Promise.all([getPortfolioState(), getPublishedActivities()]);
  const post = posts.find((item) => item.slug === slug);
  if (!post) notFound();

  const paragraphs = post.content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <>
      <main id="main" data-tone="paper">
        <article className={`wrap ${s.articleWrap}`}>
          <Link href="/activities" className={s.backLink}>
            <ArrowLeft size={16} />
            Kembali ke semua kegiatan
          </Link>

          <header className={s.articleHead}>
            <p className={s.cat}>
              {post.category} · {post.date}
            </p>
            <h1 className={s.articleTitle}>{post.title}</h1>
          </header>

          <dl className={s.metaGrid}>
            <div className={s.metaCell}>
              <dt>Peran</dt>
              <dd>{post.role || "-"}</dd>
            </div>
            <div className={s.metaCell}>
              <dt>Instansi / Organisasi</dt>
              <dd>{post.organization || "-"}</dd>
            </div>
            <div className={s.metaCell}>
              <dt>Lokasi</dt>
              <dd>{post.location || "-"}</dd>
            </div>
            <div className={s.metaCell}>
              <dt>Periode</dt>
              <dd>{post.date || "-"}</dd>
            </div>
          </dl>

          {post.coverImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.coverImage} alt={post.title} className={s.heroImg} />
          )}

          <div className={s.bodyGrid}>
            <div className={s.prose}>
              {paragraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
            <aside>
              {post.tags.length > 0 && (
                <div>
                  <p style={{ fontSize: 13, fontWeight: 600, color: "var(--soft)", marginBottom: 12 }}>Topik terkait</p>
                  <div className={s.tagBox}>
                    {post.tags.map((tag) => (
                      <span key={tag} className={s.tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div style={{ marginTop: 28 }}>
                <Link href="/activities" className="btn line">
                  Lihat kegiatan lain
                </Link>
              </div>
            </aside>
          </div>

          {post.gallery.length > 0 && (
            <section className={s.docGallery} aria-label="Galeri dokumentasi">
              {post.gallery.map((shot) => (
                <figure key={shot.src} className={s.docShot}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shot.src} width={shot.width} height={shot.height} alt={shot.alt} loading="lazy" />
                  {shot.caption && <figcaption>{shot.caption}</figcaption>}
                </figure>
              ))}
            </section>
          )}
        </article>
      </main>
      <Contact profile={state.profile} />
    </>
  );
}
