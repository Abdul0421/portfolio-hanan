import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { icons } from "@/lib/icons";
import { pipelineEndpoints, systemTables } from "@/lib/prodsens";
import { skills } from "@/lib/site";
import type { Project } from "@/lib/types";
import { Layers } from "./Layers";
import s from "./Skills.module.css";

/** Scrolling capability list on the left; interactive 3D exploding architecture layers on the right. */
export function Skills({ projects }: { projects: Project[] }) {
  const bySlug = (slug: string) => projects.find((p) => p.slug === slug);

  return (
    <section id="skills" className={`wrap ${s.skills}`} aria-labelledby="skills-title">
      <h2 id="skills-title">What I work with</h2>
      <Layers
        className={s.split}
        stage={
          <div className={s.scene}>
            <div className={`${s.sheet} ${s.data}`} data-sheet="data">
              <p className={s.tab}>Plant &amp; IoT data layer</p>
              <ul>
                {systemTables.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className={`${s.sheet} ${s.api}`} data-sheet="api">
              <p className={s.tab}>AI &amp; Vision telemetry API</p>
              <ul>
                {pipelineEndpoints.map((e) => (
                  <li key={e.path}>
                    <b>{e.method}</b> {e.path}
                  </li>
                ))}
              </ul>
            </div>
            <div className={`${s.sheet} ${s.page}`} data-sheet="page">
              <Image
                src="/work/avis-arm.webp"
                width={1440}
                height={900}
                alt="AVIS-ARM smart manufacturing dashboard layer"
                sizes="(max-width: 900px) 70vw, 560px"
              />
            </div>
          </div>
        }
      >
        {skills.map((g) => {
          const refs = g.seen.map(bySlug).filter((p): p is Project => Boolean(p));
          return (
            <div key={g.title} className={s.group} data-layer={g.sheet}>
              <h3>{g.title}</h3>
              <p className={s.line}>{g.line}</p>
              <ul className={s.tools}>
                {g.tools.map((t) => (
                  <li key={t}>
                    <Icon name={t} className={s.icon} />
                    {icons[t].label}
                  </li>
                ))}
              </ul>
              <p className={`quiet ${s.also}`}>{g.also}</p>
              {refs.length > 0 && (
                <p className={s.seen}>
                  <span className="quiet">See it in </span>
                  {refs.map((proj, i) => (
                    <span key={proj.slug}>
                      {i > 0 && ", "}
                      <Link href={`/work/${proj.slug}`}>{proj.title}</Link>
                    </span>
                  ))}
                </p>
              )}
            </div>
          );
        })}
      </Layers>
    </section>
  );
}
