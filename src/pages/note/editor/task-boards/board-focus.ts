import { isKey } from "~/lib/keyboard";

import type { TaskState } from "../markdown/tasks";
import type { BoardTask, TaskItem } from "./find-task-lists";
import { TASK_STATES } from "./task-columns";

// Where the text beside a board is.
export type BoardSide = "above" | "below";

export const BOARD_SELECTOR = "[data-task-board]";
export const CARD_SELECTOR = "[data-task]";

export function listCards(element: Element | null | undefined) {
  return Array.from(
    element?.querySelectorAll<HTMLElement>(CARD_SELECTOR) ?? [],
  );
}

// What the arrows stop at in a column: its cards, and the button below them that adds one. In a column that is folded, the button that
// shows its cards.
const listStops = (column: Element | null | undefined) =>
  Array.from(
    column?.querySelectorAll<HTMLElement>(
      `${CARD_SELECTOR}, [data-add-task], [data-show-cards]`,
    ) ?? [],
  );

// The button of its menu has the focus of a card.
const focusStop = (stop: HTMLElement | undefined) => {
  const button = stop?.matches("button")
    ? stop
    : stop?.querySelector<HTMLElement>("[data-task-menu]");
  button?.focus();
  return Boolean(button);
};

const listColumns = (board: Element | null | undefined) =>
  Array.from(board?.querySelectorAll("section") ?? []);

// Says if the card is there, as the others do.
export function focusTask({
  board,
  id,
}: {
  board: Element | null | undefined;
  id: BoardTask["id"];
}) {
  return focusStop(listCards(board).find(({ dataset }) => dataset.task === id));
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
  if (item.matches(CARD_SELECTOR)) return focusStop(item);
  item.querySelector("input")?.focus();
  return true;
}

// The card at a place in a column, or the last one there. Without an index, or a card, the button that adds one.
export function focusColumn({
  board,
  state,
  index,
}: {
  board: Element | null | undefined;
  state: TaskState;
  index: number | null;
}) {
  const column = listColumns(board)[TASK_STATES.indexOf(state)];
  const cards = listCards(column);
  const card =
    index === null ? undefined : cards[Math.min(index, cards.length - 1)];
  return focusStop(card ?? listStops(column).at(-1));
}

export const getMarkOffset = (element: Element) => {
  const offset =
    element.closest<HTMLElement>("[data-mark-offset]")?.dataset.markOffset;
  return offset === undefined ? null : Number(offset);
};

// From the text above a board its first card, or what adds one. From the text below it the last stop of the same column.
export function focusBoardFrom({
  board,
  side,
}: {
  board: Element | null | undefined;
  side: BoardSide;
}) {
  const first = listCards(board)[0] ?? listStops(board)[0];
  return focusStop(
    side === "above" ? first : listStops(first?.closest("section")).at(-1),
  );
}

// A click on the board leaves the focus in the text. One on a card takes it, for the keys that move the card.
export function focusClickedCard({
  card,
  target,
}: {
  card: HTMLElement;
  target: Element;
}) {
  if (target.closest("button")) return;
  if (target instanceof HTMLInputElement) target.focus();
  else focusStop(card);
}

// The arrows go from card to card: up and down in a column, where the button that adds one is the last, and left and right to the
// column beside it. Past the first or last of a column they go on in the text. Says if it was one.
export function walkCards({
  event,
  onLeave,
}: {
  // On a card, or on a button that is a stop too.
  event: React.KeyboardEvent<HTMLElement>;
  onLeave: (side: BoardSide) => void;
}) {
  const stop = event.currentTarget;
  const column = stop.closest("section");
  const stops = listStops(column);
  const index = stops.indexOf(stop);

  const focusBeside = (step: -1 | 1) => {
    const columns = listColumns(stop.closest(BOARD_SELECTOR));
    const next = columns[columns.findIndex((other) => other === column) + step];
    const cards = listCards(next);
    const card = stop.matches("[data-add-task]")
      ? undefined
      : cards[Math.min(index, cards.length - 1)];
    focusStop(card ?? listStops(next).at(-1));
  };

  if (isKey(event, "ArrowUp")) {
    if (!focusStop(stops[index - 1])) onLeave("above");
  } else if (isKey(event, "ArrowDown")) {
    if (!focusStop(stops[index + 1])) onLeave("below");
  } else if (isKey(event, "ArrowLeft")) focusBeside(-1);
  else if (isKey(event, "ArrowRight")) focusBeside(1);
  else return false;
  return true;
}
