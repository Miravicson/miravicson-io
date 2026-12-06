import type { ReactNode } from "react";

/** `:highlight[…]` — was ArticleHighlight. */
export function Highlight({ children }: { children?: ReactNode }) {
  return (
    <span className="font-special italic leading-[1.7] text-[1.125rem]">
      {children}
    </span>
  );
}
