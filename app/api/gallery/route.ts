import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { createGalleryWork, getAllGallery, getPublishedGallery } from "@/lib/store";
import { CREATIVE_CATEGORIES, type CreativeCategory } from "@/lib/types";

function validCategory(v: unknown): CreativeCategory {
  if (typeof v === "string" && CREATIVE_CATEGORIES.includes(v as CreativeCategory)) {
    return v as CreativeCategory;
  }
  return "Design Grafis";
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.get("all") === "1") {
    const session = await getAdminSession();
    if (session) {
      return NextResponse.json({ items: await getAllGallery() });
    }
  }
  return NextResponse.json({ items: await getPublishedGallery() });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const mediaUrl = typeof body.mediaUrl === "string" ? body.mediaUrl.trim() : "";
    const thumbnail = typeof body.thumbnail === "string" && body.thumbnail.trim() ? body.thumbnail.trim() : mediaUrl;

    if (!title || !mediaUrl) {
      return NextResponse.json({ error: "Title and media file/URL are required." }, { status: 400 });
    }

    const existing = await getAllGallery();
    const minOrder = existing.reduce((m, item) => Math.min(m, item.order), 0);

    const tools = Array.isArray(body.tools)
      ? body.tools.map((t) => String(t).trim()).filter(Boolean)
      : typeof body.tools === "string"
        ? body.tools.split(",").map((t) => t.trim()).filter(Boolean)
        : [];

    const item = await createGalleryWork({
      title,
      category: validCategory(body.category),
      description: typeof body.description === "string" ? body.description.trim() : "",
      tools,
      year: typeof body.year === "string" && body.year.trim() ? body.year.trim() : String(new Date().getFullYear()),
      mediaType: body.mediaType === "video" ? "video" : "image",
      thumbnail,
      mediaUrl,
      width: typeof body.width === "number" && body.width > 0 ? Math.round(body.width) : 1280,
      height: typeof body.height === "number" && body.height > 0 ? Math.round(body.height) : 720,
      externalUrl: typeof body.externalUrl === "string" && body.externalUrl.trim() ? body.externalUrl.trim() : undefined,
      published: typeof body.published === "boolean" ? body.published : true,
      order: typeof body.order === "number" && Number.isFinite(body.order) ? body.order : minOrder - 1,
    });

    revalidatePath("/");
    revalidatePath("/gallery");
    return NextResponse.json({ item }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create gallery work." }, { status: 400 });
  }
}
