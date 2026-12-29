import { imagesApi } from "~/api/notes/images";
import type { NoteImage } from "~/schemas/notes/images";

// A drawing in a note is an image like any other: an SVG that also has the scene of Excalidraw in it, to draw on later.
const SVG_TYPE = "image/svg+xml";
const SCENE_TYPE = "application/vnd.excalidraw+json";

export async function isBoard(blob: Blob) {
  return blob.type === SVG_TYPE && (await blob.text()).includes(SCENE_TYPE);
}

declare global {
  interface Window {
    EXCALIDRAW_ASSET_PATH?: string;
  }
}

// The scene of a drawing, or an empty one without an id. Loads Excalidraw, which is too big to come with the page.
export async function loadBoard(id: NoteImage["id"] | null) {
  // Where `excalidraw-fonts.ts` puts them. Excalidraw reads it when it starts, and would get its fonts from a CDN without it.
  window.EXCALIDRAW_ASSET_PATH = "/excalidraw/";
  const [{ loadFromBlob }, image] = await Promise.all([
    import("@excalidraw/excalidraw"),
    id ? imagesApi.get(id) : null,
  ]);
  if (!image) return { elements: [], files: {} };
  const { elements, files } = await loadFromBlob(image.blob, null, null);
  return { elements, files };
}
export type BoardScene = Awaited<ReturnType<typeof loadBoard>>;

// Always a new image: with the old one still there, an undo in the text brings the old drawing back. Returns its id, or
// `null` when nothing is drawn.
export async function storeBoard(createImage: () => Promise<Blob | null>) {
  const image = await createImage();
  if (!image) return null;
  const [id] = await imagesApi.create([image]);
  // Not `null`: that takes the drawing out of the text.
  if (!id) throw new Error("The drawing has no id");
  return id;
}
