import { use, useEffect, useEffectEvent, useRef } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";
import Markdown from "markdown-to-jsx";

import { parseImageAddress } from "~/lib/notes/note-images";
import { getNoteId, replaceLinksWithTitles } from "~/lib/notes/note-links";

import { FOOTNOTE_CLASS } from "../footnotes/footnotes";
import { getAppPath, OPENABLE_ADDRESS } from "../links/find-link";
import { LINK_CLASS } from "../links/link-decorations";
import type { TaskItem } from "./find-task-lists";
import { type CardText, findCardTextPart } from "./read-card-text";
import {
  TaskTextContext,
  type TaskTextContextValue,
} from "./task-text-context";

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

const createTaskTextOptions = ({ parts }: Pick<CardText, "parts">) =>
  ({
    ...INLINE_OPTIONS,
    overrides: {
      ...INLINE_OPTIONS.overrides,
      a: TaskLink,
      img: { component: TaskImage, props: { parts } },
    },
  }) satisfies React.ComponentProps<typeof Markdown>["options"];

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

// An image, or a part of the text that is written as one.
function TaskImage({
  src = "",
  alt = "",
  parts,
}: Pick<React.ComponentProps<"img">, "src" | "alt"> & Pick<CardText, "parts">) {
  const context = use(TaskTextContext);
  const part = findCardTextPart({ parts, address: src });
  if (part?.type === "comment")
    // As in the text around the board.
    return <span className="cm-comment">{`// ${part.text}`}</span>;
  if (part?.type === "footnote")
    return (
      <button
        type="button"
        // Without a height it could not be clicked.
        className={cn(FOOTNOTE_CLASS, "leading-none!")}
        onClick={() => context?.goToFootnote(part.label)}
      >
        {part.label}
      </button>
    );
  return part ? (
    <DrawnImage {...part} />
  ) : (
    <DrawnImage {...parseImageAddress(src)} description={alt} />
  );
}

// The element that the text has for an image too.
function DrawnImage({
  address,
  layout,
  description,
  size,
}: Parameters<TaskTextContextValue["createImage"]>[0]) {
  const context = use(TaskTextContext);
  const imageRef = useRef<HTMLSpanElement>(null);
  const { width, height } = size ?? {};

  const createImage = useEffectEvent(() =>
    context?.createImage({
      address,
      layout,
      description,
      size: { width, height },
    }),
  );
  useEffect(() => {
    const image = createImage();
    if (image) imageRef.current?.replaceChildren(image);
  }, [address, layout, description, width, height]);

  return <span ref={imageRef} className="contents" />;
}

export function TaskText({
  id,
  cardText,
  state,
}: {
  id?: string;
} & Pick<TaskItem, "cardText" | "state">) {
  const { t } = useTranslation();
  return (
    <div
      id={id}
      data-task-text
      className={cn(
        // Around an image at a side.
        "flow-root min-w-0 wrap-anywhere",
        state === "done" && "text-muted-foreground line-through",
        !cardText.markdown && "text-muted-foreground italic",
      )}
    >
      {cardText.markdown ? (
        <Markdown options={createTaskTextOptions(cardText)}>
          {cardText.markdown}
        </Markdown>
      ) : (
        t("tasksNoText")
      )}
    </div>
  );
}
