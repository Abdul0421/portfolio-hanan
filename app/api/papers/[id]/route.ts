import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { deletePaper, updatePaper } from "@/lib/store";
import { PAPER_CATEGORIES, type PaperCategory } from "@/lib/types";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as Record<string, unknown>;
    const updates: Record<string, unknown> = {};
    if (typeof body.title === "string" && body.title.trim()) updates.title = body.title.trim();
    if (typeof body.category === "string" && PAPER_CATEGORIES.includes(body.category as PaperCategory)) {
      updates.category = body.category;
    }
    if (typeof body.event === "string" && body.event.trim()) updates.event = body.event.trim();
    if (typeof body.badge === "string") updates.badge = body.badge.trim() || undefined;
    if (typeof body.authors === "string" && body.authors.trim()) updates.authors = body.authors.trim();
    if (typeof body.year === "string" && body.year.trim()) updates.year = body.year.trim();
    if (typeof body.summary === "string") updates.summary = body.summary.trim();
    if (typeof body.published === "boolean") updates.published = body.published;
    if (typeof body.order === "number" && Number.isFinite(body.order)) updates.order = body.order;

    const paper = await updatePaper(id, updates);
    if (!paper) {
      return NextResponse.json({ error: "Paper not found." }, { status: 404 });
    }
    revalidatePath("/");
    return NextResponse.json({ paper });
  } catch {
    return NextResponse.json({ error: "Unable to update paper." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await deletePaper(id);
  if (!deleted) {
    return NextResponse.json({ error: "Paper not found." }, { status: 404 });
  }

  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
