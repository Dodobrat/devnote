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
    code: { props: { className: "rounded-sm bg-muted px-1 font-mono" } },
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

export function TaskText({ text, state }: { text: string; state: TaskState }) {
  const { t } = useTranslation();
  return (
    <div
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
