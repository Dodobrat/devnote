import type { EditorState } from "@uiw/react-codemirror";

import { type ImageLayout, parseImageAddress } from "~/lib/notes/note-images";

import {
  findDefinition,
  footnoteDefinitions,
} from "../footnotes/footnote-syntax";
import { getFootnoteLabel } from "../footnotes/footnotes";
import { getCommentMarks } from "../formatting/comments";
import { type ImageInText, listImages } from "../images/find-image";
import { isNode, listNodes, type TextRange } from "../syntax-tree";

// What the renderer of a card does not know, and the editor does.
export type CardTextPart =
  | { type: "comment"; text: string }
  | { type: "footnote"; label: string }
  | {
      type: "image";
      address: string;
      layout: ImageLayout;
      description: string;
      size: Pick<ImageInText, "width" | "height">;
    };

export type CardText = {
  // Each part is an image in it, whose address has the index of the part.
  markdown: string;
  parts: CardTextPart[];
};

const createPartImage = (index: number) => `![](#part-${index})`;
const PART_IMAGE = /!\[\]\(#part-\d+\)/g;
const PART_ADDRESS = /^#part-(\d+)$/;

export function findCardTextPart({
  parts,
  address,
}: Pick<CardText, "parts"> & { address: string }) {
  const index = PART_ADDRESS.exec(address)?.[1];
  return index === undefined ? undefined : parts[Number(index)];
}

export function removeCardTextParts({ markdown }: CardText) {
  return markdown.replace(PART_IMAGE, "").trim();
}

const listParts = ({
  state,
  range,
}: {
  state: EditorState;
  range: TextRange;
}): (TextRange & { part: CardTextPart })[] => {
  const definitions = state.field(footnoteDefinitions, false);
  const nodes = listNodes({
    state,
    range,
    names: ["Comment", "FootnoteReference"],
  }).flatMap((node) => {
    const { from, to } = node;
    if (isNode(node, "Comment")) {
      const { open, close } = getCommentMarks({ state, comment: node });
      const text = state.sliceDoc(open.to, close.from).trim();
      return { from, to, part: { type: "comment" as const, text } };
    }
    const mark = getFootnoteLabel(node);
    const label = state.sliceDoc(mark.from, mark.to);
    // Without a footnote it is text.
    if (!definitions || findDefinition({ definitions, label }) === undefined)
      return [];
    return { from, to, part: { type: "footnote" as const, label } };
  });
  const tags = listImages({ state, range })
    .filter(({ isTag }) => isTag)
    .map(({ from, to, address, description, width, height }) => ({
      from,
      to,
      part: {
        type: "image" as const,
        ...parseImageAddress(address),
        description: description.text,
        size: { width, height },
      },
    }));
  return [...nodes, ...tags]
    .filter(({ from, to }) => range.from <= from && to <= range.to)
    .sort((one, other) => one.from - other.from);
};

// The text of a task as its card shows it, on one line.
export function readCardText({
  state,
  range,
}: {
  state: EditorState;
  range: TextRange;
}): CardText {
  const found = /<|\[\^/.test(state.sliceDoc(range.from, range.to))
    ? listParts({ state, range })
    : [];
  let end = range.from;
  let markdown = "";
  found.forEach(({ from, to }, index) => {
    markdown += state.sliceDoc(end, from) + createPartImage(index);
    end = to;
  });
  markdown += state.sliceDoc(end, range.to);
  return {
    markdown: markdown.replace(/\s+/g, " ").trim(),
    parts: found.map(({ part }) => part),
  };
}
