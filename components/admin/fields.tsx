"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useFormState } from "./action-form";

interface BaseProps {
  name: string;
  label: string;
  hint?: string;
  defaultValue?: string | null;
}

function useField(name: string, defaultValue?: string | null) {
  const state = useFormState();
  const id = useId();
  return {
    id,
    error: state.fieldErrors?.[name]?.[0],
    // After a failed save, show what was submitted rather than the old value.
    value: state.values?.[name] ?? defaultValue ?? "",
  };
}

function Hint({
  id,
  hint,
  error,
}: {
  id: string;
  hint?: string;
  error?: string;
}) {
  if (error) {
    return (
      <p id={`${id}-msg`} className="text-sm text-destructive">
        {error}
      </p>
    );
  }
  return hint ? (
    <p id={`${id}-msg`} className="text-sm text-muted-foreground">
      {hint}
    </p>
  ) : null;
}

export function TextField({
  name,
  label,
  hint,
  defaultValue,
  type = "text",
  placeholder,
}: BaseProps & { type?: string; placeholder?: string }) {
  const { id, error, value } = useField(name, defaultValue);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        // Re-mount when the value changes so defaultValue applies.
        key={value}
        id={id}
        name={name}
        type={type}
        placeholder={placeholder}
        defaultValue={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
      />
      <Hint id={id} hint={hint} error={error} />
    </div>
  );
}

export function TextAreaField({
  name,
  label,
  hint,
  defaultValue,
  rows = 4,
}: BaseProps & { rows?: number }) {
  const { id, error, value } = useField(name, defaultValue);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        key={value}
        id={id}
        name={name}
        rows={rows}
        defaultValue={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
      />
      <Hint id={id} hint={hint} error={error} />
    </div>
  );
}

export function CheckboxField({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked: boolean;
}) {
  const state = useFormState();
  const id = useId();
  // After a failed save, keep what was submitted (absent = unticked).
  const checked = state.values ? state.values[name] === "on" : defaultChecked;
  return (
    <div className="flex items-center gap-2">
      <input
        key={String(checked)}
        id={id}
        name={name}
        type="checkbox"
        defaultChecked={checked}
        className="size-4 accent-primary"
      />
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
    </div>
  );
}

export function SelectField({
  name,
  label,
  hint,
  defaultValue,
  options,
  emptyLabel,
}: BaseProps & {
  options: readonly { value: string; label: string }[];
  /** Adds a first option with an empty value (e.g. "None"). */
  emptyLabel?: string;
}) {
  const { id, error, value } = useField(name, defaultValue);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <select
        key={value}
        id={id}
        name={name}
        defaultValue={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring md:text-sm [&>option]:bg-popover"
      >
        {emptyLabel !== undefined ? (
          <option value="">{emptyLabel}</option>
        ) : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Hint id={id} hint={hint} error={error} />
    </div>
  );
}

/**
 * A set of checkboxes that all submit under `name` (read them with
 * FormData.getAll). Options can be split into labelled groups.
 */
export function CheckboxGroupField({
  name,
  label,
  hint,
  options,
  defaultValue,
  emptyText = "Nothing to choose from yet.",
}: {
  name: string;
  label: string;
  hint?: string;
  options: readonly { value: string; label: string; group?: string }[];
  defaultValue: readonly string[];
  emptyText?: string;
}) {
  const state = useFormState();
  const id = useId();
  // After a failed save, keep what was ticked (the action joins them).
  const submitted = state.values?.[name];
  const selected = new Set(
    submitted !== undefined
      ? submitted.split(",").filter(Boolean)
      : defaultValue
  );
  const groups = [...new Set(options.map((o) => o.group ?? ""))];
  const error = state.fieldErrors?.[name]?.[0];
  return (
    <fieldset className="space-y-1.5" aria-describedby={`${id}-msg`}>
      <legend className="text-sm font-medium">{label}</legend>
      {options.length ? (
        groups.map((group) => (
          <div key={group} className="pt-1">
            {group ? (
              <p className="mb-1 text-xs text-muted-foreground">{group}</p>
            ) : null}
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {options
                .filter((o) => (o.group ?? "") === group)
                .map((o) => (
                  <label
                    key={o.value}
                    className="flex items-center gap-2 text-sm"
                  >
                    <input
                      key={`${o.value}-${selected.has(o.value)}`}
                      type="checkbox"
                      name={name}
                      value={o.value}
                      defaultChecked={selected.has(o.value)}
                      className="size-4 accent-primary"
                    />
                    {o.label}
                  </label>
                ))}
            </div>
          </div>
        ))
      ) : (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      )}
      <Hint id={id} hint={hint} error={error} />
    </fieldset>
  );
}
