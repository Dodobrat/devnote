import { createContext } from "react";

import type { ImageLayout } from "~/lib/notes/note-images";
import type { Note } from "~/schemas/notes/notes";

// What the links and images in the text of a task need of the editor around the board.
export type TaskTextContextValue = {
  deletedNoteIds: readonly Note["id"][];
  // Opens a path of the app.
  openPath: (path: string) => void;
  createImage: (image: {
    address: string;
    layout: ImageLayout;
    description: string;
  }) => HTMLElement;
};

export const TaskTextContext = createContext<TaskTextContextValue | null>(null);
