import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@uiw/react-codemirror";

import { getChildren, isNode, type SyntaxNode } from "../syntax-tree";

// Web addresses, and paths of the app itself. Not the address of a markdown link, which `markdownPreview` hides, and not the
// punctuation after an address: it belongs to the sentence, except for a `)` that closes a `(` in the address. A path of the app is
// not a part of a longer one, such as that of a file.
export const BARE_LINK =
  /(?<!\]\()(?:https?:\/\/[^\s<>\]]*(?:[^\s<>\].,;!?)'"*~`]|(?<=\/\/\S*\([^\s()]*)\))|(?<![\w.~/-])\/(?:note\/(?:new|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})|app\/(?:activity|changelog|map|settings|trash))(?![\w/-]|\.\w))/gi;

// Addresses that are safe to open: a text can come from an imported file.
export const OPENABLE_ADDRESS = /^(?:https?:\/\/|mailto:|\/(?:note|app)\/)/i;

// The path of an address that is in the app, also of a copied link, which has the host too.
export function getAppPath(address: string) {
  const { origin } = window.location;
  if (address.startsWith("/")) return address;
  return address.startsWith(`${origin}/`) ? address.slice(origin.length) : null;
}

// The parts of a markdown link. `null` for one without an address.
export function getLinkParts(link: SyntaxNode) {
  const [open, close] = getChildren(link, "LinkMark");
  // The last one: the text of a link can be an address too.
  const url = getChildren(link, "URL").at(-1);
  return open && close && url && close.to <= url.from
    ? { open, close, url }
    : null;
}

type Side = 1 | -1;
type FoundLink = { from: number; to: number; address: string };

const findMarkdownLink = (
  state: EditorState,
  pos: number,
  side: Side,
): FoundLink | null => {
  let node: SyntaxNode | null = syntaxTree(state).resolveInner(pos, side);
  while (node && !isNode(node, "Link")) node = node.parent;
  const url = node && getLinkParts(node)?.url;
  if (!node || !url) return null;
  return {
    from: node.from,
    to: node.to,
    address: state.sliceDoc(url.from, url.to),
  };
};

const findBareLink = (
  state: EditorState,
  pos: number,
  side: Side,
): FoundLink | null => {
  const line = state.doc.lineAt(pos);
  for (const { 0: address, index } of line.text.matchAll(BARE_LINK)) {
    const from = line.from + index;
    const to = from + address.length;
    if (side === 1 ? from <= pos && pos < to : from < pos && pos <= to)
      return { from, to, address };
  }
  return null;
};

export type LinkSearch = { state: EditorState; pos: number; side: Side };

// The link on this side of a position, whatever its address is.
export const findLink = ({ state, pos, side }: LinkSearch) =>
  findMarkdownLink(state, pos, side) ?? findBareLink(state, pos, side);
