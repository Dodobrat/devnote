import {
  Excalidraw,
  exportToSvg,
  hashElementsVersion,
  MainMenu,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { useTheme } from "~/hooks/use-theme";
import type { BoardScene } from "~/lib/notes/boards";

import "@excalidraw/excalidraw/index.css";
import "~/styles/board.css";

export type Board = {
  hasChanges: () => boolean;
  // `null` when nothing is drawn.
  createImage: () => Promise<Blob | null>;
};

// What is saved is the picture in the note, and images have a place there already.
const UI_OPTIONS = {
  canvasActions: {
    changeViewBackgroundColor: false,
    export: false,
    loadScene: false,
    saveAsImage: false,
    saveToActiveFile: false,
    toggleTheme: false,
  },
  tools: { image: false },
} as const satisfies React.ComponentProps<typeof Excalidraw>["UIOptions"];

const createBoard = (
  api: ExcalidrawImperativeAPI,
  scene: BoardScene,
): Board => {
  const openedVersion = hashElementsVersion(scene.elements);
  return {
    hasChanges: () =>
      hashElementsVersion(api.getSceneElements()) !== openedVersion,
    createImage: async () => {
      const elements = api.getSceneElements();
      if (elements.length === 0) return null;
      const svg = await exportToSvg({
        elements,
        // In the colors of the light theme and without a background: the note adapts it to its theme (`code-editor.css`).
        appState: {
          exportBackground: false,
          exportEmbedScene: true,
          exportWithDarkMode: false,
        },
        files: api.getFiles(),
      });
      // Not `outerHTML`: it writes a non-breaking space as `&nbsp;`, which an SVG file does not know, and the image is broken.
      return new Blob([new XMLSerializer().serializeToString(svg)], {
        type: "image/svg+xml",
      });
    },
  };
};

export function BoardCanvas({
  scene,
  onReady,
}: {
  scene: BoardScene;
  onReady: (board: Board) => void;
}) {
  const { resolvedTheme } = useTheme();

  return (
    <Excalidraw
      autoFocus
      aiEnabled={false}
      theme={resolvedTheme}
      UIOptions={UI_OPTIONS}
      initialData={{ ...scene, scrollToContent: true }}
      excalidrawAPI={(api) => onReady(createBoard(api, scene))}
    >
      <MainMenu>
        <MainMenu.DefaultItems.SearchMenu />
        <MainMenu.DefaultItems.Help />
        <MainMenu.DefaultItems.ClearCanvas />
      </MainMenu>
    </Excalidraw>
  );
}
