"use client";

import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useRef, useState, useTransition } from "react";
import { reorderAction, toggleAction } from "@/app/admin/list-actions";
import type { Orderable } from "@/lib/admin/schemas";
import { cn } from "@/lib/utils";

export interface ListItem {
  id: string;
  title: string;
  subtitle?: string;
  href: string;
  icon?: ReactNode;
  toggles?: { field: string; label: string; value: boolean }[];
}

/**
 * A list that saves its order on drop (drag the grip, or use the arrow
 * buttons) and saves each toggle as soon as it changes.
 */
export function SortableList({
  table,
  items: initial,
}: {
  table: Orderable;
  items: ListItem[];
}) {
  const [items, setItems] = useState(initial);
  // Server re-renders (after any save) send fresh props: adopt them.
  const [seen, setSeen] = useState(initial);
  if (initial !== seen) {
    setSeen(initial);
    setItems(initial);
  }
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const dragId = useRef<string | null>(null);

  function save(next: ListItem[]) {
    const previous = items;
    setItems(next);
    setError(null);
    startTransition(async () => {
      const res = await reorderAction(
        table,
        next.map((i) => i.id)
      );
      if (res.error) {
        setItems(previous);
        setError(res.error);
      }
    });
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    save(next);
  }

  function toggle(id: string, field: string, value: boolean) {
    const previous = items;
    setItems(
      items.map((i) =>
        i.id === id
          ? {
              ...i,
              toggles: i.toggles?.map((t) =>
                t.field === field ? { ...t, value } : t
              ),
            }
          : i
      )
    );
    setError(null);
    startTransition(async () => {
      const res = await toggleAction(table, id, field, value);
      if (res.error) {
        setItems(previous);
        setError(res.error);
      }
    });
  }

  return (
    <div>
      <p
        role="status"
        className={cn(
          "mb-2 min-h-5 text-sm",
          error ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {error ?? (pending ? "Saving…" : "")}
      </p>
      <ul className="divide-y rounded-xl border bg-card">
        {items.map((item, index) => (
          <li
            key={item.id}
            data-id={item.id}
            draggable
            onDragStart={(e) => {
              dragId.current = item.id;
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const from = items.findIndex((i) => i.id === dragId.current);
              dragId.current = null;
              if (from !== -1) move(from, index);
            }}
            className="flex items-center gap-3 px-3 py-2"
          >
            <GripVertical
              className="size-4 shrink-0 cursor-grab text-muted-foreground"
              aria-hidden
            />
            {item.icon ? (
              <span className="flex size-6 shrink-0 items-center justify-center">
                {item.icon}
              </span>
            ) : null}
            <Link href={item.href} className="min-w-0 flex-1 hover:underline">
              <span className="block truncate font-medium">{item.title}</span>
              {item.subtitle ? (
                <span className="block truncate text-sm text-muted-foreground">
                  {item.subtitle}
                </span>
              ) : null}
            </Link>
            {item.toggles?.map((t) => (
              <label
                key={t.field}
                className="flex shrink-0 items-center gap-1.5 text-sm"
              >
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={t.value}
                  onChange={(e) => toggle(item.id, t.field, e.target.checked)}
                />
                {t.label}
              </label>
            ))}
            <div className="flex shrink-0">
              <button
                type="button"
                className="rounded p-1 hover:bg-accent disabled:opacity-30"
                aria-label={`Move ${item.title} up`}
                disabled={index === 0}
                onClick={() => move(index, index - 1)}
              >
                <ChevronUp className="size-4" />
              </button>
              <button
                type="button"
                className="rounded p-1 hover:bg-accent disabled:opacity-30"
                aria-label={`Move ${item.title} down`}
                disabled={index === items.length - 1}
                onClick={() => move(index, index + 1)}
              >
                <ChevronDown className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
