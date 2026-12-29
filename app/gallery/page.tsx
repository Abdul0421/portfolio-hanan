import type { Metadata } from "next";
import { Contact } from "@/components/home/Contact";
import { GalleryClient } from "@/components/gallery/GalleryClient";
import { getPortfolioState, getPublishedGallery } from "@/lib/store";
import s from "@/components/gallery/Gallery.module.css";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Karya Visual, Motion, CAD & 3D",
  description:
    "Galeri karya kreatif dan teknik Fadhilah Hanan: desain grafis, motion bumper Remotion, fotografi, technical CAD Inventor/FreeCAD, dan 3D model Blender.",
};

export default async function GalleryPage() {
  const [state, items] = await Promise.all([getPortfolioState(), getPublishedGallery()]);

  return (
    <>
      <main id="main" data-tone="paper">
        <section className={`wrap ${s.page}`} aria-labelledby="gallery-title">
          <header className={s.head}>
            <h1 id="gallery-title">Karya &amp; Visual</h1>
            <p className={s.lead}>
              Kumpulan eksplorasi desain grafis, motion bumper, fotografi lapangan, gambar teknik CAD, dan pemodelan 3D Blender.
            </p>
          </header>
          <GalleryClient items={items} />
        </section>
      </main>
      <Contact profile={state.profile} />
    </>
  );
}
