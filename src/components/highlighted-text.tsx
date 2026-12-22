const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Wraps every occurrence of `search` in <mark>, in any case, like a Cmd+F search. */
export function HighlightedText({
  text,
  search,
}: {
  text: string;
  search: string;
}) {
  if (!search) return text;

  // `split` with a capturing group keeps the matches at the odd indexes.
  return text
    .split(new RegExp(`(${escapeRegExp(search)})`, "gi"))
    .map((part, index) =>
      index % 2 === 1 ? (
        <mark
          key={index}
          className="rounded-xs bg-search-match/50 text-inherit"
        >
          {part}
        </mark>
      ) : (
        part
      ),
    );
}
