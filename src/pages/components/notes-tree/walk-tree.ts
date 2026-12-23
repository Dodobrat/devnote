import { KEYS } from "~/constants/keyboard";

// The items of the tree, to tell them from the buttons beside them.
export const TREE_ITEM_SELECTOR = "[data-tree-item]";
// While notes are picked, a click on a folder picks what is in it, and a button beside it opens it.
const FOLDER_TOGGLE_SELECTOR = "[data-folder-toggle]";

// The arrows walk through the tree: up and down go to the next item, left and right close and open a folder or step out of
// it and into it. Every item is also reached with Tab.
export function walkTree(event: React.KeyboardEvent<HTMLElement>) {
  const { key, altKey, target, currentTarget } = event;
  if (altKey || !(target instanceof HTMLElement)) return;
  // React also sends the keys of an open menu here, which is not in the tree.
  if (!currentTarget.contains(target) || !target.matches(TREE_ITEM_SELECTOR))
    return;

  const items = [
    ...currentTarget.querySelectorAll<HTMLElement>(TREE_ITEM_SELECTOR),
  ];
  const index = items.indexOf(target);
  const isOpen = target.matches('[aria-expanded="true"]');
  const isClosed = target.matches('[aria-expanded="false"]');

  const toggleFolder = () =>
    (
      target.parentElement?.querySelector<HTMLElement>(
        FOLDER_TOGGLE_SELECTOR,
      ) ?? target
    ).click();

  if (key === KEYS.arrowDown) items[index + 1]?.focus();
  else if (key === KEYS.arrowUp) items[index - 1]?.focus();
  else if (key === KEYS.arrowRight && isClosed) toggleFolder();
  else if (key === KEYS.arrowRight && isOpen) items[index + 1]?.focus();
  else if (key === KEYS.arrowLeft && isOpen) toggleFolder();
  else if (key === KEYS.arrowLeft)
    target
      .closest("ul")
      ?.closest("li")
      ?.querySelector<HTMLElement>(TREE_ITEM_SELECTOR)
      ?.focus();
  else return;
  event.preventDefault();
}
