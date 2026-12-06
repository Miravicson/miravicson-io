"use client";

import { useId, useState } from "react";
import { Label } from "@/components/ui/label";
import type { MediaOption } from "@/lib/admin/content";
import { useFormState } from "./action-form";

/** Picks an existing media item, with a preview. Uploads happen in /admin/media. */
export function MediaSelect({
  name,
  label,
  hint,
  defaultValue,
  options,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultValue: string | null;
  options: MediaOption[];
}) {
  const state = useFormState();
  const id = useId();
  const initial = state.values?.[name] ?? defaultValue ?? "";
  const [value, setValue] = useState(initial);
  const [seen, setSeen] = useState(initial);
  if (initial !== seen) {
    setSeen(initial);
    setValue(initial);
  }
  const error = state.fieldErrors?.[name]?.[0];
  const selected = options.find((o) => o.id === value);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-start gap-3">
        <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
          {selected ? (
            // Admin-only thumbnail of an arbitrary media URL; next/image would
            // need every source host configured.
            // biome-ignore lint/performance/noImgElement: admin preview
            <img src={selected.url} alt="" className="size-full object-cover" />
          ) : (
            <span className="text-xs text-muted-foreground">None</span>
          )}
        </div>
        <select
          id={id}
          name={name}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={Boolean(error)}
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring md:text-sm [&>option]:bg-popover"
        >
          <option value="">None</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : (
        <p className="text-sm text-muted-foreground">
          {hint ? `${hint} ` : ""}
          <a
            href="/admin/media"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Media library
          </a>{" "}
          (upload, then reload this page).
        </p>
      )}
    </div>
  );
}
