import type React from "react";
import type { ReactElement } from "react";

interface Props {
  children: React.ReactNode;
}

export default function ArticleParagraph({ children }: Props): ReactElement {
  // A <div>, not a <p>: MDX wraps multi-line children in their own <p>, and
  // <p> inside <p> is invalid HTML (hydration error). The inner <p> takes the
  // styles from here, and its default margins are reset.
  return (
    <div
      className={`article-paragraph leading-[1.7] text-[1.125rem] m-0 [&>p]:m-0 text-paragraph-text-color dark:text-d-paragraph-text-color`}
    >
      {children}
    </div>
  );
}
