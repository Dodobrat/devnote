// Every query not given its own `staleTime`. The app invalidates what it changes, also in its other windows, so this is only for
// a window that missed that, as a phone can stop one in the background.
export const DEFAULT_STALE_TIME = 30_000;

export const NOTES_PAGE_SIZE = 50;

// How long the editor waits for the user to stop typing before it saves by itself.
export const AUTOSAVE_DEBOUNCE_MS = 500;
