import { imagesApi } from "~/api/notes/images";
import { RICH_TEXT_MARK } from "~/constants/rich-text";
import type { NoteImage } from "~/schemas/notes/images";
import type { Note } from "~/schemas/notes/notes";

import { getImageId, parseImageAddress } from "./note-images";
import { replaceLinksWithTitles } from "./note-links";
import { confirmUser } from "./note-lock";

const TASK_SYMBOLS = { open: "☐", started: "◪", done: "☑" } as const;
const STARTED_TASK = /^\[-\](?=\s)/;
const HTML_NODE = /^(?:HTML|Comment|ProcessingInstruction)/;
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

// `null` when it cannot be drawn: that keeps no one from copying the rest.
const drawAsPng = async (svg: Blob) => {
  const image = new Image();
  image.src = URL.createObjectURL(svg);
  try {
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth * DRAWING_SCALE;
    canvas.height = image.naturalHeight * DRAWING_SCALE;
    const context = canvas.getContext("2d");
    if (!context || canvas.width === 0) return null;
    // Its lines are dark, and it can land on a dark page.
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { url: canvas.toDataURL("image/png"), width: image.naturalWidth };
  } catch {
    return null;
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

// The editor draws no tag but that of an image: any other is text, as the `<T>` of a type. Comments are only for the note.
const escapeTags = async (text: string) => {
  const { markdownLanguage } = await import("@codemirror/lang-markdown");
  let escaped = "";
  let end = 0;
  markdownLanguage.parser.parse(text).iterate({
    enter: ({ name, from, to }) => {
      if (!HTML_NODE.test(name)) return true;
      escaped +=
        text.slice(end, from) +
        text
          .slice(from, to)
          .replace(/<!--.*?-->/gs, "")
          .replace(/<(?!img[\s/>])/gi, "&lt;");
      end = to;
      return false;
    },
  });
  return escaped + text.slice(end);
};

const createHtml = async (text: string) => {
  const { compiler, RuleType } = await import("markdown-to-jsx/html");
  const html = compiler(await escapeTags(replaceLinksWithTitles(text)), {
    // As the editor shows them.
    breaks: true,
    disableFrontmatter: true,
    renderRule: (next, node) => {
      if (node.type === RuleType.gfmTask)
        return node.completed ? TASK_SYMBOLS.done : TASK_SYMBOLS.open;
      return node.type === RuleType.text && STARTED_TASK.test(node.text)
        ? next().replace(STARTED_TASK, TASK_SYMBOLS.started)
        : next();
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
  const unlocking = isLocked ? confirmUser() : Promise.resolve();
  const html = unlocking.then(
    async () => new Blob([await createHtml(note)], { type: "text/html" }),
  );
  const text = unlocking.then(() => new Blob([note], { type: "text/plain" }));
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
