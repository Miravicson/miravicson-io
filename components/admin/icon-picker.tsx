"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { searchIconsAction } from "@/app/admin/skills/actions";
import type { IconMatch } from "@/components/icons/ref-icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useFormState } from "./action-form";

function Svg({ viewBox, body }: { viewBox: string; body: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      className="size-6"
      aria-hidden="true"
      // Bodies come from the installed Iconify packages via a server action.
      // biome-ignore lint/security/noDangerouslySetInnerHtml: trusted, bundled SVG data
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}

/**
 * Stores an `iconify:<set>:<name>` reference. Search runs on the server, so
 * the icon sets never ship to the browser.
 */
export function IconPicker({
  name,
  label,
  defaultValue,
  current,
}: {
  name: string;
  label: string;
  defaultValue: string | null;
  /** The saved icon, rendered by the server. */
  current: IconMatch | null;
}) {
  const state = useFormState();
  const id = useId();
  const [value, setValue] = useState(
    state.values?.[name] ?? defaultValue ?? ""
  );
  const [preview, setPreview] = useState<IconMatch | null>(current);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<IconMatch[]>([]);
  const [searched, setSearched] = useState("");
  const [pending, startTransition] = useTransition();
  const error = state.fieldErrors?.[name]?.[0];

  // Debounced search; only the latest query's results are kept, so a slow
  // earlier response can't overwrite a newer one.
  const latest = useRef(0);
  useEffect(() => {
    const q = query.trim();
    const ticket = ++latest.current;
    if (q.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      startTransition(async () => {
        const found = await searchIconsAction(q);
        if (ticket === latest.current) {
          setResults(found);
          setSearched(q);
        }
      });
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-md border">
          {preview && preview.ref === value ? <Svg {...preview} /> : null}
        </div>
        <Input
          id={id}
          name={name}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="iconify:simple-icons:typescript"
          aria-invalid={Boolean(error)}
        />
        {value ? (
          <button
            type="button"
            className="shrink-0 text-sm underline"
            onClick={() => setValue("")}
          >
            Clear
          </button>
        ) : null}
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search icons (e.g. postgres, react)…"
        aria-label="Search icons"
      />
      {query.trim().length >= 2 ? (
        <div className="max-h-56 overflow-y-auto rounded-md border p-2">
          {results.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {pending || searched !== query.trim()
                ? "Searching…"
                : "No icons found."}
            </p>
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-1">
              {results.map((r) => (
                <li key={r.ref}>
                  <button
                    type="button"
                    title={r.ref}
                    onClick={() => {
                      setValue(r.ref);
                      setPreview(r);
                    }}
                    className={cn(
                      "flex w-full flex-col items-center gap-1 rounded-md p-2 text-xs hover:bg-accent",
                      r.ref === value && "bg-accent ring-1 ring-ring"
                    )}
                  >
                    <Svg {...r} />
                    <span className="w-full truncate">{r.name}</span>
                    <span className="w-full truncate text-[0.65rem] text-muted-foreground">
                      {r.ref.split(":")[1]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
