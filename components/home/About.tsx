import { facts } from "@/lib/site";
import type { ProfileData } from "@/lib/types";
import { LitText } from "./LitText";
import s from "./About.module.css";

export function About({ profile }: { profile: ProfileData }) {
  return (
    <section id="about" className={`wrap section ${s.about}`} aria-labelledby="about-title">
      <h2 id="about-title" className="sr">
        About
      </h2>
      <LitText className={s.statement} text={profile.aboutStatement} />
      <div className={s.lower}>
        <dl className={s.facts}>
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="quiet">{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
        <div className={`row ${s.actions}`}>
          <a className="btn" href="#contact">
            Get in touch
          </a>
          <a className="btn line" href={profile.cvUrl} download>
            Download CV
          </a>
        </div>
      </div>
    </section>
  );
}
