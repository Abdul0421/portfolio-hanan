import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { deleteGalleryWork, updateGalleryWork } from "@/lib/store";
import { CREATIVE_CATEGORIES, type CreativeCategory, type CreativeWork } from "@/lib/types";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const updates: Partial<CreativeWork> = {};

    if (typeof body.title === "string" && body.title.trim()) updates.title = body.title.trim();
    if (typeof body.category === "string" && CREATIVE_CATEGORIES.includes(body.category as CreativeCategory)) {
      updates.category = body.category as CreativeCategory;
    }
    if (typeof body.description === "string") updates.description = body.description.trim();
    if (typeof body.year === "string") updates.year = body.year.trim();
    if (body.mediaType === "video" || body.mediaType === "image") updates.mediaType = body.mediaType;
    if (typeof body.thumbnail === "string" && body.thumbnail.trim()) updates.thumbnail = body.thumbnail.trim();
    if (typeof body.mediaUrl === "string" && body.mediaUrl.trim()) updates.mediaUrl = body.mediaUrl.trim();
    if (typeof body.width === "number" && body.width > 0) updates.width = Math.round(body.width);
    if (typeof body.height === "number" && body.height > 0) updates.height = Math.round(body.height);
    if (typeof body.externalUrl === "string") updates.externalUrl = body.externalUrl.trim() || undefined;
    if (typeof body.published === "boolean") updates.published = body.published;
    if (typeof body.order === "number" && Number.isFinite(body.order)) updates.order = body.order;

    if (Array.isArray(body.tools)) {
      updates.tools = body.tools.map((t) => String(t).trim()).filter(Boolean);
    } else if (typeof body.tools === "string") {
      updates.tools = body.tools.split(",").map((t) => t.trim()).filter(Boolean);
    }

    const updated = await updateGalleryWork(id, updates);
    if (!updated) return NextResponse.json({ error: "Work not found." }, { status: 404 });

    revalidatePath("/");
    revalidatePath("/gallery");
    return NextResponse.json({ item: updated });
  } catch {
    return NextResponse.json({ error: "Unable to update gallery work." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const ok = await deleteGalleryWork(id);
  if (!ok) return NextResponse.json({ error: "Work not found." }, { status: 404 });

  revalidatePath("/");
  revalidatePath("/gallery");
  return NextResponse.json({ ok: true });
}
