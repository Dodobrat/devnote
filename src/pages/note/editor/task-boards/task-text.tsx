import { useTranslation } from "react-i18next";
import { cn } from "cn";
import Markdown from "markdown-to-jsx";

import { replaceLinksWithTitles } from "~/lib/notes/note-links";

import type { TaskState } from "../markdown/tasks";

const ImageDescription = ({ alt }: { alt?: string }) => alt;

// The whole card is dragged, so what is a link or an image in the text of the task is only its text here.
const TASK_TEXT_OPTIONS = {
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

export function InlineMarkdown({ children }: { children: string }) {
  return (
    <Markdown options={TASK_TEXT_OPTIONS}>
      {replaceLinksWithTitles(children)}
    </Markdown>
  );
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
        "min-w-0 wrap-anywhere",
        state === "done" && "text-muted-foreground line-through",
        !text && "text-muted-foreground italic",
      )}
    >
      {text ? <InlineMarkdown>{text}</InlineMarkdown> : t("tasksNoText")}
    </div>
  );
}
