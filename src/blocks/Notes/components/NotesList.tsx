import { useState } from "react";
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  restrictToParentElement,
  restrictToVerticalAxis,
} from "@dnd-kit/modifiers";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRouterState } from "@tanstack/react-router";
import {
  GripVerticalIcon,
  HandIcon,
  SquareCheckBigIcon,
  SquareIcon,
} from "lucide-react";

import { TagList } from "~/components/TagList";
import {
  Button,
  ButtonLink,
  Separator,
  Sidebar,
  Tooltip,
  useSidebar,
} from "~/components/ui";
import { useReorderPinnedNotes, useReorderUnpinnedNotes } from "~/hooks/query";
import {
  useBulkDeleteNotesAtom,
  useBulkDeleteNotesModeEnabledAtom,
  useExportNotesModeEnabledAtom,
  useSidebarNotesVariantAtom,
  useToExportNotesAtom,
} from "~/hooks/store";
import { cn } from "~/lib/utils";
import { type NoteSchemaType } from "~/types/notes";

import { NoteActions, NotePinAction } from "../index";
import { NoteTagAction } from "./NoteTagAction";

export function NotesList({
  type,
  notes,
  disableReorder,
}: {
  type: "pinned" | "unpinned" | "search";
  notes: NoteSchemaType[];
  disableReorder?: boolean;
}) {
  const [items, setItems] = useState(notes);
  const [prevNotes, setPrevNotes] = useState(notes);
  const [activeNote, setActiveNote] = useState<NoteSchemaType | null>(null);

  const reorderPinnedMutation = useReorderPinnedNotes();
  const reorderUnpinnedMutation = useReorderUnpinnedNotes();

  // The local order is only ahead of the query while a reorder is being saved
  if (notes !== prevNotes) {
    setPrevNotes(notes);
    setItems(notes);
  }

  const sensors = useSensors(useSensor(PointerSensor));

  if (!items.length) return null;

  const onDragStart = (event: DragStartEvent) => {
    const activeQuestion = items.find((n) => n.id === event.active.id);
    setActiveNote(activeQuestion || null);
  };

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveNote(null);

    if (active.id !== over?.id) {
      setItems((prev) => {
        const oldIndex = prev.findIndex((v) => v.id === active.id);
        const newIndex = prev.findIndex((v) => v.id === over?.id);
        const updatedNotesOrder = arrayMove(prev, oldIndex, newIndex);
        if (type === "pinned") {
          reorderPinnedMutation.mutate(updatedNotesOrder.map((n) => n.id));
        }
        if (type === "unpinned") {
          reorderUnpinnedMutation.mutate(updatedNotesOrder.map((n) => n.id));
        }
        return updatedNotesOrder;
      });
    }
  };

  const getNoteLabel = () => {
    if (type === "pinned") return "Pinned Notes";
    if (type === "unpinned") return "Unpinned Notes";
    if (type === "search") return "Search result";
    return "Other";
  };

  const isDisabledReorder = disableReorder || items.length < 2;

  return (
    <Sidebar.Group className="group-data-[collapsible=icon]:hidden">
      <Sidebar.GroupContent>
        <Sidebar.GroupLabel>{getNoteLabel()}</Sidebar.GroupLabel>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          modifiers={[restrictToVerticalAxis, restrictToParentElement]}
        >
          <SortableContext
            items={items.map((n) => n.id)}
            strategy={verticalListSortingStrategy}
            disabled={isDisabledReorder}
          >
            <Sidebar.Menu className="gap-2">
              {items.map((note) => (
                <DraggableNoteItem
                  key={note.id}
                  note={note}
                  isDisabledReorder={isDisabledReorder}
                />
              ))}
            </Sidebar.Menu>
          </SortableContext>
          <DragOverlay>
            {activeNote ? <NoteItem note={activeNote} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      </Sidebar.GroupContent>
    </Sidebar.Group>
  );
}

