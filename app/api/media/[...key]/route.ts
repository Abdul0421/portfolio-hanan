import { NextResponse } from "next/server";
import { readUploadedBinary } from "@/lib/store";

export async function GET(_request: Request, context: { params: Promise<{ key: string[] }> }) {
  const { key } = await context.params;
  const joined = Array.isArray(key) ? key.join("/") : "";
  if (!joined) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const asset = await readUploadedBinary(joined);
  if (!asset) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(asset.data, {
    status: 200,
    headers: {
      "Content-Type": asset.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
