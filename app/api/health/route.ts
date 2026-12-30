import { NextResponse } from "next/server";
import { getPortfolioStateWithMeta } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const t0 = Date.now();
  const info = await getPortfolioStateWithMeta();
  return NextResponse.json({
    ok: true,
    source: info.source,
    vercelBlob: info.vercelBlob,
    blobsContext: info.blobsContext,
    projectCount: info.state.projects.length,
    galleryCount: info.state.gallery.length,
    activityCount: info.state.activities.length,
    paperCount: info.state.papers.length,
    certificateCount: info.state.certificates.length,
    ms: Date.now() - t0,
  });
}
