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
