import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import {
  CalendarClockIcon,
  CalendarSyncIcon,
  FileDigitIcon,
  type LucideIcon,
  TagsIcon,
} from "lucide-react";

import { DATE_TIME_FORMAT } from "~/constants/date";
import type { Note } from "~/schemas/notes/notes";

import { TagList } from "./tag-list";

export function NoteDetails({ note }: { note: Note }) {
  const { t } = useTranslation();
  const formatDate = (date: Date) => format(date, DATE_TIME_FORMAT);

  return (
    <dl className="grid gap-3 p-2 text-sm">
      <NoteDetail Icon={CalendarClockIcon} label={t("noteCreatedAt")}>
        {formatDate(note.createdAt)}
      </NoteDetail>
      {note.updatedAt && (
        <NoteDetail Icon={CalendarSyncIcon} label={t("noteUpdatedAt")}>
          {formatDate(note.updatedAt)}
        </NoteDetail>
      )}
      <NoteDetail Icon={FileDigitIcon} label={t("noteCharacters")}>
        {note.note.length}
      </NoteDetail>
      <NoteDetail Icon={TagsIcon} label={t("noteTags")}>
        {note.tags.length > 0 ? <TagList tags={note.tags} /> : t("noteNoTags")}
      </NoteDetail>
    </dl>
  );
}

function NoteDetail({
  Icon,
  label,
  children,
}: React.PropsWithChildren<{ Icon: LucideIcon; label: string }>) {
  return (
    <div className="grid gap-0.5 leading-tight">
      <dt className="flex items-center gap-2 text-muted-foreground">
        <Icon aria-hidden className="size-4" />
        {label}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}
