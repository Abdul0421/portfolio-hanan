import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { deleteActivityPost, getAllActivities, updateActivityPost } from "@/lib/store";
import { ACTIVITY_CATEGORIES, type ActivityCategory, type ActivityPost, type Shot } from "@/lib/types";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const updates: Partial<ActivityPost> = {};

    if (typeof body.title === "string" && body.title.trim()) updates.title = body.title.trim();
    if (typeof body.category === "string" && ACTIVITY_CATEGORIES.includes(body.category as ActivityCategory)) {
      updates.category = body.category as ActivityCategory;
    }
    if (typeof body.role === "string") updates.role = body.role.trim();
    if (typeof body.organization === "string") updates.organization = body.organization.trim();
    if (typeof body.location === "string") updates.location = body.location.trim();
    if (typeof body.date === "string") updates.date = body.date.trim();
    if (typeof body.excerpt === "string") updates.excerpt = body.excerpt.trim();
    if (typeof body.content === "string") updates.content = body.content.trim();
    if (typeof body.coverImage === "string") updates.coverImage = body.coverImage.trim() || undefined;
    if (typeof body.published === "boolean") updates.published = body.published;
    if (typeof body.order === "number" && Number.isFinite(body.order)) updates.order = body.order;

    if (typeof body.slug === "string" && body.slug.trim()) {
      const candidate = slugify(body.slug);
      if (candidate) {
        const all = await getAllActivities();
        if (all.some((p) => p.slug === candidate && p.id !== id)) {
          return NextResponse.json({ error: "Slug is already used by another post." }, { status: 409 });
        }
        updates.slug = candidate;
      }
    }

    if (Array.isArray(body.tags)) {
      updates.tags = body.tags.map((t) => String(t).trim()).filter(Boolean);
    } else if (typeof body.tags === "string") {
      updates.tags = body.tags.split(",").map((t) => t.trim()).filter(Boolean);
    }

    if (Array.isArray(body.gallery)) {
      updates.gallery = body.gallery
        .filter((s): s is Partial<Shot> => Boolean(s && typeof s === "object" && typeof (s as Partial<Shot>).src === "string"))
        .map((s) => ({
          src: s.src!.trim(),
          width: typeof s.width === "number" && s.width > 0 ? Math.round(s.width) : 1400,
          height: typeof s.height === "number" && s.height > 0 ? Math.round(s.height) : 900,
          alt: typeof s.alt === "string" && s.alt.trim() ? s.alt.trim() : "Activity documentation",
          caption: typeof s.caption === "string" && s.caption.trim() ? s.caption.trim() : undefined,
        }))
        .filter((s) => Boolean(s.src));
    }

    const updated = await updateActivityPost(id, updates);
    if (!updated) return NextResponse.json({ error: "Post not found." }, { status: 404 });

    revalidatePath("/");
    revalidatePath("/activities", "layout");
    return NextResponse.json({ post: updated });
  } catch {
    return NextResponse.json({ error: "Unable to update activity post." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const ok = await deleteActivityPost(id);
  if (!ok) return NextResponse.json({ error: "Post not found." }, { status: 404 });

  revalidatePath("/");
  revalidatePath("/activities", "layout");
  return NextResponse.json({ ok: true });
}
