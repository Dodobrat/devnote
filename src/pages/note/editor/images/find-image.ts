import type { EditorState } from "@uiw/react-codemirror";

import {
  getChild,
  getChildren,
  isNode,
  listNodes,
  type NodeName,
  type SyntaxNode,
  type TextRange,
} from "../syntax-tree";

// An image in the text, written as markdown or as an `<img>` tag.
export type ImageInText = TextRange & {
  isTag: boolean;
  // As it is written in the text, and what it stands for: a tag can have `&amp;` in it.
  url: TextRange;
  address: string;
  // `before` and `after` are what is missing around it in the text: a tag can have no `alt`, or one without quotes.
  description: TextRange & { text: string; before: string; after: string };
  // Of a tag, in pixels.
  width?: number;
  height?: number;
};

const IMAGE_NODES = [
  "Image",
  "HTMLTag",
  "HTMLBlock",
] as const satisfies readonly NodeName[];

// A comment is matched too, so a tag in it is not taken for an image.
const IMAGE_TAG =
  /<!--[\s\S]*?(?:-->|$)|<img(?=[\s/])(?:"[^"]*"|'[^']*'|[^"'>])*>/gi;
const TAG_START = "<img";
const ATTRIBUTE =
  /([^\s"'<>/=]+)(?:\s*=\s*(?:(?<quote>["'])(?<quoted>.*?)\k<quote>|(?<bare>[^\s"'>]+)))?/gs;

// Where the value of an attribute is in its tag.
const findAttribute = (tag: string, name: "src" | "alt") => {
  for (const { 0: text, 1: found, index, groups } of tag.matchAll(ATTRIBUTE)) {
    if (found?.toLowerCase() !== name) continue;
    const end = index + text.length;
    const { quoted, bare }: Record<string, string | undefined> = groups ?? {};
    if (quoted !== undefined)
      return {
        from: end - 1 - quoted.length,
        to: end - 1,
        before: "",
        after: "",
      };
    return bare === undefined
      ? { from: end, to: end, before: '="', after: '"' }
      : { from: end - bare.length, to: end, before: '"', after: '"' };
  }
  return null;
};

// shortcut: a size in percent is ignored and the image has its own size, until notes need it.
const parsePixels = (size: string | null) => {
  const pixels = /^\s*([1-9]\d*)(?![\d.]*%)/.exec(size ?? "")?.[1];
  return pixels ? Number(pixels) : undefined;
};

const parseImageTag = (tag: string, from: number): ImageInText | null => {
  // A document of its own: nothing in it is loaded or run.
  const image = new DOMParser()
    .parseFromString(tag, "text/html")
    .querySelector("img");
  const src = findAttribute(tag, "src");
  if (!image || !src || src.from === src.to) return null;
  const alt = findAttribute(tag, "alt") ?? {
    from: TAG_START.length,
    to: TAG_START.length,
    before: ' alt="',
    after: '"',
  };
  return {
    isTag: true,
    from,
    to: from + tag.length,
    url: { from: from + src.from, to: from + src.to },
    address: image.getAttribute("src") ?? "",
    description: {
      ...alt,
      from: from + alt.from,
      to: from + alt.to,
      text: image.alt,
    },
    width: parsePixels(image.getAttribute("width")),
    height: parsePixels(image.getAttribute("height")),
  };
};

const parseMarkdownImage = (
  { doc }: EditorState,
  node: SyntaxNode,
): ImageInText | null => {
  const [open, close] = getChildren(node, "LinkMark");
  const url = getChild(node, "URL");
  if (!open || !close || !url) return null;
  return {
    isTag: false,
    from: node.from,
    to: node.to,
    url: { from: url.from, to: url.to },
    address: doc.sliceString(url.from, url.to),
    description: {
      from: open.to,
      to: close.from,
      text: doc.sliceString(open.to, close.from).replace(/\\(.)/g, "$1"),
      before: "",
      after: "",
    },
  };
};

// The images that touch the range, in their order in the text.
export function listImages({
  state,
  range,
}: {
  state: EditorState;
  range: TextRange;
}): ImageInText[] {
  return listNodes({ state, range, names: IMAGE_NODES })
    .flatMap((node) => {
      if (isNode(node, "Image")) return parseMarkdownImage(state, node);
      const html = state.sliceDoc(node.from, node.to);
      return [...html.matchAll(IMAGE_TAG)].map(({ 0: tag, index }) => {
        const from = node.from + index;
        return from <= range.to && range.from <= from + tag.length
          ? parseImageTag(tag, from)
          : null;
      });
    })
    .filter((image) => image !== null);
}

export function findImage({ state, pos }: { state: EditorState; pos: number }) {
  const images = listImages({ state, range: { from: pos, to: pos } });
  // Between two images, the one after the position. The last one is the innermost.
  return images.findLast(({ to }) => pos < to) ?? images.at(-1) ?? null;
}
