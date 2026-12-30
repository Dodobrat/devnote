import { imagesApi } from "~/api/notes/images";
import { RICH_TEXT_MARK } from "~/constants/rich-text";
import type { NoteImage } from "~/schemas/notes/images";
import type { Note } from "~/schemas/notes/notes";

import { getImageId, parseImageAddress } from "./note-images";
import { replaceLinksWithTitles } from "./note-links";
import { confirmUser } from "./note-lock";

const TASK_SYMBOLS = { open: "☐", started: "◪", done: "☑" } as const;
const STARTED_TASK = /^\[-\](?=\s)/;
const IMAGE_TAG = /^img$/i;
const ABSOLUTE_ADDRESS = /^(?:https?:\/\/|mailto:|tel:)/i;
// Other apps drop SVG images. Twice the size, to stay sharp.
const DRAWING_SCALE = 2;

// Other apps have no style sheet of ours, and some show a table without lines.
const STYLES = {
  "code, pre": "font-family: monospace",
  mark: "background-color: #fef08a",
  table: "border-collapse: collapse",
  "td, th": "border: 1px solid #a3a3a3; padding: 4px 8px",
} as const satisfies Record<string, string>;

const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

const drawAsPng = async (svg: Blob) => {
  const image = new Image();
  image.src = URL.createObjectURL(svg);
  try {
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth * DRAWING_SCALE;
    canvas.height = image.naturalHeight * DRAWING_SCALE;
    const context = canvas.getContext("2d");
    if (!context) return null;
    // Its lines are dark, and it can land on a dark page.
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { url: canvas.toDataURL("image/png"), width: image.naturalWidth };
  } finally {
    URL.revokeObjectURL(image.src);
  }
};

const readAsDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error());
    reader.readAsDataURL(blob);
  });

// The image itself: its address only works in this browser.
const loadImage = async (id: NoteImage["id"]) => {
  const blob = (await imagesApi.get(id))?.blob;
  if (!blob) return null;
  return blob.type.startsWith("image/svg")
    ? drawAsPng(blob)
    : { url: await readAsDataUrl(blob), width: null };
};

const embedImage = async (image: HTMLImageElement) => {
  const { address } = parseImageAddress(image.getAttribute("src") ?? "");
  const id = getImageId(address);
  if (!id && ABSOLUTE_ADDRESS.test(address)) return;
  const loaded = id ? await loadImage(id) : null;
  if (!loaded) {
    image.replaceWith(image.alt);
    return;
  }
  image.src = loaded.url;
  if (loaded.width && !image.hasAttribute("width")) image.width = loaded.width;
};

const createHtml = async (text: string) => {
  const { compiler, RuleType } = await import("markdown-to-jsx/html");
  const html = compiler(replaceLinksWithTitles(text), {
    // As the editor shows them.
    breaks: true,
    disableFrontmatter: true,
    renderRule: (next, node, renderChildren) => {
      if (node.type === RuleType.gfmTask)
        return node.completed ? TASK_SYMBOLS.done : TASK_SYMBOLS.open;
      if (node.type === RuleType.text && STARTED_TASK.test(node.text))
        return escapeHtml(
          node.text.replace(STARTED_TASK, TASK_SYMBOLS.started),
        );
      if (node.type === RuleType.htmlComment) return "";
      // Text to the editor too, as the `<T>` of a type.
      const isTag =
        node.type === RuleType.htmlBlock ||
        node.type === RuleType.htmlSelfClosing;
      if (isTag && !IMAGE_TAG.test(node.tag)) {
        const attributes = Object.entries(node.attrs ?? {}).map(
          ([name, value]) =>
            value === true ? ` ${name}` : ` ${name}="${String(value)}"`,
        );
        const start = escapeHtml(`<${node.tag}${attributes.join("")}>`);
        return node.type === RuleType.htmlBlock
          ? start +
              renderChildren(node.children ?? []) +
              escapeHtml(`</${node.tag}>`)
          : start;
      }
      return next();
    },
  });

  const { body } = new DOMParser().parseFromString(html, "text/html");
  for (const link of body.querySelectorAll("a"))
    if (!ABSOLUTE_ADDRESS.test(link.getAttribute("href") ?? ""))
      link.replaceWith(...link.childNodes);
  await Promise.all(Array.from(body.querySelectorAll("img"), embedImage));
  for (const [selector, style] of Object.entries(STYLES))
    for (const element of body.querySelectorAll(selector))
      element.setAttribute("style", style);
  return `<div ${RICH_TEXT_MARK}="">${body.innerHTML}</div>`;
};

// For apps that take formatted text, with the markdown for those that do not.
export async function copyAsRichText({
  note,
  isLocked,
}: Pick<Note, "note" | "isLocked">) {
  const isAllowed = isLocked ? confirmUser() : Promise.resolve();
  const createBlob = async (
    type: string,
    getContent: () => string | Promise<string>,
  ) => {
    await isAllowed;
    return new Blob([await getContent()], { type });
  };
  const html = createBlob("text/html", () => createHtml(note));
  const text = createBlob("text/plain", () => note);
  try {
    // Asked for right away, with what is still being made: after a wait, a browser no longer sees the click of the user.
    await navigator.clipboard.write([
      new ClipboardItem({ "text/html": html, "text/plain": text }),
    ]);
  } catch {
    // Says why there is nothing to copy. The browser only says that there is not.
    await Promise.all([html, text]);
    throw new Error();
  }
}
