import type { z } from "zod";

/** State shared by every admin form (useActionState). */
export interface FormState {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** The submitted values, so a failed save doesn't wipe the user's input. */
  values?: Record<string, string>;
}

export const initialFormState: FormState = { status: "idle" };

export function formValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && !key.startsWith("$ACTION")) {
      values[key] = value;
    }
  }
  return values;
}

/** Validates FormData against a schema; on failure returns a ready FormState. */
export function parseForm<S extends z.ZodType>(
  schema: S,
  formData: FormData
): { ok: true; data: z.output<S> } | { ok: false; state: FormState } {
  const values = formValues(formData);
  const result = schema.safeParse(values);
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    fieldErrors[key] ??= [];
    fieldErrors[key].push(issue.message);
  }
  return {
    ok: false,
    state: {
      status: "error",
      message: "Please fix the highlighted fields.",
      fieldErrors,
      values,
    },
  };
}

/** Turns an unexpected error into a FormState (never leaks a stack trace). */
export function failure(error: unknown, values?: Record<string, string>) {
  const message =
    error instanceof Error ? error.message : "Something went wrong.";
  return { status: "error", message, values } satisfies FormState;
}

/** The `id` field of a delete form, validated as a uuid. */
export function idFrom(formData: FormData, key = "id"): string {
  const id = String(formData.get(key) ?? "");
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  ) {
    throw new Error("Invalid id.");
  }
  return id;
}

/**
 * formValues, plus multi-value fields (checkbox groups) joined with commas,
 * so a failed save can re-tick them.
 */
export function formValuesWithLists(
  formData: FormData,
  lists: readonly string[]
): Record<string, string> {
  const values = formValues(formData);
  for (const name of lists) {
    values[name] = formData.getAll(name).map(String).join(",");
  }
  return values;
}
