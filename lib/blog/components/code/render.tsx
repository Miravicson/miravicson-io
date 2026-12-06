import type { ReactNode } from "react";
import styles from "../../article.module.css";
import { CopyCodeButton } from "./copy-button";

/** Fenced code, highlighted by Shiki on the server (lib/blog/pipeline.ts). */
export function CodeBlock({
  title,
  lang,
  code,
  children,
}: {
  title?: string;
  lang?: string;
  code?: string;
  children?: ReactNode;
}) {
  return (
    <div className={styles.code}>
      <div className={styles.codeBar}>
        <span className="truncate">{title || lang || ""}</span>
        <CopyCodeButton code={code ?? ""} />
      </div>
      {children}
    </div>
  );
}
