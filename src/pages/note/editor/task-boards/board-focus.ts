import { isKey } from "~/lib/keyboard";

import type { BoardTask, TaskItem } from "./find-task-lists";

// Where the text beside a board is.
export type BoardSide = "above" | "below";

export const BOARD_SELECTOR = "[data-task-board]";
export const CARD_SELECTOR = "[data-task]";

export function listCards(element: Element | null | undefined) {
  return Array.from(
    element?.querySelectorAll<HTMLElement>(CARD_SELECTOR) ?? [],
  );
}

// The button of its menu has the focus of a card.
const focusCard = (card: HTMLElement | undefined) => {
  const button = card?.querySelector("button");
  button?.focus();
  return Boolean(button);
};

// Says if the card is there, as the others do.
export function focusTask({
  board,
  id,
}: {
  board: Element | null | undefined;
  id: BoardTask["id"];
}) {
  return focusCard(listCards(board).find(({ dataset }) => dataset.task === id));
}

// The task at a place in the text: its card, or the checkbox of one nested in a card.
export function focusTaskAt({
  board,
  markOffset,
}: {
  board: Element | null | undefined;
  markOffset: TaskItem["markOffset"];
}) {
  const item = board?.querySelector<HTMLElement>(
    `[data-mark-offset="${markOffset}"]`,
  );
  if (!item) return false;
  if (item.matches(CARD_SELECTOR)) return focusCard(item);
  item.querySelector("input")?.focus();
  return true;
}

export const getMarkOffset = (element: Element) => {
  const offset =
    element.closest<HTMLElement>("[data-mark-offset]")?.dataset.markOffset;
  return offset === undefined ? null : Number(offset);
};

// From the text above a board its first card, and from the text below it the last one of the same column.
export function focusBoardFrom({
  board,
  side,
}: {
  board: Element | null | undefined;
  side: BoardSide;
}) {
  const cards = listCards(board);
  const column = cards[0]?.closest("section");
  return focusCard(side === "above" ? cards[0] : listCards(column).at(-1));
}

// A click on the board leaves the focus in the text. One on a card takes it, for the keys that move the card.
export function focusClickedCard({
  target,
  currentTarget: card,
}: React.MouseEvent<HTMLElement>) {
  // React also sends the clicks in the open menu here.
  if (!(target instanceof HTMLElement) || !card.contains(target)) return;
  if (target.closest("button")) return;
  if (target instanceof HTMLInputElement) target.focus();
  else focusCard(card);
}

// The arrows go from card to card: up and down in a column, left and right to the next column that has any. Past the
// first or last card of a column they go on in the text. Says if it was one.
export function walkCards({
  event,
  onLeave,
}: {
  event: React.KeyboardEvent<HTMLElement>;
  onLeave: (side: BoardSide) => void;
}) {
  const card = event.currentTarget;
  const column = card.closest("section");
  const cards = listCards(column);
  const index = cards.indexOf(card);

  const focusInColumn = (step: -1 | 1) => {
    const columns = Array.from(
      card.closest(BOARD_SELECTOR)?.querySelectorAll("section") ?? [],
    ).filter((other) => other === column || listCards(other).length > 0);
    const next = columns[columns.findIndex((other) => other === column) + step];
    const nextCards = listCards(next);
    focusCard(nextCards[Math.min(index, nextCards.length - 1)]);
  };

  if (isKey(event, "ArrowUp")) {
    if (!focusCard(cards[index - 1])) onLeave("above");
  } else if (isKey(event, "ArrowDown")) {
    if (!focusCard(cards[index + 1])) onLeave("below");
  } else if (isKey(event, "ArrowLeft")) focusInColumn(-1);
  else if (isKey(event, "ArrowRight")) focusInColumn(1);
  else return false;
  return true;
}
