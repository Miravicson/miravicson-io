"use client";

import { Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { registerUploadAction } from "@/app/admin/media/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { removeMediaFile, uploadMediaFile } from "@/lib/storage/browser";
import {
  formatBytes,
  isAllowedMime,
  libraryPath,
  MEDIA_MAX_BYTES,
  MEDIA_MIME_TYPES,
} from "@/lib/storage/limits";
import { cn } from "@/lib/utils";

interface Staged {
  key: string;
  file: File;
  alt: string;
  preview: string | null;
  status: "ready" | "invalid" | "uploading" | "done" | "error";
  message?: string;
}

/** "my_photo-2024.final.JPG" → "My photo 2024 final" */
export function altFromName(name: string) {
  const base = name
    .replace(/\.[^.]+$/, "")
    .replace(/[_.-]+/g, " ")
    .trim();
  return base.charAt(0).toUpperCase() + base.slice(1);
}

export function readDimensions(url: string) {
  return new Promise<{ width: number | null; height: number | null }>(
    (resolve) => {
      const img = new Image();
      img.onload = () =>
        resolve({
          width: img.naturalWidth || null,
          height: img.naturalHeight || null,
        });
      img.onerror = () => resolve({ width: null, height: null });
      img.src = url;
    }
  );
}

function stage(file: File): Staged {
  const key = `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`;
  const base = { key, file, alt: altFromName(file.name), preview: null };
  if (!isAllowedMime(file.type)) {
    return {
      ...base,
      status: "invalid",
      message: "Unsupported type. Use PNG, JPEG, WebP, GIF, AVIF, SVG or PDF.",
    };
  }
  if (file.size > MEDIA_MAX_BYTES) {
    return {
      ...base,
      status: "invalid",
      message: `Too large (${formatBytes(file.size)}). The limit is ${formatBytes(MEDIA_MAX_BYTES)}.`,
    };
  }
  return {
    ...base,
    status: "ready",
    preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
  };
}

export function MediaUploader() {
  const router = useRouter();
  const inputId = useId();
  const [items, setItems] = useState<Staged[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const update = (key: string, patch: Partial<Staged>) =>
    setItems((all) => all.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  function add(files: FileList | null) {
    // Copy now: a FileList is live, and the input is cleared right after
    // this call (so the same file can be picked again), which would empty it
    // before a deferred state update reads it.
    const picked = [...(files ?? [])].map(stage);
    if (!picked.length) return;
    setItems((all) => [...all.filter((i) => i.status !== "done"), ...picked]);
  }

  function discard(item: Staged) {
    if (item.preview) URL.revokeObjectURL(item.preview);
    setItems((all) => all.filter((i) => i.key !== item.key));
  }

  async function uploadAll() {
    setBusy(true);
    let uploaded = 0;
    for (const item of items) {
      if (item.status !== "ready" && item.status !== "error") continue;
      if (!item.alt.trim()) {
        update(item.key, { status: "error", message: "Add alt text first." });
        continue;
      }
      update(item.key, { status: "uploading", message: undefined });
      const mime = item.file.type as (typeof MEDIA_MIME_TYPES)[number];
      const path = libraryPath(item.file.name, mime);
      try {
        await uploadMediaFile(item.file, path, mime);
      } catch (error) {
        update(item.key, {
          status: "error",
          message: error instanceof Error ? error.message : "Upload failed.",
        });
        continue;
      }
      const { width, height } = item.preview
        ? await readDimensions(item.preview)
        : { width: null, height: null };
      const res = await registerUploadAction({
        path,
        alt: item.alt.trim(),
        width,
        height,
      });
      if (res.error) {
        await removeMediaFile(path);
        update(item.key, { status: "error", message: res.error });
        continue;
      }
      uploaded++;
      update(item.key, { status: "done", message: "Uploaded." });
    }
    setBusy(false);
    if (uploaded) router.refresh();
  }

  const pending = items.filter(
    (i) => i.status === "ready" || i.status === "error"
  ).length;

  return (
    <div className="space-y-4">
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          add(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 text-center text-sm text-muted-foreground hover:bg-accent/50",
          dragging && "border-ring bg-accent/50"
        )}
      >
        <Upload className="size-6" aria-hidden />
        <span>
          <span className="font-medium text-foreground">Choose files</span> or
          drop them here
        </span>
        <span>
          PNG, JPEG, WebP, GIF, AVIF, SVG or PDF, up to{" "}
          {formatBytes(MEDIA_MAX_BYTES)} each
        </span>
        <input
          id={inputId}
          type="file"
          multiple
          accept={MEDIA_MIME_TYPES.join(",")}
          className="sr-only"
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {items.length ? (
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.key}
              data-file={item.file.name}
              className="flex items-start gap-3 rounded-lg border p-3"
            >
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-xs text-muted-foreground">
                {item.preview ? (
                  // biome-ignore lint/performance/noImgElement: local preview of a File (blob: URL)
                  <img
                    src={item.preview}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  item.file.type.split("/")[1]?.toUpperCase()
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="truncate text-sm">
                  {item.file.name}{" "}
                  <span className="text-muted-foreground">
                    · {formatBytes(item.file.size)}
                  </span>
                </p>
                {item.status !== "invalid" ? (
                  <Input
                    aria-label={`Alt text for ${item.file.name}`}
                    value={item.alt}
                    disabled={
                      item.status === "uploading" || item.status === "done"
                    }
                    onChange={(e) => update(item.key, { alt: e.target.value })}
                    placeholder="Describe the image (alt text)"
                  />
                ) : null}
                {item.message ? (
                  <p
                    role="status"
                    className={cn(
                      "text-sm",
                      item.status === "done"
                        ? "text-muted-foreground"
                        : "text-destructive"
                    )}
                  >
                    {item.message}
                  </p>
                ) : item.status === "uploading" ? (
                  <p role="status" className="text-sm text-muted-foreground">
                    Uploading…
                  </p>
                ) : null}
              </div>
              {item.status !== "uploading" ? (
                <button
                  type="button"
                  aria-label={`Remove ${item.file.name} from the list`}
                  className="rounded p-1 hover:bg-accent"
                  onClick={() => discard(item)}
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {pending ? (
        <Button type="button" onClick={uploadAll} disabled={busy}>
          {busy
            ? "Uploading…"
            : `Upload ${pending} file${pending === 1 ? "" : "s"}`}
        </Button>
      ) : null}
    </div>
  );
}
