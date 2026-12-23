// Not in the DOM types: only Chromium browsers have them.
interface FileSystemHandle {
  queryPermission(options: {
    mode: "read" | "readwrite";
  }): Promise<PermissionState>;
  requestPermission(options: {
    mode: "read" | "readwrite";
  }): Promise<PermissionState>;
}

interface Window {
  showDirectoryPicker?(options: {
    id: string;
    mode: "read" | "readwrite";
  }): Promise<FileSystemDirectoryHandle>;
}
