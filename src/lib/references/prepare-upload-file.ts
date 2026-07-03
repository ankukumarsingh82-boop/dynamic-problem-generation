/** Max image size sent to the server (Vercel body limit ~4.5 MB; vision API works best smaller). */
export const MAX_IMAGE_UPLOAD_BYTES = 3.5 * 1024 * 1024;
export const MAX_PDF_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_EDGE = 2048;

function isPdf(file: File): boolean {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

function isHeic(file: File): boolean {
  return (
    /heic|heif/i.test(file.type) ||
    /\.heic$/i.test(file.name) ||
    /\.heif$/i.test(file.name)
  );
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read this image. Try JPG or PNG."));
    };
    img.src = url;
  });
}

async function compressImage(file: File): Promise<File> {
  const img = await loadImage(file);
  let { width, height } = img;
  const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(width, height));
  width = Math.max(1, Math.round(width * scale));
  height = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not process image in this browser.");
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Image compression failed."))),
      "image/jpeg",
      0.88
    );
  });

  const base = file.name.replace(/\.[^.]+$/, "") || "upload";
  return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
}

/**
 * Validate and optionally downscale images before upload so the API does not OOM
 * or hit Vercel's ~4.5 MB request limit (which surfaces as a browser "network error").
 */
export async function prepareUploadFile(file: File): Promise<File> {
  if (isHeic(file)) {
    throw new Error(
      "HEIC/HEIF photos are not supported. On iPhone: Share → Save Image or export as JPG/PNG, then upload."
    );
  }

  if (isPdf(file)) {
    if (file.size > MAX_PDF_UPLOAD_BYTES) {
      throw new Error(
        `PDF is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum is ${MAX_PDF_UPLOAD_BYTES / 1024 / 1024} MB.`
      );
    }
    return file;
  }

  if (!file.type.startsWith("image/")) {
    throw new Error("Upload a PDF, PNG, JPG, or WEBP file.");
  }

  if (file.size <= MAX_IMAGE_UPLOAD_BYTES) {
    return file;
  }

  const compressed = await compressImage(file);
  if (compressed.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error(
      "Image is still too large after compression. Crop to one page or use a lower-resolution photo."
    );
  }
  return compressed;
}
