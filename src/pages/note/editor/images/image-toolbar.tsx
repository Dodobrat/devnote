import { createRoot } from "react-dom/client";
import { useTranslation } from "react-i18next";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import {
  type Command,
  type EditorState,
  type EditorView,
  type Extension,
  Prec,
  showTooltip,
  type TooltipView,
} from "@uiw/react-codemirror";
import type { ParseKeysWithoutVariables } from "i18next";
import {
  AlignCenterHorizontalIcon,
  AlignEndHorizontalIcon,
  AlignHorizontalJustifyCenterIcon,
  AlignHorizontalJustifyEndIcon,
  AlignHorizontalJustifyStartIcon,
  AlignStartHorizontalIcon,
  type LucideIcon,
  MoveHorizontalIcon,
  PencilIcon,
  ShapesIcon,
} from "lucide-react";

import { IconActionButton } from "~/components/buttons/icon-action-button";
import { TooltipProvider } from "~/components/ui/tooltip";
import { TOOLTIP_DELAY_MS } from "~/constants/tooltip";
import { isKey } from "~/lib/keyboard";
import { IMAGE_LAYOUTS, type ImageLayout } from "~/lib/notes/note-images";

import { getBoardId } from "../boards/note-boards";
import { createKeymap } from "../create-keymap";
import {
  editImageAtCursor,
  findSelectedImage,
  openImageAtCursor,
  setImageLayout,
} from "./note-images";

const LAYOUTS = {
  top: { label: "imageLayoutTop", Icon: AlignStartHorizontalIcon },
  middle: { label: "imageLayoutMiddle", Icon: AlignCenterHorizontalIcon },
  bottom: { label: "imageLayoutBottom", Icon: AlignEndHorizontalIcon },
  left: { label: "imageLayoutLeft", Icon: AlignHorizontalJustifyStartIcon },
  right: { label: "imageLayoutRight", Icon: AlignHorizontalJustifyEndIcon },
  center: {
    label: "imageLayoutCenter",
    Icon: AlignHorizontalJustifyCenterIcon,
  },
  full: { label: "imageLayoutFull", Icon: MoveHorizontalIcon },
} as const satisfies Record<
  ImageLayout,
  { label: ParseKeysWithoutVariables; Icon: LucideIcon }
>;

const TOOLBAR_GAP = 8;

// A React root of its own, as the search panel is.
const createImageToolbar = (view: EditorView): TooltipView => {
  const dom = document.createElement("div");
  dom.className = "cm-image-toolbar";
  const root = createRoot(dom);
  const render = (state: EditorState) => {
    const image = findSelectedImage(state);
    if (image)
      root.render(
        <TooltipProvider delay={TOOLTIP_DELAY_MS}>
          <ImageToolbar
            view={view}
            layout={image.layout}
            isBoard={getBoardId(image.address) !== null}
          />
        </TooltipProvider>,
      );
  };
  render(view.state);
  return {
    dom,
    offset: { x: 0, y: TOOLBAR_GAP },
    // By default it is below the text before the image, which can be a line higher. Of an image that ends out of sight, it is
    // over the last part that is not.
    getCoords: (pos) => {
      const image = view.contentDOM.querySelector(".cm-image-selected");
      const coords = image?.getBoundingClientRect() ?? view.coordsAtPos(pos);
      const { left = 0, right = 0, top = 0, bottom = 0 } = coords ?? {};
      const lastBottom =
        view.scrollDOM.getBoundingClientRect().bottom -
        dom.offsetHeight -
        2 * TOOLBAR_GAP;
      return { left, right, top, bottom: Math.min(bottom, lastBottom) };
    },
    update: ({ state }) => render(state),
    // Not during the render of React's that may have closed it.
    destroy: () => queueMicrotask(() => root.unmount()),
  };
};

// Tab would indent the line of the image.
const focusImageToolbar: Command = (view) => {
  const button = view.dom.querySelector<HTMLElement>(
    ".cm-image-toolbar [aria-pressed=true]",
  );
  button?.focus();
  return Boolean(button);
};

// Below the image, while it is what is selected.
const selectedImageTooltip = showTooltip.compute(
  ["selection", "doc"],
  (state) => {
    const image = findSelectedImage(state);
    return image && { pos: image.from, create: createImageToolbar };
  },
);

export const imageToolbar: Extension = [
  selectedImageTooltip,
  Prec.high(createKeymap([{ key: "Tab", run: focusImageToolbar }])),
];

function ImageToolbar({
  view,
  layout,
  isBoard,
}: {
  view: EditorView;
  layout: ImageLayout;
  isBoard: boolean;
}) {
  const { t } = useTranslation();

  return (
    <div
      className="flex items-center gap-0.5 p-1 font-sans"
      // The text keeps the focus, and the image stays selected.
      onMouseDown={(event) => event.preventDefault()}
      // While it goes down: the tooltip of the focused button closes with Escape, and then stops it.
      onKeyDownCapture={(event) => {
        if (isKey(event, "Escape")) view.focus();
      }}
    >
      <ToggleGroup
        aria-label={t("imageLayout")}
        className="flex gap-0.5"
        value={[layout]}
        onValueChange={([pressed]) => {
          // Nothing is pressed after a click on the current layout, which stays.
          const picked = IMAGE_LAYOUTS.find((layout) => layout === pressed);
          if (picked) setImageLayout({ view, layout: picked });
        }}
      >
        {IMAGE_LAYOUTS.map((value) => {
          const { label, Icon } = LAYOUTS[value];
          return (
            <Toggle
              key={value}
              value={value}
              render={
                <IconActionButton
                  label={t(label)}
                  variant="ghost"
                  className="size-8 aria-pressed:bg-muted"
                />
              }
            >
              <Icon />
            </Toggle>
          );
        })}
      </ToggleGroup>
      {isBoard && (
        <IconActionButton
          label={t("boardEdit")}
          variant="ghost"
          className="size-8"
          onClick={() => openImageAtCursor(view)}
        >
          <ShapesIcon />
        </IconActionButton>
      )}
      <IconActionButton
        label={t("imageEditDescription")}
        variant="ghost"
        className="size-8"
        onClick={() => {
          editImageAtCursor(view);
          view.focus();
        }}
      >
        <PencilIcon />
      </IconActionButton>
    </div>
  );
}
