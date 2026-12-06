"use client";

import "@mdxeditor/editor/style.css";
import {
  BlockTypeSelect,
  BoldItalicUnderlineToggles,
  ButtonWithTooltip,
  CodeToggle,
  CreateLink,
  codeBlockPlugin,
  codeMirrorPlugin,
  DiffSourceToggleWrapper,
  type DirectiveDescriptor,
  type DirectiveEditorProps,
  diffSourcePlugin,
  directivesPlugin,
  GenericDirectiveEditor,
  headingsPlugin,
  InsertCodeBlock,
  InsertImage,
  InsertTable,
  InsertThematicBreak,
  imagePlugin,
  insertDirective$,
  insertImage$,
  insertMarkdown$,
  ListsToggle,
  linkDialogPlugin,
  linkPlugin,
  listsPlugin,
  MDXEditor,
  markdownShortcutPlugin,
  NestedLexicalEditor,
  PropertyPopover,
  quotePlugin,
  Separator,
  tablePlugin,
  thematicBreakPlugin,
  toolbarPlugin,
  UndoRedo,
  useLexicalNodeRemove,
  useMdastNodeUpdater,
  usePublisher,
} from "@mdxeditor/editor";
import { Highlighter, Images, MessageSquareWarning } from "lucide-react";
import type { RootContent } from "mdast";
import { useTheme } from "next-themes";
import { createContext, use, useMemo, useRef, useState } from "react";
import type { MediaOption } from "@/lib/admin/content";
import { cn } from "@/lib/utils";
import styles from "./editor.module.css";
import { uploadImageToLibrary } from "./upload";

type Node = DirectiveEditorProps["mdastNode"];

/**
 * The editor sits inside the post form, where Enter in a text field submits
 * (saves) the form. Its own fields must not do that.
 */
const noSubmit = (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (e.key === "Enter") {
    e.preventDefault();
    e.currentTarget.blur();
  }
};

/** `media:<id>` (or MDXEditor's escaped `media\:<id>`) → a URL to preview. */
const MediaContext = createContext<(src: string) => string | null>(() => null);

const mediaId = (src: string) =>
  /^media\\?:([0-9a-f-]{36})$/i.exec(src.trim())?.[1]?.toLowerCase() ?? null;

// ── Directive editors (one per registry component, lib/blog/components) ──

function HighlightEditor() {
  return (
    <span className={styles.highlight}>
      <NestedLexicalEditor<Node>
        block={false}
        getContent={(n) => n.children as RootContent[]}
        getUpdatedMdastNode={(n, children) => ({ ...n, children }) as Node}
      />
    </span>
  );
}

const CALLOUT_TYPES = ["note", "tip", "warning", "danger"] as const;

/** The directive label (`:::callout[Title]`) is kept apart from the body. */
const isLabel = (c: RootContent) =>
  c.type === "paragraph" &&
  Boolean((c.data as { directiveLabel?: boolean } | undefined)?.directiveLabel);

