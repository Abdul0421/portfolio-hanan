import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { saveUploadedBinary } from "@/lib/store";

const ALLOWED_TYPES: Record<string, { ext: string; maxBytes: number }> = {
  "image/webp": { ext: ".webp", maxBytes: 10 * 1024 * 1024 },
  "image/jpeg": { ext: ".jpg", maxBytes: 10 * 1024 * 1024 },
  "image/png": { ext: ".png", maxBytes: 10 * 1024 * 1024 },
  "image/gif": { ext: ".gif", maxBytes: 8 * 1024 * 1024 },
  "video/mp4": { ext: ".mp4", maxBytes: 15 * 1024 * 1024 },
  "video/webm": { ext: ".webm", maxBytes: 15 * 1024 * 1024 },
  "application/pdf": { ext: ".pdf", maxBytes: 15 * 1024 * 1024 },
};

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const rule = ALLOWED_TYPES[file.type];
    if (!rule) {
      return NextResponse.json(
        { error: "Unsupported file type. Upload WebP, PNG, JPG, GIF, or PDF." },
        { status: 400 },
      );
    }

    if (file.size > rule.maxBytes) {
      const limitMb = Math.round(rule.maxBytes / (1024 * 1024));
      return NextResponse.json({ error: `File exceeds the ${limitMb} MB size limit.` }, { status: 400 });
    }

    const baseName = file.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "asset";

    const filename = `${Date.now()}-${baseName}${rule.ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const url = await saveUploadedBinary(filename, buffer, file.type);

    return NextResponse.json({
      ok: true,
      url,
      filename,
      contentType: file.type,
      size: buffer.length,
    });
  } catch {
    return NextResponse.json({ error: "File upload failed." }, { status: 500 });
  }
}
