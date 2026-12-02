import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

export const MEDIA_RULES = {
  image: {
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    maxBytes: 20 * 1024 * 1024, // 20 MB
  },
  logo: {
    mimeTypes: ["image/svg+xml", "image/png", "image/webp"],
    maxBytes: 5 * 1024 * 1024, // 5 MB
  },
  video: {
    mimeTypes: ["video/mp4", "video/webm"],
    maxBytes: 100 * 1024 * 1024, // 100 MB
  },
  document: {
    mimeTypes: ["application/pdf"],
    maxBytes: 50 * 1024 * 1024, // 50 MB
  },
} as const;

export type MediaCategory = keyof typeof MEDIA_RULES;

export function inferMediaCategory(mimeType: string, requested?: string): MediaCategory | null {
  if (requested && requested in MEDIA_RULES) {
    const rule = MEDIA_RULES[requested as MediaCategory];
    if ((rule.mimeTypes as readonly string[]).includes(mimeType)) {
      return requested as MediaCategory;
    }
  }
  if ((MEDIA_RULES.image.mimeTypes as readonly string[]).includes(mimeType)) return "image";
  if ((MEDIA_RULES.logo.mimeTypes as readonly string[]).includes(mimeType)) return "logo";
  if ((MEDIA_RULES.video.mimeTypes as readonly string[]).includes(mimeType)) return "video";
  if ((MEDIA_RULES.document.mimeTypes as readonly string[]).includes(mimeType)) return "document";
  return null;
}

export function sanitizeSvg(svgContent: string): string {
  // Strip script tags, foreignObject, event handler attributes, and javascript: URIs
  return svgContent
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

export function validateUpload(file: {
  name: string;
  type: string;
  size: number;
}, preferredCategory?: string): { ok: true; category: MediaCategory } | { ok: false; error: string } {
  const category = inferMediaCategory(file.type, preferredCategory);
  if (!category) {
    return {
      ok: false,
      error: `Unsupported file type "${file.type}". Allowed: JPEG, PNG, WebP, AVIF, safe SVG, MP4, WebM, PDF.`,
    };
  }
  const maxBytes = MEDIA_RULES[category].maxBytes;
  if (file.size <= 0) {
    return { ok: false, error: "File is empty." };
  }
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return {
      ok: false,
      error: `File exceeds the ${maxMb} MB limit for ${category} uploads.`,
    };
  }
  return { ok: true, category };
}

export type StoredFileResult = {
  filename: string;
  url: string;
  fileSizeBytes: number;
};

export async function saveUploadedFile(params: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  folder: string;
}): Promise<StoredFileResult> {
  const safeFolder = params.folder.replace(/[^a-z0-9-_]/gi, "").toLowerCase() || "general";
  const ext = path.extname(params.originalName).toLowerCase().replace(/[^.a-z0-9]/g, "") || "";
  const stem = path
    .basename(params.originalName, path.extname(params.originalName))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "asset";

  const uniqueSuffix = crypto.randomBytes(4).toString("hex");
  const filename = `${stem}-${uniqueSuffix}${ext}`;

  let payload = params.buffer;
  if (params.mimeType === "image/svg+xml") {
    payload = Buffer.from(sanitizeSvg(params.buffer.toString("utf8")), "utf8");
  }

  // Local driver writes to public/uploads/<folder>/<filename>.
  // Swap this branch to S3/R2 PutObjectCommand when STORAGE_DRIVER=s3 in production.
  const uploadDir = path.join(process.cwd(), "public", "uploads", safeFolder);
  await fs.mkdir(uploadDir, { recursive: true });
  const targetPath = path.join(uploadDir, filename);
  await fs.writeFile(targetPath, payload);

  return {
    filename,
    url: `/uploads/${safeFolder}/${filename}`,
    fileSizeBytes: payload.byteLength,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
