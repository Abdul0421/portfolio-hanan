import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { deleteProject, getAllProjects, updateProject } from "@/lib/store";
import type { Project, ProjectLook, Shot } from "@/lib/types";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function isValidHex(color: unknown): color is string {
  return typeof color === "string" && /^#[0-9a-fA-F]{6}$/.test(color.trim());
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const updates: Partial<Project> = {};

    if (typeof body.title === "string" && body.title.trim()) updates.title = body.title.trim();
    if (typeof body.kind === "string") updates.kind = body.kind.trim();
    if (typeof body.summary === "string") updates.summary = body.summary.trim();
    if (typeof body.intro === "string") updates.intro = body.intro.trim();
    if (typeof body.code === "string") updates.code = body.code.trim() || undefined;
    if (typeof body.live === "string") updates.live = body.live.trim() || undefined;
    if (typeof body.featured === "boolean") updates.featured = body.featured;
    if (typeof body.published === "boolean") updates.published = body.published;
    if (typeof body.order === "number" && Number.isFinite(body.order)) updates.order = body.order;
    if (body.interactive === "prodsens" || body.interactive === null) updates.interactive = body.interactive;

    if (typeof body.slug === "string" && body.slug.trim()) {
      const candidate = slugify(body.slug);
      if (candidate) {
        const all = await getAllProjects();
        const conflict = all.find((p) => p.slug === candidate && p.id !== id);
        if (conflict) {
          return NextResponse.json({ error: "Slug is already used by another project." }, { status: 409 });
        }
        updates.slug = candidate;
      }
    }

    if (Array.isArray(body.stack)) {
      updates.stack = body.stack.map((s) => String(s).trim()).filter(Boolean);
    } else if (typeof body.stack === "string") {
      updates.stack = body.stack.split(",").map((s) => s.trim()).filter(Boolean);
    }

    if (Array.isArray(body.did)) {
      updates.did = body.did.map((s) => String(s).trim()).filter(Boolean);
    }

    if (body.look && typeof body.look === "object") {
      const l = body.look as Partial<ProjectLook>;
      updates.look = {
        bg: isValidHex(l.bg) ? l.bg.trim() : "#1b2440",
        fg: isValidHex(l.fg) ? l.fg.trim() : "#eef1f7",
        glow: isValidHex(l.glow) ? l.glow.trim() : "#6d88ff",
        dark: typeof l.dark === "boolean" ? l.dark : true,
      };
    }

    if (Array.isArray(body.shots)) {
      updates.shots = body.shots
        .filter((s): s is Partial<Shot> => Boolean(s && typeof s === "object" && typeof (s as Partial<Shot>).src === "string"))
        .map((s) => ({
          src: s.src!.trim(),
          width: typeof s.width === "number" && s.width > 0 ? Math.round(s.width) : 1440,
          height: typeof s.height === "number" && s.height > 0 ? Math.round(s.height) : 900,
          alt: typeof s.alt === "string" && s.alt.trim() ? s.alt.trim() : "Project preview",
          caption: typeof s.caption === "string" && s.caption.trim() ? s.caption.trim() : undefined,
        }))
        .filter((s) => Boolean(s.src));
    }

    const updated = await updateProject(id, updates);
    if (!updated) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    revalidatePath("/");
    revalidatePath("/work", "layout");
    return NextResponse.json({ project: updated });
  } catch {
    return NextResponse.json({ error: "Unable to update project." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await deleteProject(id);
  if (!deleted) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  revalidatePath("/");
  revalidatePath("/work", "layout");
  return NextResponse.json({ ok: true });
}
