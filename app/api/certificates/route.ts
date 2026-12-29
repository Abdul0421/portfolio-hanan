import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { createCertificate, getPortfolioState } from "@/lib/store";

export async function GET() {
  const state = await getPortfolioState();
  return NextResponse.json({ certificates: [...state.certificates].sort((a, b) => a.order - b.order) });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      title?: string;
      from?: string;
      when?: string;
      image?: { src?: string; width?: number; height?: number } | null;
      link?: string;
      order?: number;
    };

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const from = typeof body.from === "string" ? body.from.trim() : "";
    const when = typeof body.when === "string" ? body.when.trim() : "";

    if (!title || !from || !when) {
      return NextResponse.json({ error: "Title, issuer, and year are required." }, { status: 400 });
    }

    const state = await getPortfolioState();
    const minOrder = state.certificates.reduce((min, c) => Math.min(min, c.order), 0);

    const image =
      body.image && typeof body.image.src === "string" && body.image.src.trim()
        ? {
            src: body.image.src.trim(),
            width: typeof body.image.width === "number" && body.image.width > 0 ? Math.round(body.image.width) : 1400,
            height: typeof body.image.height === "number" && body.image.height > 0 ? Math.round(body.image.height) : 990,
          }
        : undefined;

    const certificate = await createCertificate({
      title,
      from,
      when,
      image,
      link: typeof body.link === "string" && body.link.trim() ? body.link.trim() : undefined,
      order: typeof body.order === "number" && Number.isFinite(body.order) ? body.order : minOrder - 1,
    });

    revalidatePath("/");
    return NextResponse.json({ certificate }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create certificate." }, { status: 400 });
  }
}
