"use client";

import { useEffect, useId, useState } from "react";
import { Label } from "@/components/ui/label";
import { useFormState } from "../action-form";

/** ISO → the value an <input type="datetime-local"> shows, in local time. */
function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Publish date and time in the browser's timezone; submits an ISO timestamp
 * so the server never has to guess the timezone.
 */
export function PublishAtField({
  name,
  label,
  hint,
  defaultValue,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultValue: string | null;
}) {
  const state = useFormState();
  const id = useId();
  const error = state.fieldErrors?.[name]?.[0];
  const iso = state.values?.[name] ?? defaultValue ?? "";
  // Local time is only known in the browser: fill in after hydration.
  const [local, setLocal] = useState("");
  const [zone, setZone] = useState("");
  useEffect(() => setLocal(toLocalInput(iso)), [iso]);
  useEffect(
    () => setZone(Intl.DateTimeFormat().resolvedOptions().timeZone),
    []
  );
  const value = local ? new Date(local).toISOString() : "";
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <input type="hidden" name={name} value={value} />
      <input
        id={id}
        type="datetime-local"
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-msg`}
        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring md:text-sm"
      />
      <p
        id={`${id}-msg`}
        className={
          error ? "text-sm text-destructive" : "text-sm text-muted-foreground"
        }
      >
        {error ?? hint ?? (zone ? `Your timezone: ${zone}` : "\u00a0")}
      </p>
    </div>
  );
}

/** Topic checkboxes; submits every ticked id as `tag_ids`. */
export function TopicsField({
  topics,
  defaultValue,
}: {
  topics: { id: string; name: string }[];
  defaultValue: string[];
}) {
  const state = useFormState();
  const submitted = state.values?.tag_ids;
  const selected = new Set(
    submitted !== undefined
      ? submitted.split(",").filter(Boolean)
      : defaultValue
  );
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-medium">Topics</legend>
      {topics.length ? (
        <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
          {topics.map((t) => (
            <label key={t.id} className="flex items-center gap-2 text-sm">
              <input
                key={`${t.id}-${selected.has(t.id)}`}
                type="checkbox"
                name="tag_ids"
                value={t.id}
                defaultChecked={selected.has(t.id)}
                className="size-4 accent-primary"
              />
              {t.name}
            </label>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No topics yet.</p>
      )}
    </fieldset>
  );
}
