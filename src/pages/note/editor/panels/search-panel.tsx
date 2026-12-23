import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  closeSearchPanel,
  findNext,
  findPrevious,
  getSearchQuery,
  replaceAll,
  replaceNext,
  search,
  SearchQuery,
  setSearchQuery,
} from "@codemirror/search";
import {
  type EditorView,
  runScopeHandlers,
  type ViewUpdate,
} from "@codemirror/view";
import type { EditorState } from "@uiw/react-codemirror";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CaseSensitiveIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  RegexIcon,
  ReplaceAllIcon,
  ReplaceIcon,
  XIcon,
} from "lucide-react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "~/components/ui/input-group";
import { KEYS } from "~/constants/keyboard";

import { createEditorPanel, EditorPanel, PanelButton } from "./editor-panel";

const isSearchUpdate = ({
  docChanged,
  selectionSet,
  transactions,
}: ViewUpdate) =>
  docChanged ||
  selectionSet ||
  transactions.some(({ effects }) =>
    effects.some((effect) => effect.is(setSearchQuery)),
  );

// CodeMirror's own search with our panel. CodeMirror keeps the query.
export const searchPanel = search({
  top: true,
  createPanel: createEditorPanel({
    Content: SearchPanel,
    isUpdated: isSearchUpdate,
  }),
});

// How many matches the search has, and which of them the cursor is at (from 1; the last one when it is past them all).
const getSearchStats = (state: EditorState) => {
  const query = getSearchQuery(state);
  // An unfinished regular expression is not valid.
  if (!query.valid) return { current: 0, total: 0 };

  const cursorPosition = state.selection.main.from;
  let total = 0;
  let current = 0;
  const matches = query.getCursor(state);
  for (let match = matches.next(); !match.done; match = matches.next()) {
    total++;
    if (current === 0 && match.value.from >= cursorPosition) current = total;
  }
  return { current: current || total, total };
};

function SearchPanel({ view }: { view: EditorView }) {
  "use no memo"; // The compiler would keep the first result: `view` is one mutable object.

  const { t } = useTranslation();
  const [isReplaceOpen, setIsReplaceOpen] = useState(false);
  const query = getSearchQuery(view.state);
  const stats = getSearchStats(view.state);
  const canReplace = stats.total > 0;

  const updateQuery = (
    changes: Partial<
      Pick<SearchQuery, "search" | "replace" | "caseSensitive" | "regexp">
    >,
  ) => {
    const { search, replace, caseSensitive, regexp } = query;
    view.dispatch({
      effects: setSearchQuery.of(
        new SearchQuery({ search, replace, caseSensitive, regexp, ...changes }),
      ),
    });
  };

  return (
    <EditorPanel
      role="search"
      // Escape, and the search shortcuts while the focus is in the panel.
      onKeyDown={(event) => {
        if (runScopeHandlers(view, event.nativeEvent, "search-panel"))
          event.preventDefault();
      }}
    >
      {/* Where it is narrow, the count and the arrows are below the field. */}
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-1 @md:grid-cols-[auto_1fr_auto_auto]">
        <PanelButton
          label={t("editorReplaceToggle")}
          aria-expanded={isReplaceOpen}
          onClick={() => setIsReplaceOpen(!isReplaceOpen)}
        >
          {isReplaceOpen ? <ChevronDownIcon /> : <ChevronRightIcon />}
        </PanelButton>

        <InputGroup className="h-8">
          <InputGroupInput
            // Where CodeMirror puts the focus when the shortcut is pressed again.
            main-field="true"
            autoFocus
            aria-label={t("editorSearch")}
            placeholder={t("editorSearchPlaceholder")}
            value={query.search}
            onChange={(event) => updateQuery({ search: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === KEYS.enter) {
                event.preventDefault();
                (event.shiftKey ? findPrevious : findNext)(view);
              }
              if (event.key === KEYS.arrowDown) {
                event.preventDefault();
                view.focus();
              }
            }}
          />
          <InputGroupAddon align="inline-end" className="gap-0.5">
            <PanelButton
              label={t("editorSearchCaseSensitive")}
              size="icon-xs"
              aria-pressed={query.caseSensitive}
              onClick={() =>
                updateQuery({ caseSensitive: !query.caseSensitive })
              }
            >
              <CaseSensitiveIcon />
            </PanelButton>
            <PanelButton
              label={t("editorSearchRegex")}
              size="icon-xs"
              aria-pressed={query.regexp}
              onClick={() => updateQuery({ regexp: !query.regexp })}
            >
              <RegexIcon />
            </PanelButton>
          </InputGroupAddon>
        </InputGroup>

        <div className="col-start-2 row-start-2 flex items-center gap-0.5 @md:col-start-3 @md:row-start-1">
          <p
            role="status"
            className="min-w-20 grow px-1 text-sm text-muted-foreground tabular-nums @md:text-end"
          >
            {query.search &&
              (stats.total > 0
                ? t("editorSearchCount", stats)
                : t("editorSearchNoResults"))}
          </p>
          <PanelButton
            label={t("editorSearchPrevious")}
            disabled={stats.total === 0}
            onClick={() => findPrevious(view)}
          >
            <ArrowUpIcon />
          </PanelButton>
          <PanelButton
            label={t("editorSearchNext")}
            disabled={stats.total === 0}
            onClick={() => findNext(view)}
          >
            <ArrowDownIcon />
          </PanelButton>
        </div>

        {isReplaceOpen && (
          <InputGroup className="col-start-2 h-8">
            <InputGroupInput
              aria-label={t("editorReplace")}
              placeholder={t("editorReplacePlaceholder")}
              value={query.replace}
              onChange={(event) => updateQuery({ replace: event.target.value })}
            />
            <InputGroupAddon align="inline-end" className="gap-0.5">
              <PanelButton
                label={t("editorReplaceNext")}
                size="icon-xs"
                disabled={!canReplace}
                onClick={() => replaceNext(view)}
              >
                <ReplaceIcon />
              </PanelButton>
              <PanelButton
                label={t("editorReplaceAll")}
                size="icon-xs"
                disabled={!canReplace}
                onClick={() => replaceAll(view)}
              >
                <ReplaceAllIcon />
              </PanelButton>
            </InputGroupAddon>
          </InputGroup>
        )}

        <PanelButton
          label={t("editorSearchClose")}
          className="col-start-3 row-start-1 @md:col-start-4"
          onClick={() => {
            closeSearchPanel(view);
            view.focus();
          }}
        >
          <XIcon />
        </PanelButton>
      </div>
    </EditorPanel>
  );
}
