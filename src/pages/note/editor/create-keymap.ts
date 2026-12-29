import { type Extension, type KeyBinding, keymap } from "@uiw/react-codemirror";

import type { EditorKey } from "~/constants/keyboard";

type Platform = "mac" | "win" | "linux";
type EditorKeyBinding = Omit<KeyBinding, "key" | Platform> & {
  key: EditorKey;
} & Partial<Record<Platform, EditorKey>>;

// `keymap.of`, for keys that are checked.
export function createKeymap(bindings: readonly EditorKeyBinding[]): Extension {
  return keymap.of(bindings);
}
