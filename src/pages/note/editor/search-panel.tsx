import { useState } from "react";
import { createRoot } from "react-dom/client";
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

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { KEYS } from "~/constants/keyboard";

// CodeMirror's own search with our panel. CodeMirror keeps the query, so the panel is a React root that renders again
// whenever the editor changes something it shows.
export const searchPanel = search({
  top: true,
  createPanel: (view) => {
    const dom = document.createElement("div");
    const root = createRoot(dom);
    const render = () => root.render(<SearchPanel view={view} />);
    render();
    return {
      dom,
      top: true,
      update: (update) => {
        if (isSearchUpdate(update)) render();
      },
      // Not during the render of React's that may have closed it.
      destroy: () => queueMicrotask(() => root.unmount()),
    };
  },
});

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
    <div
      role="search"
      className="@container flex w-full justify-end gap-2 bg-background p-2 font-sans"
      // Escape, and the search shortcuts while the focus is in the panel.
      onKeyDown={(event) => {
        if (runScopeHandlers(view, event.nativeEvent, "search-panel"))
          event.preventDefault();
      }}
    >
      <PanelButton
        label={t("editorReplaceToggle")}
        aria-expanded={isReplaceOpen}
        onClick={() => setIsReplaceOpen(!isReplaceOpen)}
      >
        {isReplaceOpen ? <ChevronDownIcon /> : <ChevronRightIcon />}
      </PanelButton>

      <div className="grid gap-2">
        <div className="flex flex-col gap-1 @sm:flex-row @sm:items-center">
          <div className="relative flex items-center">
            <Input
              // Where CodeMirror puts the focus when the shortcut is pressed again.
              main-field="true"
              autoFocus
              aria-label={t("editorSearch")}
              placeholder={t("editorSearchPlaceholder")}
              className="max-w-60 pr-18"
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
            <div className="absolute right-0.5 flex">
              <PanelButton
                label={t("editorSearchCaseSensitive")}
                variant={query.caseSensitive ? "default" : "ghost"}
                aria-pressed={query.caseSensitive}
                onClick={() =>
                  updateQuery({ caseSensitive: !query.caseSensitive })
                }
              >
                <CaseSensitiveIcon />
              </PanelButton>
              <PanelButton
                label={t("editorSearchRegex")}
                variant={query.regexp ? "default" : "ghost"}
                aria-pressed={query.regexp}
                onClick={() => updateQuery({ regexp: !query.regexp })}
              >
                <RegexIcon />
              </PanelButton>
            </div>
          </div>
          <p role="status" className="w-24 px-1 text-sm text-muted-foreground">
            {query.search &&
              (stats.total > 0
                ? t("editorSearchCount", stats)
                : t("editorSearchNoResults"))}
          </p>
          <div className="flex items-center">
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
        </div>

        {isReplaceOpen && (
          <div className="relative flex max-w-60 items-center">
            <Input
              aria-label={t("editorReplace")}
              placeholder={t("editorReplacePlaceholder")}
              className="pr-18"
              value={query.replace}
              onChange={(event) => updateQuery({ replace: event.target.value })}
            />
            <div className="absolute right-0.5 flex">
              <PanelButton
                label={t("editorReplaceNext")}
                disabled={!canReplace}
                onClick={() => replaceNext(view)}
              >
                <ReplaceIcon />
              </PanelButton>
              <PanelButton
                label={t("editorReplaceAll")}
                disabled={!canReplace}
                onClick={() => replaceAll(view)}
              >
                <ReplaceAllIcon />
              </PanelButton>
            </div>
          </div>
        )}
      </div>

      <PanelButton
        label={t("editorSearchClose")}
        onClick={() => {
          closeSearchPanel(view);
          view.focus();
        }}
      >
        <XIcon />
      </PanelButton>
    </div>
  );
}

// `title` instead of `IconActionButton`: the panel is a React root of its own, outside the app's tooltip provider.
function PanelButton({
  label,
  ...props
}: React.ComponentProps<typeof Button> & { label: string }) {
  return (
    <Button
      size="icon-sm"
      variant="ghost"
      aria-label={label}
      title={label}
      {...props}
    />
  );
}
