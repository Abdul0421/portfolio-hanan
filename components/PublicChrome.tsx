"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect } from "react";
import { rehydrateHtmlAttrs } from "@/lib/stage";
import { Ground } from "./Ground";
import { Header } from "./Header";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function PublicChrome({ cvUrl }: { cvUrl: string }) {
  const path = usePathname();

  useIsomorphicLayoutEffect(() => {
    rehydrateHtmlAttrs();
  }, [path]);

  if (path.startsWith("/admin")) return null;
  return (
    <>
      <Ground />
      <Header cvUrl={cvUrl} />
    </>
  );
}
