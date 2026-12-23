// In place of `@excalidraw/mermaid-to-excalidraw` (`vite.config.ts`), which has all of Mermaid in it: megabytes for one menu item of
// Excalidraw, which `board.css` hides. It is also tried on pasted text, and what cannot be converted is pasted as it is.
export function parseMermaidToExcalidraw(): never {
  throw new Error("Mermaid diagrams are not supported");
}
