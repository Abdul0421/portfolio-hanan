import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { createProject, getAllProjects, getPublishedProjects } from "@/lib/store";
import type { ProjectLook, Shot } from "@/lib/types";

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

function sanitizeLook(input: Partial<ProjectLook> | undefined): ProjectLook {
  return {
    bg: isValidHex(input?.bg) ? input.bg.trim() : "#1b2440",
    fg: isValidHex(input?.fg) ? input.fg.trim() : "#eef1f7",
    glow: isValidHex(input?.glow) ? input.glow.trim() : "#6d88ff",
    dark: typeof input?.dark === "boolean" ? input.dark : true,
  };
}

function sanitizeShots(input: unknown): Shot[] {
  if (!Array.isArray(input)) return [];
  const out: Shot[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Partial<Shot>;
    const src = typeof raw.src === "string" ? raw.src.trim() : "";
    if (!src) continue;
    out.push({
      src,
      width: typeof raw.width === "number" && raw.width > 0 ? Math.round(raw.width) : 1440,
      height: typeof raw.height === "number" && raw.height > 0 ? Math.round(raw.height) : 900,
      alt: typeof raw.alt === "string" && raw.alt.trim() ? raw.alt.trim() : "Project preview",
      caption: typeof raw.caption === "string" && raw.caption.trim() ? raw.caption.trim() : undefined,
    });
  }
  return out;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.get("all") === "1") {
    const session = await getAdminSession();
    if (session) {
      const projects = await getAllProjects();
      return NextResponse.json({ projects });
    }
  }
  const projects = await getPublishedProjects();
  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) {
      return NextResponse.json({ error: "Project title is required." }, { status: 400 });
    }

    const existing = await getAllProjects();
    const baseSlug = slugify(typeof body.slug === "string" && body.slug.trim() ? body.slug : title) || `project-${Date.now()}`;
    let slug = baseSlug;
    let suffix = 2;
    while (existing.some((p) => p.slug === slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const minOrder = existing.reduce((min, p) => Math.min(min, p.order), 0);
    const order = typeof body.order === "number" && Number.isFinite(body.order) ? body.order : minOrder - 1;

    const stack = Array.isArray(body.stack)
      ? body.stack.map((s) => String(s).trim()).filter(Boolean)
      : typeof body.stack === "string"
        ? body.stack.split(",").map((s) => s.trim()).filter(Boolean)
        : [];

    const did = Array.isArray(body.did)
      ? body.did.map((s) => String(s).trim()).filter(Boolean)
      : [];

    const project = await createProject({
      slug,
      title,
      kind: typeof body.kind === "string" && body.kind.trim() ? body.kind.trim() : "Web App",
      summary: typeof body.summary === "string" ? body.summary.trim() : "",
      intro: typeof body.intro === "string" ? body.intro.trim() : "",
      stack,
      code: typeof body.code === "string" && body.code.trim() ? body.code.trim() : undefined,
      live: typeof body.live === "string" && body.live.trim() ? body.live.trim() : undefined,
      featured: typeof body.featured === "boolean" ? body.featured : true,
      published: typeof body.published === "boolean" ? body.published : true,
      order,
      interactive: body.interactive === "prodsens" ? "prodsens" : null,
      look: sanitizeLook(body.look as Partial<ProjectLook> | undefined),
      shots: sanitizeShots(body.shots),
      did,
    });

    revalidatePath("/");
    revalidatePath("/work", "layout");
    return NextResponse.json({ project }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create project." }, { status: 400 });
  }
}