function DraggableNoteItem({
  note,
  isDisabledReorder,
}: {
  note: NoteSchemaType;
  isDisabledReorder: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: note.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    touchAction: "none", // for mobile devices
  };

  return (
    <NoteItem
      note={note}
      listeners={listeners}
      isDragged={isDragging}
      isDisabledReorder={isDisabledReorder}
      ref={setNodeRef}
      style={style}
      {...attributes}
      role="listitem"
      // do not allow keyboard focus
      tabIndex={-1}
    />
  );
}

function NoteItem({
  note,
  listeners,
  isDragged,
  isOverlay,
  isDisabledReorder,
  ...rest
}: React.ComponentProps<typeof Sidebar.MenuItem> & {
  note: NoteSchemaType;
  listeners?: ReturnType<typeof useSortable>["listeners"];
  isDragged?: boolean;
  isOverlay?: boolean;
  isDisabledReorder?: boolean;
}) {
  const { isMobile } = useSidebar();

  const routerState = useRouterState();
  const isNotePage = routerState.location.pathname.startsWith(
    `/note/${note.id}`,
  );

  const [sidebarNotesVariant] = useSidebarNotesVariantAtom();
  const [exportMode] = useExportNotesModeEnabledAtom();
  const [bulkDeleteMode] = useBulkDeleteNotesModeEnabledAtom();

  const isInNotesActionMode = bulkDeleteMode || exportMode;

  const isMinimal = sidebarNotesVariant === "minimal";
  const isDense = sidebarNotesVariant === "dense";

  if (isDense) {
    return (
      <Sidebar.MenuItem
        className={cn(
          "border-border bg-card grid rounded-lg border",
          isNotePage && "ring-primary ring",
          isOverlay && "cursor-grabbing *:pointer-events-none",
          isDragged && "bg-secondary ring-0 ring-offset-0 *:opacity-0",
        )}
        {...rest}
      >
        <ButtonLink
          variant="ghost"
          className="flex h-auto flex-col items-start gap-0 overflow-hidden rounded-lg p-1 whitespace-normal"
          to="/note/$noteId"
          params={{ noteId: note.id }}
          title={note.title}
        >
          <div className="flex w-full items-center gap-1 pr-10">
            {bulkDeleteMode && <MarkNoteForDeletion note={note} />}
            {exportMode && <MarkNoteForExport note={note} />}

            {!isInNotesActionMode && (
              <Tooltip>
                <Tooltip.Trigger
                  render={
                    <Button
                      size="icon"
                      variant={isDisabledReorder ? "secondary" : "ghost"}
                      className="cursor-grab"
                      {...listeners}
                      disabled={isDisabledReorder}
                    />
                  }
                >
                  <GripVerticalIcon />
                  <span className="sr-only">Reorder</span>
                </Tooltip.Trigger>
                <Tooltip.Content>
                  <p>Reorder</p>
                </Tooltip.Content>
              </Tooltip>
            )}

            <p className="grow truncate font-semibold">{note.title}</p>
          </div>

          {Boolean(note.tags.length) && (
            <div className="w-full overflow-hidden opacity-50 group-hover/menu-item:opacity-100 pointer-coarse:opacity-100">
              <TagList
                tags={note.tags}
                className="flex-nowrap overflow-auto overscroll-contain p-2"
              />
            </div>
          )}
        </ButtonLink>

        <NoteActions
          note={note}
          side={isMobile ? "bottom" : "right"}
          align={isMobile ? "end" : "start"}
          className="absolute top-1 right-1"
        />
      </Sidebar.MenuItem>
    );
  }

  return (
    <Sidebar.MenuItem
      className={cn(
        "border-border bg-card grid gap-1 gap-y-2 rounded-lg border p-2",
        isNotePage && "ring-primary ring",
        isOverlay && "cursor-grabbing *:pointer-events-none",
        isDragged && "bg-secondary ring-0 ring-offset-0 *:opacity-0",
      )}
      {...rest}
    >
      {bulkDeleteMode && <MarkNoteForDeletion note={note} />}
      {exportMode && <MarkNoteForExport note={note} />}

      {!isInNotesActionMode && (
        <div className="grid grid-cols-[auto_auto_1fr_auto] gap-1">
          <Tooltip>
            <Tooltip.Trigger
              render={
                <Button
                  size="icon"
                  variant={isDisabledReorder ? "secondary" : "ghost"}
                  className="cursor-grab"
                  {...listeners}
                  disabled={isDisabledReorder}
                />
              }
            >
              <HandIcon />
              <span className="sr-only">Reorder</span>
            </Tooltip.Trigger>
            <Tooltip.Content>
              <p>Reorder</p>
            </Tooltip.Content>
          </Tooltip>

          <NotePinAction note={note} />

          <NoteTagAction note={note} />

          <NoteActions
            note={note}
            side={isMobile ? "bottom" : "right"}
            align={isMobile ? "end" : "start"}
            includePinAction={false}
          />
        </div>
      )}

      <Separator className="col-span-full" />

      <ButtonLink
        variant="ghost"
        className="col-span-full inline-grid h-auto justify-start gap-0 overflow-hidden px-2 whitespace-normal"
        to="/note/$noteId"
        params={{ noteId: note.id }}
        title={note.title}
      >
        <p className={cn("truncate font-semibold", !isMinimal && "text-lg")}>
          {note.title}
        </p>
        {!isMinimal && (
          <p className="text-muted-foreground line-clamp-2 break-words">
            {note.note.slice(0, 100)}
          </p>
        )}

        {Boolean(note.tags.length) && (
          <TagList
            tags={note.tags}
            className="pt-2 opacity-50 group-hover/menu-item:opacity-100 pointer-coarse:opacity-100"
          />
        )}
      </ButtonLink>
    </Sidebar.MenuItem>
  );
}

