import { createRoot } from "react-dom/client";
import { useTranslation } from "react-i18next";
import {
  type Command,
  type EditorState,
  type EditorView,
  type Extension,
  keymap,
  Prec,
  showTooltip,
  type TooltipView,
} from "@uiw/react-codemirror";
import type { ParseKeysWithoutVariables } from "i18next";
import {
  AlignCenterHorizontalIcon,
  AlignEndHorizontalIcon,
  AlignHorizontalJustifyCenterIcon,
  AlignStartHorizontalIcon,
  type LucideIcon,
  MoveHorizontalIcon,
  PencilIcon,
} from "lucide-react";

import { Button } from "~/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import { KEYS } from "~/constants/keyboard";
import { IMAGE_LAYOUTS, type ImageLayout } from "~/lib/notes/note-images";

import {
  editImageAtCursor,
  findSelectedImage,
  setImageLayout,
} from "../lib/note-images";

const LAYOUTS = {
  top: { label: "imageLayoutTop", Icon: AlignStartHorizontalIcon },
  middle: { label: "imageLayoutMiddle", Icon: AlignCenterHorizontalIcon },
  bottom: { label: "imageLayoutBottom", Icon: AlignEndHorizontalIcon },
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
    if (image) root.render(<ImageToolbar view={view} layout={image.layout} />);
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
  Prec.high(keymap.of([{ key: "Tab", run: focusImageToolbar }])),
];

function ImageToolbar({
  view,
  layout,
}: {
  view: EditorView;
  layout: ImageLayout;
}) {
  const { t } = useTranslation();

  return (
    <div
      className="flex items-center gap-0.5 p-1 font-sans"
      // The text keeps the focus, and the image stays selected.
      onMouseDown={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key === KEYS.escape) view.focus();
      }}
    >
      <ToggleGroup
        aria-label={t("imageLayout")}
        size="sm"
        spacing={0.5}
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
            <ToggleGroupItem
              key={value}
              value={value}
              aria-label={t(label)}
              title={t(label)}
            >
              <Icon />
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={t("imageEditDescription")}
        title={t("imageEditDescription")}
        onClick={() => {
          editImageAtCursor(view);
          view.focus();
        }}
      >
        <PencilIcon />
      </Button>
    </div>
  );
}
