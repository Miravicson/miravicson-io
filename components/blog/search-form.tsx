import { Search } from "lucide-react";

/** Plain GET form to /articles?q=, so search works without JavaScript. */
export function SearchForm({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <search>
      <form action="/articles" className="flex max-w-md gap-2">
        <label className="relative flex-1">
          <span className="sr-only">Search articles</span>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-secondary-text"
          />
          <input
            type="search"
            name="q"
            defaultValue={defaultValue}
            placeholder="Search articles"
            maxLength={200}
            className="h-10 w-full rounded-md border border-secondary-text/30 bg-transparent pr-3 pl-9 text-[0.9375rem] text-primary-text outline-none placeholder:text-secondary-text focus:border-primary-text"
          />
        </label>
        <button
          type="submit"
          className="h-10 rounded-md border border-secondary-text/30 px-4 text-[0.9375rem] font-medium hover:border-primary-text"
        >
          Search
        </button>
      </form>
    </search>
  );
}
