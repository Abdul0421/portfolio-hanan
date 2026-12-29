"use client";

import { usePathname } from "next/navigation";
import { Ground } from "./Ground";
import { Header } from "./Header";

export function PublicChrome({ cvUrl }: { cvUrl: string }) {
  const path = usePathname();
  if (path.startsWith("/admin")) return null;
  return (
    <>
      <Ground />
      <Header cvUrl={cvUrl} />
    </>
  );
}
