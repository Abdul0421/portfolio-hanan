import type { Metadata } from "next";
import { Contact } from "@/components/home/Contact";
import { ActivitiesClient } from "@/components/activities/ActivitiesClient";
import { getPortfolioState, getPublishedActivities } from "@/lib/store";
import s from "@/components/activities/Activities.module.css";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Kegiatan, Pengabdian & Organisasi",
  description:
    "Catatan dan dokumentasi kegiatan Fadhilah Hanan meliputi pengabdian masyarakat, kepanitiaan, organisasi HMTI & Satria Muda, kompetisi nasional, serta magang industri.",
};

export default async function ActivitiesPage() {
  const [state, posts] = await Promise.all([getPortfolioState(), getPublishedActivities()]);

  return (
    <>
      <main id="main" data-tone="paper">
        <section className={`wrap ${s.page}`} aria-labelledby="activities-title">
          <header className={s.head}>
            <h1 id="activities-title">Kegiatan &amp; Jurnal</h1>
            <p className={s.lead}>
              Dokumentasi perjalanan lapangan: pengabdian masyarakat, kepanitiaan, organisasi kampus, kompetisi nasional, hingga magang industri.
            </p>
          </header>
          <ActivitiesClient posts={posts} />
        </section>
      </main>
      <Contact profile={state.profile} />
    </>
  );
}
