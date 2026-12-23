// Every query not given its own `staleTime`. The app invalidates what it changes, so this only bounds how old the changes
// of another tab can get before a focus reads them.
export const DEFAULT_STALE_TIME = 30_000;

export const NOTES_PAGE_SIZE = 50;

// How long after the last change the notes are copied to the folder on disk. An autosave is a change too.
export const MIRROR_DEBOUNCE_MS = 2_000;

// How long the editor waits for the user to stop typing before it saves by itself.
export const AUTOSAVE_DEBOUNCE_MS = 500;
