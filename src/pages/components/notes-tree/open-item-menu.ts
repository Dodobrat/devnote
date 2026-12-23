const TOUCH: PointerEvent["pointerType"] = "touch";

// A right click on an item, or the menu key of the keyboard, opens the menu of the button beside it.
export function openItemMenu(event: React.MouseEvent<HTMLElement>) {
  const { nativeEvent, currentTarget } = event;
  // A long touch drags the item, and the button always shows on a touch screen.
  if (nativeEvent instanceof PointerEvent && nativeEvent.pointerType === TOUCH)
    return;
  const menuButton = currentTarget.parentElement?.querySelector<HTMLElement>(
    '[aria-haspopup="menu"]',
  );
  if (!menuButton) return;
  event.preventDefault();
  menuButton.click();
}
