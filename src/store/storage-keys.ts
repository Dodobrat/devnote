// Keys of the persisted atoms in `localStorage`. Users have their settings under them, so they never change.
export const storeKeys = {
  theme: "devnote.theme",
  sidebarOpen: "devnote.sidebar",
  installButton: "devnote.sidebar.installButton",
  openFolders: "devnote.sidebar.openFolders",
  autosave: "devnote.editor.autosave",
  lastOpenedNote: "devnote.editor.lastOpenedNote",
  welcomeNote: "devnote.editor.note.welcome",
  containedWidth: "devnote.editor.containedWidth",
} as const;
