/**
 * Compresses image uploads in-browser to crisp WebP before uploading, keeping
 * portfolio pages lightweight and recording exact intrinsic dimensions to avoid CLS.
 */
export async function compressImageForUpload(
  file: File,
  maxWidth = 1600,
  quality = 0.85,
): Promise<{ file: File; width: number; height: number }> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") {
    return { file, width: 1440, height: 900 };
  }

  const bitmap = await createImageBitmap(file);
  const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return { file, width: bitmap.width, height: bitmap.height };
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/webp", quality);
  });

  if (!blob) {
    return { file, width, height };
  }

  const baseName = file.name.replace(/\.[^.]+$/, "") || "shot";
  const compressed = new File([blob], `${baseName}.webp`, { type: "image/webp" });
  return { file: compressed, width, height };
}
