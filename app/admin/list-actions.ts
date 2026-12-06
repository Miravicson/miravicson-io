"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { setToggle, writeOrder } from "@/lib/admin/content";
import { type Orderable, reorderSchema, TOGGLES } from "@/lib/admin/schemas";

/** The public cache tag for each orderable table (see lib/content). */
const TAG: Record<Orderable, string> = {
  projects: "projects",
  experiences: "experiences",
  skills: "skills",
};

export async function reorderAction(
  table: Orderable,
  ids: string[]
): Promise<{ error?: string }> {
  const parsed = reorderSchema.safeParse({ table, ids });
  if (!parsed.success) return { error: "Invalid order." };
  try {
    await writeOrder(parsed.data.table, parsed.data.ids);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Save failed." };
  }
  updateTag(TAG[parsed.data.table]);
  return {};
}

const toggleSchema = z
  .object({
    table: z.enum(["projects", "experiences", "skills"]),
    id: z.uuid(),
    field: z.string(),
    value: z.boolean(),
  })
  .refine((d) => (TOGGLES[d.table] as readonly string[]).includes(d.field));

export async function toggleAction(
  table: Orderable,
  id: string,
  field: string,
  value: boolean
): Promise<{ error?: string }> {
  const parsed = toggleSchema.safeParse({ table, id, field, value });
  if (!parsed.success) return { error: "Invalid change." };
  try {
    await setToggle(
      parsed.data.table,
      parsed.data.id,
      parsed.data.field as never,
      parsed.data.value
    );
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Save failed." };
  }
  updateTag(TAG[parsed.data.table]);
  return {};
}
