import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { createMessage, getPortfolioState } from "@/lib/store";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const state = await getPortfolioState();
  return NextResponse.json({ messages: state.messages });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      need?: string;
      timeline?: string;
      message?: string;
      website?: string;
    };

    // Silent honeypot filter for automated form bots
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
    const email = typeof body.email === "string" ? body.email.trim().slice(0, 120) : "";
    const need = typeof body.need === "string" ? body.need.trim().slice(0, 140) : "General inquiry";
    const timeline = typeof body.timeline === "string" ? body.timeline.trim().slice(0, 100) : "Flexible";
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 2000) : "";

    if (!name || !message) {
      return NextResponse.json({ error: "Name and message are required." }, { status: 400 });
    }

    const saved = await createMessage({
      name,
      email: email || undefined,
      need,
      timeline,
      message,
    });

    return NextResponse.json({ ok: true, id: saved.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to send message." }, { status: 400 });
  }
}
