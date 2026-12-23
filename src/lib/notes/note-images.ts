import type { NoteImage } from "~/schemas/notes/images";

// An image in a text is `![description](/image/<id>)`. Only the address is matched, so an image counts as used also when
// what is around it is not markdown any more.
const IMAGE_ADDRESS = /\/image\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})/g;
const IMAGE = /!\[((?:\\.|[^\\\]\n])*)\]\([^)\n]*\)/g;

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
  return [...new Set([...text.matchAll(IMAGE_ADDRESS)].map(([, id]) => id))];
}

export function getImageId(address: string) {
  const [match] = address.matchAll(IMAGE_ADDRESS);
  return match?.[0] === address ? match[1] : undefined;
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
