import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { createPaper, getAllPapers, getPublishedPapers } from "@/lib/store";
import { PAPER_CATEGORIES, type PaperCategory } from "@/lib/types";

export async function GET() {
  const session = await getAdminSession();
  const papers = session ? await getAllPapers() : await getPublishedPapers();
  return NextResponse.json({ papers });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      title?: string;
      category?: string;
      event?: string;
      badge?: string;
      authors?: string;
      year?: string;
      summary?: string;
      cover?: { src?: string; width?: number; height?: number } | null;
      published?: boolean;
      order?: number;
    };

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const event = typeof body.event === "string" ? body.event.trim() : "";
    const coverSrc = typeof body.cover?.src === "string" ? body.cover.src.trim() : "";

    if (!title || !event || !coverSrc) {
      return NextResponse.json({ error: "Title, competition/event, and cover image are required." }, { status: 400 });
    }

    const category: PaperCategory = PAPER_CATEGORIES.includes(body.category as PaperCategory)
      ? (body.category as PaperCategory)
      : "Essay";

    const existing = await getAllPapers();
    const minOrder = existing.reduce((min, item) => Math.min(min, item.order), 1);

    const paper = await createPaper({
      title,
      category,
      event,
      badge: typeof body.badge === "string" && body.badge.trim() ? body.badge.trim() : undefined,
      authors: typeof body.authors === "string" && body.authors.trim() ? body.authors.trim() : "Abdul Rasyid Fadhilah Hanan",
      year: typeof body.year === "string" && body.year.trim() ? body.year.trim() : String(new Date().getFullYear()),
      summary: typeof body.summary === "string" ? body.summary.trim() : "",
      cover: {
        src: coverSrc,
        width: typeof body.cover?.width === "number" && body.cover.width > 0 ? Math.round(body.cover.width) : 760,
        height: typeof body.cover?.height === "number" && body.cover.height > 0 ? Math.round(body.cover.height) : 1074,
      },
      published: body.published !== false,
      order: typeof body.order === "number" && Number.isFinite(body.order) ? body.order : minOrder - 1,
    });

    revalidatePath("/");
    return NextResponse.json({ paper }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create paper entry." }, { status: 400 });
  }
}
