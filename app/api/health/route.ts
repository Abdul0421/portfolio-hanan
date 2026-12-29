import { NextResponse } from "next/server";
import { getPortfolioStateWithMeta } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const t0 = Date.now();
  const info = await getPortfolioStateWithMeta();
  return NextResponse.json({
    ok: true,
    source: info.source,
    blobsContext: info.blobsContext,
    hasEdgeUrl: info.hasEdgeUrl,
    hasUncachedEdgeUrl: info.hasUncachedEdgeUrl,
    projectCount: info.state.projects.length,
    ms: Date.now() - t0,
  });
}
