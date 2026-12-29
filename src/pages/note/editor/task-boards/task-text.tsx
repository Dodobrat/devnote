import { use, useEffect, useEffectEvent, useRef } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";
import Markdown from "markdown-to-jsx";

import { parseImageAddress } from "~/lib/notes/note-images";
import { getNoteId, replaceLinksWithTitles } from "~/lib/notes/note-links";

import { getAppPath, OPENABLE_ADDRESS } from "../links/find-link";
import { LINK_CLASS } from "../links/link-decorations";
import type { TaskState } from "../markdown/tasks";
import { TaskTextContext } from "./task-text-context";

const ImageDescription = ({ alt }: { alt?: string }) => alt;

const INLINE_OPTIONS = {
  forceInline: true,
  disableParsingRawHTML: true,
  overrides: {
    a: { component: "span", props: { href: undefined, title: undefined } },
    // As in the text around the board.
    code: { props: { className: "cm-inline-code font-mono" } },
    mark: { props: { className: "cm-highlight text-inherit" } },
    img: ImageDescription,
  },
} as const satisfies React.ComponentProps<typeof Markdown>["options"];

const TASK_TEXT_OPTIONS = {
  ...INLINE_OPTIONS,
  overrides: { ...INLINE_OPTIONS.overrides, a: TaskLink, img: TaskImage },
} as const satisfies React.ComponentProps<typeof Markdown>["options"];

// For a single line: a link or an image is only its text.
export function InlineMarkdown({ children }: { children: string }) {
  return (
    <Markdown options={INLINE_OPTIONS}>
      {replaceLinksWithTitles(children)}
    </Markdown>
  );
}

function TaskLink({
  href = "",
  children,
}: Pick<React.ComponentProps<"a">, "href" | "children">) {
  const context = use(TaskTextContext);
  const noteId = getNoteId(href);
  if (noteId && context?.deletedNoteIds.includes(noteId))
    return <del className="cm-note-link-deleted">{children}</del>;
  if (!OPENABLE_ADDRESS.test(href))
    return <span className={LINK_CLASS}>{children}</span>;
  const path = getAppPath(href);
  return (
    <a
      className={LINK_CLASS}
      href={href}
      // The card is what is dragged.
      draggable={false}
      {...(!path && { target: "_blank", rel: "noreferrer" })}
      onClick={(event) => {
        const { metaKey, ctrlKey, shiftKey } = event;
        // The browser opens these in a new tab or window.
        if (!path || !context || metaKey || ctrlKey || shiftKey) return;
        event.preventDefault();
        context.openPath(path);
      }}
    >
      {children}
    </a>
  );
}

function TaskImage({
  src = "",
  alt = "",
}: Pick<React.ComponentProps<"img">, "src" | "alt">) {
  const context = use(TaskTextContext);
  const imageRef = useRef<HTMLSpanElement>(null);
  const { address, layout } = parseImageAddress(src);

  // The element that the text has for an image too.
  const createImage = useEffectEvent(() =>
    context?.createImage({ address, layout, description: alt }),
  );
  useEffect(() => {
    const image = createImage();
    if (image) imageRef.current?.replaceChildren(image);
  }, [address, layout, alt]);

  return <span ref={imageRef} className="contents" />;
}

export function TaskText({
  id,
  text,
  state,
}: {
  id?: string;
  text: string;
  state: TaskState;
}) {
  const { t } = useTranslation();
  return (
    <div
      id={id}
      data-task-text
      className={cn(
        // Around an image at a side.
        "flow-root min-w-0 wrap-anywhere",
        state === "done" && "text-muted-foreground line-through",
        !text && "text-muted-foreground italic",
      )}
    >
      {text ? (
        <Markdown options={TASK_TEXT_OPTIONS}>{text}</Markdown>
      ) : (
        t("tasksNoText")
      )}
    </div>
  );
}
