import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Contact } from "@/components/home/Contact";
import { Glow } from "@/components/work/Glow";
import { ProdSensGate } from "@/components/work/ProdSensGate";
import { getPortfolioState, getProjectBySlug, getPublishedProjects } from "@/lib/store";
import { lookOf, type Shot } from "@/lib/types";
import s from "./page.module.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = true;
export const revalidate = 60;

export async function generateStaticParams() {
  const projects = await getPublishedProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProjectBySlug((await params).slug);
  if (!p) return {};
  return {
    title: p.title,
    description: p.summary,
    openGraph: {
      title: `${p.title} | Abdul Rasyid Fadhilah Hanan`,
      description: p.summary,
      url: `/work/${p.slug}`,
      images: p.shots[0] ? [p.shots[0].src] : undefined,
    },
  };
}

function isRawImage(src: string) {
  return !src.startsWith("/") || src.startsWith("/api/media/") || src.startsWith("/uploads/");
}

function Picture({ shot }: { shot: Shot }) {
  const isDynamic = isRawImage(shot.src);
  return (
    <figure className={s.shot}>
      {isDynamic ? (
        // eslint-disable-next-line @next/next/no-img-element -- dynamic admin upload
        <img src={shot.src} width={shot.width} height={shot.height} alt={shot.alt} loading="lazy" />
      ) : (
        <Image src={shot.src} width={shot.width} height={shot.height} alt={shot.alt} sizes="(max-width: 1440px) 92vw, 1296px" quality={88} />
      )}
      {shot.caption && <figcaption className="quiet">{shot.caption}</figcaption>}
    </figure>
  );
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const [state, projects] = await Promise.all([getPortfolioState(), getPublishedProjects()]);
  const p = projects.find((item) => item.slug === slug);
  if (!p) notFound();

  const next = projects[(projects.indexOf(p) + 1) % projects.length];
  const [first, ...others] = p.shots;
  const firstIsDynamic = first && isRawImage(first.src);

  return (
    <>
      <main id="main">
        <Glow color={p.look.glow} />
        <div data-tone={p.look.dark ? "night" : "paper"} data-ground="paper">
          <header className={`look ${s.open}`} style={lookOf(p)}>
            <h1>{p.title}</h1>
            <div className={s.about}>
              <p className={s.kind}>{p.kind}</p>
              <p className={s.intro}>{p.intro}</p>
              <p className="quiet">{p.stack.join(", ")}</p>
              <div className={`row ${s.links}`}>
                {p.live && (
                  <a className="btn" href={p.live} target="_blank" rel="noopener noreferrer">
                    Open the site
                  </a>
                )}
                {p.code && (
                  <a className={p.live ? "btn line" : "btn"} href={p.code} target="_blank" rel="noopener noreferrer">
                    See the code
                  </a>
                )}
              </div>
            </div>
            <div className={s.media} data-long={p.interactive === "prodsens" && !first ? "" : undefined}>
              {p.interactive === "prodsens" ? (
                <>
                  <ProdSensGate wide />
                  <p className={`quiet ${s.note}`}>
                    Calculated live from the 450-minute shift formulas in the winning INPC 2026 ProdSens paper.
                  </p>
                </>
              ) : first ? (
                firstIsDynamic ? (
                  // eslint-disable-next-line @next/next/no-img-element -- dynamic admin upload
                  <img src={first.src} width={first.width} height={first.height} alt={first.alt} />
                ) : (
                  <Image src={first.src} width={first.width} height={first.height} alt={first.alt} sizes="(max-width: 900px) 100vw, 62vw" quality={88} priority />
                )
              ) : (
                <div style={{ padding: "48px 36px", display: "grid", placeItems: "center", height: "100%" }}>
                  <p style={{ maxWidth: "38ch", fontSize: "20px", lineHeight: 1.5 }}>{p.summary}</p>
                </div>
              )}
            </div>
          </header>
        </div>

        <div data-tone="paper">
          {p.did.length > 0 && (
            <section className={`wrap ${s.did}`} aria-labelledby="did">
              <h2 id="did">How it was built</h2>
              <ul>
                {p.did.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </section>
          )}

          {others.length > 0 && (
            <div className={`wrap ${s.shots}`}>
              {others.map((o) => (
                <Picture key={o.src} shot={o} />
              ))}
            </div>
          )}

          {next && next.slug !== p.slug && (
            <nav className={`wrap ${s.next}`} aria-label="Next project">
              <Link href={`/work/${next.slug}`} className={`look ${s.nextCard}`} style={lookOf(next)}>
                <span className="quiet">Next project</span>
                <span className={s.nextTitle}>{next.title}</span>
                <span>{next.kind}</span>
              </Link>
              <Link className="btn line" href="/#work">
                All projects
              </Link>
            </nav>
          )}
        </div>
      </main>
      <Contact profile={state.profile} />
    </>
  );
}
