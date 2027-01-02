// On a touch screen the focus would open the keyboard, over the text to read.
export const canFocusText = () =>
  !window.matchMedia("(pointer: coarse)").matches;