function CalloutEditor({ mdastNode }: DirectiveEditorProps) {
  const update = useMdastNodeUpdater<Node>();
  const remove = useLexicalNodeRemove();
  const attrs = mdastNode.attributes ?? {};
  const label = (mdastNode.children as RootContent[]).find(isLabel);
  return (
    <div
      className={cn(styles.callout, styles[`callout-${attrs.type ?? "note"}`])}
    >
      <div className={styles.calloutBar} contentEditable={false}>
        <select
          aria-label="Callout type"
          value={attrs.type ?? "note"}
          onChange={(e) =>
            update({ attributes: { ...attrs, type: e.target.value } })
          }
        >
          {CALLOUT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <input
          aria-label="Callout title"
          placeholder="Title (optional)"
          defaultValue={attrs.title ?? ""}
          onKeyDown={noSubmit}
          onBlur={(e) => {
            const { title: _old, ...rest } = attrs;
            const title = e.target.value.trim();
            update({ attributes: title ? { ...rest, title } : rest });
          }}
        />
        <button type="button" onClick={remove}>
          Remove
        </button>
      </div>
      <NestedLexicalEditor<Node>
        block
        getContent={(n) =>
          (n.children as RootContent[]).filter((c) => !isLabel(c))
        }
        getUpdatedMdastNode={(n, children) =>
          ({ ...n, children: label ? [label, ...children] : children }) as Node
        }
      />
    </div>
  );
}

const IMAGE_SIZES = "inline | wide | full";

function ImageDirectiveEditor({ mdastNode }: DirectiveEditorProps) {
  const update = useMdastNodeUpdater<Node>();
  const remove = useLexicalNodeRemove();
  const resolve = use(MediaContext);
  const attrs = mdastNode.attributes ?? {};
  const url = attrs.src ? resolve(attrs.src) : null;
  return (
    <figure className={styles.imageDirective} contentEditable={false}>
      {url ? (
        // biome-ignore lint/performance/noImgElement: editor preview
        <img src={url} alt={attrs.alt ?? ""} />
      ) : (
        <p className={styles.missing}>
          Image not found: {attrs.src ?? "(no src)"}
        </p>
      )}
      <figcaption>
        <span>
          {attrs.caption || attrs.alt || "Image"} · {attrs.size ?? "inline"}
        </span>
        <PropertyPopover
          title="Image"
          properties={{
            src: attrs.src ?? "",
            alt: attrs.alt ?? "",
            caption: attrs.caption ?? "",
            size: attrs.size ?? "inline",
          }}
          onChange={(values) =>
            update({
              attributes: Object.fromEntries(
                Object.entries(values).filter(([, v]) => v.trim() !== "")
              ),
            })
          }
        />
        <button type="button" onClick={remove}>
          Remove
        </button>
      </figcaption>
      <span className="sr-only">Sizes: {IMAGE_SIZES}</span>
    </figure>
  );
}

const DESCRIPTORS: DirectiveDescriptor[] = [
  {
    name: "highlight",
    type: "textDirective",
    attributes: [],
    hasChildren: true,
    testNode: (n) => n.name === "highlight" && n.type === "textDirective",
    Editor: HighlightEditor,
  },
  {
    name: "callout",
    type: "containerDirective",
    attributes: ["type", "title"],
    hasChildren: true,
    testNode: (n) => n.name === "callout" && n.type === "containerDirective",
    Editor: CalloutEditor,
  },
  {
    name: "image",
    type: "leafDirective",
    attributes: ["src", "alt", "caption", "size"],
    hasChildren: false,
    testNode: (n) => n.name === "image" && n.type === "leafDirective",
    Editor: ImageDirectiveEditor,
  },
  // Anything else (unknown to the registry) stays editable as-is; the site
  // renders it as plain text.
  {
    name: "*",
    attributes: [],
    hasChildren: true,
    testNode: () => true,
    Editor: GenericDirectiveEditor,
  },
];

// ── Toolbar buttons ──────────────────────────────────────────────────────

/**
 * insertDirective$'s type omits `children`, but the node is created with
 * `{ children: [], ...payload }`, so children passed here are kept.
 */
type HighlightPayload = {
  type: "textDirective";
  name: "highlight";
  children: { type: "text"; value: string }[];
};

function InsertHighlight() {
  const insert = usePublisher(insertDirective$) as unknown as (
    payload: HighlightPayload
  ) => void;
  return (
    <ButtonWithTooltip
      title="Highlight"
      onClick={() => {
        // The directive replaces the selection, so it must carry the
        // selected text (an empty one would delete it).
        const selection = window.getSelection();
        const anchor = selection?.anchorNode;
        const element =
          anchor instanceof Element ? anchor : anchor?.parentElement;
        // Already inside a highlight: don't nest another one.
        if (element?.closest(`.${styles.highlight}`)) return;
        // With a selection, wrap it; otherwise insert an empty highlight
        // to type into.
        const text = selection?.toString().replace(/\s+/g, " ").trim();
        insert({
          type: "textDirective",
          name: "highlight",
          children: text ? [{ type: "text", value: text }] : [],
        });
      }}
    >
      <Highlighter className="size-5" />
    </ButtonWithTooltip>
  );
}

function InsertCallout() {
  // Inserted as Markdown with a starter paragraph: an empty container
  // directive (insertDirective$) leaves its nested editor with nothing to
  // put the cursor in, and the insert is dropped.
  const insert = usePublisher(insertMarkdown$);
  return (
    <ButtonWithTooltip
      title="Callout"
      onClick={() => insert(':::callout{type="note"}\nCallout text\n:::')}
    >
      <MessageSquareWarning className="size-5" />
    </ButtonWithTooltip>
  );
}

function LibraryImage({ media }: { media: MediaOption[] }) {
  const insert = usePublisher(insertImage$);
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const images = media.filter(
    (m) =>
      m.isImage && m.label.toLowerCase().includes(query.trim().toLowerCase())
  );
  return (
    <>
      <ButtonWithTooltip
        title="Image from the media library"
        onClick={() => dialog.current?.showModal()}
      >
        <Images className="size-5" />
      </ButtonWithTooltip>
      <dialog
        ref={dialog}
        className={styles.library}
        aria-label="Media library"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") dialog.current?.close();
        }}
      >
        <div className={styles.libraryBar}>
          <input
            type="search"
            placeholder="Search by alt text or file name"
            value={query}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
            }}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
        {images.length ? (
          <ul>
            {images.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  title={m.label}
                  onClick={() => {
                    insert({ src: `media:${m.id}`, altText: m.alt });
                    dialog.current?.close();
                  }}
                >
                  {/* biome-ignore lint/performance/noImgElement: thumbnails */}
                  <img src={m.url} alt={m.alt} loading="lazy" />
                  <span>{m.label}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p>No images. Upload some in Media, or use the image button.</p>
        )}
      </dialog>
    </>
  );
}

