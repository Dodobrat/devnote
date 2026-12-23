type Ordered = { order: number };

export function byOrder(a: Ordered, b: Ordered) {
  return a.order - b.order;
}

// What is in a folder is numbered from 0, without gaps: the notes, and apart from them the folders. Writes only those whose
// number changes, so what joins a folder comes with `UNORDERED`.
export async function putInOrder<Item extends Ordered>({
  items,
  put,
}: {
  items: readonly Item[];
  put: (item: Item) => Promise<unknown>;
}) {
  for (const [order, item] of items.entries())
    if (item.order !== order) await put({ ...item, order });
}

export const UNORDERED = -1;