function MarkNoteForDeletion({ note }: { note: NoteSchemaType }) {
  const [notesToDelete, setNotesToDelete] = useBulkDeleteNotesAtom();

  const isSelected = notesToDelete.has(note.id);

  return (
    <NoteQueueActionBtn
      isSelected={isSelected}
      onClick={() =>
        setNotesToDelete((prev) => {
          const updated = new Set<string>();

          if (prev.has(note.id)) {
            prev.delete(note.id);
          } else {
            prev.add(note.id);
          }

          prev.forEach((v) => updated.add(v));

          return updated;
        })
      }
    />
  );
}

function MarkNoteForExport({ note }: { note: NoteSchemaType }) {
  const [notesToExport, setNotesToExport] = useToExportNotesAtom();

  const isSelected = Boolean(notesToExport[note.id]);

  return (
    <NoteQueueActionBtn
      isSelected={isSelected}
      onClick={() =>
        setNotesToExport((prev) => {
          if (prev[note.id]) {
            delete prev[note.id];
          } else {
            prev[note.id] = note;
          }

          return { ...prev };
        })
      }
    />
  );
}

function NoteQueueActionBtn({
  isSelected,
  ...props
}: React.ComponentProps<typeof Button> & { isSelected: boolean }) {
  const [sidebarNotesVariant] = useSidebarNotesVariantAtom();
  const isDense = sidebarNotesVariant === "dense";

  const nonDenseBtnVariant = isSelected ? "outline" : "default";

  return (
    <Button
      className={cn(!isDense && "col-span-full")}
      variant={isDense ? "ghost" : nonDenseBtnVariant}
      size={isDense ? "icon" : "default"}
      {...props}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();

        props.onClick?.(e);
      }}
    >
      {!isDense && (
        <>
          {!isSelected && "Add to queue"}
          {isSelected && "Remove from queue"}
        </>
      )}
      {isDense && (
        <>
          {!isSelected && <SquareIcon />}
          {isSelected && <SquareCheckBigIcon />}
        </>
      )}
    </Button>
  );
}