// ── Editor ───────────────────────────────────────────────────────────────

export interface PostMarkdownEditorProps {
  markdown: string;
  /** What the diff view compares against (the last saved text). */
  diffMarkdown: string;
  media: MediaOption[];
  onChange: (markdown: string, initialNormalize: boolean) => void;
}

/**
 * MDXEditor configured for blog posts (CMS_PLAN.md Phase 4): visual,
 * Markdown source and diff views over the same Markdown, registry
 * components as directives, and images from the media library as
 * `media:<id>` references.
 */
export default function PostMarkdownEditor({
  markdown,
  diffMarkdown,
  media,
  onChange,
}: PostMarkdownEditorProps) {
  const { resolvedTheme } = useTheme();
  // Uploads made in this session, so their previews work before a reload.
  const uploaded = useRef(new Map<string, string>());
  const urls = useMemo(
    () => new Map(media.map((m) => [m.id.toLowerCase(), m.url])),
    [media]
  );
  const resolve = (src: string) => {
    const id = mediaId(src);
    if (!id) return /^https?:\/\//.test(src) ? src : null;
    return uploaded.current.get(id) ?? urls.get(id) ?? null;
  };

  // Plugins are created once: MDXEditor reads them on mount.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  const plugins = useMemo(
    () => [
      headingsPlugin({ allowedHeadingLevels: [2, 3, 4] }),
      listsPlugin(),
      quotePlugin(),
      linkPlugin(),
      linkDialogPlugin(),
      tablePlugin(),
      thematicBreakPlugin(),
      imagePlugin({
        imageUploadHandler: async (file) => {
          const { id, ref, previewUrl } = await uploadImageToLibrary(file);
          uploaded.current.set(id, previewUrl);
          return ref;
        },
        imagePreviewHandler: async (src) => resolve(src) ?? src,
      }),
      codeBlockPlugin({ defaultCodeBlockLanguage: "ts" }),
      codeMirrorPlugin({
        codeBlockLanguages: {
          ts: "TypeScript",
          tsx: "TSX",
          js: "JavaScript",
          jsx: "JSX",
          json: "JSON",
          bash: "Bash",
          sh: "Shell",
          css: "CSS",
          html: "HTML",
          sql: "SQL",
          py: "Python",
          go: "Go",
          yaml: "YAML",
          md: "Markdown",
          mermaid: "Mermaid",
          "": "Plain text",
        },
      }),
      directivesPlugin({ directiveDescriptors: DESCRIPTORS }),
      diffSourcePlugin({ diffMarkdown, viewMode: "rich-text" }),
      markdownShortcutPlugin(),
      toolbarPlugin({
        toolbarContents: () => (
          <DiffSourceToggleWrapper>
            <UndoRedo />
            <Separator />
            <BoldItalicUnderlineToggles />
            <CodeToggle />
            <InsertHighlight />
            <Separator />
            <BlockTypeSelect />
            <ListsToggle />
            <Separator />
            <CreateLink />
            <InsertImage />
            <LibraryImage media={media} />
            <InsertTable />
            <InsertCodeBlock />
            <InsertCallout />
            <InsertThematicBreak />
          </DiffSourceToggleWrapper>
        ),
      }),
    ],
    []
  );

  return (
    <MediaContext value={resolve}>
      <MDXEditor
        markdown={markdown}
        onChange={onChange}
        onError={({ error }) => console.error("Editor:", error)}
        plugins={plugins}
        className={cn(styles.editor, resolvedTheme === "dark" && "dark-theme")}
        contentEditableClassName={styles.content}
        placeholder="Write your post…"
      />
    </MediaContext>
  );
}
