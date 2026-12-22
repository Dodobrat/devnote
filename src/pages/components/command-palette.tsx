import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useAtom } from "jotai";
import {
  MilestoneIcon,
  PencilIcon,
  PlusIcon,
  StickyNoteIcon,
  TerminalIcon,
} from "lucide-react";

import { ItemIcon } from "~/components/notes/item-icon";
import { TagList } from "~/components/notes/tag-list";
import { ShortcutKey } from "~/components/shortcut-key";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "~/components/ui/command";
import { useDocumentKeyDown } from "~/hooks/use-document-keydown";
import { useTheme } from "~/hooks/use-theme";
import {
  isActionPaletteKey,
  isCommandPaletteKey,
  SHORTCUT_LABELS,
} from "~/lib/keyboard";
import { noteSearchQueryOptions } from "~/queries/notes/notes";
import {
  autosaveAtom,
  commandPaletteOpenAtom,
  containedWidthAtom,
} from "~/store/atoms";

import { APP_PAGES } from "./app-pages";

// What the prompt starts with decides what it looks for: pages, actions, or notes when it is neither.
const PAGES_PREFIX = "/";
const ACTIONS_PREFIX = ">";

export function CommandPalette() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useAtom(commandPaletteOpenAtom);
  const [prompt, setPrompt] = useState("");

  useDocumentKeyDown((event) => {
    const isActionPalette = isActionPaletteKey(event);
    if (!isActionPalette && !isCommandPaletteKey(event)) return;
    event.preventDefault();
    setPrompt(isActionPalette ? ACTIONS_PREFIX : "");
    setIsOpen(true);
  });

  const isPages = prompt.startsWith(PAGES_PREFIX);
  const isActions = prompt.startsWith(ACTIONS_PREFIX);
  const isNotes = Boolean(prompt) && !isPages && !isActions;
  const close = () => setIsOpen(false);

  return (
    <CommandDialog
      title={t("commandTitle")}
      description={t("commandDescription")}
      open={isOpen}
      onOpenChange={setIsOpen}
      onOpenChangeComplete={(open) => {
        if (!open) setPrompt("");
      }}
      className="sm:max-w-lg"
    >
      {/* The notes come filtered from the search. */}
      <Command shouldFilter={!isNotes}>
        <CommandInput
          value={prompt}
          onValueChange={setPrompt}
          placeholder={t("commandPlaceholder")}
        />
        <CommandList>
          <CommandEmpty>{t("commandEmpty")}</CommandEmpty>
          {!prompt && <Suggestions onPick={setPrompt} />}
          {isPages && <PageCommands prompt={prompt} onDone={close} />}
          {isActions && <ActionCommands onDone={close} />}
          {isNotes && <NoteCommands prompt={prompt} onDone={close} />}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}

function Suggestions({ onPick }: { onPick: (prompt: string) => void }) {
  const { t } = useTranslation();

  return (
    <CommandGroup heading={t("commandSuggestions")}>
      <CommandItem onSelect={() => onPick(PAGES_PREFIX)}>
        <MilestoneIcon />
        <span>
          <Trans
            i18nKey="commandSuggestPages"
            components={{ key: <ShortcutKey className="ml-0" /> }}
          />
        </span>
      </CommandItem>
      <CommandItem onSelect={() => onPick(ACTIONS_PREFIX)}>
        <TerminalIcon />
        <span>
          <Trans
            i18nKey="commandSuggestActions"
            components={{ key: <ShortcutKey className="ml-0" /> }}
          />
        </span>
      </CommandItem>
      <CommandItem disabled>
        <StickyNoteIcon />
        {t("commandSuggestNotes")}
      </CommandItem>
    </CommandGroup>
  );
}

type CommandsProps = { onDone: () => void };

function PageCommands({ prompt, onDone }: CommandsProps & { prompt: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const goTo = (to: string) => {
    onDone();
    void navigate({ to });
  };

  return (
    <>
      <CommandGroup heading={t("commandPages")}>
        <CommandItem
          keywords={["/note/new"]}
          onSelect={() => goTo("/note/new")}
        >
          <PlusIcon />
          {t("navNewNote")}
          <CommandShortcut>{SHORTCUT_LABELS.newNote}</CommandShortcut>
        </CommandItem>
        <CommandItem
          keywords={["/note/welcome"]}
          onSelect={() => goTo("/note/welcome")}
        >
          <PencilIcon />
          {t("navWelcomeNote")}
        </CommandItem>
        {APP_PAGES.map(({ to, label, Icon }) => (
          <CommandItem key={to} keywords={[to]} onSelect={() => goTo(to)}>
            <Icon />
            {t(label)}
          </CommandItem>
        ))}
      </CommandGroup>
      {prompt !== PAGES_PREFIX && (
        <CommandGroup forceMount>
          <CommandItem forceMount onSelect={() => goTo(prompt)}>
            <MilestoneIcon />
            {t("commandGoTo", { path: prompt })}
          </CommandItem>
        </CommandGroup>
      )}
    </>
  );
}

function ActionCommands({ onDone }: CommandsProps) {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [isAutosaveOn, setIsAutosaveOn] = useAtom(autosaveAtom);
  const [isContainedWidth, setIsContainedWidth] = useAtom(containedWidthAtom);

  const actions = [
    {
      label: t("commandThemeLight"),
      isChecked: theme === "light",
      run: () => setTheme("light"),
    },
    {
      label: t("commandThemeDark"),
      isChecked: theme === "dark",
      run: () => setTheme("dark"),
    },
    {
      label: t("commandThemeSystem"),
      isChecked: theme === "system",
      run: () => setTheme("system"),
    },
    {
      label: t("commandToggleAutosave"),
      isChecked: isAutosaveOn,
      run: () => setIsAutosaveOn(!isAutosaveOn),
    },
    {
      label: t("commandToggleContainedWidth"),
      isChecked: isContainedWidth,
      run: () => setIsContainedWidth(!isContainedWidth),
    },
  ];

  return (
    <CommandGroup heading={t("commandActions")}>
      {actions.map(({ label, isChecked, run }) => (
        <CommandItem
          key={label}
          keywords={[ACTIONS_PREFIX]}
          data-checked={isChecked}
          onSelect={() => {
            run();
            onDone();
          }}
        >
          <TerminalIcon />
          {label}
        </CommandItem>
      ))}
    </CommandGroup>
  );
}

function NoteCommands({ prompt, onDone }: CommandsProps & { prompt: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // Not suspense: the notes found so far stay while the next letter is searched for.
  const { data: notes = [] } = useQuery({
    ...noteSearchQueryOptions(prompt),
    placeholderData: keepPreviousData,
  });

  if (notes.length === 0) return null;

  return (
    <CommandGroup heading={t("commandNotes")}>
      {notes.map((note) => (
        <CommandItem
          key={note.id}
          value={note.id}
          onSelect={() => {
            onDone();
            void navigate({
              to: "/note/$noteId",
              params: { noteId: note.id },
            });
          }}
        >
          <ItemIcon item={note} DefaultIcon={StickyNoteIcon} />
          <div className="grid gap-1">
            <span className="font-medium">{note.title}</span>
            <TagList tags={note.tags} />
          </div>
        </CommandItem>
      ))}
    </CommandGroup>
  );
}
