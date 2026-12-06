import { CircleAlert, Info, Lightbulb, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TYPES = {
  note: { icon: Info, className: "border-l-sky-500", label: "Note" },
  tip: { icon: Lightbulb, className: "border-l-green-500", label: "Tip" },
  warning: {
    icon: TriangleAlert,
    className: "border-l-yellow-500",
    label: "Warning",
  },
  danger: { icon: CircleAlert, className: "border-l-red-500", label: "Danger" },
} as const;

/** `:::callout{type title}` */
export function Callout({
  type = "note",
  title,
  children,
}: {
  type?: keyof typeof TYPES;
  title?: string;
  children?: ReactNode;
}) {
  const t = TYPES[type] ?? TYPES.note;
  const Icon = t.icon;
  return (
    <aside
      role="note"
      className={cn(
        "my-[2rem] rounded-md border border-l-4 bg-top-background px-5 py-4 text-paragraph-text",
        t.className
      )}
    >
      <p className="mb-2 flex items-center gap-2 font-medium text-primary-text">
        <Icon className="size-4" aria-hidden />
        {title || t.label}
      </p>
      <div className="[&>p+p]:mt-4 [&>p]:text-[1rem]">{children}</div>
    </aside>
  );
}
