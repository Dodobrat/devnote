import { isKey } from "~/lib/keyboard";

import type { BoardTask } from "./find-task-lists";

export const BOARD_SELECTOR = "[data-task-board]";
export const CARD_SELECTOR = "[data-task]";

export function listCards(element: Element | null | undefined) {
  return Array.from(
    element?.querySelectorAll<HTMLElement>(CARD_SELECTOR) ?? [],
  );
}

// The button of its menu has the focus of a card.
const focusCard = (card: HTMLElement | undefined) =>
  card?.querySelector("button")?.focus();

export function focusTask({
  board,
  id,
}: {
  board: Element | null | undefined;
  id: BoardTask["id"];
}) {
  focusCard(listCards(board).find(({ dataset }) => dataset.task === id));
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

// The arrows go from card to card: up and down in a column, left and right to the next column that has any. Says if it was one.
export function walkCards(event: React.KeyboardEvent<HTMLElement>) {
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

  if (isKey(event, "ArrowUp")) focusCard(cards[index - 1]);
  else if (isKey(event, "ArrowDown")) focusCard(cards[index + 1]);
  else if (isKey(event, "ArrowLeft")) focusInColumn(-1);
  else if (isKey(event, "ArrowRight")) focusInColumn(1);
  else return false;
  return true;
}
