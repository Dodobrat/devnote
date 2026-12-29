import type { NoteImage } from "~/schemas/notes/images";

// An image in a text is `![description](/image/<id>)`. Only the address is matched, so an image counts as used also when
// what is around it is not markdown any more.
const IMAGE_ADDRESS = /\/image\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})/g;
const IMAGE = /!\[((?:\\.|[^\\\]\n])*)\]\([^)\n]*\)/g;

// A file, or what a drag tells of one.
export const isImage = ({ type }: Pick<File, "type">) =>
  type.startsWith("image/");

export function createImageMarkdown({
  id,
  fileName,
}: Pick<NoteImage, "id"> & { fileName: string }) {
  const description = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[\\[\]]/g, "\\$&");
  return `![${description}](/image/${id})`;
}

export function listImageIds(text: string) {
  return [
    ...new Set([...text.matchAll(IMAGE_ADDRESS)].flatMap(([, id]) => id ?? [])),
  ];
}

export function getImageId(address: string) {
  const [match] = address.matchAll(IMAGE_ADDRESS);
  return match?.[0] === address ? match[1] : undefined;
}

// How an image is in its line: with the text beside it at its top, middle or bottom, at a side with the text and the lines
// after it around it, or alone in it.
export const IMAGE_LAYOUTS = [
  "top",
  "middle",
  "bottom",
  "left",
  "right",
  "center",
  "full",
] as const;
export type ImageLayout = (typeof IMAGE_LAYOUTS)[number];

const DEFAULT_LAYOUT = "bottom" satisfies ImageLayout;

// The layout is the fragment of the address, `/image/<id>#full`: markdown has no place for it, and other apps ignore it there.
export function parseImageAddress(text: string): {
  address: string;
  layout: ImageLayout;
} {
  const layout = IMAGE_LAYOUTS.find((layout) => text.endsWith(`#${layout}`));
  return layout
    ? { address: text.slice(0, -`#${layout}`.length), layout }
    : { address: text, layout: DEFAULT_LAYOUT };
}

export function createImageAddress({
  address,
  layout,
}: ReturnType<typeof parseImageAddress>) {
  return layout === DEFAULT_LAYOUT ? address : `${address}#${layout}`;
}

export function replaceImagesWithDescriptions(text: string) {
  return text.replace(IMAGE, "$1");
}

// `getAddress` gives the new address of an image; one without stays as it is.
export function replaceImageAddresses({
  text,
  getAddress,
}: {
  text: string;
  getAddress: (id: NoteImage["id"]) => string | undefined;
}) {
  return text.replace(
    IMAGE_ADDRESS,
    (address, id: string) => getAddress(id) ?? address,
  );
}
