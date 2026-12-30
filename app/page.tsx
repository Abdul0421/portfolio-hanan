import { About } from "@/components/home/About";
import { Contact } from "@/components/home/Contact";
import { Education } from "@/components/home/Education";
import { ExploreStrip } from "@/components/home/ExploreStrip";
import { Hero } from "@/components/home/Hero";
import { Loader } from "@/components/home/Loader";
import { Papers } from "@/components/home/Papers";
import { Projects } from "@/components/home/Projects";
import { Skills } from "@/components/home/Skills";
import { WorkTurn } from "@/components/home/WorkTurn";
import { getPortfolioState } from "@/lib/store";

export const revalidate = 60;

export default async function Home() {
  const state = await getPortfolioState();
  const projects = [...state.projects].filter((p) => p.published).sort((a, b) => a.order - b.order);
  const gallery = [...state.gallery].filter((g) => g.published).sort((a, b) => a.order - b.order);
  const activities = [...state.activities].filter((a) => a.published).sort((a, b) => a.order - b.order);
  const papers = [...state.papers].filter((p) => p.published).sort((a, b) => a.order - b.order);
  const certificates = [...state.certificates].sort((a, b) => a.order - b.order);

  return (
    <>
      <Loader />
      <main id="main">
        <Hero profile={state.profile} />
        <div data-tone="night">
          <About profile={state.profile} />
          <Skills projects={projects} />
        </div>
        <WorkTurn />
        <Projects projects={projects} />
        <Education certificates={certificates} />
        <Papers items={papers} />
        <ExploreStrip gallery={gallery} activities={activities} />
      </main>
      <Contact profile={state.profile} />
    </>
  );
}
