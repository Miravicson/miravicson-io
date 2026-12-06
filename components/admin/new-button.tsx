import { Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function NewButton({ href, label }: { href: string; label: string }) {
  return (
    <Button asChild size="sm">
      <Link href={href}>
        <Plus className="size-4" aria-hidden />
        {label}
      </Link>
    </Button>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="mb-4 inline-block text-sm text-muted-foreground hover:underline"
    >
      ← {label}
    </Link>
  );
}
