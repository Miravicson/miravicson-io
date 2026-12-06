import { compileMDX } from "next-mdx-remote/rsc";

import SyntaxHighlighter from "react-syntax-highlighter";
import ArticleBullet from "../components/article-bullet";
import ArticleHeader from "../components/article-header";
import ArticleHighlight from "../components/article-highlight";
import ArticleImage from "../components/article-image";
import ArticleOrderedList from "../components/article-ordered-list";
import ArticleParagraph from "../components/article-paragraph";

export async function MDX({ content }: { content: string }) {
  const compiled = await compileMDX({
    source: content,
    options: {
      // Posts are trusted, repo-local files that pass JS props (e.g. `list={[...]}`),
      // so allow JS expressions but keep v6's dangerous-JS guard (eval, require, process...).
      blockJS: false,
      blockDangerousJS: true,
    },
    components: {
      SyntaxHighlighter,
      ArticleParagraph,
      ArticleHeader,
      ArticleBullet,
      ArticleHighlight,
      ArticleImage,
      ArticleOrderedList,
    },
  });

  return <>{compiled.content}</>;
}
