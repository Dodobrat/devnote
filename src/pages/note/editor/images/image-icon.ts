import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { ImageIcon } from "lucide-react";

// In the place of an image that is not there yet.
export function createImageIcon() {
  const icon = document.createElement("span");
  icon.className = "cm-image-icon";
  // Never unmounted, as the icons in the links to notes.
  createRoot(icon).render(createElement(ImageIcon));
  return icon;
}
