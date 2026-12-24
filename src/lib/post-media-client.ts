import {
  POST_MEDIA_MAX_BYTES,
  normalizePostMediaMime,
  postMediaExtension,
} from "@/lib/post-media";

export type PreparedPostMedia = {
  blob: Blob;
  mime: string;
  ext: string;
  name: string;
};

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode failed"));
    };
    img.src = url;
  });
}

function canvasBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

function baseName(name: string) {
  const clean = name.replace(/\.[^.]+$/, "").trim() || "image";
  return clean.slice(0, 80);
}

/**
 * Prepare an image for the `post-media` bucket. Modern phone photos are
 * often 6–15 MB and can exceed the storage size limit, so large raster images
 * are resized/compressed in the browser before upload. GIFs are kept as-is.
 * HEIC/HEIF is decoded only where the browser supports it; otherwise the
 * caller receives a clear error message.
 */
export async function preparePostMediaUpload(file: File): Promise<PreparedPostMedia> {
  const mime = normalizePostMediaMime(file);
  if (!mime) {
    const isHeic =
      /\.(heic|heif)$/i.test(file.name) || /image\/hei[cf]/i.test(file.type || "");
    throw new Error(
      isHeic
        ? "HEIC photos cannot be read here. In your camera settings choose “Most Compatible” or export as JPEG."
        : "Use JPEG, PNG, WebP or GIF images."
    );
  }

  const original: PreparedPostMedia = {
    blob: file,
    mime,
    ext: postMediaExtension(mime) ?? "jpg",
    name: file.name,
  };

  if (mime === "image/gif") {
    if (file.size > POST_MEDIA_MAX_BYTES) {
      throw new Error("GIFs must be 10 MB or smaller.");
    }
    return original;
  }

  let img: HTMLImageElement;
  try {
    img = await loadImage(file);
  } catch {
    // If the browser cannot decode the file, keep small allowed uploads.
    if (file.size <= POST_MEDIA_MAX_BYTES) return original;
    throw new Error("That image could not be read. Try exporting it as JPEG or PNG.");
  }

  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  const longest = Math.max(width, height);
  const needsResize =
    file.size > 3.5 * 1024 * 1024 || longest > 3000;

  if (!needsResize) {
    if (file.size <= POST_MEDIA_MAX_BYTES) return original;
  }

  const outputMime =
    mime === "image/png" || mime === "image/webp" ? "image/webp" : "image/jpeg";
  const outputExt = outputMime === "image/webp" ? "webp" : "jpg";
  const targetMax = 2560;
  let scale = Math.min(1, targetMax / Math.max(longest, 1));

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) break;
    // Match the app's dark surface if a transparent PNG is flattened.
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    let blob = await canvasBlob(canvas, outputMime, attempt === 0 ? 0.86 : 0.76);
    if (!blob) {
      // WebP encoding is unsupported in some browsers.
      blob = await canvasBlob(canvas, "image/jpeg", 0.86);
      if (blob) {
        const prepared = {
          blob,
          mime: "image/jpeg",
          ext: "jpg",
          name: `${baseName(file.name)}.jpg`,
        };
        if (prepared.blob.size <= POST_MEDIA_MAX_BYTES) return prepared;
        scale *= 0.75;
        continue;
      }
      break;
    }
    const prepared: PreparedPostMedia = {
      blob,
      mime: blob.type || outputMime,
      ext: blob.type === "image/jpeg" ? "jpg" : outputExt,
      name: `${baseName(file.name)}.${blob.type === "image/jpeg" ? "jpg" : outputExt}`,
    };
    if (prepared.blob.size <= POST_MEDIA_MAX_BYTES && prepared.blob.size > 0) {
      return prepared;
    }
    // Still too large: shrink dimensions for the next pass.
    scale *= 0.72;
  }

  if (file.size <= POST_MEDIA_MAX_BYTES) return original;
  throw new Error("That image is too large. Choose one under 10 MB.");
}
