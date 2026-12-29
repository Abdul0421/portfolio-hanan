import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ProdSensGate } from "@/components/work/ProdSensGate";
import { lookOf, type Project } from "@/lib/types";
import { Stack } from "./Stack";
import s from "./Projects.module.css";

function isRawImage(src: string) {
  return !src.startsWith("/") || src.startsWith("/api/media/") || src.startsWith("/uploads/");
}

function Media({ p }: { p: Project }) {
  if (p.interactive === "prodsens") return <ProdSensGate />;
  if (!p.shots.length) {
    return (
      <div style={{ padding: "36px", display: "grid", placeItems: "center", height: "100%", opacity: 0.72 }}>
        <p style={{ maxWidth: "34ch", textAlign: "center", fontSize: "19px" }}>{p.intro}</p>
      </div>
    );
  }
  return (
    <div className={s.strip} style={{ "--n": Math.min(2, p.shots.length) } as CSSProperties}>
      {p.shots.slice(0, 2).map((shot) =>
        isRawImage(shot.src) ? (
          // eslint-disable-next-line @next/next/no-img-element -- dynamic admin upload or external image URL
          <img key={shot.src} src={shot.src} width={shot.width} height={shot.height} alt={shot.alt} loading="lazy" />
        ) : (
          <Image
            key={shot.src}
            src={shot.src}
            width={shot.width}
            height={shot.height}
            alt={shot.alt}
            sizes="(max-width: 900px) 92vw, 860px"
            quality={88}
          />
        ),
      )}
    </div>
  );
}

export function Projects({ projects }: { projects: Project[] }) {
  const cards = projects.filter((p) => p.featured);
  const more = projects.filter((p) => !p.featured);

  return (
    <section id="work" className={s.work} data-tone="paper" aria-labelledby="work-title">
      <div className="wrap">
        <h2 id="work-title" className="sr">
          Work
        </h2>
        <Stack className={s.stack}>
          {cards.map((p, i) => (
            <article
              key={p.id}
              className={`look ${s.card}`}
              data-card
              data-glow={p.look.glow}
              style={{ ...lookOf(p), "--i": Math.min(i, 5) } as CSSProperties}
            >
              <header className={s.head}>
                <h3>
                  <Link href={`/work/${p.slug}`}>{p.title}</Link>
                </h3>
                <p>{p.kind}</p>
              </header>
              <div className={s.text}>
                <p className={s.summary}>{p.summary}</p>
                <p className={`quiet ${s.made}`}>{p.stack.join(", ")}</p>
                <div className={`row ${s.links}`}>
                  <Link className="btn" href={`/work/${p.slug}`}>
                    Read about it<span className="sr">: {p.title}</span>
                  </Link>
                  {(p.live || p.code) && (
                    <a className="btn line" href={p.live ?? p.code} target="_blank" rel="noopener noreferrer">
                      {p.live ? "Open the site" : "See the code"}
                      <span className="sr">: {p.title}</span>
                    </a>
                  )}
                </div>
              </div>
              <div className={s.media}>
                <Media p={p} />
              </div>
            </article>
          ))}
        </Stack>
        {more.length > 0 && (
          <div className={s.more}>
            <h2>More builds</h2>
            <ul>
              {more.map((b) => {
                const shot = b.shots[0];
                const isDynamic = shot && isRawImage(shot.src);
                return (
                  <li key={b.id}>
                    <Link href={`/work/${b.slug}`}>
                      <span className={s.name}>{b.title}</span>
                      <span className="quiet">{b.summary}</span>
                      {shot && (
                        <span className={s.thumb}>
                          {isDynamic ? (
                            // eslint-disable-next-line @next/next/no-img-element -- dynamic admin upload
                            <img src={shot.src} width={shot.width} height={shot.height} alt="" loading="lazy" />
                          ) : (
                            <Image src={shot.src} width={shot.width} height={shot.height} alt="" sizes="(max-width: 700px) 40vw, 320px" />
                          )}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
