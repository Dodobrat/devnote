import { search, SearchQuery, setSearchQuery } from "@codemirror/search";
import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";

import { getSearchStats } from "./search-stats";

const createState = ({
  cursor,
  query,
}: {
  cursor: number;
  query: ConstructorParameters<typeof SearchQuery>[0];
}) =>
  EditorState.create({
    doc: "one two one two one",
    selection: { anchor: cursor },
    extensions: search(),
  }).update({ effects: setSearchQuery.of(new SearchQuery(query)) }).state;

describe("getSearchStats", () => {
  it("counts from the cursor", () => {
    const query = { search: "one" };
    expect(getSearchStats(createState({ cursor: 0, query }))).toEqual({
      current: 1,
      total: 3,
    });
    expect(getSearchStats(createState({ cursor: 5, query }))).toEqual({
      current: 2,
      total: 3,
    });
  });

  it("stays on the last match after it", () => {
    const query = { search: "two" };
    expect(getSearchStats(createState({ cursor: 19, query }))).toEqual({
      current: 2,
      total: 2,
    });
  });

  it("finds nothing with an unfinished regular expression", () => {
    const query = { search: "(one", regexp: true };
    expect(getSearchStats(createState({ cursor: 0, query }))).toEqual({
      current: 0,
      total: 0,
    });
  });
});
