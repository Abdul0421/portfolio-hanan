import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteMessage, updateMessageRead } from "@/lib/store";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = (await request.json()) as { isRead?: boolean };
    const isRead = typeof body.isRead === "boolean" ? body.isRead : true;
    const ok = await updateMessageRead(id, isRead);
    if (!ok) {
      return NextResponse.json({ error: "Message not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, isRead });
  } catch {
    return NextResponse.json({ error: "Unable to update message." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const ok = await deleteMessage(id);
  if (!ok) {
    return NextResponse.json({ error: "Message not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
