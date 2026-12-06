"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { MediaOption } from "@/lib/admin/content";
import { useFormState } from "../action-form";

// MDXEditor is browser-only.
const PostMarkdownEditor = dynamic(() => import("./mdx-editor"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      className="h-[28rem] animate-pulse rounded-md border bg-muted"
    >
      <span className="sr-only">Loading the editor…</span>
    </div>
  ),
});

/**
 * The post body: MDXEditor plus the hidden field the form submits. Warns
 * before leaving the page with unsaved changes.
 */
export function BodyField({
  name,
  defaultValue,
  media,
}: {
  name: string;
  defaultValue: string;
  media: MediaOption[];
}) {
  const state = useFormState();
  const [value, setValue] = useState(defaultValue);
  const [saved, setSaved] = useState(defaultValue);
  const dirty = value !== saved;

  // After a successful save, what's in the editor is what's stored.
  // biome-ignore lint/correctness/useExhaustiveDependencies: on save only
  useEffect(() => {
    if (state.status === "success") setSaved(value);
  }, [state]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-sm font-medium">Text</span>
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {dirty ? "Unsaved changes" : ""}
        </span>
      </div>
      <input type="hidden" name={name} value={value} />
      <PostMarkdownEditor
        markdown={defaultValue}
        diffMarkdown={defaultValue}
        media={media}
        onChange={(md, initialNormalize) => {
          setValue(md);
          // The editor rewrites the Markdown in its own style when it loads
          // (bullets, escapes); that isn't an edit.
          if (initialNormalize) setSaved(md);
        }}
      />
      <p className="text-xs text-muted-foreground">
        Use the toolbar's last button to switch between the visual editor,
        Markdown source and a diff with the version you opened.
      </p>
    </div>
  );
}
