import { registerUploadAction } from "@/app/admin/media/actions";
import { removeMediaFile, uploadMediaFile } from "@/lib/storage/browser";
import {
  formatBytes,
  isAllowedMime,
  libraryPath,
  MEDIA_MAX_BYTES,
  type MEDIA_MIME_TYPES,
} from "@/lib/storage/limits";
import { altFromName, readDimensions } from "../media-uploader";

/**
 * Uploads an image pasted, dropped or picked in the editor to the media
 * library (same path as the library's uploader) and returns its reference.
 */
export async function uploadImageToLibrary(
  file: File
): Promise<{ id: string; ref: string; previewUrl: string }> {
  if (!isAllowedMime(file.type) || !file.type.startsWith("image/")) {
    throw new Error("Only images can be inserted here.");
  }
  if (file.size > MEDIA_MAX_BYTES) {
    throw new Error(
      `Too large (${formatBytes(file.size)}). The limit is ${formatBytes(MEDIA_MAX_BYTES)}.`
    );
  }
  const mime = file.type as (typeof MEDIA_MIME_TYPES)[number];
  const path = libraryPath(file.name, mime);
  await uploadMediaFile(file, path, mime);
  const previewUrl = URL.createObjectURL(file);
  const { width, height } = await readDimensions(previewUrl);
  const res = await registerUploadAction({
    path,
    alt: altFromName(file.name) || "Image",
    width,
    height,
  });
  if (!res.id) {
    await removeMediaFile(path);
    throw new Error(res.error ?? "Upload failed.");
  }
  return { id: res.id, ref: `media:${res.id}`, previewUrl };
}
