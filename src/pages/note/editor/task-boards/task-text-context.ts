import { createContext } from "react";

import type { Note } from "~/schemas/notes/notes";

import type { createImageElement } from "../images/image-widget";

// What the links and images in the text of a task need of the editor around the board.
export type TaskTextContextValue = {
  deletedNoteIds: readonly Note["id"][];
  // Opens a path of the app.
  openPath: (path: string) => void;
  goToFootnote: (label: string) => void;
  createImage: (
    image: Omit<Parameters<typeof createImageElement>[0], "view">,
  ) => HTMLElement;
};

export const TaskTextContext = createContext<TaskTextContextValue | null>(null);
