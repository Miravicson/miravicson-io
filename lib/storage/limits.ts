/**
 * The `media` bucket's rules, mirrored from
 * supabase/migrations/20261205120500_storage.sql so the admin can check a
 * file before uploading it. Storage enforces the real limits; the pgTAP test
 * supabase/tests/database/media.test.sql fails if these drift.
 */
export const MEDIA_BUCKET = "media";
export const MEDIA_MAX_BYTES = 20 * 1024 * 1024; // 20 MiB
export const MEDIA_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/svg+xml",
  "application/pdf",
] as const;

/** Uploads from the admin library live under this prefix. */
export const LIBRARY_PREFIX = "library/";

const EXT: Record<(typeof MEDIA_MIME_TYPES)[number], string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
};

export function isAllowedMime(
  mime: string
): mime is (typeof MEDIA_MIME_TYPES)[number] {
  return (MEDIA_MIME_TYPES as readonly string[]).includes(mime);
}

/**
 * library/<yyyy>/<mm>/<random>-<name>.<ext>: unique, readable, and safe for
 * URLs (lowercase ASCII, digits and dashes only).
 */
export function libraryPath(
  fileName: string,
  mime: (typeof MEDIA_MIME_TYPES)[number],
  now = new Date()
) {
  const base =
    fileName
      .replace(/\.[^.]+$/, "")
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "file";
  const random = crypto.randomUUID().slice(0, 8);
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${LIBRARY_PREFIX}${yyyy}/${mm}/${random}-${base}.${EXT[mime]}`;
}

export function formatBytes(bytes: number | null | undefined) {
  if (bytes == null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
