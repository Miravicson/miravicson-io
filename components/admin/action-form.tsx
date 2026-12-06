"use client";

import { createContext, type ReactNode, use, useActionState } from "react";
import { Button } from "@/components/ui/button";
import { type FormState, initialFormState } from "@/lib/admin/form";
import { cn } from "@/lib/utils";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

const FormStateContext = createContext<FormState>(initialFormState);

/** The current form's state, for fields that show their own errors. */
export function useFormState() {
  return use(FormStateContext);
}

/**
 * A form bound to a Server Action through useActionState. Shows a success or
 * error message and disables the submit button while saving.
 */
export function ActionForm({
  action,
  children,
  submitLabel = "Save",
  className,
  footer,
}: {
  action: Action;
  children: ReactNode;
  submitLabel?: string;
  className?: string;
  /** Extra controls next to the submit button (e.g. a delete button). */
  footer?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);

  return (
    <FormStateContext value={state}>
      <form action={formAction} className={cn("space-y-4", className)}>
        {children}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : submitLabel}
          </Button>
          {footer}
          {state.message && !pending ? (
            <p
              role="status"
              className={cn(
                "text-sm",
                state.status === "error"
                  ? "text-destructive"
                  : "text-muted-foreground"
              )}
            >
              {state.message}
            </p>
          ) : null}
        </div>
      </form>
    </FormStateContext>
  );
}
