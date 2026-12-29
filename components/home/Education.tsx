import { journeySheets } from "@/lib/site";
import type { Certificate } from "@/lib/types";
import { Certificates } from "./Certificates";
import s from "./Education.module.css";

export function Education({ certificates }: { certificates: Certificate[] }) {
  return (
    <section id="journey" className={`wrap section ${s.education}`} data-tone="paper" aria-labelledby="journey-title">
      <h2 id="journey-title">{certificates.length ? "Education, internships & honors" : "Education & internships"}</h2>
      <div className={s.sheets}>
        {journeySheets.map((e) => (
          <article key={e.title} className={s.sheet}>
            <div>
              <p className="quiet">{e.kind}</p>
              <h3>{e.title}</h3>
              <p className={s.from}>{e.from}</p>
            </div>
            {e.points.length > 0 && (
              <ul className={s.points}>
                {e.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
            <div className={s.time}>
              <p className={s.when}>{e.when}</p>
              <div className={s.parts}>
                {e.parts.map((p) => (
                  <div key={p.label} style={{ flexGrow: p.count }}>
                    <span className={s.blocks} aria-hidden="true">
                      {Array.from({ length: p.count }, (_, i) => (
                        <i key={i} />
                      ))}
                    </span>
                    {p.label}
                  </div>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
      {certificates.length > 0 && <Certificates items={certificates} />}
    </section>
  );
}
