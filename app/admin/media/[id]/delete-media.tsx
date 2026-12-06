"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/admin/form";
import { deleteMediaAction } from "../actions";

export function DeleteMedia({ id, inUse }: { id: string; inUse: boolean }) {
  const [state, action, pending] = useActionState(
    deleteMediaAction,
    initialFormState
  );
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm("Delete this file? This can't be undone.")) {
          e.preventDefault();
        }
      }}
      className="space-y-2"
    >
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="destructive" disabled={inUse || pending}>
        {pending ? "Deleting…" : "Delete"}
      </Button>
      {inUse ? (
        <p className="text-sm text-muted-foreground">
          Remove it from the places listed above before deleting.
        </p>
      ) : null}
      {state.status === "error" ? (
        <p role="status" className="text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
