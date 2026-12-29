import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { createActivityPost, getAllActivities, getPublishedActivities } from "@/lib/store";
import { ACTIVITY_CATEGORIES, type ActivityCategory, type Shot } from "@/lib/types";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function validCategory(v: unknown): ActivityCategory {
  if (typeof v === "string" && ACTIVITY_CATEGORIES.includes(v as ActivityCategory)) {
    return v as ActivityCategory;
  }
  return "Organisasi";
}

function sanitizeGallery(input: unknown): Shot[] {
  if (!Array.isArray(input)) return [];
  const out: Shot[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const s = item as Partial<Shot>;
    if (typeof s.src !== "string" || !s.src.trim()) continue;
    out.push({
      src: s.src.trim(),
      width: typeof s.width === "number" && s.width > 0 ? Math.round(s.width) : 1400,
      height: typeof s.height === "number" && s.height > 0 ? Math.round(s.height) : 900,
      alt: typeof s.alt === "string" && s.alt.trim() ? s.alt.trim() : "Activity documentation",
      caption: typeof s.caption === "string" && s.caption.trim() ? s.caption.trim() : undefined,
    });
  }
  return out;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.get("all") === "1") {
    const session = await getAdminSession();
    if (session) {
      return NextResponse.json({ posts: await getAllActivities() });
    }
  }
  return NextResponse.json({ posts: await getPublishedActivities() });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) {
      return NextResponse.json({ error: "Post title is required." }, { status: 400 });
    }

    const existing = await getAllActivities();
    const baseSlug = slugify(typeof body.slug === "string" && body.slug.trim() ? body.slug : title) || `post-${Date.now()}`;
    let slug = baseSlug;
    let suffix = 2;
    while (existing.some((p) => p.slug === slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const minOrder = existing.reduce((m, item) => Math.min(m, item.order), 0);
    const gallery = sanitizeGallery(body.gallery);
    const coverImage =
      typeof body.coverImage === "string" && body.coverImage.trim()
        ? body.coverImage.trim()
        : gallery[0]?.src;

    const tags = Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).trim()).filter(Boolean)
      : typeof body.tags === "string"
        ? body.tags.split(",").map((t) => t.trim()).filter(Boolean)
        : [];

    const post = await createActivityPost({
      slug,
      title,
      category: validCategory(body.category),
      role: typeof body.role === "string" ? body.role.trim() : "",
      organization: typeof body.organization === "string" ? body.organization.trim() : "",
      location: typeof body.location === "string" ? body.location.trim() : "",
      date: typeof body.date === "string" ? body.date.trim() : "",
      excerpt: typeof body.excerpt === "string" ? body.excerpt.trim() : "",
      content: typeof body.content === "string" ? body.content.trim() : "",
      coverImage,
      gallery,
      tags,
      published: typeof body.published === "boolean" ? body.published : true,
      order: typeof body.order === "number" && Number.isFinite(body.order) ? body.order : minOrder - 1,
    });

    revalidatePath("/");
    revalidatePath("/activities", "layout");
    return NextResponse.json({ post }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create activity post." }, { status: 400 });
  }
}
