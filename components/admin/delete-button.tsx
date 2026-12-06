"use client";

import { Button } from "@/components/ui/button";

/**
 * Submits the surrounding form to a different Server Action after a
 * confirmation prompt.
 */
export function DeleteButton({
  action,
  confirmText = "Delete this item?",
}: {
  action: (formData: FormData) => Promise<void>;
  confirmText?: string;
}) {
  return (
    <Button
      type="submit"
      variant="destructive"
      formAction={action}
      onClick={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
    >
      Delete
    </Button>
  );
}
