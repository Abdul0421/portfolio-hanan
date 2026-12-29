import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/lib/icons";
import { nav } from "@/lib/site";
import type { ProfileData } from "@/lib/types";
import { CopyEmail } from "./CopyEmail";
import { StartProject } from "./StartProject";
import s from "./Contact.module.css";

export function Contact({ profile }: { profile: ProfileData }) {
  const ways: { icon: IconName; label: string; text: string; href: string }[] = [
    { icon: "linkedin", label: "LinkedIn", text: "abdulrasyidhanan", href: profile.linkedin },
    { icon: "github", label: "GitHub", text: "Abdul0421", href: profile.github },
    { icon: "whatsapp", label: "WhatsApp", text: profile.phone, href: profile.whatsapp },
    { icon: "instagram", label: "Instagram", text: "@afhanan_", href: profile.instagram },
  ];

  return (
    <div data-tone="night" className={s.contact}>
      <section id="contact" className={`wrap ${s.inner}`} aria-labelledby="contact-title">
        <h2 id="contact-title">Start a project</h2>
        <div className={s.columns}>
          <StartProject profile={profile} />
          <div className={s.direct}>
            <p>
              Based in {profile.city}. Open to industrial engineering collaborations, HSE &amp; AI prototypes, and full-stack web builds.
            </p>
            <a className={s.mail} href={`mailto:${profile.email}`}>
              {profile.email}
            </a>
            <CopyEmail email={profile.email} />
            <ul className={s.ways}>
              {ways.map((w) => (
                <li key={w.label}>
                  <a href={w.href} target="_blank" rel="noopener noreferrer">
                    <Icon name={w.icon} className={s.icon} />
                    <span>{w.label}</span>
                    <span className="quiet">{w.text}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <footer className={s.foot}>
        <div className={`wrap ${s.end}`}>
          <p className="quiet">
            {profile.fullName}, {profile.city}
          </p>
          <nav aria-label="Footer">
            {nav.map((n) => (
              <Link key={n.id} href={`/#${n.id}`}>
                {n.label}
              </Link>
            ))}
            <a href={profile.cvUrl} download>
              Download CV
            </a>
            <Link href="/admin">Admin</Link>
          </nav>
        </div>
        {/* Sculpted out of the live WebGL topographic terrain (components/land.ts). */}
        <p className={s.word} data-ground-word aria-hidden="true">
          <span data-line>{profile.firstName}</span> <span data-line>{profile.lastName}</span>
        </p>
      </footer>
    </div>
  );
}
